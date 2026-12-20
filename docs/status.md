# What is and is not done, in full

The short form is in the [README](../README.md#what-is-and-is-not-done). How each check was run is in
[validation.md](validation.md). "Not public" means a reader cannot repeat it.

## PatchMaster: one `.dat` holding samples and trees

The round trip works.

| Run on | Result |
|---|---|
| Public files, two of them from PatchMaster Next ([sources and hashes](demonstration-public-patchmaster.md)) | 6 of 6 identical |
| Recordings three groups published on Zenodo, 1.53 GB ([sources and hashes](demonstration-zenodo-patchmaster.md)) | 24 of 26 identical; 2 refused, because their `.pul` was not published with them |
| Twelve recordings of March 2020, voltage and current clamp, version 0.6.0 ([hashes](demonstration-pna-2020.md)); not public | 12 of 12 identical, valid, and rebuilt by the script each file carries |
| Bundled recordings found on one lab computer, v2x73 of 2013 to v2x91 of 2021, version 0.1.1; 4.0 GB, 151,529 NWB series; not public. They may include the twelve | 166 of 166 identical |
| The simulated recording, in the repository | identical |

- **Refused:** a file cut short, because its trees are at its end; PatchMaster Next 1.6 and later, by name.
- **Only on made-up bytes:** big-endian files, and traces whose samples are interleaved.
- **Not tried:** files over about 2 GB; PatchMaster Next 1.1 to 1.4.

### Samples in SI units

A series' `conversion` is the scale PatchMaster stores with the trace. Our tests hold it to values worked out by hand, for
voltage clamp, current clamp, and 16-bit, 32-bit integer and 32-bit float samples. **No other reader's numbers have been
compared.**

PatchMaster also stores a **zero offset** for some traces (977 of the 1,993 in the six files of HEKA, Modified-EFEL and pyHEKA).
It is in the series' `comments` as `zeroData_not_applied` and is not subtracted; the NWB file's notes say so. PatchMaster
subtracts it on its screen and in its exports when "Subtract Zero Offset" is on, and some readers always apply it.

### When each sweep began

A series' start is its sweep's time, plus the start of its time axis.

- **A sweep with no clock time.** 248 sweeps in three of HEKA's demonstration files hold a fraction of a second where the
  time should be. They are given the time of the series they are in, so the sweeps of such a series share one start. `verify`,
  `convert`, the series' `comments` and the file's notes say so.
- **A trace's own time offset** (94 traces in three of the public files, half a sample each) is in the series' `comments` and
  is not added.

### Amplifier settings

Decoded from the `.amp` tree or the series record, by HEKA's `AmplTreeFile_v9.txt` and `PulsedFile_v9.txt`. The later v1000
notes give the same offsets; [a copy of both](https://github.com/swharden/HEKA-File-Format) is on GitHub.

| Written as | Fields |
|---|---|
| NWB's own fields, voltage clamp | `gain`; `capacitance_slow` and `whole_cell_capacitance_comp`, both PatchMaster's C-slow ([why](adr/2026-12-18-8ae1-patchmaster-s-c-slow-is-written-as-nwb-s-capacitance-slow.md)); `whole_cell_series_resistance_comp`; `resistance_comp_correction`; `capacitance_fast`, the sum of the two stored C-fast amplitudes ([why](adr/2026-12-17-2b7b-nwb-s-capacitance-fast-is-the-sum-of-patchmaster-s-two-c-fas.md)) |
| NWB's own fields, current clamp | `bias_current`; `capacitance_compensation`, the same C-fast sum ([why](adr/2026-12-18-fe3f-the-questions-open-on-2026-12-18-are-settled-as-recommended.md)); `bridge_balance`, below |
| The extension's fields | junction potential, pipette offset and filter bandwidth; in voltage clamp also the holding potential, the two C-fast amplitudes and their time constant |
| Each series' `comments` (JSON, under `amplifier`) | all of these, compensation on or off, the serial number, and every other stored field under HEKA's name |

- A compensation that is switched off is written as 0, not as its dial's value.
- **Checked** with pynwb on two real recordings: two amplifiers in voltage clamp (EPC 10 USB, v2x90.3), and voltage and
  current clamp in one file (v2x91).
- **Only on made-up bytes:** series-resistance compensation switched on in voltage clamp.
- **Not written:** `resistance_comp_bandwidth`, `resistance_comp_prediction` and a current-clamp `gain`. HEKA's notes define
  no stored value with that meaning.
- **A liquid junction potential that is not 0 may already have been corrected for** while recording (HEKA's manual, on LJ and
  Auto V0). Do not subtract it again without checking.

### The bridge balance is an assumption

`bridge_balance` is the stored `sRsValue`, in ohms, when `sRsOn` is set, and 0 when it is not. The file says that this is
assumed. What it rests on:

- In current clamp "series resistance compensation will act as a bridge compensation"
  ([PatchMaster Next manual](https://www.heka.com/downloads/software/manual/m_PM_Next.pdf), section 4.14; the
  [EPC 10 manual](https://www.heka.com/downloads/hardware/manual/m_epc10.pdf) says the same).
- The trace's value of that name is the "Compensated Series resistance value" (the same PatchMaster Next manual). HEKA's
  format notes name the amplifier's field and do not define it.
- In the twelve recordings of March 2020 it is 95 percent of the stored series resistance. The experimenter, who is the tool's
  author, remembers 95 percent as the setting. There is no written note.

Another converter, [x-to-nwb](https://github.com/byte-physics/x-to-nwb), writes the whole series resistance, 1 / `sGSeries`,
whether or not compensation is on, so its number differs (by 5 percent here). Not checked on another amplifier or
PatchMaster version. [The decision](adr/2026-12-18-49a8-in-current-clamp-patchmaster-s-srsvalue-is-written-as-nwb-s.md).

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
| Tags | An `AnnotationSeries`. The 31 tags in 10 files agree with pyABF's, but for one ABF 1 file with four channels, where pyABF's time is half of what the header's time unit gives |
| Stimulus file; telegraphed capacitance as NWB fields | Not done. Kept as bytes; telegraph values are in each series' `comments` |

### The command

An ABF file stores the table Clampex made the command from, not the command. Every output's table is in `/general/stimulus`,
as stored. A waveform is made from it only for step protocols with whole sweeps of one length, no user list and no
alternating outputs ([the decision](adr/2026-12-17-9a90-a-command-waveform-is-written-only-where-the-abf-epoch-table.md));
otherwise the reason is given.

- On the 83 files the 1,341 command series made agree with pyABF's, whose rules for steps are the ones used here. For the 67
  from ABF 1 files only the epochs are compared.
- On three voltage-clamp files the recorded current jumps 2 to 3 samples after each step.
- **Not checked** against Clampex. **Not made:** ramps and trains.

### Which stimulus drove which response

Written only as the person converting states it, with NeuroConv's names, into NWB's `IntracellularRecordingsTable`. Checked
with pynwb on three of pyABF's files. **Not checked** against a pairing known to be true from a rig, or against a file
NeuroConv made. The tables above the recordings table (simultaneous, sequential ...) are not written.

## Valid NWB

| Validator | Run on | Found |
|---|---|---|
| `pynwb-validate` (pynwb 4.2.0, NWB 2.11.0), the extension's schema included | the simulated recording, real PatchMaster recordings, one ABF 1 and one ABF 2 file | no errors |
| Plain pynwb, nothing installed | one real PatchMaster recording, one ABF 2 file | the extension's types open and its fields read back |
| NWB Inspector 0.7.2 | the simulated recording, one ABF 1 file | one critical finding: no `Subject`. One best-practice violation: no `cell_id`. Suggestions: experimenter, institution and the like. No recording holds these |
| `dandi validate` (dandi 0.82.0), outside a Dandiset | the simulated recording, one ABF 2 file (version 0.2.0); one real PatchMaster recording with subject and cell ID given (0.3.0) | no `Subject` and no `cell_id`; with them given, only "not inside a Dandiset" |

## In a browser

The page runs the same converter, in a Web Worker on the visitor's computer, and uploads nothing
([the decision](adr/2026-12-18-ded9-the-page-runs-the-converter-itself-on-the-visitor-s-computer.md)).

| Browser | Recordings | Result |
|---|---|---|
| Headless Chromium (`scripts/site-check.mjs`) | the simulated one; six public PatchMaster files and two public ABF 2 files, 0.1 to 12.7 MB | identical; no console error, no request elsewhere |
| Firefox 162 and Safari 26.6, once by hand, version 0.6.2 or later | the simulated one only | identical |

## Python wrapper

`python/nwb_roundtrip` (0.3.0) runs the command from Python, so the files are the command's. Standard library only; needs
Node 24. Tested on the simulated recording. Not on PyPI, and Node is not bundled.
