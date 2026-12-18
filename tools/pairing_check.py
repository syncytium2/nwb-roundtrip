#!/usr/bin/env python3
"""Read the pairing of converted files with pynwb, sharing no code with the converter.

    ~/.venvs/nwb/bin/python tools/pairing_check.py FILE.nwb...

For each file: whether it has an IntracellularRecordingsTable, and for each pair of it (an electrode with the series
its rows name) the stimulus series, the response series, how many sweeps, and whether every row's two series have the
same number of samples, the same rate and the same start. A row that does not hold is listed. Exit 1 if any does not.
"""
import sys

VERSION = "0.1.0"


def check(path):
    from pynwb import NWBHDF5IO
    problems = []
    with NWBHDF5IO(path, "r", load_namespaces=True) as io:
        nwb = io.read()
        table = nwb.intracellular_recordings
        if table is None:
            print(f"{path}\n  no IntracellularRecordingsTable: no stimulus is paired with a response")
            return problems
        df = table.to_dataframe()
        pairs = {}
        for i in range(len(df)):
            row = df.iloc[i]
            el = row[("electrodes", "electrode")]
            s, r = row[("stimuli", "stimulus")], row[("responses", "response")]
            stem = lambda n: n.split("_", 2)[2] if n.startswith("sweep_") else n
            pairs.setdefault((el.name, stem(s.timeseries.name), stem(r.timeseries.name), type(s.timeseries).__name__, type(r.timeseries).__name__), []).append(i)
            if r.timeseries.electrode is not el:
                problems.append(f"row {i}: the response {r.timeseries.name} is not on electrode {el.name}")
            if (s.idx_start, r.idx_start) != (0, 0) or s.count != r.count or s.count != len(r.timeseries.data):
                problems.append(f"row {i}: {s.timeseries.name} has {s.count} samples from {s.idx_start}, {r.timeseries.name} {r.count} from {r.idx_start} of {len(r.timeseries.data)}")
            if s.timeseries.rate != r.timeseries.rate or s.timeseries.starting_time != r.timeseries.starting_time:
                problems.append(f"row {i}: {s.timeseries.name} and {r.timeseries.name} differ in rate or start")
        print(f"{path}\n  {len(df)} row(s)")
        for (el, s, r, st, rt), rows in pairs.items():
            print(f"  {el}: stimulus {s} ({st}) -> response {r} ({rt}), {len(rows)} sweep(s)")
    for p in problems:
        print(f"  DOES NOT HOLD: {p}")
    return problems


if __name__ == "__main__":
    if "--version" in sys.argv:
        print(f"pairing_check {VERSION}")
        sys.exit(0)
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    print(f"pairing_check {VERSION}")
    bad = sum(bool(check(p)) for p in sys.argv[1:])
    sys.exit(1 if bad else 0)
