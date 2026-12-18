"""Rebuild the original recording from an ndx-roundtrip NWB file, using only what the file says.

Usage: rebuild.py IN.nwb OUTDIR
"""
import hashlib
import os
import sys

import h5py
import numpy as np

src, outdir = sys.argv[1], sys.argv[2]

with h5py.File(src, "r") as f:
    of = f["/general/original_file"]
    name = of.attrs["file_name"]
    name = name.decode() if isinstance(name, bytes) else str(name)
    size = int(of.attrs["size"])
    want = of.attrs["sha256"]
    want = want.decode() if isinstance(want, bytes) else str(want)

    buf = np.zeros(size, dtype=np.uint8)
    cover = np.zeros(size, dtype=np.uint8)  # how many times each byte was written

    # 1. residual, run by run
    residual = of["residual"][()]
    runs = of["residual_runs"][()]
    pos = 0
    for off, length in runs:
        off, length = int(off), int(length)
        buf[off:off + length] = residual[pos:pos + length]
        cover[off:off + length] += 1
        pos += length
    assert pos == residual.size, f"residual has {residual.size} bytes, runs use {pos}"

    # 2. segments
    seg = of["segments"]
    cols = {k: seg[k][()] for k in
            ("data_path", "offset", "bytes_per_sample", "count", "byte_order", "block_bytes", "block_skip")}
    print("segments:")
    for i in range(len(cols["offset"])):
        path = cols["data_path"][i]
        path = path.decode() if isinstance(path, bytes) else str(path)
        order = cols["byte_order"][i]
        order = order.decode() if isinstance(order, bytes) else str(order)
        off = int(cols["offset"][i])
        bps = int(cols["bytes_per_sample"][i])
        count = int(cols["count"][i])
        bb = int(cols["block_bytes"][i])
        bs = int(cols["block_skip"][i])
        print(f"  {path} offset={off} bps={bps} count={count} order={order} block_bytes={bb} block_skip={bs}")

        d = f[path]
        assert d.size == count, f"{path}: {d.size} samples, table says {count}"
        assert d.dtype.itemsize == bps, f"{path}: itemsize {d.dtype.itemsize}, table says {bps}"
        arr = d[()].reshape(-1)
        end = {"little": "<", "big": ">"}[order]
        raw = np.frombuffer(arr.astype(arr.dtype.newbyteorder(end), copy=False).tobytes(), dtype=np.uint8)
        assert raw.size == count * bps

        if bb == 0 and bs == 0:
            buf[off:off + raw.size] = raw
            cover[off:off + raw.size] += 1
        else:
            assert bb > 0 and bs >= bb and raw.size % bb == 0
            turns = raw.size // bb
            for t in range(turns):
                o = off + t * bs
                buf[o:o + bb] = raw[t * bb:(t + 1) * bb]
                cover[o:o + bb] += 1

    # companions (none expected when the recording is one file)
    companions = [k for k in of.keys() if k not in ("residual", "residual_runs", "segments")]
    print("other members of original_file:", companions)

zero = int((cover == 0).sum())
multi = int((cover > 1).sum())
print(f"bytes never written: {zero}; bytes written more than once: {multi}")

out = os.path.join(outdir, name)
data = buf.tobytes()
with open(out, "wb") as g:
    g.write(data)
got = hashlib.sha256(data).hexdigest()
print("wrote", out)
print("size", len(data), "expected", size)
print("sha256", got)
print("expect", want)
print("MATCH" if got == want and len(data) == size and zero == 0 and multi == 0 else "MISMATCH")
