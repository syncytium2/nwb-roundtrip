"""nwb-roundtrip from Python: PatchMaster .dat and Axon .abf to NWB and back, byte for byte.

A thin wrapper. It runs the nwb-roundtrip command (Node 24 or later) and hands back what the command said; it does
no conversion itself, so a file made through it is the same file the command makes. Needs only the standard library.

    import nwb_roundtrip as rt
    made = rt.convert("cell.dat", time_zone="America/New_York")   # writes cell.nwb, checked by rebuilding the original
    print(rt.scan("a.dat", "b.abf"))                         # what each file needs from you first, with the choices
    rt.restore(made.nwb, "copy.dat")                         # the original, byte for byte
    rt.verify("a.dat", "b.abf")                              # round trip each; nothing is kept

Where the command is: the environment variable NWB_ROUNDTRIP_CLI (a path to src/cli.ts or to an installed
nwb-roundtrip), else the src/cli.ts of the repository this file sits in, else `nwb-roundtrip` on the PATH.
"""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
from dataclasses import dataclass
from pathlib import Path

__all__ = ["RoundtripError", "Converted", "version", "convert", "scan", "restore", "verify", "describe"]

WRAPPER_VERSION = "0.3.0"


class RoundtripError(RuntimeError):
    """The command refused or failed; the message is what it said."""


@dataclass(frozen=True)
class Converted:
    nwb: Path
    """The NWB file written."""
    sha256: str
    """SHA-256 of the original, which the file rebuilt from the NWB file was checked to equal."""
    report: str
    """Everything the command printed."""


def _command() -> list[str]:
    given = os.environ.get("NWB_ROUNDTRIP_CLI")
    here = Path(__file__).resolve().parents[2] / "src" / "cli.ts"
    target = given or (str(here) if here.is_file() else None)
    if target is None:
        found = shutil.which("nwb-roundtrip")
        if found is None:
            raise RoundtripError("nwb-roundtrip was not found: set NWB_ROUNDTRIP_CLI to its src/cli.ts, or put nwb-roundtrip on the PATH")
        return [found]
    if target.endswith(".ts"):
        node = shutil.which("node")
        if node is None:
            raise RoundtripError("node was not found; nwb-roundtrip needs Node 24 or later")
        return [node, target]
    return [target]


def _run(*args: str, allow_failure: bool = False) -> subprocess.CompletedProcess:
    done = subprocess.run([*_command(), *args], capture_output=True, text=True)
    if done.returncode != 0 and not allow_failure:
        raise RoundtripError((done.stderr or done.stdout).strip() or f"nwb-roundtrip stopped with status {done.returncode}")
    return done


def version() -> str:
    """The command's version line and this wrapper's, e.g. "nwb-roundtrip 0.3.0 (Python wrapper 0.1.0)"."""
    return f"{_run('--version').stdout.strip()} (Python wrapper {WRAPPER_VERSION})"


