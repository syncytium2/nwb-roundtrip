"""ABF files through nwb-roundtrip, checked against two other readers, pyABF and Neo.

  python tools/abf_check.py FILE.abf...

For each file: convert it with `node src/cli.ts convert` into a temporary folder, then
  1. rebuild the original from the NWB file with h5py (tools/restore_check.py, no code shared with the converter)
     and compare it with the ABF file byte for byte;
  2. read every series with h5py, apply conversion and offset, and compare with what pyABF reads from the ABF file:
     every sample of every channel, the channel's unit, the sampling rate and the count of samples;
     The samples, units, rate and sweep count are compared with Neo's reading too. The converter's field offsets and its
     rules for steps were taken from pyABF, so agreeing with pyABF shows that they were taken correctly and no more;
     Neo's reader is other people's code, with its own reading of Axon's header. When each sweep began is compared with
     Neo's too, for the files that say it (a synch array);
  3. compare every command series (made from the epoch table) with pyABF's sweepC for the same output and sweep, and
     the tags (time and comment) with pyABF's. For ABF 1 only the epochs are compared, not the stretches before and
     after them: pyABF takes an ABF 1 file's holding level from its first epoch's level, which is not the holding level.
     Two known differences from pyABF in the tags are allowed for, and said here: pyABF drops a character that is not
     ASCII from a comment (this tool keeps it), and for an ABF 1 file pyABF times a tag in sample intervals divided by
     the channel count, where Axon's header gives tag times in synch time units (fSynchTimeUnit) when that is not 0,
     as it does the sweeps' starts. The check applies Axon's unit to pyABF's count.
     For ABF 2 the commands are compared with Neo's too (read_raw_protocol, its own code from the epoch table). Neo does
     not read the setting that leaves an output at its last level between sweeps; for an output so set, the samples before and
     after the epochs may differ from Neo's, and how many series do is said. Neo offers no commands for ABF 1. Neo's times for tags are not used: they lie past the
     end of the recording in at least one file.
Needs neo, and pyabf importable (PYTHONPATH to a pyABF checkout's src/ will do). Nothing is kept.
"""
import json, os, re, subprocess, sys, tempfile
import h5py
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from restore_check import rebuild  # noqa: E402

VERSION = "0.4.0"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREFIX = {"": 1, "p": 1e-12, "n": 1e-9, "u": 1e-6, "m": 1e-3, "k": 1e3, "M": 1e6}


def si_factor(unit):
    m = re.fullmatch(r"([pnumkM]?)([AV])", unit)
    return PREFIX[m.group(1)] if m else 1.0


def neo_problems(path, by_channel):
    """The same series against Neo: every sample of every sweep, the unit, the rate and the number of sweeps."""
    from neo.rawio import AxonRawIO
    n = AxonRawIO(filename=path)
    n.parse_header()
    problems, worst = [], 0.0
    if len(n.header["signal_channels"]) != len(by_channel):
        return [f"{len(by_channel)} channels, Neo reads {len(n.header['signal_channels'])}"], worst
    for stream in range(n.signal_streams_count()):
        sid = n.header["signal_streams"][stream]["id"]
        inside = [i for i, c in enumerate(n.header["signal_channels"]) if c["stream_id"] == sid]
        for k, ch in enumerate(inside):
            groups = by_channel[ch]
            unit = str(n.header["signal_channels"][ch]["units"]).replace("µ", "u").strip()
            stored = json.loads(groups[0].attrs["comments"])["unitAsStored"]
            if stored.replace(" ", "") != unit.replace(" ", ""):  # Neo drops the space of "deg C"
                problems.append(f"channel {ch}: unit {stored!r}, Neo {unit!r}")
            rate = float(groups[0]["starting_time"].attrs["rate"])
            if abs(n.get_signal_sampling_rate(stream) / rate - 1) > 1e-5:
                problems.append(f"channel {ch}: rate {rate}, Neo {n.get_signal_sampling_rate(stream)}")
            parts = [[g] for g in groups]
            if n.segment_count(0) == 1 and len(groups) > 1:
                # a file with no synch array: Neo reads its sweeps as one, so they are compared end to end
                neo_problems.joined.add(path)
                parts = [groups]
            elif n.segment_count(0) != len(groups):
                problems.append(f"channel {ch}: {len(groups)} sweeps, Neo reads {n.segment_count(0)}")
                continue
            for s, part in enumerate(parts):
                if k == 0 and len(parts) == len(groups) and json.loads(part[0].attrs["comments"])["sweepsFrom"] == "synch array":
                    first, start = (float(g["starting_time"][()]) for g in (groups[0], part[0]))
                    theirs_start = n.segment_t_start(0, s) - n.segment_t_start(0, 0)
                    neo_problems.starts += 1
                    if abs(start - first - theirs_start) > 1e-4:
                        problems.append(f"sweep {s + 1}: began {start - first} s after the first, Neo reads {theirs_start}")
                raw = n.get_analogsignal_chunk(block_index=0, seg_index=s, stream_index=stream, channel_indexes=[k])
                theirs = n.rescale_signal_raw_to_float(raw, dtype="float64", stream_index=stream, channel_indexes=[k])[:, 0] * si_factor(unit)
                mine = np.concatenate([g["data"][()].astype(np.float64) * g["data"].attrs["conversion"] + g["data"].attrs["offset"] for g in part])
                if len(mine) != len(theirs):
                    problems.append(f"channel {ch} sweep {s + 1}: {len(mine)} samples, Neo reads {len(theirs)}")
                    break
                if len(mine):
                    d = float(np.max(np.abs(mine - theirs))) / (float(np.max(np.abs(theirs))) or 1.0)
                    worst = max(worst, d)
                    if not d <= 2e-6:
                        problems.append(f"channel {ch} sweep {s + 1}: samples differ from Neo's by up to {d:.3g} of full scale")
                        break
    return problems, worst


