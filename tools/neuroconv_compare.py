"""What NeuroConv writes from the public ABF files, beside what the files hold.

    PYTHONPATH=PYABF/src ~/.venvs/nwb/bin/python tools/neuroconv_compare.py PYABF/data/abfs OUTDIR [--ours FOLDER] [--figure FILE.json]

Each recorded channel of each ABF file is converted with the interface NeuroConv recommends (AxonIntracellularInterface),
with the stimulus it can rebuild from the protocol (stimulus_command) where it takes one: the command output with the
channel's own position, as a person pairing them in order would. The clamp mode it asks for is given from the channel's
unit. Then, from the NWB files alone (h5py):

- the recorded samples, in SI units, against pyABF's, for channels in volts or amperes;
- the amplifier's gain and low-pass filter, where Clampex recorded them (the amplifier "telegraphed" them);
- the rebuilt stimulus against pyABF's, by the kinds of epoch its output uses.

pyABF is the reference for the stimulus, and it is another reading of the protocol, not a recording of what was sent.
NeuroConv takes the stimulus from Neo. The NWB files are left in OUTDIR.

--ours: the same outputs in this tool's NWB files, FOLDER/NAME.abf.nwb (made with `convert --unpaired`). Its rules for steps are
pyABF's, so that its steps agree shows only that they were applied correctly.
"""
import contextlib
import datetime
import io
import json
import re
import sys
import warnings
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor
from importlib.metadata import version
from pathlib import Path

warnings.filterwarnings("ignore")
import h5py
import numpy as np
import pyabf

KINDS = {1: "step", 2: "ramp", 3: "pulse train", 4: "triangle train", 5: "cosine train", 7: "biphasic train"}
SI = {"A": 1, "mA": 1e-3, "uA": 1e-6, "nA": 1e-9, "pA": 1e-12, "V": 1, "mV": 1e-3, "uV": 1e-6}


def convert(path, channel, name, command, mode, out):
    from neuroconv.datainterfaces import AxonIntracellularInterface

    i = AxonIntracellularInterface(file_path=path, response_channel_name=name, mode=mode, stimulus_command=command)
    m = i.get_metadata()
    start = m["NWBFile"].get("session_start_time") or datetime.datetime(2020, 1, 1)
    if isinstance(start, datetime.datetime) and start.tzinfo is None:
        m["NWBFile"]["session_start_time"] = start.replace(tzinfo=datetime.timezone.utc)
    i.run_conversion(nwbfile_path=out, metadata=m, overwrite=True)


def kind(abf, k):
    """What makes the command of output k, from the ABF's own tables."""
    dac, e = abf._dacSection, abf._epochPerDacSection
    if not dac.nWaveformEnable[k]:
        return "output off"
    if dac.nWaveformSource[k] != 1:
        return "a stimulus file"
    used = {KINDS.get(t, "?") for t, d, n, inc in zip(e.nEpochType, e.nDACNum, e.lEpochInitDuration, e.lEpochDurationInc) if d == k and (n or inc)}
    return "steps only" if used <= {"step"} else " and ".join(sorted(used - {"step"}))


def one(job):
    path, outdir = job
    from neuroconv.datainterfaces import AxonIntracellularInterface as Axon

    rows = []
    with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
        abf = pyabf.ABF(path)
        names, commands = Axon.get_channel_names(path), Axon.get_command_names(path)
        for k, name in enumerate(names):
            unit = abf.adcUnits[k].replace("µ", "u")
            row = {"file": Path(path).name, "channel": k, "unit": unit, "electrical": unit in SI, "converted": False, "stimulus": None, "why": []}
            rows.append(row)
            out = Path(outdir) / f"{Path(path).name}.{k}.nwb"
            mode = "voltage_clamp" if unit.endswith("A") else "current_clamp"
            for command in [*commands[k:k + 1], None]:
                try:
                    convert(path, k, name, command, mode, out)
                    row["converted"] = True
                    break
                except Exception as x:  # noqa: BLE001 - counted and printed
                    row["why"].append(f"{type(x).__name__}: {str(x)[:120]}")
            if not row["converted"]:
                continue
            with h5py.File(out) as h:
                g = next(iter(h["acquisition"].values()))
                d = g["data"]
                x = d[:] * float(d.attrs["conversion"]) + float(d.attrs.get("offset", 0))
                if row["electrical"]:
                    want = abf.data[k] * SI[unit]
                    row["samples"] = x.shape == want.shape and bool(np.allclose(x, want, rtol=1e-5, atol=1e-6 * max(1e-30, np.abs(want).max())))
                adc = getattr(abf, "_adcSection", None)
                row["telegraphed"] = bool(adc and adc.nTelegraphEnable[k])
                row["gain"] = "gain" in g and bool(np.isfinite(g["gain"][()]))
                row["filter"] = "lowpass_filter_bandwidth" in g or "filtering" in g.attrs
                made = list(h["stimulus/presentation"].values()) if "stimulus/presentation" in h else []
                if made:
                    y = made[0]["data"][:]
                    want = []
                    for s in abf.sweepList:
                        abf.setSweep(s, channel=k)
                        want.append(np.array(abf.sweepC, float))
                    want = np.concatenate(want)
                    largest = float(np.nanmax(np.abs(want - y))) if np.isfinite(want).any() else None
                    row["stimulus"] = {"kind": kind(abf, k), "unit": abf.dacUnits[k], "largest": largest, "agrees": largest is not None and largest < 0.01}
    return rows


