# nwb-roundtrip

Lossless conversion of patch-clamp recordings to [NWB](https://www.nwb.org). Lossless has one meaning here:

> Convert a recording to NWB, convert the NWB file back, and the new file is byte for byte the original.

The page: https://nwb-roundtrip.tonydefazio.com

The NWB file records the original's SHA-256, and `convert` rebuilds the original from the file it has just written
and compares before it reports success. A conversion that cannot be reversed exactly is an error, not a warning.

**State, 2026-12-19: version 0.7.0, public and early. No one outside the project has reviewed it yet; a reviewer can
start at [docs/review.md](docs/review.md).** PatchMaster recordings (`.dat`, and the
separate files a crash leaves) and Axon `.abf` files (ABF 1 and ABF 2) round-trip. See "What is and is not done"
below before relying on it.

**What version 0 does not give you for ABF files.** Every ABF file tried comes back byte for byte: the round trip
works. The command waveform in the NWB file is a bonus on top of that, and version 0 makes it for step protocols
only. For a protocol with a ramp, a pulse train or any other kind of epoch, the NWB file holds the epoch table as
Clampex stored it and **no command waveform**; `scan` and `convert` say so for each such output, with the reason.
A stimulus is paired with a response only when you say which goes with which (below). Nothing is lost by this: the protocol is in the file and comes back
with it ([the decision](docs/adr/2026-12-18-595f-a-batch-is-scanned-first-and-nothing-is-converted-until-ever.md)).

## What it is for: sharing data as NIH asks

NIH's [Final Policy for Data Management and Sharing](https://grants.nih.gov/grants/guide/notice-files/NOT-OD-21-013.html)
(NOT-OD-21-013, in effect since January 25, 2023) requires a Data Management and Sharing Plan and compliance with the
plan as approved. It defines scientific data as "the recorded factual material commonly accepted in the scientific
community as of sufficient quality to validate and replicate research findings", and it "strongly encourages the use
of established repositories". For patch-clamp recordings the repository is in practice DANDI, which takes NWB.

A file can be valid NWB, pass every validator, and still have lost what a second lab needs to validate and replicate:
the scale that turns stored numbers into amperes, when each sweep began, what the amplifier was set to. The
validators check the form of the file, not whether the recording survived the conversion.

This tool closes that gap in one way that can be checked. The NWB file you deposit is ordinary NWB, and it also holds
the whole original recording: anyone can rebuild the file the rig wrote, byte for byte, and compare its SHA-256 with
the one recorded, following instructions the file itself carries. What you share is then, provably, the recorded
factual material and not a reading of it.

What it does not do: it does not make a plan compliant. That is between you and your institute. And it does not
supply what a recording does not hold (the subject, the cell, the time zone): you give those, and the file records
that you did.

## Why

Recordings shared as NWB are often converted long after acquisition by tools that keep the samples and lose what
says how to read them: units and scale factors that contradict the data, sweep start times of 0 or NaN, sweeps
joined end to end, no amplifier settings. The samples are there and the experiment cannot be reconstructed.

This tool takes the other position: **nothing the acquisition program wrote may be lost**, whether or not anyone has
a use for it yet.

## How it stays lossless

Every byte of the original file goes to exactly one of two places in the NWB file:

1. **A series under `/acquisition`**, when it is a sample of a recorded trace. The samples are stored as the file
   held them (the same 16-bit integers, or 32-bit, or floats), with the scale to SI units, the unit, the sampling
   rate and the real start time beside them. This is ordinary NWB: `pynwb` and every other reader see it.
2. **`/general/original_file/residual`**, for everything else: headers, PatchMaster's trees (pulsed, stimulus,
   amplifier, solutions and the rest), an ABF file's header and sections (protocol, epochs, telegraphs, tags),
   padding, and any samples no header describes. Kept verbatim.

An ABF file holds its channels taking turns in one block (sample 1 of channel 1, sample 1 of channel 2, sample 2 of
channel 1 ...). Each channel of each sweep becomes its own series, and the map records the turn-taking, so the block
comes back in its original order.

