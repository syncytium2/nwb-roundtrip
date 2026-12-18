"""Check that an NWB file can be rebuilt by the instructions it carries, and by nothing else.

  python tools/recipe_check.py FILE.nwb ORIGINAL [FILE.nwb ORIGINAL ...]

For each pair: reads /general/original_file/how_to_rebuild out of the NWB file, saves the script it holds to a new
empty folder, runs that script there with this Python (h5py and numpy), and compares every file it writes, byte for
byte, with ORIGINAL (and, for a recording of several files, with the files of the same names beside ORIGINAL).
Nothing of nwb-roundtrip is imported or run. Exit status 0 only if every file is identical.
"""
import os
import subprocess
import sys
import tempfile

import h5py

VERSION = "0.1.0"
MARK = "# ---- rebuild.py ----\n"


def check(nwb, original):
    with h5py.File(nwb, "r") as f:
        how = f["general/original_file/how_to_rebuild"][()]
    how = how.decode() if isinstance(how, bytes) else str(how)
    if MARK not in how:
        print(f"  {nwb}: how_to_rebuild holds no script")
        return False
    ok = True
    with tempfile.TemporaryDirectory() as work:
        script = os.path.join(work, "rebuild.py")
        with open(script, "w") as out:
            out.write(how.split(MARK, 1)[1])
        made = os.path.join(work, "out")
        run = subprocess.run([sys.executable, "-I", script, os.path.abspath(nwb), made], capture_output=True, text=True, cwd=work)
        if run.returncode != 0:
            print(f"  {nwb}: the script in the file failed ({run.returncode}): {(run.stderr or run.stdout).strip()[-400:]}")
            return False
        names = sorted(os.listdir(made))
        for name in names:
            beside = original if name == os.path.basename(original) else os.path.join(os.path.dirname(original), name)
            if not os.path.exists(beside):
                print(f"  {name}: written by the script, but there is no such file beside the original")
                ok = False
                continue
            same = open(os.path.join(made, name), "rb").read() == open(beside, "rb").read()
            ok &= same
            print(f"  {name}: {os.path.getsize(os.path.join(made, name))} bytes, {'identical to the original' if same else 'DIFFERS from the original'}")
        if os.path.basename(original) not in names:
            print(f"  {os.path.basename(original)}: not written by the script")
            ok = False
    return ok


def main():
    args = sys.argv[1:]
    if args == ["--version"]:
        print(f"recipe_check {VERSION} (nwb-roundtrip)")
        return 0
    if not args or len(args) % 2 or args[0] in ("-h", "--help"):
        print(__doc__)
        return 2
    print(f"recipe_check {VERSION}: each file rebuilt by the script it carries")
    good = 0
    for nwb, original in zip(args[0::2], args[1::2]):
        good += check(nwb, original)
    print(f"{good} of {len(args) // 2} rebuilt identical by their own instructions")
    return 0 if good == len(args) // 2 else 1


if __name__ == "__main__":
    sys.exit(main())
