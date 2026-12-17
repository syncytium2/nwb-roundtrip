"""An independent check of an nwb-roundtrip file, in Python.

  python tools/restore_check.py FILE.nwb [ORIGINAL]

Shares no code with the converter: reads the NWB file with h5py, rebuilds the original from the byte map, and
compares its SHA-256 with the one recorded (and with ORIGINAL's own bytes, when given). Then opens the file with
pynwb, as any NWB user would, and prints what it finds. Exit status 0 only if every comparison holds.
"""
import hashlib, json, sys
import h5py
import numpy as np

VERSION = "0.0.2"


def put(out, s, raw):
    """Write a segment's sample bytes (raw, file order) into out (a numpy uint8 array) where the map says."""
    total = s["count"] * s["bytesPerSample"]
    assert len(raw) == total, f"{s['path']}: sample bytes do not match the map"
    if not total:
        return
    raw = np.frombuffer(raw, dtype=np.uint8)
    block, skip = s.get("blockBytes"), s.get("blockSkip")
    if not block:
        out[s["offset"]:s["offset"] + total] = raw
        return
    assert skip and skip >= block, f"{s['path']}: interleave {block}/{skip}"
    blocks = -(-total // block)
    assert s["offset"] + (blocks - 1) * skip + (total - (blocks - 1) * block) <= len(out), f"{s['path']}: past the end"
    whole = total // block
    for b in range(block):  # byte b of every whole block, in one strided assignment
        out[s["offset"] + b:s["offset"] + b + (whole - 1) * skip + 1:skip] = raw[b:whole * block:block]
    if total % block:
        at = s["offset"] + whole * skip
        out[at:at + total % block] = raw[whole * block:]


def rebuild(path):
    with h5py.File(path, "r") as f:
        m = f["scratch/nwb_roundtrip_map"][()]
        m = json.loads(m.decode() if isinstance(m, bytes) else m)
        out = np.zeros(m["original"]["size"], dtype=np.uint8)
        residual = np.frombuffer(f["scratch/nwb_roundtrip_residual"][()].tobytes(), dtype=np.uint8)
        at = 0
        for start, length in m["residual"]:
            out[start:start + length] = residual[at:at + length]
            at += length
        assert at == len(residual), "residual length does not match its ranges"
        for s in m["segments"]:
            d = f[s["path"]]
            order = "<" if s["littleEndian"] else ">"
            put(out, s, d[()].astype(d.dtype.newbyteorder(order), copy=False).tobytes())
    return m, out.tobytes()


def main():
    if len(sys.argv) < 2 or sys.argv[1] in ("-h", "--help"):
        print(__doc__)
        return 2
    if sys.argv[1] == "--version":
        print(f"restore_check {VERSION} (nwb-roundtrip)")
        return 0
    path = sys.argv[1]
    ok = True
    m, rebuilt = rebuild(path)
    got = hashlib.sha256(rebuilt).hexdigest()
    same = got == m["original"]["sha256"]
    ok &= same
    print(f"restore_check {VERSION}: {path}")
    print(f"  rebuilt {len(rebuilt)} bytes with h5py; SHA-256 {got}: {'as recorded for the original' if same else 'NOT the recorded ' + m['original']['sha256']}")
    if len(sys.argv) > 2:
        original = open(sys.argv[2], "rb").read()
        same = original == rebuilt
        ok &= same
        print(f"  against {sys.argv[2]}: {'byte for byte identical' if same else 'DIFFERENT'}")
    import warnings
    from pynwb import NWBHDF5IO
    with warnings.catch_warnings(record=True) as caught:
        warnings.simplefilter("always")
        with NWBHDF5IO(path, "r") as io:
            nwb = io.read()
            print(f"  pynwb opens it: session_start_time {nwb.session_start_time}, {len(nwb.acquisition)} series, {len(nwb.icephys_electrodes)} electrode(s)")
            for name in list(nwb.acquisition)[:3]:
                s = nwb.acquisition[name]
                print(f"    {name}: {type(s).__name__}, {s.data.shape[0]} samples of {s.data.dtype}, unit {s.unit}, conversion {s.conversion!r}, rate {s.rate!r} Hz, starts {s.starting_time!r} s")
            # the standard layer against the original's bytes: data * conversion from pynwb, and the raw samples
            first = nwb.acquisition[list(nwb.acquisition)[0]]
            print(f"    first series in SI units: min {float(np.min(first.data[:]) * first.conversion + first.offset):.6g}, max {float(np.max(first.data[:]) * first.conversion + first.offset):.6g} {first.unit}")
    for w in caught:
        print(f"  pynwb warning: {w.category.__name__}: {str(w.message)[:200]}")
    print("  all comparisons hold" if ok else "  FAILED")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
