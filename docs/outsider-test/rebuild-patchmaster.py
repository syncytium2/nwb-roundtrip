"""Rebuild the original recording from an NWB file written with ndx-roundtrip,
using only what the file says about itself (/general/original_file and the
ndx-roundtrip spec text cached in /specifications). h5py + numpy + stdlib only.

usage: rebuild.py IN.nwb OUTDIR
"""
import hashlib
import os
import sys

import h5py
import numpy as np


def text(v):
    return v.decode("utf-8") if isinstance(v, bytes) else str(v)


def main(src, outdir):
    with h5py.File(src, "r") as f:
        of = f["/general/original_file"]
        name = os.path.basename(text(of.attrs["file_name"]))
        size = int(of.attrs["size"])
        want = text(of.attrs["sha256"])

        buf = np.zeros(size, dtype=np.uint8)
        written = np.zeros(size, dtype=np.uint8)  # how many times each byte was set

        # 1. residual, run by run, in stored order
        residual = of["residual"][()]
        runs = of["residual_runs"][()]
        pos = 0
        for off, length in runs:
            off, length = int(off), int(length)
            buf[off:off + length] = residual[pos:pos + length]
            written[off:off + length] += 1
            pos += length
        assert pos == residual.size, f"residual has {residual.size} bytes, runs use {pos}"

        # 2. samples of each segment, in the original's width and byte order
        seg = of["segments"]
        n = seg["data_path"].shape[0]
        for i in range(n):
            path = text(seg["data_path"][i])
            off = int(seg["offset"][i])
            bps = int(seg["bytes_per_sample"][i])
            count = int(seg["count"][i])
            order = text(seg["byte_order"][i])
            bb = int(seg["block_bytes"][i])
            bs = int(seg["block_skip"][i])
            d = f[path]
            assert d.size == count, f"{path}: {d.size} samples, table says {count}"
            assert d.dtype.itemsize == bps, f"{path}: itemsize {d.dtype.itemsize} != {bps}"
            assert order in ("little", "big"), order
            raw = d[()].reshape(-1).astype(
                d.dtype.newbyteorder("<" if order == "little" else ">"), copy=False)
            b = np.frombuffer(raw.tobytes(), dtype=np.uint8)
            if bb == 0 and bs == 0:
                buf[off:off + b.size] = b
                written[off:off + b.size] += 1
            else:
                assert bb > 0 and bs >= bb, (bb, bs)
                p = 0
                turn = 0
                while p < b.size:
                    k = min(bb, b.size - p)
                    o = off + turn * bs
                    buf[o:o + k] = b[p:p + k]
                    written[o:o + k] += 1
                    p += k
                    turn += 1
            print(f"segment {i}: {path} -> bytes {off}..{off + b.size} ({order}, {bps} B/sample)")

        # 3. checks
        never = int((written == 0).sum())
        twice = int((written > 1).sum())
        print(f"bytes never written: {never}; written more than once: {twice}")
        out = os.path.join(outdir, name)
        data = buf.tobytes()
        with open(out, "wb") as g:
            g.write(data)
        got = hashlib.sha256(data).hexdigest()
        print(f"wrote {out}")
        print(f"size   {len(data)} (file says {size})")
        print(f"sha256 {got}")
        print(f"wanted {want}")
        ok = got == want and len(data) == size and never == 0 and twice == 0
        print("MATCH" if ok else "MISMATCH")

        # 4. companion files, if the recording was more than one file
        for k, g in of.items():
            if isinstance(g, h5py.Group) and text(g.attrs.get("neurodata_type", "")) == "CompanionFile":
                cb = g["bytes"][()].tobytes()
                cn = os.path.basename(text(g.attrs["file_name"]))
                with open(os.path.join(outdir, cn), "wb") as h:
                    h.write(cb)
                cok = hashlib.sha256(cb).hexdigest() == text(g.attrs["sha256"])
                print(f"companion {cn}: {len(cb)} bytes, {'MATCH' if cok else 'MISMATCH'}")
                ok = ok and cok
        return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1], sys.argv[2]))
