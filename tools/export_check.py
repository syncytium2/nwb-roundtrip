"""ABF files that `nwb-roundtrip export` made, read with other people's readers and compared with the NWB file.

    PYTHONPATH=PYABF/src ~/.venvs/nwb/bin/python tools/export_check.py FILE.nwb ABF...

Give every ABF made from FILE.nwb. Each is read with pyABF and with Neo, and the NWB file with h5py.

  both readers   every sample of every sweep and channel, the rate, the units, the number of sweeps and of samples
  pyABF          each command in the epoch table (its sweepC), and the clock time the file begins
  Neo            when each sweep began, where the NWB file gives starts an ABF can hold. The others are counted, not checked

A sample may differ by the change the ABF's .json states. That statement comes from the exporter, so it is itself held to
a limit worked out here from the NWB file: half a step of the channel's range in 16 bits (for integers) and one part in
a million of its largest sample (what storing numbers as 32-bit floats, more than once, can do).

The .json says which series is where. So that it cannot hide one, pynwb lists every patch-clamp series of the NWB file here,
by what its type is made from (a lab's own type included), and each must be in an ABF, once, or among the series the .json says were left out; and each stimulus put with a
recording must have its sweep number and its electrode, where the NWB file states both; must be the stimulus that NWB's
IntracellularRecordingsTable puts with that recording, where the file has one; and must begin when the recording does,
where the starts of the file's recordings differ. Pairs that nothing in the file can judge are counted.

A plain TimeSeries that may be a recording is held to the same: listed here by its own rule (no unit said, or one of voltage or
current), and in an ABF or said to be left out. Its unit and rate are what a person said (saidByAPerson in the .json); that
they are right is the person's word, and is not checked.
"""
import collections
import datetime
import hashlib
import json
import re
import sys

import h5py
import numpy as np
import pyabf
import pynwb
from neo.rawio import AxonRawIO

TO = {"V": 1, "mV": 1e-3, "uV": 1e-6, "A": 1, "mA": 1e-3, "uA": 1e-6, "nA": 1e-9, "pA": 1e-12}
EPS = float(np.finfo(np.float32).eps)
STORED = 1e-6


def first(x):
    x = np.asarray(x).ravel()[0]
    return x.decode() if isinstance(x, bytes) else x


def series(h, path, unit, choices, said=None):
    """A series in the ABF's unit, NaN left in, as the NWB file states it or as the person said it is stored."""
    d = h[path]["data"]
    conv, off = float(first(d.attrs.get("conversion", 1.0))), float(first(d.attrs.get("offset", 0.0)))
    x = d[:].astype(np.float64)
    if said:
        return (x * conv + off) * (TO[said["answer"]["unit"]] / TO[unit])
    units = choices.get("units")
    if isinstance(units, dict):
        for key, stored in units.items():
            role, stated, scale = re.fullmatch(r"(\S+) (\S+) x(\S+)", key).groups()
            here = "response" if path.startswith("/acquisition") else "stimulus"
            if role == here and stated == first(d.attrs["unit"]) and float(scale) == conv:
                return x * (TO[stored] / TO[unit])
    return (x * conv + off) / TO[unit]


def patch_clamp(nwb):
    """The path of every patch-clamp recording and stimulus in the NWB file, as pynwb reads it."""
    with pynwb.NWBHDF5IO(nwb, "r", load_namespaces=True) as io:
        f = io.read()
        return {f"/{where}/{name}" for where, held in (("acquisition", f.acquisition), ("stimulus/presentation", f.stimulus))
                for name, x in held.items() if isinstance(x, pynwb.icephys.PatchClampSeries)}


