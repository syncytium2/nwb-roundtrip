"""PatchMaster samples in SI units, compared with the limits PatchMaster itself stored.

    ~/.venvs/nwb/bin/python tools/scale_check.py FILE.nwb ORIGINAL.dat [FILE.nwb ORIGINAL.dat ...]

PatchMaster stores the smallest and the largest value of each trace beside it, in the trace's unit (TrYmin and TrYmax
in HEKA's PulsedFile_v9.txt). Each NWB series' samples times its conversion must have those limits, to one part in a
thousand of the largest. Samples and conversion are read from the NWB file with h5py; the limits from the original's
pulsed tree, by the few lines below, written from HEKA's notes. Nothing of the converter is used.

The numbers compared with are PatchMaster's, so a wrong scale, unit prefix or sample format fails. It is not another
reader: that the two fields are where HEKA's notes put them is our reading, like the rest. Traces whose stored limits
are both 0 have nothing to compare with and are counted apart.
"""
import struct
import sys
from pathlib import Path

import h5py
import numpy as np

PART = 1e-3


def traces(b):
    """(offset of the first sample, TrYmin, TrYmax, TrZeroData) of every trace in a bundle's .pul tree."""
    e = "<" if b[52] else ">"
    items = [(struct.unpack_from(e + "ii", b, 64 + 16 * i), b[72 + 16 * i:80 + 16 * i].split(b"\0")[0]) for i in range(12)]
    at, _ = next(span for span, ext in items if ext == b".pul")
    e = "<" if b[at:at + 4] == b"eerT" else ">"
    levels = struct.unpack_from(e + "i", b, at + 4)[0]
    sizes = struct.unpack_from(f"{e}{levels}i", b, at + 8)
    out = []

    def walk(p, level):
        if level == 4:
            f = lambda o: struct.unpack_from(e + "d", b, p + o)[0]
            out.append((struct.unpack_from(e + "i", b, p + 40)[0], f(224), f(232), f(88)))
        p += sizes[level]
        n = struct.unpack_from(e + "i", b, p)[0]
        p += 4
        for _ in range(n):
            p = walk(p, level + 1)
        return p

    walk(at + 8 + 4 * levels, 0)
    return out


def check(nwb, original):
    limits = {t[0]: t[1:] for t in traces(Path(original).read_bytes())}
    agree, none, differ, offset = 0, 0, [], 0
    with h5py.File(nwb, "r") as h:
        table = h["general/original_file/segments"]
        paths = [p.decode() if isinstance(p, bytes) else p for p in table["data_path"][:]]
        for i, start in enumerate(table["offset"][:]):
            g = h[paths[i]]
            d = g if isinstance(g, h5py.Dataset) else g["data"]
            x = d[:].astype(np.float64) * float(d.attrs["conversion"])
            if int(start) not in limits:
                differ.append(f"{paths[i]}: no trace of the original starts at byte {int(start)}")
                continue
            lo, hi, zero = limits[int(start)]
            if not len(x) or (lo == 0 and hi == 0):
                none += 1
                continue
            room = PART * np.abs(x).max()
            if abs(x.min() - lo) <= room and abs(x.max() - hi) <= room:
                agree += 1
                offset += abs(zero) > 2 * room
            else:
                differ.append(f"{d.name}: {x.min():.4g} to {x.max():.4g}; PatchMaster stored {lo:.4g} to {hi:.4g}")
    return agree, none, differ, offset, len(limits)


def main():
    files = sys.argv[1:]
    if not files or len(files) % 2 or files[0] in ("-h", "--help"):
        print(__doc__)
        print("Nothing was checked.")
        return 1
    total = [0, 0, 0, 0]
    for nwb, original in zip(files[::2], files[1::2]):
        agree, none, differ, offset, n = check(nwb, original)
        print(f"{Path(original).name}: {agree} of {n} series have the limits PatchMaster stored; {none} have none stored; {len(differ)} differ")
        for line in differ[:2]:
            print(f"     {line}")
        for i, v in enumerate((agree, none, len(differ), offset)):
            total[i] += v
    print(f"in all: {total[0]} agree, {total[1]} have none stored, {total[2]} differ. In {total[3]} of those that agree, subtracting the stored zero offset would break it")
    return total[2]


if __name__ == "__main__":
    sys.exit(1 if main() else 0)
