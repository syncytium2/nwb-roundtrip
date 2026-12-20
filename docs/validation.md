# How nwb-roundtrip is validated

nwb-roundtrip 0.7.0, 2026-12-19. This page says what has been checked, how, by whom, and what has not.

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
   turns in the original (`block_bytes` is not 0), write `block_bytes` bytes at a time; turn number k starts at
   `offset + k * block_skip`.
4. The SHA-256 of the buffer equals the group's `sha256` attribute. A correct rebuild writes every byte exactly once.

The field-by-field definitions travel inside each NWB file, under `/specifications/ndx-roundtrip`.

## What has been checked

### 1. The round trip, by the tool

`convert` rebuilds the original from the file it has just written and compares before it reports success. `verify`
does the same for any list of files and writes a report.

| Recordings | Files | Result |
|---|---|---|
| Public: the sample ABF files of the pyABF project (15 ABF 1, 68 ABF 2; Clampex 9.2 to 11.1) | 83 | 83 identical |
| Simulated PatchMaster recording (in this repository) | 1 | identical |
| One lab's PatchMaster recordings (PatchMaster v2x73 to v2x91, voltage and current clamp, 4.0 GB), version 0.1.1 | 166 | 166 identical |
| Tony DeFazio's PNA recordings of March 2020 (PatchMaster v2x90.1, voltage and current clamp in one file; 263 MB), version 0.6.0. Named, with hashes, in [demonstration-pna-2020.md](demonstration-pna-2020.md) | 12 | 12 identical |
| Public PatchMaster files: two written by PatchMaster Next (1.0.0 and 1.5.0), four by PatchMaster of 2004 to 2019. Sources and hashes in [demonstration-public-patchmaster.md](demonstration-public-patchmaster.md) | 6 | 6 identical |
| A PatchMaster recording left as separate files by a crash | 1 (7 files) | all 7 identical |
| ABF 1.84 recordings from a second lab | 2 | 2 identical |

The public and simulated files are listed with their hashes in [demonstration.md](demonstration.md), which anyone can
remake. The labs' recordings are not public and are given here as counts only.

### 2. The round trip, by code that shares nothing with the tool

`tools/restore_check.py` is a separate Python program. It reads the NWB file with h5py, follows the four steps above,
and compares; `tools/abf_check.py` does the same rebuild for ABF files. Both were written by the tool's authors, so they are independent code but not independent readers.
Run on the 83 public ABF files, the simulated recording, one real PatchMaster recording and the crashed one: all
rebuild byte for byte.

### 3. The outsider test: rebuild from the file alone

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

What they said was unclear, which is the to-do list for the file's own wording:

- The recipe is only in the extension's definition. The group itself has no description, and the file's notes name
  our program instead of giving the steps.
- `residual_runs`: nothing on the dataset says its columns are offset and length.
- Turn-taking channels: the formula for where turn k goes is implied, not written.
- `offset`: not said to be this dataset's own first sample, as against the start of the shared block.
- The numeric kind of the samples (integer or float) is the HDF5 dataset's; the table gives only the width.

None of these stopped either rebuild. All are answered in version 0.6.0, which puts the steps and a script in the
file itself ([the decision](adr/2026-12-18-d602-every-file-carries-how-to-rebuild-the-original-without-this.md)).

**The test again, on a version 0.6.0 file.** A third fresh agent got the NWB file made from the same two-channel ABF
file, was told to behave as a scientist with an HDF5 browser who does not know NWB's conventions, and was told not to
open `/specifications`.

- It found the instructions at the second thing it opened (`/general/notes`), and never needed `/specifications`.
- It wrote its own rebuild from the words, without the script: identical on the first run
  ([rebuild-from-the-words.py](outsider-test/rebuild-from-the-words.py), as it wrote it). It had glimpsed the top of
  the stored script before writing its own, so the words were not tested entirely alone.
- It then ran the stored script unchanged: identical.
- It found one real fault: the short form in the notes left out the case of channels taking turns, so a reader who
  stopped there would have built a wrong file (the SHA-256 would have shown it). That and its smaller remarks
  (text columns arriving as bytes, row order, a path example) were fixed the same day, before version 0.6.0 was
  released. The corrected wording has not been through a further test.

