"""ABF files that `nwb-roundtrip export` made, read with other people's readers and compared with the NWB file.

    PYTHONPATH=PYABF/src ~/.venvs/nwb/bin/python tools/export_check.py FILE.nwb ABF...

Each ABF is read with pyABF and with Neo. Every sample of every sweep and channel is compared with the NWB file as h5py
reads it, within the largest change the ABF's .json states; so are the rate, the units, the number of sweeps, when each
sweep began, and each command in the epoch table (pyABF's sweepC). The .json says which series is where and nothing else
is taken from it but the stated change and the person's choices.
"""
import datetime
import hashlib
import json
import re
import sys

import h5py
import numpy as np
import pyabf
from neo.rawio import AxonRawIO

TO = {"V": 1, "mV": 1e-3, "uV": 1e-6, "A": 1, "mA": 1e-3, "uA": 1e-6, "nA": 1e-9, "pA": 1e-12}


def first(x):
    x = np.asarray(x).ravel()[0]
    return x.decode() if isinstance(x, bytes) else x


def series(h, path, unit, choices):
    """A series in the ABF's unit, NaN left in, as the NWB file states it or as the person said it is stored."""
    d = h[path]["data"]
    conv, off = float(first(d.attrs.get("conversion", 1.0))), float(first(d.attrs.get("offset", 0.0)))
    x = d[:].astype(np.float64)
    units = choices.get("units")
    if isinstance(units, dict):
        for key, stored in units.items():
            role, stated, scale = re.fullmatch(r"(\S+) (\S+) x(\S+)", key).groups()
            here = "response" if path.startswith("/acquisition") else "stimulus"
            if role == here and stated == first(d.attrs["unit"]) and float(scale) == conv:
                return x * (TO[stored] / TO[unit])
    return (x * conv + off) / TO[unit]


def check(nwb, path):
    wrong = []
    say = wrong.append
    about = json.load(open(re.sub(r"abf$", "json", path)))
    if hashlib.sha256(open(nwb, "rb").read()).hexdigest() != about["nwb"]["sha256"]:
        say("made from another NWB file")
    a = pyabf.ABF(path)
    n = AxonRawIO(filename=path)
    n.parse_header()
    n_ch = n.header["signal_channels"]
    worst = 0.0
    with h5py.File(nwb, "r") as h:
        sweeps = len(about["channels"][0]["series"])
        rate = float(first(h[about["channels"][0]["series"][0]]["starting_time"].attrs["rate"]))
        if a.sweepCount != sweeps or n.segment_count(0) != sweeps:
            say(f"{sweeps} sweeps; pyABF reads {a.sweepCount}, Neo {n.segment_count(0)}")
        if a.channelCount != len(about["channels"]) or len(n_ch) != len(about["channels"]):
            say("channel count")
        if abs(a.dataRate - rate) > 0.5 or abs(n.get_signal_sampling_rate(0) / rate - 1) > 1e-6:
            say(f"rate {rate}; pyABF reads {a.dataRate}, Neo {n.get_signal_sampling_rate(0)}")
        if not a.creator.startswith("nwb-roundtrip") or "NOT an original" not in a.abfFileComment:
            say(f"it does not say what it is: creator {a.creator!r}, comment {a.abfFileComment!r}")
        starts = [first(h[p]["starting_time"][()]) for p in about["channels"][0]["series"]]
        real = about["sweepStarts"].startswith("as the NWB")
        iso = re.sub(r"(Z|[+-]\d\d:?\d\d)$", "", str(first(h["timestamps_reference_time" if "timestamps_reference_time" in h else "session_start_time"][()])))
        began = datetime.datetime.fromisoformat(iso) + datetime.timedelta(seconds=float(starts[0]) if real and " + " in about["startOfFile"] else 0)
        if abs((a.abfDateTime - began).total_seconds()) > 0.002 and " + " not in about["startOfFile"]:
            say(f"began {began}; pyABF reads {a.abfDateTime}")
        if " + " in about["startOfFile"]:
            began = datetime.datetime.fromisoformat(iso) + datetime.timedelta(seconds=float(starts[0]))
            if abs((a.abfDateTime - began).total_seconds()) > 0.002:
                say(f"began {began}; pyABF reads {a.abfDateTime}")
        for c, ch in enumerate(about["channels"]):
            if a.adcUnits[c] != ch["unit"] or n_ch[c]["units"] != ch["unit"] or a.adcNames[c] != ch["name"]:
                say(f"channel {c}: {a.adcNames[c]} in {a.adcUnits[c]} (Neo {n_ch[c]['units']}), not {ch['name']} in {ch['unit']}")
            for s, p in enumerate(ch["series"]):
                want = series(h, p, ch["unit"], about["choices"])
                a.setSweep(s, channel=c)
                raw = n.get_analogsignal_chunk(block_index=0, seg_index=s, stream_index=0, channel_indexes=[c])
                neo = n.rescale_signal_raw_to_float(raw, dtype="float64", stream_index=0, channel_indexes=[c])[:, 0]
                # the sweep may be shorter only by NaN at its end (a command, by as much as its recording)
                got = len(a.sweepY)
                if len(neo) != got or got > len(want) or (c == 0 and np.isfinite(want[got:]).any()):
                    say(f"{p}: {len(want)} samples; pyABF reads {got}, Neo {len(neo)}")
                    continue
                want = want[:got]
                # pyABF hands back 32-bit floats: their own rounding is allowed for, and nothing more
                slack = 4 * np.finfo(np.float32).eps * max(np.abs(want).max(), 1e-30)
                for who, y in (("pyABF", a.sweepY), ("Neo", neo)):
                    e = np.abs(y - want).max()
                    worst = max(worst, e)
                    if not e <= ch["largestChange"] * 1.0001 + slack:
                        say(f"{p}: {who} is off by {e:.3g} {ch['unit']}; {ch['largestChange']:.3g} is stated")
                if real and c == 0:
                    t = n.segment_t_start(0, s)
                    if abs(t - (starts[s] - starts[0])) > 1e-3:
                        say(f"{p}: began at {starts[s] - starts[0]} s; Neo reads {t}")
        for d, cmd in enumerate(about["commandsInEpochTable"]):
            for s, p in enumerate(cmd["series"]):
                want = series(h, p, cmd["unit"], about["choices"])
                a.setSweep(s, channel=d)
                got = a.sweepC
                if a.dacUnits[d] != cmd["unit"] or np.abs(got - want[: len(got)]).max() > 1e-5 * max(np.abs(want[: len(got)]).max(), 1e-30):
                    say(f"{p}: pyABF's command differs by {np.abs(got - want[:len(got)]).max():.3g}")
    return about, worst, wrong


def main():
    nwb, abfs = sys.argv[1], sys.argv[2:]
    bad = sweeps = table = 0
    worst = {}
    for path in abfs:
        try:
            about, e, wrong = check(nwb, path)
            sweeps += len(about["channels"][0]["series"])
            table += len(about["commandsInEpochTable"]) > 0
        except Exception as x:  # a reader that cannot open the file is a failure of the file
            wrong = [f"{type(x).__name__}: {x}"]
        if wrong:
            bad += 1
            print(f"FAIL {path.split('/')[-1]}")
            for w in wrong[:5]:
                print(f"     {w}")
    print(f"{nwb.split('/')[-1]}: {len(abfs) - bad} of {len(abfs)} ABF files agree with it in pyABF {pyabf.__version__} and Neo; {sweeps} sweeps; {table} with the command in the epoch table")
    return bad


sys.exit(1 if main() else 0)