def neo_commands(path, made):
    """The command series against Neo's, for ABF 2: how many agree at every sample, and what differs."""
    from neo.rawio import AxonRawIO
    n = AxonRawIO(filename=path)
    n.parse_header()
    try:
        segments, names, units = n.read_raw_protocol()
    except Exception as e:  # ABF 1, or no protocol that Neo reads
        return 0, 0, [] if int(n._axon_info["fFileVersionNumber"]) < 2 else [f"Neo reads no protocol: {type(e).__name__}"]
    if not len(segments):
        return 0, 0, []
    agree, held, problems = 0, 0, []
    for dac, groups in sorted(made.items()):
        about = json.loads(groups[0].attrs["comments"])
        at = next((i for i, d in enumerate(n._axon_info["listDACInfo"]) if d["nDACNum"] == dac), None)
        if at is None:
            problems.append(f"DAC {dac}: Neo has no such output")
            continue
        for k, g in enumerate(groups):
            mine = g["data"][()] * g["data"].attrs["conversion"] / si_factor(about["unitAsStored"])
            theirs = np.asarray(segments[k][at], dtype=np.float64)
            if len(mine) != len(theirs):
                problems.append(f"DAC {dac} sweep {k + 1}: {len(mine)} command samples, Neo {len(theirs)}")
                break
            off = np.flatnonzero(np.abs(mine - theirs) > 1e-6 * max(1.0, np.abs(mine).max()))
            first = len(mine) // 64
            end = first + sum(e["firstDuration_samples"] + e["durationIncrement_samples"] * k for e in about["epochs"])
            inside = off[(off >= first) & (off < end)]
            if len(inside):
                problems.append(f"DAC {dac} sweep {k + 1}: differs from Neo's inside the epochs, from sample {inside[0]}")
                break
            if len(off) and ("stays" not in str(about.get("betweenSweeps")) or np.ptp(mine[:first]) > 0 or np.ptp(mine[end:]) > 0):
                problems.append(f"DAC {dac} sweep {k + 1}: differs from Neo's outside the epochs, and the output is not said to stay at its last level")
                break
            agree += not len(off)
            held += bool(len(off))
    return agree, held, problems


neo_commands.agree = neo_commands.held = 0
neo_problems.joined = set()
neo_problems.starts = 0


