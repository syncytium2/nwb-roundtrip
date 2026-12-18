# AGENTS.md

For an AI agent working in this repository. Humans want `README.md`.

## What this is

A converter from patch-clamp recordings (PatchMaster `.dat`, Axon `.abf`) to NWB whose one promise is the round
trip: NWB converted back gives the original file byte for byte, with no byte exempt (Tony DeFazio, 2026-12-17:
"Lossless means convert to nwb convert back to a new file that is byte identical to the original"; "no exceptions"
and "every file of a PatchMaster recording reproduced" confirmed the same day). It is a tool for the community,
separate from cerebro and callable from it. The Python wrapper is `python/nwb_roundtrip`: it runs the command and
converts nothing itself; keep it that way, so there is one converter.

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

## Decisions

Recorded in `docs/adr/` (index in `docs/adr/README.md`), with armory's ADR kit, vendored at `tools/adr/adr.py`. Write
one with `python3 tools/adr/adr.py new "The decision as a sentence"`; run `python3 tools/adr/adr.py check` before a
commit. An accepted record is not edited afterward, only amended. Cite one by a link or its filename.

## The extension

`spec/ndx-roundtrip.*.yaml` (JSON, which is YAML) is the one definition: the converter stores it in every file, and
`test/extension.test.ts` fails if the converter writes a field it does not define. Change a field there first, and
raise the namespace's version. `schema/core-cache.json` is NWB's own schema as pynwb caches it
(`~/.venvs/nwb/bin/python -I tools/dump_core_specs.py schema/core-cache.json` remakes it; the NWB version written is the one in it).

## The demonstration

Tony, 2026-12-17: the first version must demonstrate that it is lossless. `docs/demonstration.md` is that record, made by
`node src/cli.ts verify fixtures/simulated-lp.dat PYABF/data/abfs/*.abf --report docs/demonstration.md`. Remake it when the
version changes. Only public and simulated files go in it; never a recording of the lab's.

## To do, in order

- PatchMaster recordings left as separate files by a crash: bring in cerebro's repair tool (`scripts/heka-recover.ts`,
  `docs/heka-recover.md`, ADR 44e8 there) so they can be repaired and converted (Tony, 2026-12-17: after ABF).
- ABF: ramps and trains as command waveforms, once a file's command is known from Clampex itself (the decision and
  its reasons: `docs/adr/2026-12-17-9a90-a-command-waveform-is-written-only-where-the-abf-epoch-table.md`); pairing a
  command with its response from the word of the person converting; a real file from the lab.
- PatchMaster: the stimulus tree as NWB stimulus series.

## Commands

- `npm test`, `npx tsc --noEmit`.
- `cd python && python3 -m unittest test_wrapper`: the Python wrapper on the fixture. Run it after changing what the
  command prints or takes: the wrapper reads the SHA-256 and the restored path from the command's lines.
- `node src/cli.ts verify FILE...`: round trip each file (`.dat`, `.abf`), keep nothing. `describe FILE...`: what convert would write.
- `PYTHONPATH=PYABF/src ~/.venvs/nwb/bin/python tools/abf_check.py FILE.abf...`: ABF files converted, rebuilt with h5py and
  compared sample for sample with pyABF. The sample files are the pyABF project's (`data/abfs/`, 83 files; on the Mac Mini
  a sparse clone is at `~/data/abf-samples/pyABF`). Run it after any change to `src/abf.ts` or `src/abfPlan.ts`.
- `~/.venvs/nwb/bin/python tools/restore_check.py FILE.nwb [ORIGINAL]`: the independent check.
- `~/.venvs/nwb/bin/pynwb-validate FILE.nwb`, `~/.venvs/nwb/bin/nwbinspector FILE.nwb`.
