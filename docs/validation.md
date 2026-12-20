# How nwb-roundtrip is validated

nwb-roundtrip 0.7.1, 2026-12-19. This page says what has been checked, how, by whom, and what has not.

## The claim

Convert a recording to NWB, rebuild the recording from the NWB file, and the rebuilt file is byte for byte the
original. Nothing else is meant by "lossless" here.

The claim is about the NWB file, not about our program. Every NWB file the tool writes records the original's size
and SHA-256. Anyone who rebuilds the original, with any code, can compare.

## How to check it yourself, without our code

You need an HDF5 reader. You do not need to know anything about ABF or PatchMaster files.

From version 0.6.0 every NWB file says how, inside itself: `/general/notes` gives the steps in short, and
`/general/original_file/how_to_rebuild` gives them in full with a Python script (h5py and numpy only) that does them.
In brief, everything is in the group `/general/original_file`:

1. Make an empty buffer of `size` bytes (an attribute of the group).
2. `residual` holds every byte that is not a sample: headers, metadata, padding. `residual_runs` has one row for each
   run: its byte offset in the original, then its length. Copy the runs into the buffer in the order they are stored.
3. `segments` is a table with one row for each series of samples. Read the dataset at `data_path`, and write its
   elements, in their stored numeric type and in the row's `byte_order`, starting at `offset`. Where channels take
   turns in the original (`block_bytes` is not 0), write `block_bytes` bytes at a time; turn number k, counted
   from 0, starts at `offset + k * block_skip`. The last turn may be shorter.
4. The SHA-256 of the buffer equals the group's `sha256` attribute. A correct rebuild writes every byte exactly once.

A recording of several files has its other files in groups of the type `CompanionFile` inside `/general/original_file`, each
whole, with its own name and SHA-256.

The field-by-field definitions travel inside each NWB file, under `/specifications/ndx-roundtrip`.

## What has been checked

### 1. The round trip, by the tool

`convert` rebuilds the original from the file it has just written and compares before it reports success. `verify`
does the same for any list of files and writes a report.

| Recordings | Files | Result |
|---|---|---|
| Public: the sample ABF files of the pyABF project (15 ABF 1, 68 ABF 2; 74 name Clampex 9.2 to 11.1, three AXENGN, two AxoScope, one Fetchex, three no program) | 83 | 83 identical |
| Simulated PatchMaster recording (in this repository) | 1 | identical |
| PatchMaster recordings found on one lab computer (PatchMaster v2x73 to v2x91, voltage and current clamp, 4.0 GB), version 0.1.1. They may include the twelve in the next row | 166 | 166 identical |
| Tony DeFazio's recordings of GnRH neurons, March 2020 (PatchMaster v2x90.1, voltage and current clamp in one file; 263 MB), version 0.6.0. Named, with hashes, in [demonstration-pna-2020.md](demonstration-pna-2020.md) | 12 | 12 identical |
| Public PatchMaster files: two written by PatchMaster Next (1.0.0 and 1.5.0), four by PatchMaster of 2004 to 2019. Sources and hashes in [demonstration-public-patchmaster.md](demonstration-public-patchmaster.md) | 6 | 6 identical |
| Public: PatchMaster recordings three groups published on Zenodo, 1.53 GB, chosen by size before any was run. Sources and hashes in [demonstration-zenodo-patchmaster.md](demonstration-zenodo-patchmaster.md) | 26 | 24 identical, 2 refused: their `.pul` was not published with them |
| A PatchMaster recording left as separate files by a crash. 82.2 of the 89.8 MB of its `.dat` are in no series: the crash left them undescribed, and they are kept as bytes | 1 (7 files) | all 7 identical |
| ABF 1.84 recordings from a second lab | 2 | 2 identical |

The public ABF files and the simulated recording are listed with their hashes in [demonstration.md](demonstration.md),
which anyone can remake; the public PatchMaster files and the twelve of March 2020 are in the files linked above. The 166,
the crashed recording and the two ABF files are not public and are given as counts only.

The tool's own rebuild follows the stored instructions (`residual_runs` and `segments`) and refuses a file whose instructions
do not fit together. Before 0.7.1 it worked `residual_runs` out again instead of reading it, so the runs above with older
versions do not test that table; the Python checks below always did.

A round trip shows that nothing was lost. It does not show that the samples were understood: bytes kept without being
understood come back too.

### 2. The round trip, by code the converter does not use

`tools/restore_check.py` is a separate Python program. It reads the NWB file with h5py, follows the four steps above,
and compares, and it checks that every byte is written once. `tools/abf_check.py` uses the same rebuild. It imports nothing
from the converter, but the same author and AI wrote it, so it is separate code and not a separate reader.
Run on the 83 public ABF files, the simulated recording, three of the recordings from Zenodo (`2017_12_18B.dat`,
`Nov2317A.dat`, `Jan2821C.dat`), one PatchMaster recording that is not public and the crashed one: all rebuild byte for byte.

