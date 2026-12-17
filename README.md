# nwb-roundtrip

Lossless conversion of patch-clamp recordings to [NWB](https://www.nwb.org). Lossless has one meaning here:

> Convert a recording to NWB, convert the NWB file back, and the new file is byte for byte the original.

The NWB file records the original's SHA-256, and `convert` rebuilds the original from the file it has just written
and compares before it reports success. A conversion that cannot be reversed exactly is an error, not a warning.

**State, 2026-12-17: an early version, not yet public.** PatchMaster bundles (`.dat`) and Axon `.abf` files
(ABF 1 and ABF 2) round-trip. See "What is and is not done" below before relying on it.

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
2. **`/scratch/nwb_roundtrip_residual`**, for everything else: headers, PatchMaster's trees (pulsed, stimulus,
   amplifier, solutions and the rest), an ABF file's header and sections (protocol, epochs, telegraphs, tags),
   padding, and any samples no header describes. Kept verbatim.

An ABF file holds its channels taking turns in one block (sample 1 of channel 1, sample 1 of channel 2, sample 2 of
channel 1 ...). Each channel of each sweep becomes its own series, and the map records the turn-taking, so the block
comes back in its original order.

`/scratch/nwb_roundtrip_map` (JSON) says where each run of bytes sits in the original. Nothing is stored twice.
Because the second place takes whatever the first does not, the conversion is lossless even for header fields this
tool does not understand, and for file versions it has not seen.

## Use

Needs Node 24 or later.

```
npm install
node src/cli.ts convert RECORDING.dat --utc-offset -05:00     # writes RECORDING.nwb, checks the round trip
node src/cli.ts convert RECORDING.abf --utc-offset -05:00     # the same for Axon files, ABF 1 or ABF 2
node src/cli.ts describe *.abf                                # what convert would write, and what the file leaves unsaid
node src/cli.ts restore RECORDING.nwb -o COPY.dat             # the original, byte for byte
node src/cli.ts verify *.dat *.abf                            # round trip each file; nothing is kept
node src/cli.ts --version
```

`--utc-offset` is required by `convert`: PatchMaster and ABF store the acquisition computer's clock with no time zone,
NWB requires one, and this tool does not guess. A file that holds no date at all (some old ABF files) is refused
until `--start YYYY-MM-DDTHH:MM:SS` gives one; `--start` is never used for a file that has its own.

An independent check in Python, sharing no code with the converter (needs `h5py` and `pynwb`):

```
python tools/restore_check.py RECORDING.nwb RECORDING.dat
```

## What is and is not done

| | State |
|---|---|
| PatchMaster bundle (one `.dat` holding data and trees), any sample type, either byte order, interleaved traces | Round trip works. Tested on the simulated fixture here and on one real 102 MB recording (PatchMaster v2x90.3). Big-endian and interleaved files: unit-tested on made-up bytes only; no real file tried |
| PatchMaster recording saved as separate files (`.dat`, `.pul`, `.pgf`, `.amp` ...) | **To do, after ABF.** PatchMaster leaves these when it crashes during a recording. cerebro has a repair tool for them (`heka-recover`); the plan is to bring it in here so such a recording can be repaired and converted (Tony, 2026-12-17) |
| Axon ABF 1 and ABF 2: 16-bit integer and float samples; gap-free, episodic and event-driven recordings; 1 to 16 channels | Round trip works. Run on the 83 sample files of the pyABF project (15 ABF 1, versions 1.3 to 1.84; 68 ABF 2, versions 2.0 to 2.9; written by Clampex 9.2 to 11.1): 83 of 83 rebuilt byte for byte. None of these is a recording of the lab's |
| ABF: the samples in SI units | For the same 83 files, every sample of every channel (data * conversion + offset) agrees with pyABF 2.3.8's reading to its float32 rounding, with the unit, the rate and the sweep count (`tools/abf_check.py`) |
| ABF: sweep start times | From the file's synch array where it has one. A file without one does not say when its sweeps began: they are placed end to end and each series says so (4 of the 83). Checked by hand on two files against the protocol's start-to-start interval, not against another reader |
| ABF: which clamp | `VoltageClampSeries` or `CurrentClampSeries` only where the amplifier telegraphed its mode to Clampex. Otherwise `PatchClampSeries` (the unit says current or voltage, the file does not say which clamp), or `TimeSeries` for a channel in neither amperes nor volts (temperature, pressure) |
| ABF 1 before version 1.6 (short header) | Round trip works (4 files). A gain telegraphed by the amplifier is not read for these: where the field sits in the short header is not confirmed. Each file's description says so |
| ABF: tags, the epoch table, the stimulus file, telegraphed capacitance and filter as NWB fields | Not done. All are in the residual, verbatim. Per-channel telegraph values are in each series' `comments` |
| Stimulus as NWB stimulus series | Not done. The stimulus tree is in the residual, verbatim, not decoded |
| Amplifier state per series (PatchMaster) | Decoded from the `.amp` tree or the series record (HEKA's `AmplTreeFile_v9.txt` and `PulsedFile_v9.txt`). In NWB's own fields: `gain`, `whole_cell_capacitance_comp`, `whole_cell_series_resistance_comp`, `resistance_comp_correction`, `bias_current`. In each series' `comments` (JSON, under `amplifier`): the liquid junction potential, pipette offset, holding, filters, C-fast amplitudes and time constant, Rs compensation on or off, serial number, and every other stored field under HEKA's name. A compensation that is switched off is written as 0, not as its dial's value. Checked on one real two-amplifier voltage-clamp recording (EPC 10 USB, v2x90.3). The current-clamp fields, Rs compensation switched on, and a single-amplifier file are tested on made-up bytes only |
| `capacitance_fast`, `capacitance_slow`, `resistance_comp_bandwidth`, `resistance_comp_prediction`, `bridge_balance`, `capacitance_compensation`, current-clamp `gain` (PatchMaster) | Not written: HEKA's notes define no stored value with that meaning (C-fast is stored as two amplitudes and a time constant). The related stored values are in `comments` |
| Valid NWB | `pynwb-validate` (pynwb 4.2.0): no errors on the PatchMaster fixture's file and on three ABF files' (one ABF 1, two ABF 2) |
| NWB Inspector 0.7.2 | One critical finding on the fixture's file: no `Subject`. One best-practice violation: no `cell_id`. The rest are suggestions (experimenter, institution ...). None of these is in a PatchMaster file. The same on one ABF 1 file's |
| DANDI's own validator | Not run |
| In a browser | Not done; the code runs under Node only so far |
| Python wrapper | Not done |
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