def unlabeled(nwb):
    """The path of every plain TimeSeries in acquisition that may be a recording: a rate, one dimension, and such a unit."""
    out = set()
    with h5py.File(nwb, "r") as h:
        for name, x in h["acquisition"].items():
            if first(x.attrs.get("neurodata_type", "")) != "TimeSeries" or "starting_time" not in x or x["data"].ndim != 1 or not x["data"].size:
                continue
            unit = str(first(x["data"].attrs.get("unit", ""))).strip()
            if unit.lower() in ("", "unknown", "unspecified", "not specified", "n/a", "na", "none", "au", "a.u.", "a.u", "au.") or unit in TO or re.fullmatch("(milli|micro|nano|pico)?(volt|ampere|amp)s?", unit.lower()):
                out.add(f"/acquisition/{name}")
    return out


def table(h):
    """What NWB's IntracellularRecordingsTable says: for each recording, the stimuli put with it."""
    t = h.get("general/intracellular_ephys/intracellular_recordings")
    out = {}
    if t is None or "responses/response" not in t or "stimuli/stimulus" not in t:
        return out
    for r, s in zip(t["responses/response"][:], t["stimuli/stimulus"][:]):
        if r["count"] > 0 and s["count"] > 0 and r["timeseries"] and s["timeseries"]:
            out.setdefault(h[r["timeseries"]].name, set()).add(h[s["timeseries"]].name)
    return out


def began(x):
    return float(first(x["starting_time"][()])) if "starting_time" in x else float("nan")


def pair(h, response, stimulus, count):
    """Whether anything the NWB file says contradicts this pair; counts the pairs it can judge, and by what."""
    r, s = h[response], h[stimulus]
    count["pairs"] += 1
    judged = False
    stated = count["table"].get(response)
    if stated:
        if stimulus not in stated:
            return f"{stimulus} is put with {response}, with which the file's table of recordings puts {', '.join(sorted(stated))}"
        count["pairs by the table"] += 1
        judged = True
    a, b = began(r), began(s)
    if np.isfinite(a) and np.isfinite(b) and count["starts"][a] == 1:
        if a != b:
            return f"{stimulus} is put with {response}, and begins {b - a:.6g} s from it"
        judged = True
    for same in ("sweep", "electrode"):
        if same == "sweep":
            a, b = (x.attrs.get("sweep_number") for x in (r, s))
            a, b = (None if x is None else int(first(x)) for x in (a, b))
        else:
            a, b = (x["electrode"].name if "electrode" in x and "electrode" not in x.attrs else None for x in (r, s))
            a, b = (h[x].id.__hash__() if x else None for x in (a, b))
        if a is None or b is None:
            continue
        if a != b:
            return f"{stimulus} is put with {response}, whose {same} is another"
        judged |= same == "sweep"
    count["pairs not judged"] += not judged
    return None


