# What is and is not done, in full

The short form is in the [README](../README.md#what-is-and-is-not-done). How each check was run is in
[validation.md](validation.md). "Not public" means a reader cannot repeat it.

It is written for someone who knows PatchMaster or Clampex, and uses those programs' names for things. An **NWB series** here is
one trace of one sweep. A **PatchMaster series** is a group of sweeps.

## PatchMaster: one `.dat` holding samples and trees

The round trip works.

| Run on | Result |
|---|---|
| Public files, two of them from PatchMaster Next ([sources and hashes](demonstration-public-patchmaster.md)) | 6 of 6 identical |
| Recordings two other laboratories published on Zenodo, 1.65 GB; the first two of its three records are from one laboratory ([sources and hashes](demonstration-zenodo-patchmaster.md)) | 24 of 26 identical; 2 refused, because their `.pul` was not published with them |
| Twelve recordings of March 2020, voltage and current clamp, version 0.6.0 ([hashes](demonstration-pna-2020.md)); not public | 12 of 12 identical, valid, and rebuilt by the script each file carries |
| Bundled recordings found on one lab computer, v2x73 of 2013 to v2x91 of 2021, version 0.1.1; 4.0 GB, 151,529 NWB series; not public. They may include the twelve | 166 of 166 identical |
| The two simulated recordings, in the repository: loose patch (made by cerebro) and a GnRH neuron in current clamp (made by gaba_excites) | identical |

- **Refused:** a file cut short, because its trees are at its end; PatchMaster Next 1.6 and later, recognized from the version inside the file.
- **Only on made-up bytes:** big-endian files, and traces whose samples are interleaved.
- **Not tried:** files over about 2 GB; PatchMaster Next 1.1 to 1.4.

### Samples in SI units

An NWB series' `conversion` is the scale PatchMaster stores with the trace.

- **Compared with PatchMaster's own limits** (`tools/scale_check.py`). PatchMaster stores the smallest and largest value of each
  trace. Of the 6,796 traces in the 30 public files, 6,707 have those limits in the NWB file to one part in a thousand, 48 have
  none stored, and 41 differ: all 38 of `Evoked_APs.dat`, by up to 64 mV, and 3 of `Nov2317A.dat`, where 1, 1 and 45
  samples of 100,900 lie outside them. In `Evoked_APs.dat` the file
  disagrees with itself about the current: its protocol holds at -140 pA and steps to 100 pA, the limits stored are about -138 to
  99 pA, and its samples times the scale stored with the trace are about -2 to 5 pA. The scale looks right: all 76 limits
  are whole digitizer steps of it. But no stretch of the file holds samples with those limits, so the samples PatchMaster
  measured are not in the file. What was done to them it does not say, and its numbers are not to be relied on. From 0.8.0 the
  converter makes this comparison on every PatchMaster file and warns when it fails
  ([the decision](adr/2027-01-01-dc58-a-patchmaster-file-whose-numbers-disagree-with-the-limits-it.md)).
- **Our own tests** put scales and samples of our choosing into the simulated recording (voltage clamp, current clamp, and 16-bit,
  32-bit integer and 32-bit float samples). They test the arithmetic, not what the scale means in a real recording.
- **No other reader's numbers have been compared.** Public readers exist (pyHEKA and others) and have not been run.

**Leak subtraction.** PatchMaster stores a trace recorded with leak pulses already leak-subtracted, and keeps the leak responses as
traces of their own: 542 of each in four of the public files. Every converted file says which are which: a leak response in
the series' `description`, a subtracted trace in its `comments` (`leakTraces_subtractedByPatchMaster`). Do not subtract
the leak again. The same comments give the number of sweeps averaged, when it is more than one.

PatchMaster also stores a **zero offset** for some traces (977 of the 1,993 in the six files of HEKA, Modified-EFEL and pyHEKA).
It is in the series' `comments` as `zeroData_not_applied` and is not subtracted; the NWB file's notes say so. PatchMaster
subtracts it on its screen and in its exports when "Subtract Zero Offset" is on, and some readers always apply it.

### When each sweep began

An NWB series' start is its sweep's time, plus the start of its time axis.

- **Two recipes.** HEKA's notes give one for the Mac and one for Windows, 6 h 28 min 16 s apart. The Windows one is used, and code
  that follows the other (Igor procedures, for example) gives earlier times. What supports it: in three recordings that are not
  public the last sweep ends minutes before the file was last written; and in twelve of the public ones the rig's clock had been
  reset to the start of 2006, and this recipe puts all twelve on January 1, from 01:36, where the other puts eleven of them on
  December 31, 2005, before the reset. Lengths of time between sweeps are the same by both.

- **A sweep with no clock time.** 248 sweeps in three of HEKA's demonstration files hold a fraction of a second where the
  time should be. They are given the time of the PatchMaster series they are in, so the sweeps of such a series share one start. `verify`,
  `convert`, the series' `comments` and the file's notes say so.
- **Clock times that cannot be right are written as the file gives them, and said.** HEKA's public `FMN_DemoData.dat` joins
  recordings whose clocks run from 1956 to 2024. Versions before 0.7.1 subtracted its stamps before HEKA's step that adds 2^32
  seconds to some of them, and put 410 of its 852 NWB series 136 years late. No other public file is affected. A file
  joined like this one should be converted again. Two of its series, 46 sweeps, have stamps that HEKA's recipe puts in
  1956, before any PatchMaster. From 0.7.2 such a clock does not set the session's start: the session starts at the
  earliest clock time that can be right (here 2004-08-24), and those sweeps keep their own clock, so they start before
  it (NWB Inspector reports each as a negative start). Before 0.7.2 the session started in 1956. Each sweep's time is the
  same either way; only the time it is counted from moves. `tools/clock_check.py` works every start out again in Python: 6,500 starts
  in the 30 public files, none wrong.
- **A trace's own time offset** (817 traces in 24 of the public files, at most half a sample) is in the series' `comments` and
  is not added.

### Amplifier settings

Decoded from the `.amp` tree or the series record, by HEKA's `AmplTreeFile_v9.txt` and `PulsedFile_v9.txt`. The later v1000
notes give the same offsets; [a copy of both](https://github.com/swharden/HEKA-File-Format) is on GitHub.

| Written as | Fields |
|---|---|
| NWB's own fields, voltage clamp | `gain`; `capacitance_slow` and `whole_cell_capacitance_comp`, both PatchMaster's C-slow ([why](adr/2026-12-18-8ae1-patchmaster-s-c-slow-is-written-as-nwb-s-capacitance-slow.md)); `whole_cell_series_resistance_comp`; `resistance_comp_correction`; `capacitance_fast`, the sum of the two stored C-fast amplitudes ([why](adr/2026-12-17-2b7b-nwb-s-capacitance-fast-is-the-sum-of-patchmaster-s-two-c-fas.md)) |
| NWB's own fields, current clamp | `bias_current`; `capacitance_compensation`, the same C-fast sum ([why](adr/2026-12-18-fe3f-the-questions-open-on-2026-12-18-are-settled-as-recommended.md)); `bridge_balance`, below |
| The extension's fields | junction potential and pipette offset; in voltage clamp also the filter bandwidth, the holding potential, the two C-fast amplitudes and their time constant |
| Each series' `comments` (JSON, under `amplifier`) | all of these, compensation on or off, the serial number, and every other stored field under HEKA's name |

- Series-resistance compensation, the bridge and C-slow are written as 0 when switched off, not as the dial's value. The C-fast
  of current clamp, and the series resistance that goes with C-slow, are left out then.
- **Read back** with pynwb, which shows that they were written and not that they are right, on two real recordings: two amplifiers in voltage clamp (EPC 10 USB, v2x90.3), and voltage and
  current clamp in one file (v2x91).
- **Series-resistance compensation switched on in voltage clamp** is in 28 series of the public `FMN_DemoData.dat`, written as
  61.1 percent. Nobody has compared it with a setting known to be true.
- **Not written:** `resistance_comp_bandwidth`, `resistance_comp_prediction` and a current-clamp `gain`. HEKA's notes define
  no stored value with that meaning.
- **A liquid junction potential that is not 0 may already have been corrected for** while recording (HEKA's manual, on LJ and
  Auto V0). Do not subtract it again without checking.

### The bridge balance is an assumption

`bridge_balance` is the stored `sRsValue`, in ohms, when `sRsOn` is set, and 0 when it is not. The file says that this is
assumed. What it rests on:

- In current clamp "series resistance compensation will act as a bridge compensation"
  ([PatchMaster Next manual](https://www.heka.com/downloads/software/manual/m_PM_Next.pdf), section 4.3, page 58; the
  [EPC 10 manual](https://www.heka.com/downloads/hardware/manual/m_epc10.pdf) says the same).
- The trace's value of that name is the "Compensated Series resistance value" (the same PatchMaster Next manual). HEKA's
  format notes name the amplifier's field and do not define it.
- In voltage-clamp recordings with the compensation on (86 traces, two settings, not public) it is the fraction compensated times
  the series resistance.
- In the twelve recordings of March 2020, 890 of 910 current-clamp series store a value that is not 0 (4.0 to 13.9 megohms). In
  those we looked at, whose number was not recorded, it is 95 percent of the stored series resistance. The experimenter, who is the tool's
  author, remembers 95 percent as the setting. There is no written note.

Another converter, [x-to-nwb](https://github.com/byte-physics/x-to-nwb), writes the whole series resistance, 1 / `sGSeries`,
whether or not compensation is on, so its number differs (by 5 percent here). 
The only public evidence is `FMN_DemoData.dat` (PatchMaster Next 1.5.0, another amplifier): its 84 current-clamp series with the
bridge on all hold one value, 3.46 megohms, which is the fraction times the series resistance the amplifier stored. What was
set there is not known. [The decision](adr/2026-12-18-49a8-in-current-clamp-patchmaster-s-srsvalue-is-written-as-nwb-s.md).

### The stimulus

Not done. The stimulus tree is kept as bytes and is not decoded.

## PatchMaster: separate files left by a crash

The round trip works on the one real recording tried (v2x92, not public): a `.dat` of 89.8 MB and six parts, all seven files
identical, by this tool and by `tools/restore_check.py`.

- Name the `.dat`. The parts beside it (`NAME.pul`, `NAME.pgf`, `NAME.amp` ...) go into the same NWB file, each whole.
- The traces the `.pul` describes are series. Samples written after the `.pul` was last saved are in no trace: 82.2 MB here.
  They are kept as bytes and **not** presented as a series, and the file says how many there are. Nothing is repaired.
- **Not tried:** one with several traces, or interleaved. [The decision](adr/2026-12-18-fe3f-the-questions-open-on-2026-12-18-are-settled-as-recommended.md).

## Axon ABF 1 and ABF 2

The round trip works: 16-bit integers and floats; gap-free, episodic and event-driven recordings; 1 to 16 channels.

| Run on | Result |
|---|---|
| The 83 sample files of the pyABF project: 15 ABF 1 (1.3 to 1.84), 68 ABF 2 (2.0 to 2.9); 74 name Clampex 9.2 to 11.1, the rest AxoScope, AXENGN, Fetchex or no program ([hashes](demonstration.md)) | 83 of 83 identical |
| Two ABF 1.84 recordings from a lab, version 0.5.1; not public | 2 of 2 identical |

A file cut short converts and comes back as it was. Its whole sweeps become series, a part of a sweep at the end is kept as
bytes, and `convert` and `verify` say so.

| What | State |
|---|---|
| Samples in SI units | On the 83 files every sample agrees with pyABF 2.3.8 to its float32 rounding, with the unit, rate and sweep count, and with Neo 0.14.6. Our field offsets came from pyABF; Neo's reading of samples is its own |
| Sweep starts | From the file's synch array. The 1,783 sweeps of the 70 files that have one agree with Neo. The other 13 do not say when sweeps began; 4 of them have more than one sweep, which are placed end to end and say so |
| Which clamp | Stated only where the amplifier reported its mode to Clampex ("telegraphed" it). Otherwise `PatchClampSeries`, or `TimeSeries` for a channel in neither amperes nor volts |
| ABF 1 before 1.6 | 4 files, identical. A telegraphed gain is not read: its place in the short header is not confirmed. Each file says so |
| Tags | An `AnnotationSeries`. The 31 tags in 10 files agree with pyABF's, but for one ABF 1 file with four channels, where pyABF's time is half of what the header's time unit gives; the header's is written. Neo's times were not used: in at least one file they lie past the end of the recording |
| Amplifier settings | The low-pass filter, as `lowpass_filter_bandwidth`, where the amplifier reported it. The reported gain is in the scale and the `comments`, not in NWB's `gain` |
| Stimulus file; telegraphed capacitance as NWB fields | Not done. Kept as bytes; the other telegraph values are in each series' `comments` |

### The command

An ABF file stores the table Clampex made the command from, not the command. Every output's table is in `/general/stimulus`,
as stored. A waveform is made from it only for step protocols with whole sweeps of one length, no user list and no
alternating outputs ([the decision](adr/2026-12-17-9a90-a-command-waveform-is-written-only-where-the-abf-epoch-table.md));
otherwise the reason is given.

- On the 83 files the 1,341 command series made agree with pyABF's, whose rules for steps are the ones used here. For the 67
  from ABF 1 files only the epochs are compared.
- Neo makes the commands of ABF 2 files with its own code. Of those 1,274, 1,260 are the same at every sample. The other 14
  (`DM1_0000.abf`, `DM1_0001.abf`) differ outside the epochs only, where the output is set to stay at its last level, a setting
  Neo does not read.
- On three voltage-clamp files the recorded current jumps 2 to 3 samples after each step.
- **Not checked** against Clampex. **Not made:** ramps and trains.

### Which stimulus drove which response

Written only as the person converting states it, with NeuroConv's names, into NWB's `IntracellularRecordingsTable`. Read back
with pynwb on three of pyABF's files. **Not checked** against a pairing known to be true from a rig, or against a file
NeuroConv made. The tables above the recordings table (simultaneous, sequential ...) are not written.

## Valid NWB

| Validator | Run on | Found |
|---|---|---|
| `pynwb-validate` (pynwb 4.2.0, NWB 2.11.0), the extension's schema included | the simulated recording, the 30 public PatchMaster recordings that convert, and all 83 public ABF files (2027-01-01) | no errors |
| Plain pynwb, nothing installed | one real PatchMaster recording, one ABF 2 file | the extension's types open and its fields read back |
| NWB Inspector 0.7.2, its DANDI settings, subject given and no cell ID (2027-01-01) | the simulated recording, two public ABF files, HEKA's `Evoked_APs.dat` | nothing critical, so nothing that blocks an upload. Best-practice violation: no `cell_id`. Suggestions: experimenter, institution and the like |
| NWB Inspector 0.7.2 | the simulated recording, one ABF 1 file | one critical finding: no `Subject`. One best-practice violation: no `cell_id`. Suggestions: experimenter, institution and the like. No recording holds these |
| `dandi validate` (dandi 0.82.0), outside a Dandiset | the simulated recording, one ABF 2 file (version 0.2.0); one real PatchMaster recording with subject and cell ID given (0.3.0) | no `Subject` and no `cell_id`; with them given, only "not inside a Dandiset" |

## In a browser

The page runs the same converter, in a Web Worker on the visitor's computer, and uploads nothing
([the decision](adr/2026-12-18-ded9-the-page-runs-the-converter-itself-on-the-visitor-s-computer.md)).

| Browser | Recordings | Result |
|---|---|---|
| Headless Chromium (`scripts/site-check.mjs`) | the simulated one; six public PatchMaster files and two public ABF 2 files, 0.1 to 12.7 MB | identical; no console error, no request elsewhere |
| Firefox 162 and Safari 26.6, once by hand, with a version that was not recorded (0.6.2 or later) | the simulated one only | identical |

## Python wrapper

`python/nwb_roundtrip` (0.3.0) runs the command from Python, so the files are the command's. Standard library only; needs
Node 24. Tested on the simulated recording. Not on PyPI, and Node is not bundled.