### 3. Rebuilt from the file alone, by AI agents

2026-12-18. Two fresh AI agents (Claude) were each given one NWB file and nothing else: no repository, no
documentation, no web, no knowledge of the original format, h5py and numpy only. Each was asked to rebuild the
original and to list every place it had to guess.

| NWB file made from | Rebuilt | Tries | Compared by us with the true original |
|---|---|---|---|
| A public two-channel ABF 2 file (channels taking turns) | yes | 1 | identical |
| The simulated PatchMaster recording | yes | 1 | identical |

The scripts they wrote are kept as they wrote them: [rebuild-abf.py](outsider-test/rebuild-abf.py),
[rebuild-patchmaster.py](outsider-test/rebuild-patchmaster.py).

What this test is and is not:

- It shows the file carries enough to be rebuilt by a reader who has only the file.
- The readers were AI agents of the same family that helped write the tool, and both already knew that an NWB file
  keeps its extension's definitions under `/specifications`. A person with only an HDF5 viewer might not look there.
- No person outside the project has done it yet.

The two agents also listed what was unclear in the file. Version 0.6.0 puts the steps and a script in the file itself
([the decision](adr/2026-12-18-d602-every-file-carries-how-to-rebuild-the-original-without-this.md)) and answers all of it:
[what they said](outsider-test/what-was-unclear.md).

**The test again, on a version 0.6.0 file.** A third fresh agent was told to behave as a scientist with an HDF5 browser who
does not know NWB's conventions, and not to open `/specifications`. It found the instructions at the second thing it opened
(`/general/notes`) and rebuilt the two-channel ABF file on its first run
([rebuild-from-the-words.py](outsider-test/rebuild-from-the-words.py)). It had glimpsed the top of the stored script before
writing its own, so the words were not tested entirely alone. It found one real fault, in the short form of the steps, which
was corrected before release. The corrected wording has not been through a further test.

`tools/recipe_check.py` repeats the mechanical part on any file: it takes the script out of the NWB file, runs it alone
in an empty folder, and compares the result with the original. Run on the simulated PatchMaster recording, the
two-channel ABF file, a current-clamp PatchMaster recording, the crashed recording with its six other files, and the
twelve recordings of March 2020: all identical.

**The written steps, on every public file.** 2026-12-19, version 0.6.2. Another AI session (Claude), working outside this
repository, wrote its own rebuild (h5py and numpy) from the four steps at the top of this page and ran it on the 83
public ABF files and the simulated PatchMaster recording, each converted by the tool: 84 of 84 identical, every byte
written exactly once. It reported this to us; its script is not kept here. It also changed one sample in an NWB file, and
`restore` refused it and wrote nothing. The same caution holds as above: the reader was not a person.

### 4. The samples as numbers, against other readers

For the 83 public ABF files and the two from the second lab, every sample of every channel in SI units agrees with
pyABF 2.3.8's reading to its float32 rounding, with the unit, the sampling rate and the sweep count
(`tools/abf_check.py`). Our ABF field offsets and the rules for step commands were taken from pyABF, so this shows that they
were taken correctly, not that both are right.

Neo 0.14.6 is a second reader, written by others. On the 83 public files it gives the same samples, units and rates. Where the
file says when its sweeps began (70 files, 1,783 sweeps) it gives the same starts. Of the other 13, four have more than one
sweep, and Neo reads those as one; they were compared end to end. Two limits: Neo takes part of its way of finding ABF 2
names and units from pyABF, and no file here has a signal-conditioner gain other than 1, so that term is untested.

The 1,341 command series the tool makes for step protocols agree with pyABF's. For the 67 of them from ABF 1 files only the
epochs are compared, not the stretches before and after, where pyABF takes another holding level.

PatchMaster samples have not been compared with another reader. A wrong scale there would pass every other check on this
page but our own tests, which hold it to values worked out by hand (voltage clamp, current clamp, and 16-bit, 32-bit integer
and 32-bit float samples).

### 5. Valid NWB

- `pynwb-validate` (pynwb 4.2.0, NWB 2.11.0): no errors, on files made from the simulated recording, real PatchMaster
  recordings, and ABF 1 and ABF 2 files.
- NWB Inspector 0.7.2 and DANDI's validator (dandi 0.82.0): the only findings are about what a recording does not
  hold (subject and cell ID; and, as NWB Inspector's suggestions, experimenter, experiment description, institution and
  keywords). With subject and cell ID given on the command line, DANDI's only remark is "not inside a Dandiset".
- The extension's types and added fields read back with plain pynwb.

### 6. The program's own tests

104 automated tests, run before every deploy, on simulated and made-up data only.

