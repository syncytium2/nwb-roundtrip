# For a reviewer from outside the project

Thank you for looking. Recordings shared as NWB can pass every validator and still have lost what says how to read them:
the scale of the numbers, when each sweep began, what the amplifier was set to. This tool puts the whole original
recording inside the NWB file, so that nothing can be lost without a test showing it. The [README](../README.md) says what
it does; this page says what is claimed, where we think it is weakest, and how to test it.

You do not need to read the code first, and you do not need to trust it. Review the commit you were sent, and name it in
what you write: `git rev-parse HEAD`.

**If your time is short,** run it on a recording from your own rig, and rebuild one original with your own code. Those are
the two things we cannot do ourselves.

## What is claimed

1. A PatchMaster (`.dat`) or Axon (`.abf`) recording converted to NWB and converted back is **byte for byte the original**.
   That is all "lossless" means here, with no byte excepted. It shows that nothing was lost. It does not show that the
   samples were understood: a byte kept without being understood comes back too.
2. The NWB file alone is enough to do it: it carries the instructions, and nothing of ours is needed.
3. The NWB file is valid, ordinary NWB. For ABF its samples in SI units agree with two other readers, pyABF and Neo. For
   PatchMaster they have not been compared with another reader.
4. `export` makes ABF files from anyone's NWB file so that programs that read ABF can open it. This one is **not**
   lossless.

## How many files stand behind it, and how many you can get

| Kind of recording | You can run these | Not public |
|---|---|---|
| ABF 1 and ABF 2 | 83 | 2 |
| PatchMaster, one `.dat` (PatchMaster Next 1.0.0 and 1.5.0 included) | 7: one simulated and in the repository, six to download | 178: 12 listed by hash, 166 given only as a count |
| PatchMaster, left as separate files by a crash | none | 1 |

Every one came back identical.

## Where we think it is weakest

- **Most of the PatchMaster evidence cannot be checked by you,** as the table shows. The six public files have to be
  downloaded, three of them from inside HEKA's installer for the Mac ([where they are](demonstration-public-patchmaster.md)).
- **PatchMaster samples in SI units rest on our reading alone.** A wrong scale would pass the round trip, the rebuild and
  the validator. Only our own tests, on the simulated file, would catch it.
- **Agreement with pyABF is not independent.** Our ABF field offsets and the rules for step commands were taken from
  pyABF, so agreeing with it shows that we took them correctly. Neo is other people's reader and agrees on the samples;
  nobody but pyABF has been asked about the commands.
- **What we add can be wrong where the bytes are right.** The amplifier settings are our reading of HEKA's notes. The
  bridge balance is an assumption. Its support is Tony DeFazio's memory of the setting he used on one rig in 2020
  ([the decision](adr/2026-12-18-49a8-in-current-clamp-patchmaster-s-srsvalue-is-written-as-nwb-s.md)), and another
  converter, [x-to-nwb](https://github.com/byte-physics/x-to-nwb), writes a different number from the same bytes.
- **No person outside the project has rebuilt an original.** The readers so far were AI agents (Claude), the same family
  that helped write the tool.
- **The export has been read by pyABF and Neo only.** Clampfit has not opened one.

[What has been checked](validation.md) has the full record, and [the decisions](adr/README.md) have the reasons.

## What would help most

1. Run it on recordings from your own rig, above all PatchMaster, and tell us any file that fails or is refused.
2. Rebuild one original from its NWB file with your own code, and tell us where you had to guess.
3. Compare the PatchMaster samples in an NWB file, in SI units, with what your own analysis program reads.
4. Open two exported ABF files in Clampfit: one made with `--samples integers` (it begins `ABF `) and one with
   `--samples floats` (it begins `ABF2`).
5. Open a converted recording whose amplifier settings you know, and tell us which are wrong.
6. Tell us any sentence in the README or on the page that claims more than the evidence shows.

An issue at https://github.com/syncytium2/nwb-roundtrip/issues is the best place. Please do not attach a recording that is
not yours to publish; its version text, its size and the message printed are usually enough.

## What is read, and what is refused

| State | Files |
|---|---|
| Read | PatchMaster recordings in one `.dat` (a "bundle"), written by versions 1.20 to 2x91; files from PatchMaster Next 1.0.0 and 1.5.0; a PatchMaster recording left as separate files (one has been run, version 2x92); ABF 1 (1.3 to 1.84) and ABF 2 (2.0 to 2.9) |
| Refused | PatchMaster Next 1.6 and later, by name: its maker, HEKA, changed the layout and has not described it. A PatchMaster file cut short, because what says how to read it is at its end. Any other kind of file |
| Not tried | Files over about 2 GB; PatchMaster Next 1.1 to 1.4; real PatchMaster files with the other byte order (big-endian) or with traces whose samples are mixed together (interleaved) |

An ABF file cut short converts and comes back as it was, and the tool says that it is cut short. Nothing is repaired.

## Test it

You need Node 24 or later and about 700 MB of disk, most of it the pyABF project's recordings.

```
git clone https://github.com/syncytium2/nwb-roundtrip && cd nwb-roundtrip && npm ci
npm test
git clone --depth 1 https://github.com/swharden/pyABF ../pyABF
node src/cli.ts verify fixtures/simulated-lp.dat ../pyABF/data/abfs/*.abf
```

`npm test` ends with `95 passed`. `verify` ends with `84 of 84 identical after the round trip`; that count is for pyABF's
commit `3ad9cd6f`, and a later one may hold more files. For the checks in Python:

```
pip install h5py numpy pynwb neo
```

pyABF is used from the clone above, through `PYTHONPATH`.

| To test | Do this | Expect |
|---|---|---|
| A recording of your own | `node src/cli.ts verify YOURS` | `identical after the round trip`. Nothing is kept or sent |
| The rebuild with your own code | `node src/cli.ts convert YOURS --time-zone YOUR/ZONE --unpaired`, then follow the written steps in `/general/original_file/how_to_rebuild` in the NWB file. A Python script comes after them; stop before it to test the words | The SHA-256 of your original |
| The rebuild with our Python, which uses none of the converter's code | `python tools/restore_check.py FILE.nwb ORIGINAL` | `all comparisons hold`. This compares bytes, not the meaning of the samples |
| ABF samples as numbers | `PYTHONPATH=../pyABF/src python tools/abf_check.py ../pyABF/data/abfs/*.abf` | 83 of 83 agree with pyABF, and 83 of 83 with Neo |
| Valid NWB | `pynwb-validate FILE.nwb` | no errors |
| The export | [The files we used, the commands and our answers](export-dandi-files.md) | each file `agrees`. Some stop and ask a question first; 002134 is refused, as it should be |
| The page | https://nwb-roundtrip.tonydefazio.com, with a file of yours | identical, and no request leaves the page's own address |

`YOUR/ZONE` is where the rig was, such as `Europe/Berlin`. `--unpaired` says that you are not stating which stimulus drove
which response.

## How it was written

By Tony DeFazio, with Claude (Anthropic's AI), which wrote code, tests and documents under his direction. The decisions
are his and are recorded with their reasons. `AGENTS.md` is the instructions the AI works under.
