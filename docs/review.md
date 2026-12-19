# For a reviewer from outside the project

Thank you for looking. This page says what is claimed, how to test each claim yourself, and where we think the work is
weakest. You do not need to read the code first, and you do not need to trust it. Review the commit you were sent, and
name it in what you write: `git rev-parse HEAD`.

## What is claimed

1. A PatchMaster (`.dat`) or Axon (`.abf`) recording converted to NWB and converted back is **byte for byte the original**.
   That is all "lossless" means here, with no byte excepted.
2. The NWB file alone is enough to do it: it carries the instructions, and nothing of ours is needed.
3. The NWB file is valid, ordinary NWB, and its samples in SI units are right.
4. `export` makes ABF files from anyone's NWB file so that programs that read ABF can open it. This one is **not**
   lossless, and is never to be called so.

## Test it

You need Node 24 or later, and about 300 MB for the public recordings. For the checks in Python: `h5py`, `numpy`,
`pynwb`, and for the last `neo` and pyABF.

```
git clone https://github.com/syncytium2/nwb-roundtrip && cd nwb-roundtrip && npm ci
npm test
git clone --depth 1 https://github.com/swharden/pyABF ../pyABF
node src/cli.ts verify fixtures/simulated-lp.dat ../pyABF/data/abfs/*.abf
```

`npm test` ends with `88 passed`. `verify` ends with `84 of 84 identical after the round trip`.

| To test | Do this | Expect |
|---|---|---|
| A recording of your own | `node src/cli.ts verify YOURS` | `identical after the round trip`. Nothing is kept or sent |
| The rebuild without our program | Convert a file (`convert YOURS --time-zone America/New_York --unpaired`), then rebuild it with your own code from `/general/notes` in the NWB file | The SHA-256 of your original |
| The rebuild with our Python, which shares no code with the converter | `python tools/restore_check.py FILE.nwb ORIGINAL` | every comparison holds |
| The samples as numbers | `PYTHONPATH=../pyABF/src python tools/abf_check.py ../pyABF/data/abfs/*.abf` | 83 of 83 agree with pyABF |
| Valid NWB | `pynwb-validate FILE.nwb` | no errors |
| The export ([the files we used](export-dandi-files.md)) | `node src/cli.ts export FROM_DANDI.nwb --out-dir OUT`, then `PYTHONPATH=../pyABF/src python tools/export_check.py FROM_DANDI.nwb OUT/*.abf` | every ABF agrees in pyABF and Neo |
| The page | https://nwb-roundtrip.tonydefazio.com, with a file of yours | identical, and no request leaves the page's own address |

## What is read, and what is refused

| | |
|---|---|
| Read | PatchMaster `.dat` bundles (files of v1.20 to v2x91 have been run); PatchMaster Next 1.0 to 1.5; a PatchMaster recording left as separate files (one has been run, v2x92); ABF 1 (1.3 to 1.84) and ABF 2 (2.0 to 2.9) |
| Refused, by name | PatchMaster Next 1.6 and later, whose layout HEKA has not described; anything that is not one of these |
| Not tried | Files over about 2 GB; real big-endian or interleaved PatchMaster files |

## Where we think it is weakest

- **Most of the PatchMaster evidence cannot be checked by you.** 166 of those files are a lab's and are given as a count.
  Twelve are listed by hash and are not public. What you can run is one simulated file and six public ones
  ([where they are](demonstration-public-patchmaster.md)).
- **No person outside the project has rebuilt an original.** The readers so far were AI agents of the family that helped
  write the tool.
- **What we add can be wrong where the bytes are right.** The amplifier settings are our reading of HEKA's notes. The
  bridge balance is an assumption confirmed on one rig ([the decision](adr/2026-12-18-49a8-in-current-clamp-patchmaster-s-srsvalue-is-written-as-nwb-s.md)).
  The PatchMaster samples have not been compared with another reader here.
- **The page has converted only the simulated file.** A real recording in a browser has not been tried.
- **The export has been read by pyABF and Neo only.** Clampfit has not opened one.
- **A damaged original stays damaged.** A file cut short converts and comes back as it was; the tool says it is cut short
  where the header shows it, and repairs nothing.

[What has been checked](validation.md) has the full record, and [the decisions](adr/README.md) have the reasons.

## What would help most

1. Run it on recordings from your own rig, above all PatchMaster, and tell us any file that fails or is refused.
2. Rebuild one original from its NWB file with your own code, and tell us where you had to guess.
3. Open an exported ABF in Clampfit: one made with `--samples integers` and one with `--samples floats`.
4. Open a converted recording whose amplifier settings you know, and tell us which are wrong.
5. Tell us any sentence in the README or on the page that claims more than the evidence shows.

An issue at https://github.com/syncytium2/nwb-roundtrip/issues is the best place. Please do not attach a recording that is
not yours to publish; its version text, its size and the message printed are usually enough.

## How it was written

By Tony DeFazio, with Claude (Anthropic's AI), which wrote code, tests and documents under his direction. The decisions
are his and are recorded with their reasons. `AGENTS.md` is the instructions the AI works under.