The page was also given eight public recordings in headless Chromium (2026-12-19, `scripts/site-check.mjs`): the six
PatchMaster files in [demonstration-public-patchmaster.md](demonstration-public-patchmaster.md) that are not from Zenodo, and
`14o08011_ic_pair.abf` and `14o16001_vc_pair_step.abf` from [demonstration.md](demonstration.md). Each came back identical, with
the SHA-256 listed there. In Firefox and Safari it has converted the simulated recording only.

### 7. ABF files made from NWB (`export`)

This is not the round trip: the ABF files are new, and say so. One file from each of ten DANDI dandisets, 520 sweeps in 113
ABF files (`tools/export_check.py`; the table is in the [README](../README.md#nwb-to-abf-for-programs-that-read-abf)):

- pyABF 2.3.8 and Neo 0.14.6 both read every sample as the NWB file has it, with the rate, the units and the number of
  sweeps. Where 16-bit integers round the samples, the change is at most 0.0011 mV and 0.0013 pA.
- pyABF reads each command in the epoch table as the NWB file has it, to one part in 100,000. The table is laid out so that
  it does.
- Neo reads the sweeps' starts as the NWB file gives them for 361 of the 520 sweeps. For the other 159 the NWB file gives
  none, the same one for all, or starts closer together than the sweeps are long; those sweeps are placed end to end, and
  the `.json` says so.
- Every patch-clamp series in the ten NWB files is in an ABF, by pynwb's list of them.

Four public PatchMaster recordings, converted by this tool, were exported and checked in the same way: all agree.

Version 0.7.0 had a fault here: it wrote some commands of a few levels up to 1.4 pA off (in 000934, 240 pA as 241.4)
while calling them exact. The check then took its tolerance from the export's own statement and passed them. Both are
corrected in 0.7.1. ABF files exported with 0.7.0 should be made again. 0.7.0 also refused, or left series out of, NWB files whose
series are types of their own made from NWB's, this tool's among them, and said wrongly that they were not patch-clamp series.

Not opened in Clampfit or any other program.

## What the round trip does not cover

The round trip proves the original's bytes are all there. It says nothing about what the tool adds for a reader's
convenience, which is the tool's reading of the file and can be wrong:

- **PatchMaster's zero offset** is stored with some traces. It is given in the series' `comments` and not subtracted;
  PatchMaster subtracts it on its screen and in its exports when told to, so its numbers can differ by a constant.
- **Start times.** 248 sweeps in three of HEKA's demonstration files hold no clock time. They are given their series' time,
  and the file says so.
- **Amplifier settings in NWB's fields** (gain, capacitance and series-resistance compensation, bias current).
  Decoded from HEKA's published layouts. Where a meaning is the tool's assumption, the file says so beside the value;
  the bridge balance in current clamp is one ([what it rests on](status.md#the-bridge-balance-is-an-assumption)). In the recordings of March 2020, 890 current-clamp series store a bridge
  that is not 0 (4.0 to 13.9 megohms), 95 percent of the series resistance stored beside it in every one looked at, and
  the experimenter, who is the tool's author, remembers 95 percent as the bridge setting; there is no written note. So the
  reading is consistent on one rig (EPC 10, PatchMaster v2x90.1) and is not checked on another amplifier or version.
  Another converter, x-to-nwb, writes the whole series resistance there, whether or not compensation is on.
- **Time zone.** Recordings store a clock time with no zone. The person converting must give one; the file records
  what they gave. A wrong answer gives wrong absolute times and leaves the round trip untouched.
- **Which stimulus goes with which response.** Written only as the person converting states it. Not checked against
  a rig's truth.
- **Command waveforms** for ABF: made from the protocol's table for step protocols only; said in the file to be made,
  not recorded.

The original values behind each of these are in the NWB file as stored, so a reader who disagrees has what they need.

## Not yet done

- **PatchMaster Next 1.6 and later.** HEKA changed the file layout at 1.6 and has published no description of it
  that we found; the open reader pyHEKA has its own. No public file was found (2026-12-18). The tool refuses such a file by
  name; it does not read it.
- PatchMaster Next 1.1 to 1.4: not run.
- A PatchMaster file cut short is refused, not converted.
- PatchMaster's stimulus as NWB stimulus series: it is kept, undecoded.
- PatchMaster samples against another reader, and an exported ABF in Clampfit.
- Files over about 2 GB.
- Big-endian and interleaved PatchMaster files: tested on made-up bytes only.
- A rebuild by a person outside the project.
- A comparison with files made by NeuroConv or x-to-nwb.
- A file that another NWB tool has rewritten (repacked, recompressed, or copied to another storage form): the rebuild
  works only while the sample datasets and `/general/original_file` are kept as written. The recorded SHA-256 shows
  when they were not.