`/general/original_file` also holds the original's name, size and SHA-256, where each run of the residual goes
(`residual_runs`), and a table of where each series' samples sit (`segments`). Nothing is stored twice.
Because the second place takes whatever the first does not, the conversion is lossless even for header fields this
tool does not understand, and for file versions it has not seen.

## The demonstration

[docs/validation.md](docs/validation.md) says everything that has been checked, how, and what has not, including a
rebuild by readers given only an NWB file.

[docs/demonstration.md](docs/demonstration.md) is the record: 84 files (the simulated PatchMaster fixture and the 83
public ABF files of the pyABF project), each converted to NWB, rebuilt from the NWB file alone, and compared by
SHA-256, with each file's hash in the table. Anyone can repeat it, on those files or their own:

```
node src/cli.ts verify FILE... --report REPORT.md
```

**Every NWB file says how to rebuild its original without this program**
([the decision](docs/adr/2026-12-18-d602-every-file-carries-how-to-rebuild-the-original-without-this.md)): the steps in words and a
Python script that does them (h5py and numpy only) are in `/general/original_file/how_to_rebuild`, and
`/general/notes` says so. `tools/recipe_check.py FILE.nwb ORIGINAL` takes that script out of a file, runs it alone,
and compares.

To check without trusting this program, `tools/restore_check.py` rebuilds the original from an NWB file with h5py
alone, sharing no code with the converter, and `tools/abf_check.py` compares every sample with pyABF's own reading.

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
| `OriginalFile` (at `/general/original_file`) | The original's name, size, SHA-256 and format; `residual`, every byte that is not a sample; `residual_runs`, where those bytes go; `segments`, where each series' samples go. Its documentation states the rebuilding procedure |
| `CompanionFile` (inside `OriginalFile`, one per file, since 0.2.0) | Another file of the same recording that holds no samples of a series (the `.pul`, `.pgf`, `.amp` ... of a PatchMaster recording left unbundled): its name, size, SHA-256 and `bytes`, the file whole. Files written with version 0.1.0 of the extension have none and still rebuild |
| `SampleSegments` | The `segments` table: one row per series, with its offset, sample size, count, byte order and, for channels that take turns, the size and spacing of the turns |
| `RoundtripVoltageClampSeries` | A `VoltageClampSeries` with amplifier settings NWB has no field for: `liquid_junction_potential`, `pipette_offset`, `holding_potential`, `capacitance_fast_amplitude_1`, `capacitance_fast_amplitude_2`, `capacitance_fast_tau`, `lowpass_filter_bandwidth` |
| `RoundtripCurrentClampSeries` | A `CurrentClampSeries` with `liquid_junction_potential`, `pipette_offset`, `lowpass_filter_bandwidth` |

Every added field is optional and is written only when the original holds the value for that series. A series with
none stays NWB's own type. Because the definitions are stored in each file, `pynwb` reads these fields with nothing
installed (`series.liquid_junction_potential`). The extension is not yet in the NWB extensions catalog.

## Use

Needs Node 24 or later.

```
npm install
node src/cli.ts convert RECORDING.dat --utc-offset -05:00     # writes RECORDING.nwb, checks the round trip
node src/cli.ts convert RECORDING.abf --time-zone America/New_York   # Axon files, ABF 1 or ABF 2; the offset from the place and date
node src/cli.ts scan *.dat *.abf -o FIXES.json                # what each file needs from you first, with the choices
node src/cli.ts convert *.abf --out-dir NWB --time-zone America/New_York --unpaired   # a batch now, saying nothing of which stimulus drove which response
node src/cli.ts convert *.dat *.abf --out-dir NWB --fixes FIXES.json   # a batch: nothing is converted until every flag has a fix
node src/cli.ts describe *.abf                                # what convert would write, and what the file leaves unsaid
node src/cli.ts restore RECORDING.nwb -o COPY.dat             # the original, byte for byte
node src/cli.ts convert CRASHED.dat --utc-offset -05:00       # a recording PatchMaster did not finish: takes CRASHED.pul, .pgf, .amp ... beside it
node src/cli.ts restore CRASHED.nwb -o FOLDER                 # writes every file of it into FOLDER
node src/cli.ts verify *.dat *.abf                            # round trip each file; nothing is kept
node src/cli.ts --version
```

