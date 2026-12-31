# nwb-roundtrip

A patch-clamp recording shared as [NWB](https://www.nwb.org) (Neurodata Without Borders, the shared file format for
neurophysiology) can be valid and still lack what says how to read it: the
scale of the numbers, when each sweep began, what the amplifier was set to. nwb-roundtrip converts PatchMaster and Axon
recordings to NWB and puts the whole original inside, so that anyone can rebuild it. The conversion is lossless, which has
one meaning here:

> Convert a recording to NWB, convert the NWB file back, and the new file is byte for byte the original.

The page: https://nwb-roundtrip.tonydefazio.com

The NWB file records the original's SHA-256 (a fingerprint of its bytes: equal fingerprints mean equal files), and `convert`
rebuilds the original from the file it has just written and compares before it reports success. A conversion that cannot be
reversed exactly is an error, not a warning.

**State, 2026-12-22: version 0.7.2, public and early. No one outside the project has reviewed it yet; a reviewer can
start at [docs/review.md](docs/review.md).** See [what is and is not done](#what-is-and-is-not-done) before relying on it: above all,
PatchMaster samples have been compared with the limits PatchMaster stored, and not yet with another program's reading.

## Why

Validators check the form of an NWB file, not whether the recording survived the conversion. We opened one file from each of
eleven datasets ("dandisets", [chosen by file size](docs/export-dandi-files.md)) on [DANDI](https://dandiarchive.org), the public archive for NWB, on 2026-12-19. All eleven pass
`pynwb-validate`. Three state a unit their numbers cannot be in. In six the sweeps' start times cannot be
used as given: they are missing, all the same, or closer together than the sweeps are long. In two more, some sweeps overlap
([which](#nwb-to-abf-for-programs-that-read-abf)).
We do not have the originals, so we cannot say whether a conversion lost these or the rig never recorded them. Without the
original, nobody can. One file each is an illustration, not a rate.

This tool takes the position that **nothing the acquisition program wrote may be lost**, whether or not anyone has a use
for it yet.

Other converters read the same formats. [x-to-nwb](https://github.com/byte-physics/x-to-nwb) reads PatchMaster and ABF and
writes amplifier settings; [NeuroConv](https://neuroconv.readthedocs.io) reads ABF among many others. What this one adds is
the original itself, rebuilt and compared.

## What it is for: sharing recordings

NIH's [Final Policy for Data Management and Sharing](https://grants.nih.gov/grants/guide/notice-files/NOT-OD-21-013.html)
(the US National Institutes of Health; NOT-OD-21-013, in effect since January 25, 2023) requires a Data Management and Sharing Plan and compliance with the
plan as approved. It defines scientific data as "the recorded factual material commonly accepted in the scientific
community as of sufficient quality to validate and replicate research findings", and it "strongly encourages the use
of established repositories to the extent possible" for preserving and sharing them. DANDI is such a repository, and takes NWB. The policy
does not ask for the original file; that it is worth depositing is our view.

The NWB file you deposit is ordinary NWB, and it also holds the whole file you converted: anyone can rebuild that file,
byte for byte, and compare its SHA-256 with the one recorded, following instructions the NWB file itself carries. That the
file you converted is the one the rig wrote is for you to vouch for; the tool cannot show it.

The tool does not make a plan compliant. That is between you and your institute. And it does not
supply what a recording does not hold (the subject, the cell, the time zone): you give those, and the file records
that you did.

## How it stays lossless

Every byte of the original goes to one of two places and is put back from there:

![The original file as a bar. Its samples go to /acquisition as ordinary NWB series, every other byte to /general/original_file/residual, and both are put back where the tables segments and residual_runs say, which gives the same file.](docs/byte-map.svg)

The page's demonstration file, `fixtures/simulated-gnrh.dat`: a simulated current-clamp recording of a GnRH neuron. Blue: samples, as ordinary NWB. Gray: every other byte, kept as it was, understood or
not; the gray ends are drawn wider than they are.

The two places in the NWB file:

1. **A series under `/acquisition`**, when it is a sample of a recorded trace. The samples are stored as the file
   held them (the same 16-bit integers, or 32-bit, or floats), with the scale to SI units, the unit, the sampling
   rate and the start time beside them. This is ordinary NWB that `pynwb` and other readers open.
2. **`/general/original_file/residual`**, for everything else: headers, PatchMaster's trees (its tables of what was recorded,
   the stimulus, the amplifier and the rest), an ABF file's header and sections (its protocol, the steps of its command, what the amplifier
   reported, its tags),
   padding, and any samples no header describes. Kept verbatim.

An ABF file holds its channels taking turns in one block (sample 1 of channel 1, sample 1 of channel 2, sample 2 of
channel 1 ...). Each channel of each sweep becomes its own series, and the map records the turn-taking, so the block
comes back in its original order.

`/general/original_file` also holds the original's name, size and SHA-256, where each run of the residual goes
(`residual_runs`), and a table of where each series' samples sit (`segments`). Nothing is stored twice.
Because the residual is whatever is not a sample, header fields this tool does not understand come back
too. A file whose layout it does not know is refused, not converted.

## The demonstration

[docs/validation.md](docs/validation.md) says everything that has been checked, how, and what has not, including
rebuilds by AI agents given only an NWB file. No person outside the project has done one yet.

[docs/demonstration.md](docs/demonstration.md) is the record: 85 files (the two simulated PatchMaster recordings and the 83
public ABF files of the pyABF project), each converted to NWB, rebuilt from the NWB file alone, and compared by
SHA-256, with each file's hash in the table. Anyone can repeat it, on those files or their own:

```
node src/cli.ts verify FILE... --report REPORT.md
```

Real PatchMaster recordings have records of their own: [six from HEKA and others](docs/demonstration-public-patchmaster.md), all
identical, and [26 that two other laboratories published on Zenodo](docs/demonstration-zenodo-patchmaster.md), of which 24 came back
identical and two were refused, because what says how to read them was not published with them.

**Every NWB file says how to rebuild its original without this program**
([the decision](docs/adr/2026-12-18-d602-every-file-carries-how-to-rebuild-the-original-without-this.md)): the steps in words and a
Python script that does them (h5py and numpy only) are in `/general/original_file/how_to_rebuild`, and
`/general/notes` says so. `tools/recipe_check.py FILE.nwb ORIGINAL` takes that script out of a file, runs it alone,
and compares.

To check without trusting this program, `tools/restore_check.py` rebuilds the original from an NWB file with h5py
and numpy, using none of the converter's code, then opens it with pynwb; `tools/abf_check.py` compares every sample with
pyABF's reading and with Neo's. `tools/scale_check.py` compares PatchMaster samples with the smallest and largest value
PatchMaster itself stored for each trace.

## What is and is not done

| | Bytes come back | Samples in SI units, against another reader | Amplifier settings | Command waveform | Run in the page |
|---|---|---|---|---|---|
| ABF 1 and ABF 2 | 83 public files, 2 not public | pyABF and Neo, 83 files | the low-pass filter, as a field; the gain, in the scale and the comments; both where the amplifier reported them to Clampex, Axon's recording program | step protocols only | 2 public files |
| PatchMaster, one `.dat` | 30 public; 2 simulated; not public: 12 listed by hash, and 166 that may include them | the limits PatchMaster stored, 30 files; no other reader | decoded; the bridge is an assumption | not done | 6 public files, 1 simulated |
| PatchMaster Next | 1.0.0 and 1.5.0, counted above; 1.1 to 1.4 not run | as above | decoded | not done | both files |
| PatchMaster Next 1.6 and later | recognized from the version inside the file, and refused | | | | |
| PatchMaster, separate files left by a crash | 1 file, not public; 82.2 of its 89.8 MB in no series | not compared | decoded | not done | not run |
| Cut short | ABF: comes back as it was, whole sweeps as series. PatchMaster: refused | | | | |

Not tried: files over about 2 GB, and real PatchMaster files with the other byte order (big-endian) or with traces whose
samples are mixed together (interleaved).

An **NWB series** here is one trace of one sweep. A PatchMaster series is a group of sweeps: 448 NWB series are not 448
PatchMaster series.

**[docs/status.md](docs/status.md) has each of these in full,** with what was run on what, the fields written, the
assumptions, and the validators' findings.

For a ramp, a pulse train or any other command that is not steps, the NWB file holds the ABF protocol's table as stored and no
waveform, and `scan` and `convert` say why.

## Use

Needs Node 24 or later.

```
npm install

# one recording: writes RECORDING.nwb and checks the round trip
node src/cli.ts convert RECORDING.dat --time-zone YOUR/ZONE

# an Axon file (ABF 1 or 2): no pairing of stimulus and response stated
node src/cli.ts convert RECORDING.abf --time-zone YOUR/ZONE --unpaired

# the original back, byte for byte
node src/cli.ts restore RECORDING.nwb -o COPY.dat

# round trip any files and keep nothing
node src/cli.ts verify *.dat *.abf

# what convert would write, and what each file leaves unsaid
node src/cli.ts describe *.abf

# a batch: list what each file needs from you, fill in the fixes, convert
node src/cli.ts scan *.dat *.abf -o FIXES.json
node src/cli.ts convert *.dat *.abf --out-dir NWB --fixes FIXES.json

# a recording PatchMaster did not finish: takes CRASHED.pul, .pgf, .amp ... beside it
node src/cli.ts convert CRASHED.dat --time-zone YOUR/ZONE
node src/cli.ts restore CRASHED.nwb -o FOLDER
```

`YOUR/ZONE` is where the rig was, such as `Europe/Berlin` or `America/Chicago`.

**The time zone is yours to give.** PatchMaster and ABF store the acquisition computer's clock with no time zone,
NWB requires one, and this tool does not guess. Run `convert` without one and it converts nothing, says so, and lists
the choices: `--utc-offset -05:00` (the offset itself), or `--time-zone America/New_York` (the place: the offset is
worked out for each recording's date, daylight saving included; a clock time the place showed twice, or never, is
refused and wants the offset). It also says what this computer's own zone would give, and uses that only if you
choose it.

**A batch is scanned first, and nothing is converted until every question each file raises has your answer.** A question, or
"flag", is one of these:

- no time zone (every file);
- no date (some old ABF files);
- a stimulus and a response to pair (most ABF files);
- a file that cannot be converted;
- an output that already exists.

Answer for every file on the command line, or per file in a fixes file: `scan FILE... -o FIXES.json` writes it with the
options, you fill in each `"fix"`, and `convert FILE... --fixes FIXES.json` uses it. Leaving a file out is a choice you make
(`"skip"`), never something the batch does on its own. What the program wants you to know of a file and cannot change (a ramp
with no command waveform, say) is printed after "to know" and needs no answer.

A file that holds no date at all (some old ABF files) is refused
until `--start YYYY-MM-DDTHH:MM:SS` gives one; `--start` is never used for a file that has its own.

No recording says which animal or cell it came from, and DANDI asks for both. `convert` takes them as given:
`--subject-id ID --species "Mus musculus" --sex M|F|U|O --age P60D` (age as an ISO 8601 duration) and `--cell-id ID`,
or `--cell-id ELECTRODE=ID` once per electrode when the file has several. Each is written when given and left out
when not; none is filled in ([the decision](docs/adr/2026-12-18-fe3f-the-questions-open-on-2026-12-18-are-settled-as-recommended.md)).

**Which stimulus drove which response is yours to say.** An ABF file does not say which recorded channel is the cell an output
drove, and this tool does not guess. A file with something to pair is flagged "unpaired", with its channels, its commands and
the pairs it allows. You choose:

| What you know | What to give |
|---|---|
| The command came from the protocol, as steps | `--response-channel "IN 0" --stimulus-command "Cmd 0"` |
| A recorded channel monitored the command (this serves a ramp or a train too) | `--response-channel "IN 0" --stimulus-channel "IN 1"` |
| Several cells | `--pairs` with a JSON list |
| You are not stating it | `--unpaired` |

The names are [NeuroConv](https://neuroconv.readthedocs.io)'s, and the pairing goes where NeuroConv puts it: NWB's
`IntracellularRecordingsTable`, a row for each sweep
([the decision](docs/adr/2026-12-18-5069-a-stimulus-is-paired-with-a-response-only-on-the-word-of-the.md)). In a batch, files with the same
channels and commands are listed once under `"layouts"` in the fixes file, and one choice covers them all.
`tools/pairing_check.py FILE.nwb` reads a file's pairing back with pynwb.

From Python (`pip install ./python`, or put `python/` on the path; it runs the command above and needs Node):

```python
import nwb_roundtrip as rt
made = rt.convert("RECORDING.dat", time_zone="YOUR/ZONE")   # RECORDING.nwb, checked by rebuilding the original
rt.restore(made.nwb, "COPY.dat")
```

A check in Python that uses none of the converter's code (needs `h5py`, `numpy` and `pynwb`):

```
python tools/restore_check.py RECORDING.nwb RECORDING.dat
```

A PatchMaster recording left as separate files is named by its `.dat`. The parts taken with it are the files beside it
with the same name and one of PatchMaster's extensions (`.pul`, `.pgf`, `.amp`, `.sol`, `.onl`, `.mth`, `.mrk`, `.ana`);
any other file of that name is left out and listed. The `.pul` must be there: without it nothing says where a trace's
samples are. `restore_check.py` compares each part with the file of the same name beside the `.dat` it is given.

## NWB to ABF, for programs that read ABF

`export` makes ABF files from an NWB file, whoever wrote it, so that analysis code written for ABF can open public data.
**This is not the round trip.** The ABF files are new, they leave things out, and each says in its comment that it was made
from NWB and is not an original. If the NWB file was made by this program, `restore` gives the real original back instead.
The ABF files have been read by pyABF and Neo only; Clampfit, Axon's own analysis program, has not opened one. Files exported with
version 0.7.0 should be made again ([why](docs/validation.md#8-abf-files-made-from-nwb-export)).

```
node src/cli.ts export FILE.nwb --out-dir FOLDER
```

One NWB file becomes one ABF for each run of sweeps with the same rate, length, channels and stimulus. A command made of
steps goes in the ABF's epoch table; any other command is a channel named `Cmd`. Beside each ABF a `.json` file says which
series are in it, how far any sample was changed, which series were left out, and whether the sweeps' starts are the NWB
file's. The export stops and asks when the file leaves
something open. **It takes patch-clamp recordings only.** Labeled extracellular recordings (`ElectricalSeries`) are refused; this was tried on one
file, from DANDI 000233. Series that may be recordings from a cell and are not labeled (a plain `TimeSeries` in `acquisition` with a
sampling rate, whose unit is missing, "unknown", or one of voltage or current) are shown to you as graphs. `export` writes a page, `NAME-review.html`, and
stops. Open the page in a browser: for each group of sweeps it proposes a unit, a clamp and a sampling rate from the size of the numbers, and you
confirm, correct or leave out. It saves your answers as a file, and nothing is exported until every group has one. The
page holds a drawing of the recording and sends nothing anywhere.

- `--answers ANSWERS.json`, the file the page saved, or `--unlabeled leave-out`, for series that are not labeled.
- `--samples integers|floats`, when 16-bit integers would round the samples by more than one part in a million. It gives
  the largest change each would make. `floats` may be asked for at any time.
  Integers go in an ABF 1.83 file, which older programs read too; floats go in an ABF 2 file.
- `--short-sweeps keep|leave-out`, when sweeps stopped early and the NWB file fills them with NaN.
- `--stored-unit "KEY=mV"` or `--units-as-stated`, when the file states a unit its numbers cannot be in.
- `--link-by-name` or `--no-link`, when only their names say which stimulus goes with which recording.

Run on 2026-12-19, version 0.7.1, on one file from each of eleven DANDI dandisets ([which files, and the
commands](docs/export-dandi-files.md)). Ten were exported. 002134 was refused by that version, and is [described below](#a-file-whose-recordings-are-not-labeled). The ABF files
were read back by `tools/export_check.py`:

- pyABF 2.3.8 and Neo 0.14.6 both give every sample as the NWB file has it, apart from the rounding given below under "Largest change to a sample", with the rate, the
  units and the number of sweeps.
- pyABF gives each command in the epoch table (221, in five of the files), to one part in 100,000. The table is laid out so
  that it does.
- Of the 562 pairs of stimulus and recording none is contradicted by the NWB file: 277 are the pairs its own table of
  recordings states, 279 have its sweep numbers or start when the recording does, and 6 (001789) rest on names alone.
- Neo gives the sweeps' starts where the NWB file gives starts an ABF can hold.
- Every patch-clamp series of the ten files is in an ABF, by pynwb's list of them.

| Dandiset | Sweeps | ABF files | What it asked | Largest change to a sample | Sweeps' starts |
|---|---|---|---|---|---|
| 000008 | 80 | 3 | the unit; integers or floats | 0.0011 mV as integers | none in the file |
| 000025 | 191 | 44 | nothing | none | agree; 37 sweeps overlap another (29 pairs), in different ABF files |
| 000043 | 46 | 7 | nothing | none | 44 agree; 2 sweeps overlap |
| 000148 | 43 | 6 | nothing | none | agree |
| 000292 | 14 | 1 | nothing | none | none in the file |
| 000934 | 83 | 48 | sweeps that stopped early | none | agree |
| 001281 | 13 | 1 | the unit | none | none in the file |
| 001545 | 16 | 1 | the unit | none | none in the file |
| 001750 | 28 | 1 | integers or floats | 0.0013 pA as integers | overlap |
| 001789 | 6 | 1 | stimuli linked by name only | none | none in the file |
| 002134 | none | none | refused by 0.7.1: its recordings are not labeled as patch clamp | | |

"None" means that no sample changed by more than one part in a million of the largest one, apart from the rounding of 32-bit
floats. "None in the file" means missing, or the same for every sweep.
Where the starts are missing, or overlap within one ABF file (159 of the 520 sweeps), the sweeps are put end to end, and the `.json` says so.

A lab's own series types are exported too, when the file's stored schema says they are made from NWB's. This tool's own files
export: five public PatchMaster recordings were converted, and four were exported and checked the same way (`HEKA_Example_File`,
`FMN_DemoData` with `--samples integers`, `2026-05-19_001` and `Evoked_APs`). The fifth, `DemoData`, holds
no series from an amplifier and is refused, with a reminder that `restore` gives its original back.

### A file whose recordings are not labeled

002134 holds 540 sweeps as plain `TimeSeries`, with the unit "unknown" and sampling rates of 50 and 25 per second. Version 0.7.1 refused it, saying that it
held no patch-clamp series. Drawn, the sweeps look like a current-clamp step family and evoked currents in voltage clamp, sampled 1,000 times faster than the file says.
On 2026-12-31 its eight groups were answered on the review page: four were exported (270 sweeps, `--samples floats`) and four were left
out. pyABF and Neo read every sample back. The answers were ours, made to test the page; the dataset's authors have not confirmed them.
The other ten files gave the same ABF files, byte for byte, as before this was added.

Not tried: Clampfit, or any reader but those two. Not done: PatchMaster `.dat` files from NWB, and the export in the page.

## What a future reader finds in the file

A file written by this tool explains itself, with nothing else at hand:

- **`/general/notes`** says in plain words what was done: the original's name, size and SHA-256; that samples are
  stored as the file held them and nothing was filtered, resampled or rescaled; where the time zone (and the start
  time, if the file had none) came from; and how to rebuild the original.
- **Each series** has a `description` (which sweep, channel or trace it is) and `comments` (JSON: what the original
  says about it, as stored).
- **`/specifications`** holds the definition of every field in the file: NWB's own schema, and this tool's extension.

## The `ndx-roundtrip` extension

NWB lets a tool add typed, documented fields through an extension. This one (version 0.3.0, in `spec/`) adds:

| Type | What it is |
|---|---|
| `OriginalFile` (at `/general/original_file`) | The original's name, size, SHA-256 and format; `residual`, every byte that is not a sample; `residual_runs`, where those bytes go; `segments`, where each series' samples go; and, since 0.3.0, `how_to_rebuild`, the steps in words and a script that does them |
| `CompanionFile` (inside `OriginalFile`, one per file, since 0.2.0) | Another file of the same recording that holds no samples of a series (the `.pul`, `.pgf`, `.amp` ... of a PatchMaster recording left unbundled): its name, size, SHA-256 and `bytes`, the file whole. Files written with version 0.1.0 of the extension have none and still rebuild |
| `SampleSegments` | The `segments` table: one row per series, with its offset, sample size, count, byte order and, for channels that take turns, the size and spacing of the turns |
| `RoundtripVoltageClampSeries` | A `VoltageClampSeries` with amplifier settings NWB has no field for: `liquid_junction_potential`, `pipette_offset`, `holding_potential`, `capacitance_fast_amplitude_1`, `capacitance_fast_amplitude_2`, `capacitance_fast_tau`, `lowpass_filter_bandwidth` |
| `RoundtripCurrentClampSeries` | A `CurrentClampSeries` with `liquid_junction_potential`, `pipette_offset`, `lowpass_filter_bandwidth` (from ABF files only) |

**A liquid junction potential that is not 0 may already have been corrected for.** HEKA's manual describes it as a correction
made while recording, when the Auto V0 routine was run first. Do not subtract it again without checking.

Every added field is optional and is written only when the original holds the value for that series. A series with
none stays NWB's own type. Because the definitions are stored in each file, `pynwb` reads these fields with nothing
installed (`series.liquid_junction_potential`). The extension is not yet in the NWB extensions catalog.

## Where the file-reading code comes from

`src/heka.ts`, `src/hekaTree.ts` and `src/bytes.ts` are copied from
[cerebro](https://cerebro.tonydefazio.com) (commit `1e0b2f23`), Tony DeFazio's analysis tools, where they are
tested against Igor Pro's reading of PatchMaster recordings that are not public. Igor's clock is 6 h 28 min 16 s earlier than the one used here
([why](docs/status.md#when-each-sweep-began)). Same author and license. That repository is private, so the
testing there is our word, and it is not counted above as a comparison with another program. `src/heka.ts` has additions made here.

`src/hekaAmp.ts` is written for this tool from HEKA's file-format notes; cerebro does not read the amplifier state.

`src/abf.ts` is written for this tool. Its field offsets are Axon's, taken from the pyABF project's reading of them
(swharden/pyABF, commit `3ad9cd6f`, MIT), and the rules for step commands are pyABF's too. So agreement with pyABF shows that both were taken correctly, and no more;
Neo, which is other people's reader, is the second check on the samples.

Claude (Anthropic's AI) wrote code, tests and documents here under Tony DeFazio's direction.

## License

BSD 3-Clause. Copyright (c) 2026, Tony DeFazio.