def check(path, tmp):
    import pyabf
    out = os.path.join(tmp, "check.nwb")
    if os.path.exists(out):
        os.remove(out)
    r = subprocess.run(["node", os.path.join(ROOT, "src", "cli.ts"), "convert", path, "-o", out, "--utc-offset", "+00:00", "--start", "2000-01-01T00:00:00", "--unpaired"],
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
            if not re.search(r"_ch(\d+)", name):
                continue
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
        check.neo, check.neo_worst = neo_problems(path, by_channel)
        sweeps = max(len(g) for g in by_channel.values())
        if sweeps != abf.sweepCount:
            problems.append(f"{sweeps} sweeps, pyABF reads {abf.sweepCount}")
        # the commands
        made = {}
        for name in sorted(f["stimulus/presentation"]):
            made.setdefault(int(re.search(r"_dac(\d+)", name).group(1)), []).append(f["stimulus/presentation"][name])
        check.commands = 0
        agree, held, differ = neo_commands(path, made)
        neo_commands.agree += agree
        neo_commands.held += held
        check.neo = [*check.neo, *differ]
        for dac, groups in sorted(made.items()):
            if len(groups) != abf.sweepCount:
                problems.append(f"DAC {dac}: {len(groups)} command series, pyABF reads {abf.sweepCount} sweeps")
                continue
            if dac >= abf.channelCount:
                continue  # pyABF gives a command only for an output whose number is also a channel's position
            unit = json.loads(groups[0].attrs["comments"])["unitAsStored"]
            first = abf.sweepPointCount // 64
            table = json.loads(groups[0].attrs["comments"])["epochs"]
            for k, g in enumerate(groups):
                abf.setSweep(k, channel=dac)
                theirs = np.asarray(abf.sweepC, dtype=np.float64)
                mine = g["data"][()] * g["data"].attrs["conversion"] / si_factor(unit)
                if len(mine) != len(theirs):
                    problems.append(f"DAC {dac} sweep {k + 1}: {len(mine)} command samples, pyABF {len(theirs)}")
                    break
                a, b = 0, len(mine)
                if abf.abfVersion["major"] == 1:
                    a = first
                    b = min(b, first + sum(e["firstDuration_samples"] + e["durationIncrement_samples"] * k for e in table))
                d = float(np.max(np.abs(mine[a:b] - theirs[a:b]))) if b > a else 0.0
                if not d <= 1e-9 * max(1.0, float(np.max(np.abs(theirs[a:b]))) if b > a else 1.0):
                    problems.append(f"DAC {dac} sweep {k + 1}: command differs from pyABF's sweepC by up to {d:.3g} {unit}")
                    break
                check.commands += 1
        # the tags
        tags = f["acquisition"].get("tags")
        mine_tags = [] if tags is None else list(zip(tags["timestamps"][()].tolist(), [t.decode() if isinstance(t, bytes) else t for t in tags["data"][()]]))
        theirs_tags = list(zip(abf.tagTimesSec, [c.replace("µ", "u").strip() for c in abf.tagComments]))
        if abf.abfVersion["major"] == 1:
            import struct
            head = open(path, "rb").read(134)
            nch, interval, synch = struct.unpack_from("<h", head, 120)[0], struct.unpack_from("<f", head, 122)[0], struct.unpack_from("<f", head, 130)[0]
            if synch > 0:
                theirs_tags = [(t * synch / (interval / nch), c) for t, c in theirs_tags]
        ascii_only = lambda c: "".join(ch for ch in c if ord(ch) < 128).strip()
        check.tags = len(mine_tags)
        if len(mine_tags) != len(theirs_tags):
            problems.append(f"{len(mine_tags)} tags, pyABF reads {len(theirs_tags)}")
        else:
            for (t1, c1), (t2, c2) in zip(mine_tags, theirs_tags):
                if abs(t1 - t2) > 1e-5 + 1e-6 * abs(t2) or ascii_only(c1) != ascii_only(c2):
                    problems.append(f"tag {c1!r} at {t1}, pyABF {c2!r} at {t2}")
                    break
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
    failed = neo_failed = 0
    with tempfile.TemporaryDirectory() as tmp:
        for path in files:
            check.neo, check.neo_worst = ["not compared"], 0.0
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
                print(f"ok    {path}: rebuilt byte for byte; samples agree with pyABF to {check.worst:.1e} of full scale; {check.commands} command series and {check.tags} tag(s) agree")
            if check.neo:
                neo_failed += 1
                print(f"  Neo differs  {path}")
                for p in check.neo[:4]:
                    print(f"        {p}")
    print(f"{len(files) - failed} of {len(files)} agree with pyABF and rebuild byte for byte; {len(files) - neo_failed} of {len(files)} agree with Neo, which reads the sweeps of {len(neo_problems.joined)} as one; {neo_problems.starts} sweep starts compared with Neo's; of the ABF 2 command series {neo_commands.agree} agree with Neo's at every sample and {neo_commands.held} but for the level held between sweeps")
    return 1 if failed or neo_failed else 0


if __name__ == "__main__":
    sys.exit(main())