def check(nwb, path, seen, left, count):
    wrong = []
    say = wrong.append
    about = json.load(open(re.sub(r"abf$", "json", path)))
    if hashlib.sha256(open(nwb, "rb").read()).hexdigest() != about["nwb"]["sha256"]:
        say("made from another NWB file")
    a = pyabf.ABF(path)
    n = AxonRawIO(filename=path)
    n.parse_header()
    n_ch = n.header["signal_channels"]
    said = about.get("saidByAPerson")
    floats = about["samples"].startswith("32-bit")
    left.update(re.match(r"(/\S+?)(?:: |$)", x).group(1) for x in about["seriesLeftOut"] if x.startswith("/"))
    with h5py.File(nwb, "r") as h:
        sweeps = len(about["channels"][0]["series"])
        count["sweeps"] += sweeps
        rate = float(first(h[about["channels"][0]["series"][0]]["starting_time"].attrs["rate"]))
        stated = rate
        if said:
            rate = said["answer"]["samplesPerSecond"]
            count["said by a person"] += sweeps
        if a.sweepCount != sweeps or n.segment_count(0) != sweeps:
            say(f"{sweeps} sweeps; pyABF reads {a.sweepCount}, Neo {n.segment_count(0)}")
        if a.channelCount != len(about["channels"]) or len(n_ch) != len(about["channels"]):
            say("channel count")
        if abs(a.dataRate - rate) > 0.5 or abs(n.get_signal_sampling_rate(0) / rate - 1) > 1e-6:
            say(f"rate {rate}; pyABF reads {a.dataRate}, Neo {n.get_signal_sampling_rate(0)}")
        if not a.creator.startswith("nwb-roundtrip") or "NOT an original" not in a.abfFileComment:
            say(f"it does not say what it is: creator {a.creator!r}, comment {a.abfFileComment!r}")
        starts = [float(first(h[p]["starting_time"][()])) for p in about["channels"][0]["series"]]
        real = about["sweepStarts"].startswith("as the NWB")
        long = a.sweepPointCount / rate
        if not real and rate == stated and sweeps > 1 and all(np.isfinite(starts)) and all(y - x >= long - 1e-3 for x, y in zip(starts, starts[1:])):
            say("the NWB file gives starts that fit, and the ABF was not given them")
        count["starts compared" if real else "starts not compared"] += sweeps
        iso = re.sub(r"(Z|[+-]\d\d:?\d\d)$", "", str(first(h["timestamps_reference_time" if "timestamps_reference_time" in h else "session_start_time"][()])))
        began = datetime.datetime.fromisoformat(iso) + datetime.timedelta(seconds=starts[0] if " + " in about["startOfFile"] else 0)
        if abs((a.abfDateTime - began).total_seconds()) > 0.002:
            say(f"began {began}; pyABF reads {a.abfDateTime}")
        for c, ch in enumerate(about["channels"]):
            if a.adcUnits[c] != ch["unit"] or n_ch[c]["units"] != ch["unit"] or a.adcNames[c] != ch["name"]:
                say(f"channel {c}: {a.adcNames[c]} in {a.adcUnits[c]} (Neo {n_ch[c]['units']}), not {ch['name']} in {ch['unit']}")
            low, high = np.inf, -np.inf
            for s, p in enumerate(ch["series"]):
                seen[p] = seen.get(p, 0) + 1
                if ch["name"].startswith("Cmd"):
                    bad = pair(h, about["channels"][int(ch["name"].split()[1])]["series"][s], p, count)
                    if bad:
                        say(bad)
                want = series(h, p, ch["unit"], about["choices"], said)
                a.setSweep(s, channel=c)
                raw = n.get_analogsignal_chunk(block_index=0, seg_index=s, stream_index=0, channel_indexes=[c])
                neo = n.rescale_signal_raw_to_float(raw, dtype="float64", stream_index=0, channel_indexes=[c])[:, 0]
                # the sweep may be shorter only by NaN at its end (a command, by as much as its recording)
                got = len(a.sweepY)
                if len(neo) != got or got > len(want) or (c == 0 and np.isfinite(want[got:]).any()):
                    say(f"{p}: {len(want)} samples; pyABF reads {got}, Neo {len(neo)}")
                    continue
                want = want[:got]
                low, high = min(low, want.min()), max(high, want.max())
                # pyABF hands back 32-bit floats: their own rounding is allowed for, and nothing more
                slack = 4 * EPS * max(np.abs(want).max(), 1e-30)
                for who, y in (("pyABF", a.sweepY), ("Neo", neo)):
                    e = np.abs(y - want).max()
                    if not e <= ch["largestChange"] * 1.0001 + slack:
                        say(f"{p}: {who} is off by {e:.3g} {ch['unit']}; {ch['largestChange']:.3g} is stated")
                if real and c == 0:
                    t = n.segment_t_start(0, s)
                    if abs(t - (starts[s] - starts[0])) > 1e-3:
                        say(f"{p}: began at {starts[s] - starts[0]} s; Neo reads {t}")
            stored = (STORED + 2 * EPS) * max(abs(low), abs(high), 1e-30)
            limit = stored + (0 if floats else (high - low) / 65534 / 2)
            if not ch["largestChange"] <= limit:
                say(f"channel {ch['name']}: a change of {ch['largestChange']:.3g} {ch['unit']} is stated, more than the {limit:.3g} that 16 bits or a 32-bit float could need")
            if ch["largestChange"] > stored:
                count["largest"][ch["unit"]] = max(count["largest"].get(ch["unit"], 0), ch["largestChange"])
        for d, cmd in enumerate(about["commandsInEpochTable"]):
            response = next(ch for ch in about["channels"] if ch["name"] == cmd["drives"])
            for s, p in enumerate(cmd["series"]):
                seen[p] = seen.get(p, 0) + 1
                count["commands in the table"] += 1
                bad = pair(h, response["series"][s], p, count)
                if bad:
                    say(bad)
                want = series(h, p, cmd["unit"], about["choices"])
                a.setSweep(s, channel=d)
                got = a.sweepC
                if a.dacUnits[d] != cmd["unit"] or np.abs(got - want[: len(got)]).max() > 1e-5 * max(np.abs(want[: len(got)]).max(), 1e-30):
                    say(f"{p}: pyABF's command differs by {np.abs(got - want[:len(got)]).max():.3g}")
    return wrong


