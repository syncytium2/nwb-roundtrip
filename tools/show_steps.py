"""The steps an NWB file carries for rebuilding its original, printed without the script that follows them.

    python tools/show_steps.py FILE.nwb

Needs h5py. To rebuild from the words alone, read these and write your own; the script is in the same dataset.
"""
import sys

import h5py

if len(sys.argv) != 2 or sys.argv[1] in ("-h", "--help"):
    print(__doc__)
    sys.exit(1)
with h5py.File(sys.argv[1], "r") as f:
    text = f["/general/original_file/how_to_rebuild"][()].decode()
print(text.split("# ---- rebuild.py ----")[0].rstrip())
