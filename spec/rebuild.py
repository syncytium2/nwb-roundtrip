"""Rebuild the original recording from an NWB file written by nwb-roundtrip.

    python rebuild.py FILE.nwb OUTPUT_FOLDER

Needs Python 3 with h5py and numpy, and nothing else: not nwb-roundtrip, not pynwb, and no knowledge of the original
file's format. A copy of this script is stored in every such NWB file, in /general/original_file/how_to_rebuild.

Writes the original under its own name into OUTPUT_FOLDER (and, for a recording of several files, the others beside
it), and compares the SHA-256 of each with the one the NWB file records. Exit status 0 only if every one matches.
"""
import hashlib
import os
import sys

import h5py
import numpy as np


def text(x):
    return x.decode() if isinstance(x, bytes) else str(x)


def rebuild(f):
    """The original's bytes, from an open h5py.File."""
    o = f["general/original_file"]
    out = np.zeros(int(o.attrs["size"]), dtype=np.uint8)
    written = np.zeros(len(out), dtype=np.uint8)  # how many times each byte was written: must end as 1 everywhere

    # 1. Every byte that is not a sample. 'residual' holds the runs one after another; each row of 'residual_runs'
    #    is [byte offset in the original, length in bytes] of the next run.
    residual = o["residual"][()]
    at = 0
    for offset, length in o["residual_runs"][()]:
        offset, length = int(offset), int(length)
        out[offset:offset + length] = residual[at:at + length]
        written[offset:offset + length] += 1
        at += length
    assert at == len(residual), "the runs do not use all of 'residual'"

    # 2. The samples. One row of 'segments' for each dataset of samples.
    t = o["segments"]
    for i in range(len(t["data_path"])):
        d = f[text(t["data_path"][i])]
        offset = int(t["offset"][i])            # where this dataset's own first sample starts in the original
        width = int(t["bytes_per_sample"][i])   # always the dataset's item size
        count = int(t["count"][i])              # always the dataset's number of elements
        order = "<" if text(t["byte_order"][i]) == "little" else ">"
        block = int(t["block_bytes"][i])        # 0: the samples are one unbroken run in the original
        skip = int(t["block_skip"][i])
        assert d.dtype.itemsize == width and d.size == count, f"{d.name}: not what 'segments' says"
        # the elements in their stored numeric type (integer or float, as the dataset has them), in the original's
        # byte order, in the dataset's order (row-major if it has more than one dimension)
        raw = np.frombuffer(d[()].astype(d.dtype.newbyteorder(order)).tobytes(), dtype=np.uint8)
        if block == 0:
            out[offset:offset + len(raw)] = raw
            written[offset:offset + len(raw)] += 1
        else:
            # channels take turns: turn number k (from 0) of this dataset is its next 'block_bytes' bytes, written
            # at offset + k * block_skip. The last turn may be short.
            for k in range(-(-len(raw) // block)):
                piece = raw[k * block:(k + 1) * block]
                out[offset + k * skip:offset + k * skip + len(piece)] = piece
                written[offset + k * skip:offset + k * skip + len(piece)] += 1

    assert (written == 1).all(), "not every byte of the original was written exactly once"
    return text(o.attrs["file_name"]), text(o.attrs["sha256"]), out.tobytes()


def companions(f):
    """The other files of a recording that is more than one file: (name, recorded SHA-256, bytes) for each."""
    out = []
    for g in f["general/original_file"].values():
        if isinstance(g, h5py.Group) and text(g.attrs.get("neurodata_type", "")) == "CompanionFile":
            out.append((text(g.attrs["file_name"]), text(g.attrs["sha256"]), g["bytes"][()].tobytes()))
    return out


def main():
    if len(sys.argv) != 3:
        print(__doc__)
        return 2
    folder = sys.argv[2]
    os.makedirs(folder, exist_ok=True)
    ok = True
    with h5py.File(sys.argv[1], "r") as f:
        files = [rebuild(f)] + companions(f)
    for name, recorded, data in files:
        path = os.path.join(folder, os.path.basename(name))
        if os.path.exists(path):
            print(f"{path} exists: not replaced")
            ok = False
            continue
        with open(path, "wb") as out:
            out.write(data)
        same = hashlib.sha256(data).hexdigest() == recorded
        ok &= same
        print(f"{path}: {len(data)} bytes, SHA-256 {'as recorded for the original' if same else 'NOT the one recorded'}")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
