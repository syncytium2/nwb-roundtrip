"""An independent check of an nwb-roundtrip file, in Python.

  python tools/restore_check.py FILE.nwb [ORIGINAL]

Shares no code with the converter: reads the NWB file with h5py, rebuilds the original from the byte map, and
compares its SHA-256 with the one recorded (and with ORIGINAL's own bytes, when given). Then opens the file with
pynwb, as any NWB user would, and prints what it finds. Exit status 0 only if every comparison holds.
"""
import hashlib, json, sys
import h5py
import numpy as np

VERSION = "0.1.0"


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


def read_map(f):
    """The original's name, size and SHA-256, the residual and its runs, and the segments: from /general/original_file
    (the ndx-roundtrip extension), or from /scratch as the first versions wrote them."""
    text = lambda x: x.decode() if isinstance(x, bytes) else str(x)
    if "general/original_file" in f:
        o = f["general/original_file"]
        t = o["segments"]
        col = lambda name: t[name][()]
        segments = [
            {"path": text(p), "offset": int(off), "bytesPerSample": int(bps), "count": int(n), "littleEndian": text(order) == "little",
             "blockBytes": int(bb), "blockSkip": int(bs)}
            for p, off, bps, n, order, bb, bs in zip(col("data_path"), col("offset"), col("bytes_per_sample"), col("count"), col("byte_order"), col("block_bytes"), col("block_skip"))
        ]
        m = {"original": {"name": text(o.attrs["file_name"]), "size": int(o.attrs["size"]), "sha256": text(o.attrs["sha256"])},
             "residual": [(int(a), int(b)) for a, b in o["residual_runs"][()]], "segments": segments}
        return m, o["residual"][()]
    m = f["scratch/nwb_roundtrip_map"][()]
    return json.loads(text(m)), f["scratch/nwb_roundtrip_residual"][()]


def rebuild(path):
    with h5py.File(path, "r") as f:
        m, residual = read_map(f)
        out = np.zeros(m["original"]["size"], dtype=np.uint8)
        residual = np.frombuffer(residual.tobytes(), dtype=np.uint8)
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
            extra = {k: getattr(first, k) for k in ("gain", "capacitance_fast", "capacitance_slow", "capacitance_fast_amplitude_1", "capacitance_fast_amplitude_2", "capacitance_fast_tau", "liquid_junction_potential", "pipette_offset", "holding_potential", "lowpass_filter_bandwidth", "whole_cell_capacitance_comp", "resistance_comp_correction", "bias_current", "capacitance_compensation") if getattr(first, k, None) is not None}
            if extra:
                print("    its amplifier settings, as pynwb reads them: " + ", ".join(f"{k} {float(v):.6g}" for k, v in extra.items()))
            if "original_file" in nwb.lab_meta_data:
                o = nwb.lab_meta_data["original_file"]
                print(f"    original_file ({type(o).__name__}): {o.file_name}, {o.size} bytes, {o.format}, by {o.converter}; segments table of {len(o.segments)} row(s)")
            print(f"    first series in SI units: min {float(np.min(first.data[:]) * first.conversion + first.offset):.6g}, max {float(np.max(first.data[:]) * first.conversion + first.offset):.6g} {first.unit}")
    for w in caught:
        print(f"  pynwb warning: {w.category.__name__}: {str(w.message)[:200]}")
    print("  all comparisons hold" if ok else "  FAILED")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