`tools/recipe_check.py` repeats the mechanical part on any file: it takes the script out of the NWB file, runs it alone
in an empty folder, and compares the result with the original. Run on the simulated PatchMaster recording, the
two-channel ABF file, a current-clamp PatchMaster recording, the crashed recording with its six other files, and the
twelve PNA recordings of 2020: all identical.

**The written steps, on every public file.** 2026-12-19, version 0.6.2. Another AI session (Claude), working outside this
repository, wrote its own rebuild (h5py and numpy) from the four steps at the top of this page and ran it on the 83
public ABF files and the simulated PatchMaster recording, each converted by the tool: 84 of 84 identical, every byte
written exactly once. It reported this to us; its script is not kept here. It also changed one sample in an NWB file, and
`restore` refused it and wrote nothing. The same caution holds as above: the reader was not a person.

### 4. The samples as numbers, against another reader

For the 83 public ABF files and the two from the second lab, every sample of every channel in SI units agrees with
pyABF 2.3.8's reading to its float32 rounding, with the unit, the sampling rate and the sweep count
(`tools/abf_check.py`). The command waveforms the tool makes for step protocols agree with pyABF's.

PatchMaster samples have not been compared with another reader in this repository.

### 5. Valid NWB

- `pynwb-validate` (pynwb 4.2.0, NWB 2.11.0): no errors, on files made from the simulated recording, real PatchMaster
  recordings, and ABF 1 and ABF 2 files.
- NWB Inspector 0.7.2 and DANDI's validator (dandi 0.82.0): the only findings are about what a recording does not
  hold (subject, cell ID). With those given on the command line, DANDI's only remark is "not inside a Dandiset".
- The extension's types and added fields read back with plain pynwb.

### 6. The program's own tests

88 automated tests, run before every deploy, on simulated and made-up data only.

### 7. ABF files made from NWB (`export`)

This is not the round trip: the ABF files are new, and say so. One file from each of ten DANDI dandisets, 520 sweeps in 113
ABF files: every sample, the rate, the units, the sweeps' starts and each command in the epoch table agree with the NWB
file in pyABF 2.3.8 and Neo 0.14.6 (`tools/export_check.py`; the table is in the [README](../README.md)). Not opened in
Clampfit or any other program.

## What the round trip does not cover

The round trip proves the original's bytes are all there. It says nothing about what the tool adds for a reader's
convenience, which is the tool's reading of the file and can be wrong:

- **Amplifier settings in NWB's fields** (gain, capacitance and series-resistance compensation, bias current).
  Decoded from HEKA's published layouts. Where a meaning is the tool's assumption, the file says so beside the value;
  the bridge balance in current clamp is one. In the PNA recordings of 2020, 890 current-clamp series store a bridge
  that is not 0 (4.0 to 13.9 megohms), each 95 percent of the series resistance stored beside it, and the
  experimenter confirms 95 percent was the bridge setting (from memory, not a written note). That confirms the reading on
  one rig (EPC 10, PatchMaster v2x90.1); it is not checked on another amplifier or version.
- **Time zone.** Recordings store a clock time with no zone. The person converting must give one; the file records
  what they gave. A wrong answer gives wrong absolute times and leaves the round trip untouched.
- **Which stimulus goes with which response.** Written only as the person converting states it. Not checked against
  a rig's truth.
- **Command waveforms** for ABF: made from the protocol's table for step protocols only; said in the file to be made,
  not recorded.

The original values behind each of these are in the NWB file as stored, so a reader who disagrees has what they need.

## Not yet done

- **PatchMaster Next 1.6 and later.** HEKA changed the file layout at 1.6 and has published no description of it. No
  public file was found (2026-12-18). The tool refuses such a file by name; it does not read it.

- Files over about 2 GB.
- Big-endian and interleaved PatchMaster files: tested on made-up bytes only.
- A rebuild by a person outside the project.
- A comparison with files made by NeuroConv.
- A file that another NWB tool has rewritten (repacked, recompressed, or copied to another storage form): the rebuild
  works only while the sample datasets and `/general/original_file` are kept as written. The recorded SHA-256 shows
  when they were not.
