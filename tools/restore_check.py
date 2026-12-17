"""An independent check of an nwb-roundtrip file, in Python.

  python tools/restore_check.py FILE.nwb [ORIGINAL]

Shares no code with the converter: reads the NWB file with h5py, rebuilds the original from the byte map, and
compares its SHA-256 with the one recorded (and with ORIGINAL's own bytes, when given). Then opens the file with
pynwb, as any NWB user would, and prints what it finds. Exit status 0 only if every comparison holds.
"""
import hashlib, json, sys
import h5py
import numpy as np

VERSION = "0.0.1"


def ranges_of(s):
    total = s["count"] * s["bytesPerSample"]
    if not s.get("blockBytes"):
        return [(s["offset"], total)] if total else []
    out, done, pos = [], 0, s["offset"]
    while done < total:
        take = min(s["blockBytes"], total - done)
        out.append((pos, take))
        done += take
        pos += s["blockSkip"]
    return out


def rebuild(path):
    with h5py.File(path, "r") as f:
        m = f["scratch/nwb_roundtrip_map"][()]
        m = json.loads(m.decode() if isinstance(m, bytes) else m)
        out = bytearray(m["original"]["size"])
        residual = f["scratch/nwb_roundtrip_residual"][()].tobytes()
        at = 0
        for start, length in m["residual"]:
            out[start:start + length] = residual[at:at + length]
            at += length
        assert at == len(residual), "residual length does not match its ranges"
        for s in m["segments"]:
            d = f[s["path"]]
            order = "<" if s["littleEndian"] else ">"
            raw = d[()].astype(d.dtype.newbyteorder(order), copy=False).tobytes()
            at = 0
            for start, length in ranges_of(s):
                out[start:start + length] = raw[at:at + length]
                at += length
            assert at == len(raw), f"{s['path']}: sample bytes do not match the map"
    return m, bytes(out)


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
            print(f"    first series in SI units: min {float(np.min(first.data[:]) * first.conversion):.6g}, max {float(np.max(first.data[:]) * first.conversion):.6g} {first.unit}")
    for w in caught:
        print(f"  pynwb warning: {w.category.__name__}: {str(w.message)[:200]}")
    print("  all comparisons hold" if ok else "  FAILED")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
