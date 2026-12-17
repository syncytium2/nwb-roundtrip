# nwb-roundtrip

Lossless conversion of patch-clamp recordings to [NWB](https://www.nwb.org). Lossless has one meaning here:

> Convert a recording to NWB, convert the NWB file back, and the new file is byte for byte the original.

The NWB file records the original's SHA-256, and `convert` rebuilds the original from the file it has just written
and compares before it reports success. A conversion that cannot be reversed exactly is an error, not a warning.

**State, 2026-12-17: an early version, not yet public.** PatchMaster bundles (`.dat`) work. Axon `.abf` is not
started. See "What is and is not done" below before relying on it.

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
   amplifier, solutions and the rest), padding, and any samples no header describes. Kept verbatim.

`/scratch/nwb_roundtrip_map` (JSON) says where each run of bytes sits in the original. Nothing is stored twice.
Because the second place takes whatever the first does not, the conversion is lossless even for header fields this
tool does not understand, and for file versions it has not seen.

## Use

Needs Node 24 or later.

```
npm install
node src/cli.ts convert RECORDING.dat --utc-offset -05:00     # writes RECORDING.nwb, checks the round trip
node src/cli.ts restore RECORDING.nwb -o COPY.dat             # the original, byte for byte
node src/cli.ts verify *.dat                                  # round trip each file; nothing is kept
node src/cli.ts --version
```

`--utc-offset` is required by `convert`: PatchMaster stores the acquisition computer's clock with no time zone, NWB
requires one, and this tool does not guess.

An independent check in Python, sharing no code with the converter (needs `h5py` and `pynwb`):

```
python tools/restore_check.py RECORDING.nwb RECORDING.dat
```

## What is and is not done

| | State |
|---|---|
| PatchMaster bundle (one `.dat` holding data and trees), any sample type, either byte order, interleaved traces | Round trip works. Tested on the simulated fixture here and on one real 102 MB recording (PatchMaster v2x90.3). Big-endian and interleaved files: unit-tested on made-up bytes only; no real file tried |
| PatchMaster recording saved as separate files (`.dat`, `.pul`, `.pgf`, `.amp` ...) | Not done |
| Axon ABF 1 and ABF 2 | Not started |
| Stimulus as NWB stimulus series | Not done. The stimulus tree is in the residual, verbatim, not decoded |
| Amplifier state per sweep (bridge balance, compensation, junction potential ...) | Not decoded. The amplifier tree is in the residual, verbatim. A few per-trace values (C-slow, Rs, holding, bandwidth) are in each series' `comments` |
| Valid NWB | `pynwb-validate` (pynwb 4.2.0): no errors on the fixture's file |
| NWB Inspector 0.7.2 | One critical finding on the fixture's file: no `Subject`. One best-practice violation: no `cell_id`. The rest are suggestions (experimenter, institution ...). None of these is in a PatchMaster file |
| DANDI's own validator | Not run |
| In a browser | Not done; the code runs under Node only so far |
| Python wrapper | Not done |
| Files larger than about 2 GB | Not tried; the file is read into memory whole |

## Where the readers come from

`src/heka.ts`, `src/hekaTree.ts` and `src/bytes.ts` are copied from
[cerebro](https://cerebro.tonydefazio.com) (commit `1e0b2f23`), the DeFazio lab's analysis tools, where they are
tested against Igor Pro's reading of the lab's recordings. Same author and license.

## License

BSD 3-Clause. Copyright (c) 2026, Tony DeFazio.
