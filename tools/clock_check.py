#!/usr/bin/env python3
"""Every PatchMaster sweep's start, from converted NWB files, against HEKA's recipe worked out here in Python.

    python tools/clock_check.py FILE.nwb...

The stored stamp is in each series' comments (sweepTime_stamp). HEKA's TimeFormat.txt, Windows: subtract 1580970496, add
2^32 when that is negative, add 9561652096: seconds since 1601. A series with no clock time of its own is not counted.
It shows that the recipe was applied, and not that the rig's clock was right. Needs h5py.
"""
import datetime
import json
import sys

import h5py

VERSION = "0.1.0"


def clock(stamp):
    t = stamp - 1580970496
    return (t + 2**32 if t < 0 else t) + 9561652096 - 11644473600


def main(files):
    count, wrong = 0, 0
    for f in files:
        with h5py.File(f, "r") as h:
            start = datetime.datetime.fromisoformat(h["session_start_time"][()].decode()).replace(tzinfo=datetime.timezone.utc).timestamp()
            for name, g in h["acquisition"].items():
                c = json.loads(g.attrs["comments"]) if "comments" in g.attrs else {}
                if "sweepTime_stamp" not in c or "startTimeFrom" in c:
                    continue
                count += 1
                if abs(start + g["starting_time"][()] - c["xStart_s"] - clock(c["sweepTime_stamp"])) > 0.01:
                    wrong += 1
                    print(f"{f}: {name} starts at another time than its stamp says")
    print(f"clock_check {VERSION}: {count} starts recomputed, {wrong} wrong")
    return 1 if wrong or not count else 0


if __name__ == "__main__":
    if len(sys.argv) < 2 or sys.argv[1] in ("-h", "--help", "--version"):
        print(VERSION if "--version" in sys.argv else __doc__)
        sys.exit(0 if len(sys.argv) > 1 else 2)
    sys.exit(main(sys.argv[1:]))