**The time zone is yours to give.** PatchMaster and ABF store the acquisition computer's clock with no time zone,
NWB requires one, and this tool does not guess. Run `convert` without one and it converts nothing, says so, and lists
the choices: `--utc-offset -05:00` (the offset itself), or `--time-zone America/New_York` (the place: the offset is
worked out for each recording's date, daylight saving included; a clock time the place showed twice, or never, is
refused and wants the offset). It also says what this computer's own zone would give, and uses that only if you
choose it.

**A batch is scanned first.** `convert FILE... --out-dir FOLDER` looks at every file before it converts any. Whatever
a file needs from you is a flag: no time zone (every file), no date (some old ABF files), a file that cannot be
converted, an output that already exists. Nothing is converted until each flag of each file has your choice: one
choice for every file on the command line, or per file in a fixes file (`scan FILE... -o FIXES.json` writes it with
the options; fill in each `"fix"`, then `convert FILE... --fixes FIXES.json`). Leaving a file out is a choice you
make (`"skip"`), never something the batch does on its own. What version 0 leaves out of the NWB file (a command
waveform for a ramp, say) is listed per file as "as it is" and needs no choice.

A file that holds no date at all (some old ABF files) is refused
until `--start YYYY-MM-DDTHH:MM:SS` gives one; `--start` is never used for a file that has its own.

No recording says which animal or cell it came from, and DANDI asks for both. `convert` takes them as given:
`--subject-id ID --species "Mus musculus" --sex M|F|U|O --age P60D` (age as an ISO 8601 duration) and `--cell-id ID`,
or `--cell-id ELECTRODE=ID` once per electrode when the file has several. Each is written when given and left out
when not; none is filled in ([the decision](docs/adr/2026-12-18-fe3f-the-questions-open-on-2026-12-18-are-settled-as-recommended.md)).

**Which stimulus drove which response is yours to say.** An ABF file does not say which recorded channel is the cell
an output drove, and this tool does not guess. Every ABF file with something to pair is flagged "unpaired", with its
channels, its commands and the pairs it allows. You choose: `--response-channel "IN 0" --stimulus-command "Cmd 0"`
(a command made from the protocol), or `--stimulus-channel "IN 1"` (a recorded channel that monitored the command,
which also serves a ramp or a train), or `--pairs` with a JSON list for several cells, or `--unpaired`. The names are
[NeuroConv](https://neuroconv.readthedocs.io)'s (`response_channel_name`, `stimulus_command`,
`stimulus_channel_name`), and the pairing goes where NeuroConv puts it: NWB's `IntracellularRecordingsTable`, a row for
each sweep. In a batch, files with the same channels and commands are listed once under `"layouts"` in the fixes
file, and one choice there covers them all ([the decision](docs/adr/2026-12-18-5069-a-stimulus-is-paired-with-a-response-only-on-the-word-of-the.md)). `tools/pairing_check.py FILE.nwb` reads a
file's pairing back with pynwb.

From Python (`pip install ./python`, or put `python/` on the path; it runs the command above and needs Node):

```python
import nwb_roundtrip as rt
made = rt.convert("RECORDING.dat", utc_offset="-05:00")   # RECORDING.nwb, checked by rebuilding the original
rt.restore(made.nwb, "COPY.dat")
```

An independent check in Python, sharing no code with the converter (needs `h5py` and `pynwb`):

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

```
node src/cli.ts export FILE.nwb --out-dir FOLDER
```

One NWB file becomes one ABF for each run of sweeps with the same rate, length, channels and stimulus. A command made of
steps goes in the ABF's epoch table; any other command is a channel named `Cmd`. Beside each ABF a `.json` file says which
series are in it, how far any sample was changed, and what was left out. The export stops and asks when the file leaves
something open:

- `--samples integers|floats`, when 16-bit integers would round the samples. It gives the largest change each would make.
  Integers go in an ABF 1.83 file, which older programs read too; floats go in an ABF 2 file.
- `--short-sweeps keep|leave-out`, when sweeps stopped early and the NWB file fills them with NaN.
- `--stored-unit "KEY=mV"` or `--units-as-stated`, when the file states a unit its numbers cannot be in.
- `--link-by-name` or `--no-link`, when only their names say which stimulus goes with which recording.

