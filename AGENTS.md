# AGENTS.md

For an AI agent working in this repository. Humans want `README.md`.

## What this is

A converter from patch-clamp recordings (PatchMaster `.dat`, later Axon `.abf`) to NWB whose one promise is the round
trip: NWB converted back gives the original file byte for byte, with no byte exempt (Tony DeFazio, 2026-12-17:
"Lossless means convert to nwb convert back to a new file that is byte identical to the original"; "no exceptions"
and "every file of a PatchMaster recording reproduced" confirmed the same day). It is a tool for the community,
separate from cerebro and callable from it, with a Python wrapper to come.

## Rules

- **The round trip is the test.** `convert` rebuilds and compares before it reports. Never weaken that, and never
  special-case a byte range.
- **Never say "lossless" for a format or a kind of file without a round trip run on a real file of that kind.** The
  README's table says what was run and on what. Keep it true, failures included.
- **Samples are never read as numbers on the way through** (a NaN must keep its bits). They move as bytes.
- **Nothing is guessed.** What the file does not hold (a time zone, a subject) is asked for or left out and said to
  be left out.
- **Out of scope** (Tony, 2026-12-17): gathering information a recording does not hold, for reproducing an analysis.
- **Recordings are never committed.** `fixtures/` holds only simulated files, made by code.
- **Every tool states its version** (`--version`, and in what it prints and writes).
- **`src/` uses only erasable TypeScript** and imports with `.ts` extensions: plain `node` runs it.
- The Python environment for NWB on Tony's computers is `~/.venvs/nwb`; do not make another.

## Commands

- `npm test`, `npx tsc --noEmit`.
- `node src/cli.ts verify FILE.dat...`: round trip each file, keep nothing.
- `~/.venvs/nwb/bin/python tools/restore_check.py FILE.nwb [ORIGINAL]`: the independent check.
- `~/.venvs/nwb/bin/pynwb-validate FILE.nwb`, `~/.venvs/nwb/bin/nwbinspector FILE.nwb`.