def convert(
    file: str | os.PathLike,
    out: str | os.PathLike | None = None,
    *,
    utc_offset: str | None = None,
    time_zone: str | None = None,
    start: str | None = None,
    gzip: int = 4,
    subject_id: str | None = None,
    species: str | None = None,
    sex: str | None = None,
    age: str | None = None,
    cell_id: str | dict[str, str] | None = None,
    pairs: list[dict[str, str]] | None = None,
    unpaired: bool = False,
) -> Converted:
    """Convert one recording to NWB. The command rebuilds the original from the new file and compares before it
    reports success; if they differ it deletes the NWB file and this raises.

    One of utc_offset (e.g. "-05:00") and time_zone (e.g. "America/New_York": the offset is worked out for the
    recording's date) is required: no recording stores a time zone and none is guessed. start
    ("YYYY-MM-DDTHH:MM:SS") is only for a file that holds no date. The subject details and cell_id are written as
    given and left out when not given; cell_id is one ID for a file with one electrode, or {electrode name: ID}.
    An ABF file with something to pair needs pairs or unpaired=True: pairs is a list such as
    [{"response_channel_name": "IN 0", "stimulus_command": "Cmd 0"}] (or "stimulus_channel_name" for a recorded
    channel), the names NeuroConv uses; the file does not say the pairing and none is guessed.
    An existing output file is never replaced.
    """
    file = Path(file)
    to = Path(out) if out is not None else file.with_suffix(".nwb")
    if (utc_offset is None) == (time_zone is None):
        raise RoundtripError("give utc_offset (\"-05:00\") or time_zone (\"America/New_York\"), one of them: no recording stores a time zone and none is guessed")
    args = ["convert", str(file), "-o", str(to), "--gzip", str(gzip)]
    args += ["--utc-offset", utc_offset] if utc_offset is not None else ["--time-zone", time_zone]
    for flag, value in (("--start", start), ("--subject-id", subject_id), ("--species", species), ("--sex", sex), ("--age", age)):
        if value is not None:
            args += [flag, value]
    if isinstance(cell_id, dict):
        for electrode, cell in cell_id.items():
            args += ["--cell-id", f"{electrode}={cell}"]
    elif cell_id is not None:
        args += ["--cell-id", cell_id]
    if pairs is not None:
        args += ["--pairs", json.dumps(pairs)]
    if unpaired:
        args += ["--unpaired"]
    text = _run(*args).stdout
    found = re.search(r"identical, SHA-256 ([0-9a-f]{64})", text)
    if found is None or not to.is_file():
        raise RoundtripError(f"nwb-roundtrip did not report an identical round trip:\n{text}")
    return Converted(nwb=to, sha256=found.group(1), report=text)


def scan(*files: str | os.PathLike, utc_offset: str | None = None, time_zone: str | None = None, fixes_out: str | os.PathLike | None = None) -> str:
    """What each file needs from a person before it can be converted (a time zone always; a date, or a choice about a
    file that cannot be converted, for some), with the choices, and what this version leaves out of the NWB file.
    fixes_out writes the same as a JSON file to fill in and hand to the command's convert --fixes. Returns the text."""
    args = ["scan", *map(str, files)]
    for flag, value in (("--utc-offset", utc_offset), ("--time-zone", time_zone), ("-o", None if fixes_out is None else str(fixes_out))):
        if value is not None:
            args += [flag, value]
    done = _run(*args, allow_failure=True)
    if not done.stdout:
        raise RoundtripError(done.stderr.strip())
    return done.stdout


def restore(nwb: str | os.PathLike, out: str | os.PathLike | None = None) -> Path:
    """Rebuild the original recording from an NWB file made by nwb-roundtrip. Without out it is written under its
    original name in the current folder. An existing file is never replaced. Returns the path written."""
    args = ["restore", str(nwb)] + (["-o", str(out)] if out is not None else [])
    text = _run(*args).stdout
    found = re.search(r" -> (.+) \(\d+ bytes, SHA-256 [0-9a-f]{64}", text)
    if found is None:
        raise RoundtripError(f"nwb-roundtrip did not report a restored file:\n{text}")
    return Path(found.group(1))


def verify(*files: str | os.PathLike, report: str | os.PathLike | None = None) -> str:
    """Round trip each file through a temporary NWB file and compare; nothing is kept but the optional report
    (Markdown). Returns what the command printed; raises RoundtripError, with the same text, if any file is not
    identical."""
    args = ["verify", *map(str, files)] + (["--report", str(report)] if report is not None else [])
    done = _run(*args, allow_failure=True)
    if done.returncode != 0:
        raise RoundtripError((done.stdout + done.stderr).strip())
    return done.stdout


def describe(*files: str | os.PathLike) -> str:
    """What convert would write for each file: the series, their types and units, and what the file leaves unsaid."""
    done = _run("describe", *map(str, files), allow_failure=True)
    if done.returncode != 0 and not done.stdout:
        raise RoundtripError(done.stderr.strip())
    return done.stdout
