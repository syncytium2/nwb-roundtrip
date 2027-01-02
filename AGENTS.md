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
- **A PatchMaster file's numbers are checked and never corrected** (`src/limits.ts`): `convert` warns when a trace does not have the
  smallest and largest values stored for it. Keep its rule the one in `tools/scale_check.py`.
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
raise the namespace's version. A file written under an earlier version must still rebuild:
`fixtures/simulated-lp.ext-0.1.0.nwb` (the simulated fixture converted by 0.2.1) and `fixtures/simulated-lp.ext-0.2.0.nwb` are the test's files for that; add one
when the layout of `/general/original_file` changes again. `schema/core-cache.json` is NWB's own schema as pynwb caches it
(`~/.venvs/nwb/bin/python -I tools/dump_core_specs.py schema/core-cache.json` remakes it; the NWB version written is the one in it).

## PatchMaster Next

PatchMaster Next 1.0.0 and 1.5.0 write PatchMaster's layout, were run and are read; 1.1 to 1.4 were not run (`docs/demonstration-public-patchmaster.md`). Next 1.6
and later writes another, which HEKA has not described and of which no public file was found (2026-12-18): `newerLayout`
in `src/heka.ts` refuses it by name. Do not read such a file from another reader's description alone: get a real file,
then make it round-trip.

## The page

`site/index.html` is the converter's public page, at https://nwb-roundtrip.tonydefazio.com, in the house style of Tony's other sites as
cerebro's pages have it (dark first, the shared top bar, the same colors and type; cerebro `src/app/styles.css` and
`SiteBar.tsx`). It states the version in two places, and a test fails when they are not the converter's. Change it with
`docs/validation.md` and the README when what is checked changes, and look at it in a browser, dark, light and at a
phone's width.

The page answers "why this instead of the NWB tools?" first, in plain words, and states what each rival does better. Its figure and its counts come from
`tools/neuroconv_compare.py` (`docs/neuroconv-comparison.md`): rerun it, and change the date on the page, when NeuroConv changes.

The page runs the converter itself (`docs/adr/2026-12-18-ded9-the-page-runs-the-converter-itself-on-the-visitor-s-computer.md`):
a recording, its NWB file and the file converted back, side by side, first the simulated fixture
(`site/demo/simulated-gnrh.dat`, a copy of `fixtures/simulated-gnrh.dat`: a current-clamp step family of a GnRH neuron, simulated by
gaba_excites's `scripts/recording.ts` and written as PatchMaster by `scripts/simulated-gnrh.ts`; the commit is in its `.truth.json`),
then a file the visitor chooses. The page draws the sweeps of the first channel over each other. `src/page.ts` is the worker, built into
`site/convert.js` by `npm run build:page`; commit the build with the change, or `test/page.test.ts` fails. Only
`src/platform.ts` and `src/platform.browser.ts` differ between Node and the page: keep everything else free of Node.

It is served by the estate's method (ADR 07c1), as cerebro's site is: a Cloudflare Worker that only serves the folder
`site/` (`wrangler.jsonc`), never GitHub Pages. `npm run deploy` (`-- --dry-run` stops before the upload) deploys the
commit `origin/main` points at: tests, gates, `node scripts/site-check.mjs OUTDIR [URL]` (the page in a headless browser:
dark, light, a phone's width, no console error, no request to another address), upload, both addresses compared with the
file byte for byte, `DEPLOYED.md` written and pushed. **Only on Tony's go-ahead, each deploy its own.** Never a bare
`wrangler deploy`. The page's Content Security Policy names its two scripts by SHA-256 (`src/pagePolicy.ts`): after
changing a script in the page, the test says what the policy must become. `site/` holds the page, its icon,
`_headers`, `convert.js` and `demo/simulated-gnrh.dat`, and nothing else; no real recording goes there.

## The demonstration

Tony, 2026-12-17: the first version must demonstrate that it is lossless. `docs/demonstration.md` is that record, made by
`node src/cli.ts verify fixtures/simulated-*.dat PYABF/data/abfs/*.abf --report docs/demonstration.md`. Remake it when the
version changes. Only public and simulated files go in it; never a recording of the lab's.

## To do, in order

- PatchMaster recordings left as separate files by a crash are converted as they are (`src/companions.ts`, `planDat` in
  `src/dat.ts`; point 4 of `docs/adr/2026-12-18-fe3f-the-questions-open-on-2026-12-18-are-settled-as-recommended.md`). Still to do for them: a second real
  recording (one has been run), one with several traces or interleaved samples, and saying in the NWB file what the
  `.pgf` says of the series that was lost. Never bring in a repair: it adds a start time and settings no file holds.
- ABF: ramps and trains as command waveforms, once a file's command is known from Clampex itself (the decision and
  its reasons: `docs/adr/2026-12-17-9a90-a-command-waveform-is-written-only-where-the-abf-epoch-table.md`); a paired file compared with one NeuroConv made from the same recording.
- PatchMaster: the stimulus tree as NWB stimulus series.

## Commands

- `npm test`, `npx tsc --noEmit`.
- `node src/cli.ts scan FILE... [-o FIXES.json]`: what each file needs from a person before it can be converted (its
  flags, with the options) and what this version leaves out. `convert` runs the same scan and converts nothing while
  a flag has no fix (`src/batch.ts`; the rule: `docs/adr/2026-12-18-595f-a-batch-is-scanned-first-and-nothing-is-converted-until-ever.md`).
  A new thing a file needs from a person is a new flag there, never a default.
- `~/.venvs/nwb/bin/python tools/pairing_check.py FILE.nwb...`: the pairing of converted files read back with pynwb
  (`src/pairing.ts`; the rule: `docs/adr/2026-12-18-5069-a-stimulus-is-paired-with-a-response-only-on-the-word-of-the.md`). Run it after changing how the table is written.
- `cd python && python3 -m unittest test_wrapper`: the Python wrapper on the fixture. Run it after changing what the
  command prints or takes: the wrapper reads the SHA-256 and the restored path from the command's lines.
- `node src/cli.ts verify FILE...`: round trip each file (`.dat`, `.abf`), keep nothing. `describe FILE...`: what convert would write.
- `PYTHONPATH=PYABF/src ~/.venvs/nwb/bin/python tools/abf_check.py FILE.abf...`: ABF files converted, rebuilt with h5py and
  compared sample for sample with pyABF. The sample files are the pyABF project's (`data/abfs/`, 83 files; on the Mac Mini
  a sparse clone is at `~/data/abf-samples/pyABF`). Run it after any change to `src/abf.ts` or `src/abfPlan.ts`.