def ours(folder, nwb, row):
    """Whether this tool drew the command of the same output, and whether every sweep of it agrees with pyABF's."""
    k, abf = row["channel"], pyabf.ABF(str(Path(folder) / row["file"]))
    with h5py.File(Path(nwb) / f"{row['file']}.nwb") as h:
        made = h["stimulus/presentation"] if "stimulus/presentation" in h else {}
        names = sorted(n for n in made if re.match(rf"sweep_\d+_dac{k}_", n))
        if not names:
            return None
        good = len(names) == abf.sweepCount
        for n, sweep in zip(names, abf.sweepList):
            abf.setSweep(sweep, channel=k)
            d = made[n]["data"]
            y = d[:] * float(d.attrs["conversion"]) / SI.get(abf.dacUnits[k], 1)
            good = good and y.shape == abf.sweepC.shape and bool(np.abs(y - abf.sweepC).max() < 0.01)
        return good


def figure(folder, outdir, to, name="model_vc_ramp.abf"):
    """One sweep of a public ramp in voltage clamp: the current recorded, the ramp by pyABF, the stimulus NeuroConv wrote."""
    abf = pyabf.ABF(str(Path(folder) / name))
    n, sweeps = abf.sweepPointCount, abf.sweepCount
    with h5py.File(Path(outdir) / f"{name}.0.nwb") as h:
        y = next(iter(h["stimulus/presentation"].values()))["data"][:n]
    bins = 120  # the mean of each of 120 stretches of the sweep, over all sweeps for the current
    cut = lambda v: [round(float(p.mean()), 3) for p in np.array_split(v, bins)]
    abf.setSweep(0)
    Path(to).write_text(json.dumps({
        "file": name, "sweeps": sweeps, "ms": 1000 * n / abf.dataRate,
        "current_pA": cut(abf.data[0].reshape(sweeps, n).mean(axis=0)), "ramp_mV": cut(abf.sweepC), "neuroconv_mV": cut(y),
    }) + "\n")


def main():
    args = sys.argv[1:]
    given = {}
    for name in ("--figure", "--ours"):
        if name in args:
            at = args.index(name)
            given[name] = args[at + 1]
            del args[at:at + 2]
    to, nwb = given.get("--figure"), given.get("--ours")
    if len(args) != 2:
        print(__doc__)
        return 1
    folder, outdir = args
    Path(outdir).mkdir(parents=True, exist_ok=True)
    files = sorted(str(p) for p in Path(folder).iterdir() if p.suffix.lower() == ".abf")
    with ProcessPoolExecutor(4) as pool:
        rows = [r for rs in pool.map(one, [(f, outdir) for f in files]) for r in rs]
    e = [r for r in rows if r["electrical"]]
    t = [r for r in rows if r.get("telegraphed")]
    print(f"NeuroConv {version('neuroconv')}, Neo {version('neo')}, pyABF {pyabf.__version__}; {datetime.date.today()}")
    print(f"files: {len(files)}; channels: {len(rows)}, converted {sum(r['converted'] for r in rows)}")
    print(f"channels in volts or amperes: {len(e)}; samples agree with pyABF's: {sum(bool(r.get('samples')) for r in e)}")
    print(f"channels whose amplifier settings Clampex recorded: {len(t)}, in {len({r['file'] for r in t})} files; gain written: {sum(r['gain'] for r in t)}; filter written: {sum(r['filter'] for r in t)}")
    by = defaultdict(list)
    for r in rows:
        if r["stimulus"]:
            by[r["stimulus"]["kind"]].append(r)
    print("stimulus rebuilt, by what makes the command: outputs, files, outputs that agree with pyABF's (within 0.01 of the unit)")
    for k, v in sorted(by.items(), key=lambda kv: -len(kv[1])):
        print(f"  {k}: {len(v)}, {len({r['file'] for r in v})}, {sum(r['stimulus']['agrees'] for r in v)}")
        if nwb:
            mine = [ours(folder, nwb, r) for r in v]
            print(f"      this tool: {sum(m is not None for m in mine)} drawn, {sum(bool(m) for m in mine)} agree; {sum(m is None for m in mine)} left out")
        for r in v:
            if not r["stimulus"]["agrees"]:
                s = r["stimulus"]
                print(f"      {r['file']} output {r['channel']}: " + (f"{s['largest']:.4g} {s['unit']} apart at most" if s["largest"] is not None else "pyABF has nothing to compare with"))
    none = Counter(r["why"][0] for r in rows if not r["stimulus"] and r["why"])
    for why, n in none.most_common(6):
        print(f"  no stimulus, {n} channel(s): {why}")
    if to:
        figure(folder, outdir, to)
    return 0


if __name__ == "__main__":
    sys.exit(main())