Run on 2026-12-19 on one file from each of eleven DANDI dandisets ([which files, and the commands](docs/export-dandi-files.md)) and read back with pyABF 2.3.8 and Neo 0.14.6
(`tools/export_check.py`: every sample, the rate, the units, the sweeps' starts, and each command in the epoch table):

| Dandiset | Sweeps | ABF files | What it asked | Agrees in pyABF and Neo |
|---|---|---|---|---|
| 000008 | 80 | 3 | the unit; integers or floats | yes, either way |
| 000025 | 191 | 44 | nothing | yes |
| 000043 | 46 | 7 | nothing | yes |
| 000148 | 43 | 6 | nothing | yes |
| 000292 | 14 | 1 | nothing | yes |
| 000934 | 83 | 48 | sweeps that stopped early; integers or floats | yes, either way |
| 001281 | 13 | 1 | the unit | yes |
| 001545 | 16 | 1 | the unit | yes |
| 001750 | 28 | 1 | integers or floats | yes, either way |
| 001789 | 6 | 1 | stimuli linked by name only | yes |
| 002134 | none | none | refused: it holds no patch-clamp series | |

Not tried: Clampfit, or any reader but those two. Not done: PatchMaster `.dat` files from NWB, and the export in the page.

## What is and is not done

| | State |
|---|---|
| PatchMaster bundle (one `.dat` holding data and trees), any sample type, either byte order, interleaved traces | Round trip works. Tested on the simulated fixture here, and (version 0.1.1, 2026-12-17) on every bundled PatchMaster recording found on one lab computer: 166 of 166 rebuilt byte for byte (4.0 GB, 151,529 series, voltage clamp and current clamp, PatchMaster v2x73 of 2013 to v2x91 of 2021). Those recordings are the lab's and are not listed in the demonstration. Six public PatchMaster files, two of them written by PatchMaster Next 1.0.0 and 1.5.0, rebuild byte for byte ([docs/demonstration-public-patchmaster.md](docs/demonstration-public-patchmaster.md)); **PatchMaster Next 1.6 and later writes another layout, of which no public file was found, and is refused by name**. Twelve real recordings that may be named (March 2020, voltage and current clamp, version 0.6.0) are in [docs/demonstration-pna-2020.md](docs/demonstration-pna-2020.md): 12 of 12 identical, valid, and rebuilt by the script each file carries. Big-endian and interleaved files: unit-tested on made-up bytes only; no real file tried. Files over about 2 GB: not tried |
| PatchMaster recording left as separate files (`NAME.dat` with `NAME.pul`, `NAME.pgf`, `NAME.amp` ... beside it), which PatchMaster leaves when it crashes during a recording | Round trip works: name the `.dat`, and the parts beside it go into the same NWB file, each kept whole and each rebuilt byte for byte ([the decision](docs/adr/2026-12-18-fe3f-the-questions-open-on-2026-12-18-are-settled-as-recommended.md), point 4). The traces the `.pul` describes are series. Samples PatchMaster wrote after it last saved the `.pul` are in no trace: they are kept as bytes in the residual, are **not** presented as a series, and the file says how many bytes they are. Nothing is repaired or filled in. Run on one crashed lab recording (PatchMaster v2x92, a `.dat` of 89.8 MB and six parts; 2 described series, 82.2 MB described by no tree): all seven files identical, by this tool and by `tools/restore_check.py`, and `pynwb-validate` finds no errors. Tested here on a recording made up from the simulated fixture. One real recording is the whole of the evidence; a multi-trace or interleaved one has not been tried |
| Axon ABF 1 and ABF 2: 16-bit integer and float samples; gap-free, episodic and event-driven recordings; 1 to 16 channels | Round trip works. Run on the 83 sample files of the pyABF project (15 ABF 1, versions 1.3 to 1.84; 68 ABF 2, versions 2.0 to 2.9; written by Clampex 9.2 to 11.1): 83 of 83 rebuilt byte for byte. None of these is a lab's own recording; two ABF 1.84 recordings from a lab (version 0.5.1) also rebuild byte for byte and agree with pyABF, and are not listed in the demonstration |
| ABF: the samples in SI units | For the same 83 files, every sample of every channel (data * conversion + offset) agrees with pyABF 2.3.8's reading to its float32 rounding, with the unit, the rate and the sweep count (`tools/abf_check.py`) |
| ABF: sweep start times | From the file's synch array where it has one. A file without one does not say when its sweeps began: they are placed end to end and each series says so (4 of the 83). Checked by hand on two files against the protocol's start-to-start interval, not against another reader |
| ABF: which clamp | `VoltageClampSeries` or `CurrentClampSeries` only where the amplifier telegraphed its mode to Clampex. Otherwise `PatchClampSeries` (the unit says current or voltage, the file does not say which clamp), or `TimeSeries` for a channel in neither amperes nor volts (temperature, pressure) |
| ABF 1 before version 1.6 (short header) | Round trip works (4 files). A gain telegraphed by the amplifier is not read for these: where the field sits in the short header is not confirmed. Each file's description says so |
| ABF: the command | An ABF file stores the table Clampex made the command from, not the command. Every output's epoch table is written in `/general/stimulus`, as stored. A command waveform is made from it (`/stimulus/presentation`, one `TimeSeries` per sweep and output, said to be made and not recorded) only for step protocols with sweeps of one length, no user list and no alternating outputs; otherwise the reason is given ([the decision](docs/adr/2026-12-17-9a90-a-command-waveform-is-written-only-where-the-abf-epoch-table.md)). On pyABF's 83 files the 1,341 command series made agree with pyABF's `sweepC`; on three voltage-clamp files the recorded current jumps 2 to 3 samples after each step. Not checked against Clampex. Ramps and trains are not made into waveforms. A command is not paired with a response: the file does not say which input recorded the cell an output drove |
| ABF: tags | Written as an `AnnotationSeries` (`/acquisition/tags`), time and comment. The 31 tags in 10 of the 83 files agree with pyABF's, but for one ABF 1 file with four channels where pyABF's tag time is half of what the header's synch time unit gives; `tools/abf_check.py` says how it allows for that |
| ABF: the stimulus file, telegraphed capacitance as NWB fields | Not done. All are in the residual, verbatim. Per-channel telegraph values are in each series' `comments` |
| PatchMaster: stimulus as NWB stimulus series | Not done. The stimulus tree is in the residual, verbatim, not decoded |
| Amplifier state per series (PatchMaster) | Decoded from the `.amp` tree or the series record (HEKA's `AmplTreeFile_v9.txt` and `PulsedFile_v9.txt`). In NWB's own fields: `gain`, `capacitance_slow` and `whole_cell_capacitance_comp` (both PatchMaster's C-slow, [the decision](docs/adr/2026-12-18-8ae1-patchmaster-s-c-slow-is-written-as-nwb-s-capacitance-slow.md)), `whole_cell_series_resistance_comp`, `resistance_comp_correction`, `bias_current`, `capacitance_compensation` (current clamp: the same C-fast sum, [the decision](docs/adr/2026-12-18-fe3f-the-questions-open-on-2026-12-18-are-settled-as-recommended.md)), and `capacitance_fast` as the sum of the two stored C-fast amplitudes, which is the amplifier's "C-Fast Total" ([the decision](docs/adr/2026-12-17-2b7b-nwb-s-capacitance-fast-is-the-sum-of-patchmaster-s-two-c-fas.md)). As fields of the extension: the liquid junction potential, pipette offset, holding potential, C-fast amplitudes and time constant, and filter bandwidth (voltage clamp); junction potential and pipette offset (current clamp). In each series' `comments` (JSON, under `amplifier`): the same and Rs compensation on or off, serial number, and every other stored field under HEKA's name. A compensation that is switched off is written as 0, not as its dial's value. Checked with pynwb on two real recordings: a two-amplifier voltage-clamp one (EPC 10 USB, v2x90.3) and one with voltage-clamp and current-clamp series (v2x91). Rs compensation switched on is tested on made-up bytes only |
| `bridge_balance` (PatchMaster, current clamp) | The stored `sRsValue`, in ohms, when `sRsOn` is set; 0 when it is not. **An assumption, and the file says so** (the Device's description and each series' `comments`): that in current clamp the Rs compensation is the bridge, as HEKA's manual says, and that `sRsValue` is the resistance compensated, which HEKA's notes do not define. Confirmed on one rig: in twelve recordings of March 2020 the value written is 95 percent of the stored series resistance, the bridge setting their experimenter says he used ([the decision](docs/adr/2026-12-18-49a8-in-current-clamp-patchmaster-s-srsvalue-is-written-as-nwb-s.md), amendments). Not checked on another amplifier or PatchMaster version |
| `resistance_comp_bandwidth`, `resistance_comp_prediction`, current-clamp `gain` (PatchMaster) | Not written: HEKA's notes define no stored value with that meaning. The related stored values are in `comments` |
| Valid NWB | `pynwb-validate` (pynwb 4.2.0, NWB 2.11.0), against the schemas stored in the file, the extension included: no errors on the fixture's file, the real PatchMaster recording's, and two ABF files' (one ABF 1, one ABF 2) |
| The extension read by plain `pynwb` | On the real PatchMaster recording and one ABF 2 file: the series open as the extension's types and the added fields read back (junction potential, pipette offset, C-fast amplitudes and time constant, filter) |
| NWB Inspector 0.7.2 | One critical finding on the fixture's file: no `Subject`. One best-practice violation: no `cell_id`. The rest are suggestions (experimenter, institution ...). None of these is in a PatchMaster file. The same on one ABF 1 file's |
| DANDI's validator (`dandi validate`, dandi 0.82.0) | Run on the fixture's file and one ABF 2 file's (version 0.2.0), outside a Dandiset: two findings each, both about information a recording does not hold: no `Subject`, and no `cell_id` on the electrode. Version 0.3.0: with `--subject-id`, `--species`, `--sex`, `--age` and `--cell-id` given, the file made from one real PatchMaster recording draws no finding but "not inside a Dandiset" |
| In a browser | On the page: the same converter, built by `scripts/build-page.mjs` into `site/convert.js`, runs in a Web Worker on the visitor's computer and uploads nothing ([the decision](docs/adr/2026-12-18-ded9-the-page-runs-the-converter-itself-on-the-visitor-s-computer.md)). Run in headless Chromium by `scripts/site-check.mjs`, and once by hand in headless Firefox 162 and in Safari 26.6 (2026-12-19), on the simulated fixture only: the demonstration and a chosen file each converted, rebuilt from the NWB file, identical, with no console error and no request elsewhere. Not tried on a real recording in a browser |
| ABF: stimulus paired with response | Only as the person converting states it, with NeuroConv's names, into NWB's `IntracellularRecordingsTable`; a flag of the scan, settled once for each layout in a batch. Checked with pynwb on three of pyABF's sample files (two cells with a command each; a recorded channel as the stimulus of a ramp protocol; one left unpaired). Not checked against a pairing known to be true from a rig, and not compared with a file NeuroConv made. The tables above the recordings table (simultaneous, sequential ...) are not written |
| Python wrapper | `python/nwb_roundtrip` (0.3.0): `convert` (with `pairs` or `unpaired`), `scan`, `restore`, `verify`, `describe` and `version` from Python, each running the command, so the files are the command's. Standard library only; needs Node 24. Tested on the simulated fixture. Not on PyPI, and Node is not bundled |
| Files larger than about 2 GB | Not tried; the file is read into memory whole |

## Where the readers come from

`src/heka.ts`, `src/hekaTree.ts` and `src/bytes.ts` are copied from
[cerebro](https://cerebro.tonydefazio.com) (commit `1e0b2f23`), the DeFazio lab's analysis tools, where they are
tested against Igor Pro's reading of the lab's recordings. Same author and license.

`src/hekaAmp.ts` is written for this tool from HEKA's file-format notes; cerebro does not read the amplifier state.

`src/abf.ts` is written for this tool. Its field offsets are Axon's, taken from the pyABF project's reading of them
(swharden/pyABF, commit `3ad9cd6f`, MIT), and pyABF is the independent reader the ABF conversion is checked against.

## License

BSD 3-Clause. Copyright (c) 2026, Tony DeFazio.