- `~/.venvs/nwb/bin/python tools/recipe_check.py FILE.nwb ORIGINAL ...`: each file rebuilt by the script it carries
  (`/general/original_file/how_to_rebuild`, which is `spec/rebuild.py` and the steps in words), run alone in an empty
  folder. Change `spec/rebuild.py` and the words in `howToRebuild` (`src/nwb.ts`) whenever the layout changes.
- `~/.venvs/nwb/bin/python tools/scale_check.py FILE.nwb ORIGINAL.dat ...`: PatchMaster samples against the smallest and largest
  value PatchMaster stored for each trace. Run it on the public recordings (`docs/demonstration-zenodo-patchmaster.md`,
  `docs/demonstration-public-patchmaster.md`) after any change to how samples or their scale are written; the counts are in
  `docs/status.md`.
- `~/.venvs/nwb/bin/python tools/clock_check.py FILE.nwb...`: PatchMaster sweep starts worked out again from the stored stamps. Run it
  with `scale_check.py`, on the public recordings, `FMN_DemoData.dat` above all (its stamps lie on both sides of HEKA's 2^32 step).
- `~/.venvs/nwb/bin/python tools/restore_check.py FILE.nwb [ORIGINAL]`: the independent check. For a recording of
  several files ORIGINAL is the `.dat`; the parts are compared with the files beside it.
- A PatchMaster recording left as separate files: `convert`, `describe` and `verify` take its `.dat` and find the parts
  beside it; `restore FILE.nwb -o FOLDER` writes them all.
- `node src/cli.ts export FILE.nwb... --out-dir FOLDER`: ABF files from any NWB file (`src/exportAbf.ts`; the rule:
  `docs/adr/2026-12-19-6ba4-an-nwb-file-is-exported-to-abf-for-programs-that-read-abf-as.md`). Never call it lossless or a restore. After
  changing it: `PYTHONPATH=PYABF/src ~/.venvs/nwb/bin/python tools/export_check.py FILE.nwb ABF...` (wants `neo` in that
  environment), on files from several labs; the README names the dandisets.
- `node scripts/site-check.mjs OUTDIR RECORDING...`: public recordings converted in the page, in headless Chromium.
- `docs/status.md` is the full table of what is and is not done; the README has its short form. Change both.
- `~/.venvs/nwb/bin/pynwb-validate FILE.nwb`, `~/.venvs/nwb/bin/nwbinspector FILE.nwb`.
