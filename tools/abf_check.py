"""ABF files through nwb-roundtrip, checked against pyABF, an independent reader.

  python tools/abf_check.py FILE.abf...

For each file: convert it with `node src/cli.ts convert` into a temporary folder, then
  1. rebuild the original from the NWB file with h5py (tools/restore_check.py, no code shared with the converter)
     and compare it with the ABF file byte for byte;
  2. read every series with h5py, apply conversion and offset, and compare with what pyABF reads from the ABF file:
     every sample of every channel, the channel's unit, the sampling rate and the count of samples.
Needs pyabf importable (PYTHONPATH to a pyABF checkout's src/ will do). Nothing is kept.
"""
import json, os, re, subprocess, sys, tempfile
import h5py
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from restore_check import rebuild  # noqa: E402

VERSION = "0.0.2"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREFIX = {"": 1, "p": 1e-12, "n": 1e-9, "u": 1e-6, "m": 1e-3, "k": 1e3, "M": 1e6}


def si_factor(unit):
    m = re.fullmatch(r"([pnumkM]?)([AV])", unit)
    return PREFIX[m.group(1)] if m else 1.0


def check(path, tmp):
    import pyabf
    out = os.path.join(tmp, "check.nwb")
    if os.path.exists(out):
        os.remove(out)
    r = subprocess.run(["node", os.path.join(ROOT, "src", "cli.ts"), "convert", path, "-o", out, "--utc-offset", "+00:00", "--start", "2000-01-01T00:00:00"],
                       capture_output=True, text=True)
    if r.returncode:
        return [f"convert failed: {r.stderr.strip()[:300]}"]
    problems = []
    m, rebuilt = rebuild(out)
    if rebuilt != open(path, "rb").read():
        problems.append("the file rebuilt with h5py is not the original")
    abf = pyabf.ABF(path)
    with h5py.File(out, "r") as f:
        by_channel = {}
        for name in sorted(f["acquisition"]):
            g = f["acquisition"][name]
            ch = int(re.search(r"_ch(\d+)", name).group(1))
            by_channel.setdefault(ch, []).append(g)
        if len(by_channel) != abf.channelCount:
            problems.append(f"{len(by_channel)} channels, pyABF reads {abf.channelCount}")
        worst = 0.0
        for ch, groups in sorted(by_channel.items()):
            if ch >= abf.channelCount:
                continue
            comments = json.loads(groups[0].attrs["comments"])
            unit = abf.adcUnits[ch].replace("µ", "u").strip()
            if comments["unitAsStored"] != unit and not (comments["unitAsStored"] == "" and unit == "?"):  # pyABF writes "?" for an empty unit
                problems.append(f"channel {ch}: unit {comments['unitAsStored']!r}, pyABF {unit!r}")
            rate = groups[0]["starting_time"].attrs["rate"]
            if abs(rate - abf.dataRate) > 1:  # pyABF rounds the rate down to an integer
                problems.append(f"channel {ch}: rate {rate}, pyABF {abf.dataRate}")
            mine = np.concatenate([g["data"][()].astype(np.float64) * g["data"].attrs["conversion"] + g["data"].attrs["offset"] for g in groups])
            theirs = np.asarray(abf.data[ch], dtype=np.float64) * si_factor(unit)
            if len(mine) != len(theirs):
                problems.append(f"channel {ch}: {len(mine)} samples in the series, pyABF reads {len(theirs)}")
                n = min(len(mine), len(theirs))
                mine, theirs = mine[:n], theirs[:n]
            if len(mine):
                scale = float(np.max(np.abs(theirs))) or 1.0
                d = float(np.max(np.abs(mine - theirs))) / scale
                worst = max(worst, d)
                if not d <= 2e-6:  # pyABF's samples are float32
                    problems.append(f"channel {ch}: samples differ from pyABF's by up to {d:.3g} of full scale")
        sweeps = max(len(g) for g in by_channel.values())
        if sweeps != abf.sweepCount:
            problems.append(f"{sweeps} sweeps, pyABF reads {abf.sweepCount}")
    check.worst = worst
    return problems


def main():
    files = [a for a in sys.argv[1:] if not a.startswith("-")]
    if "--version" in sys.argv:
        print(f"abf_check {VERSION} (nwb-roundtrip)")
        return 0
    if not files:
        print(__doc__)
        return 2
    import pyabf
    print(f"abf_check {VERSION} (nwb-roundtrip), against pyABF {pyabf.__version__}: {len(files)} file(s)")
    failed = 0
    with tempfile.TemporaryDirectory() as tmp:
        for path in files:
            try:
                problems = check(path, tmp)
            except Exception as e:  # a reader that cannot read the file is a result, not a crash
                problems = [f"{type(e).__name__}: {str(e)[:300]}"]
            if problems:
                failed += 1
                print(f"FAIL  {path}")
                for p in problems:
                    print(f"        {p}")
            else:
                print(f"ok    {path}: rebuilt byte for byte; samples agree with pyABF to {check.worst:.1e} of full scale")
    print(f"{len(files) - failed} of {len(files)} agree with pyABF and rebuild byte for byte")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