def main():
    if len(sys.argv) < 3 or sys.argv[1] in ("-h", "--help"):
        print(__doc__)
        print("No ABF file was given: nothing was checked.")
        return 1
    nwb, abfs = sys.argv[1], sys.argv[2:]
    bad, seen, left = 0, {}, set()
    count = {"sweeps": 0, "starts compared": 0, "starts not compared": 0, "commands in the table": 0, "pairs": 0, "pairs by the table": 0, "pairs not judged": 0, "said by a person": 0, "largest": {}}
    with h5py.File(nwb, "r") as h:
        count["table"] = table(h)
        count["starts"] = collections.Counter(began(x) for k, x in h["acquisition"].items() if isinstance(x, h5py.Group))
    for path in abfs:
        try:
            wrong = check(nwb, path, seen, left, count)
        except Exception as x:  # a reader that cannot open the file is a failure of the file
            wrong = [f"{type(x).__name__}: {x}"]
        if wrong:
            bad += 1
            print(f"FAIL {path.split('/')[-1]}")
            for w in wrong[:5]:
                print(f"     {w}")
    maybe = unlabeled(nwb)
    there = patch_clamp(nwb) | maybe
    lost, twice = sorted(there - set(seen) - left), sorted(p for p, k in seen.items() if k > 1)
    for what, which in (("in no ABF given, and not said to be left out", lost), ("in more than one place", twice)):
        if which:
            bad += 1
            print(f"FAIL {len(which)} series {what}: {', '.join(which[:3])}{' ...' if len(which) > 3 else ''}")
    largest = " and ".join(f"{v:.2g} {u}" for u, v in count["largest"].items()) or "under one part in a million"
    print(f"{nwb.split('/')[-1]}: {'FAILED' if bad else 'agrees'}. {len(abfs)} ABF files, {count['sweeps']} sweeps, read with pyABF {pyabf.__version__} and Neo")
    print(f"  series: {len(there)} in the NWB file, {len(there & set(seen))} in the ABF files, {len(there & left)} left out and said to be")
    if maybe:
        print(f"  not labeled: {len(maybe)} of them; {count['said by a person']} exported in the unit and at the rate a person gave, which is not checked")
    print(f"  samples: both readers; largest change {largest}")
    print(f"  sweep starts: {count['starts compared']} compared (Neo), {count['starts not compared']} not, where the NWB file gives none that an ABF can hold")
    print(f"  commands: {count['commands in the table']} in the epoch table, compared with pyABF's")
    print(f"  pairs: {count['pairs']}, {count['pairs by the table']} held to the file's table of recordings; {count['pairs not judged']} that only their names support")
    return bad


sys.exit(1 if main() else 0)
