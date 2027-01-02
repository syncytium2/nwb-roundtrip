# For a reviewer from outside the project

Thank you for looking. Recordings shared as NWB (Neurodata Without Borders, the shared file format for
neurophysiology) can be valid and still lack what says how to read them: the scale of the numbers, when each sweep began,
what the amplifier was set to. This tool puts the whole original recording inside the NWB file, so that anyone can rebuild it and check that every byte came back. The
[README](../README.md) says what it does. This page says what is claimed and for which files, where we think it is weakest,
how to test it, and what would help most.

You do not need to read the code first, and you do not need to trust it. Review the commit you were sent, and name it in
what you write: `git rev-parse HEAD`.

**If your time is short,** do one of the things we cannot do ourselves. The commands need the clone under [Test it](#test-it),
and [what is read](#what-is-read-and-what-is-refused) says which files will work.

- Run it on a recording from your own rig: `node src/cli.ts verify YOURS`
- Rebuild one original with your own code, from the steps the NWB file carries ("The rebuild with your own code" in
  [the tests](#test-it)).
- If you record with PatchMaster: compare one trace, in SI units, with what your own program reads ("PatchMaster samples as
  numbers" in [the tests](#test-it)). This one bears on the weakness we put first.

## What is claimed

| Claim | Test it with | What that does not show |
|---|---|---|
| A PatchMaster (`.dat`) or Axon (`.abf`) recording, of the kinds [listed below](#what-is-read-and-what-is-refused), converted to NWB and back is **byte for byte the original**, no byte excepted. That is all "lossless" means here ([how](#how-it-works)) | `verify` | That the samples were understood. A byte kept without being understood comes back too |
| The NWB file alone is enough to do it. It carries the instructions, and nothing of ours is needed | your own code, or `restore_check.py` | Whether a person can follow them: only AI agents have |
| The NWB file is valid, ordinary NWB | `pynwb-validate` | That the numbers in it are right |
| For ABF, the samples in SI units agree with two other readers, pyABF and Neo | `abf_check.py` | That pyABF is right: our field offsets came from it. Neo was written by others, but finds ABF 2 names and units partly by pyABF's method |
| For PatchMaster, the samples in SI units have the smallest and largest values PatchMaster itself stored | `scale_check.py` | What another reader makes of them. No other reader's numbers have been compared |
| `export` makes ABF files from anyone's NWB file, so that programs that read ABF can open it. This one is **not** lossless | `export_check.py` | That Clampfit, Axon's own analysis program, opens them |

## How it works

Every byte of the original goes to one of two places and is put back from there:

![The original file as a bar. Its samples go to /acquisition as ordinary NWB series, every other byte to /general/original_file/residual, and both are put back where the tables segments and residual_runs say, which gives the same file.](byte-map.svg)

The page's demonstration file, `fixtures/simulated-gnrh.dat`: a simulated current-clamp recording of a GnRH neuron. Blue: samples, as ordinary NWB. Gray: every other byte, kept as it was, understood or
not; the gray ends are drawn wider than they are.

## What is read, and what is refused

| State | Files |
|---|---|
| Read | PatchMaster recordings in one `.dat` (a "bundle"), written by versions 1.20 to 2x91 (PatchMaster writes its versions so); files from PatchMaster Next 1.0.0 and 1.5.0; a PatchMaster recording left as separate files (one has been run, version 2x92); ABF 1 (1.3 to 1.84) and ABF 2 (2.0 to 2.9) |
| Refused | PatchMaster Next 1.6 and later, recognized from the version inside the file: its maker, HEKA, changed the layout and has published no description of the new one that we found. A PatchMaster file cut short, because what says how to read it is at its end. A PatchMaster `.dat` left without its separate files: [2 of the 26 recordings taken from Zenodo](demonstration-zenodo-patchmaster.md) were such files, and were refused. Any other kind of file |
| Not tried | Files over about 2 GB; PatchMaster Next 1.1 to 1.4; real PatchMaster files with the other byte order (big-endian) or with traces whose samples are mixed together (interleaved) |

An ABF file cut short converts and comes back as it was, and the tool says that it is cut short when samples or a part its header
lists are missing. Its whole sweeps become
NWB series (one trace of one sweep each); a part of a sweep at the end is kept as bytes. Nothing is repaired.

## How many files stand behind it, and how many you can get

Every file counted here came back identical. Two more from Zenodo were refused, as the table above says, and are not counted.

| Kind of recording | You can run these | Not public |
|---|---|---|
| ABF 1 and ABF 2 | 83 | 2 |
| PatchMaster, one `.dat` (PatchMaster Next 1.0.0 and 1.5.0 included) | 32: two simulated and in the repository, 30 to download ([6 from HEKA and others](demonstration-public-patchmaster.md), [24 from Zenodo](demonstration-zenodo-patchmaster.md)) | 12 listed with their SHA-256 (a fingerprint of the bytes), and 166 given only as a count, which may include the 12 |
| PatchMaster, left as separate files by a crash | none | 1 (82.2 of its 89.8 MB are in no series: the crash left them undescribed) |

The files that are not public were run with older versions and have not been run again: the 166 with 0.1.1, the crashed one with
0.2.1, the two ABF with 0.5.1, the twelve with 0.6.0. Versions before 0.7.1 did not read the stored map of the non-sample bytes
when they rebuilt, so those runs do not test it. The twelve were also rebuilt by the script each file carries, which does.

## Where we think it is weakest

- **No other reader has confirmed PatchMaster samples in SI units.** A wrong scale would pass the round trip, the rebuild and
  the validator. What we have is PatchMaster's own word: it stores the smallest and largest value of each trace, and in the 30
  public files 6,707 of 6,796 traces have them in the NWB file too. 48 have none stored. 41 differ: all 38 of `Evoked_APs.dat`,
  one of HEKA's demonstration files, and 3 of `Nov2317A.dat`, by 1, 1 and 45 samples of 100,900, and what happened to the samples of the first the file does not
  say. From 0.8.0 the converter makes this comparison itself and warns. Other readers exist, among them
  [pyHEKA](https://github.com/delvendahl/pyHEKA), and we have not run them.
- **No person outside the project has rebuilt an original.** The readers so far were AI agents (Claude), the same family
  that helped write the tool.
- **It is new.** The first commit was on 2026-12-17. Version 0.7.0's `export` wrote some commands up to 1.4 pA off and
  called them exact, and the check we had then passed them ([what happened](validation.md#8-abf-files-made-from-nwb-export)). Every version before
  0.7.1 put some sweeps of one public PatchMaster file 136 years late, and the last check of this review found it
  ([which](status.md#when-each-sweep-began)).
- **Most of the PatchMaster files are not public, and the public ones come from few places.** 22 of the 30 are from one
  laboratory, and two from another. The other six are demonstration files of HEKA's and of two open projects.
- **Agreement with pyABF is not independent.** Our ABF field offsets and the rules for step commands were taken from
  pyABF, so agreeing with it shows that we took them correctly. Neo is other people's reader and agrees on the samples and
  on the commands of the ABF 2 files. For ABF 1 commands pyABF is the only one. No file has a signal-conditioner gain other
  than 1 or a signal offset other than 0, so those two parts of the scale are untested.
- **What we add can be wrong where the bytes are right.** The amplifier settings are our reading of HEKA's notes. The
  bridge balance is an assumption, from two statements in HEKA's manuals: in current clamp the series-resistance
  compensation acts as the bridge, and the stored value is the part compensated. It fits one rig's recordings of 2020, where
  the setting is known only from memory ([the decision](adr/2026-12-18-49a8-in-current-clamp-patchmaster-s-srsvalue-is-written-as-nwb-s.md)).
  Another converter, [x-to-nwb](https://github.com/byte-physics/x-to-nwb), writes a different number from the same bytes.
- **The clock is our reading too.** HEKA's notes give two recipes for PatchMaster's times, 6 h 28 min 16 s apart. Ours is the
  later one, and it fits the public files ([why](status.md#when-each-sweep-began)); Igor code that uses the other will disagree.
- **The export has been read by pyABF and Neo only.** Clampfit has not opened one.

[What has been checked](validation.md) has the full record, and [the decisions](adr/README.md) have the reasons.

## Test it

You need Node 24 or later and about 700 MB of disk, most of it the pyABF project's recordings.

```
git clone https://github.com/syncytium2/nwb-roundtrip && cd nwb-roundtrip
git checkout THE_COMMIT_YOU_WERE_SENT
npm ci
npm test
git clone --depth 1 https://github.com/swharden/pyABF ../pyABF
node src/cli.ts verify fixtures/simulated-*.dat ../pyABF/data/abfs/*.abf
```

`npm test` ends with `118 passed`. `verify` ends with `85 of 85 identical after the round trip`; that count is for pyABF's
commit `3ad9cd6f`, and a later one may hold more files. For the checks in Python:

```
pip install h5py numpy pynwb neo
```

pyABF is used from the clone above, through `PYTHONPATH`.

| To test | Do this | Expect |
|---|---|---|
| A recording of your own | `node src/cli.ts verify YOURS` | `identical after the round trip`. Nothing is kept or sent |
| The rebuild with your own code | `node src/cli.ts convert YOURS --time-zone YOUR/ZONE --unpaired`, then follow the steps the NWB file carries. An NWB file is an HDF5 file; `python tools/show_steps.py FILE.nwb` prints the steps, which are the text in `/general/original_file/how_to_rebuild`, and leaves out the script that comes after them | `convert` writes the `.nwb` beside the recording. The file you rebuild has your original's SHA-256, a fingerprint of its bytes (`shasum -a 256 FILE`) |
| The rebuild with our Python, which uses none of the converter's code | `python tools/restore_check.py FILE.nwb ORIGINAL` | `all comparisons hold`. This compares bytes, not the meaning of the samples |
| ABF samples as numbers | `PYTHONPATH=../pyABF/src python tools/abf_check.py ../pyABF/data/abfs/*.abf` | 83 of 83 agree with pyABF, and 83 of 83 with Neo |
| PatchMaster samples as numbers, against PatchMaster's stored limits | `python tools/scale_check.py FILE.nwb ORIGINAL.dat` | `0 differ`, but for the two files named under [the weaknesses](#where-we-think-it-is-weakest) |
| PatchMaster samples as numbers, against your own program | Read `data` times `conversion` of a series in the NWB file. In PatchMaster, turn "Subtract Zero Offset" off and "Subtract Leak Traces" on first | The same values. PatchMaster's zero offset is not subtracted (`zeroData_not_applied` in the series' comments): a program that always subtracts it differs by that constant. A trace with leak pulses is stored already leak-subtracted |
| Valid NWB | `pynwb-validate FILE.nwb` | no errors |
| The export | [The files we used, the commands and our answers](export-dandi-files.md) | Eleven public files from DANDI, the archive for NWB. Ten are exported and each `agrees`. The eleventh, 002134, holds no patch-clamp recording and is refused |
| The page | https://nwb-roundtrip.tonydefazio.com, with a file of yours | identical, and no request leaves the page's own address |

`YOUR/ZONE` is where the rig was, such as `Europe/Berlin`. `--unpaired` says that you are not stating which stimulus drove
which response.

## What would help most

1. Run it on recordings from your own rig, above all PatchMaster, and tell us any file that fails or is refused.
2. Rebuild one original from its NWB file with your own code, and tell us where you had to guess.
3. Compare the PatchMaster samples in an NWB file, in SI units, with what your own analysis program reads, as
   [the tests](#test-it) say.
4. Open two exported ABF files in Clampfit: one made with `--samples integers` (its first four bytes are `ABF`
   and a space) and one with `--samples floats` (`ABF2`). [How to make them](export-dandi-files.md).
5. Open a converted recording whose amplifier settings you know, and tell us which are wrong. Best of all for the bridge: a
   current-clamp recording with the compensation set well below 100 percent, at a value you wrote down.
6. Tell us any sentence in the README or on the page that claims more than the evidence shows.

An issue at https://github.com/syncytium2/nwb-roundtrip/issues is the best place. Please do not attach a recording that is
not yours to publish; its version text, its size and the message printed are usually enough.

## How it was written

By Tony DeFazio, with Claude (Anthropic's AI), which wrote code, tests and documents under Tony DeFazio's direction. The
decisions are Tony DeFazio's and are recorded with their reasons. `AGENTS.md` is the instructions the AI works under.
