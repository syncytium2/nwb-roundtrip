# The same ABF files through NeuroConv

Run on 2027-01-01 with NeuroConv 0.11.0, Neo 0.14.6 and pyABF 2.3.8, on the 83 public ABF files of the pyABF project. Repeat it
with (`neuroconv[abf]` is needed in that environment):

    PYTHONPATH=PYABF/src ~/.venvs/nwb/bin/python tools/neuroconv_compare.py PYABF/data/abfs OUTDIR --ours FOLDER

FOLDER holds this tool's own NWB files of the same recordings, each made with

    node src/cli.ts convert NAME.abf -o FOLDER/NAME.abf.nwb --time-zone UTC --unpaired

We used the interface NeuroConv recommends, `AxonIntracellularInterface`, one channel at a time, with the stimulus it can rebuild
from the protocol (`stimulus_command`). Without that option it writes none, unless
the command was recorded on a channel of its own, which it can take instead (`stimulus_channel_name`); that is the better source where it exists.
The other channels have no stimulus here: 29 are in ABF 1 files, which that option does not take, and the rest have no matching output or gave an error.

## What was found

| | NeuroConv |
|---|---|
| Files converted | 83 of 83 (149 channels) |
| Samples of the channels in volts or amperes, against pyABF's | 140 of 140 agree |
| Amplifier gain and filter, where an ABF 2 file records them (63 channels, 56 files) | not written |
| The original file | not kept, and NeuroConv does not say it is |

The stimulus it rebuilt, against pyABF's (they agree when no sample is more than 0.01 of the unit apart). The counts are of command
outputs, not of files: one file can have several.

| What the command output uses | Outputs | Files | NeuroConv agrees |
|---|---|---|---|
| Steps only | 42 | 33 | 40 |
| Steps whose levels a Clampex user list sets | 3 | 3 | 0, against the command the file recorded |
| Ramps | 20 | 19 | 0 |
| Pulse, triangle, cosine or biphasic trains | 6 | 6 | 0 |
| A stimulus file, which the ABF only names | 4 | 4 | 0 (for one, pyABF did not have the file either) |
| Nothing: the output was off | 17 | 14 | 16 |
| Nothing: the output was on, with no epoch switched on | 2 | 2 | 2 |

NeuroConv takes the stimulus from Neo, which gives every epoch one level and does not look at the epoch's kind
([`read_raw_protocol`](https://github.com/NeuralEnsemble/python-neo/blob/master/neo/rawio/axonrawio.py)), so a ramp becomes a flat
step at its last level. Neo's own text says that complex protocols may not be rebuilt perfectly. The two step outputs that differ
(`DM1_0000.abf`, `DM1_0001.abf`) are set to stay at their last level, which Neo does not read.

[A change proposed to Neo](https://github.com/NeuralEnsemble/python-neo/pull/1963) (open on 2027-01-01) draws ramps and trains,
keeps the last level where the protocol says so, reads ABF 1 protocols, and warns about user lists.

pyABF's stimulus is a second reading of the protocol, not a recording of what was sent. Two kinds of file let the recording itself
decide:

- **User lists.** A Clampex user list replaces a step's level from sweep to sweep. Neither Neo nor pyABF applies it, so the two
  agree with each other and both are wrong. `171117_HFMixFRET.abf`, `19212027.abf` and `2020_03_02_0000.abf` recorded the command
  on a channel of its own, and it follows the list. In the second sweep of `171117_HFMixFRET.abf` the list says +180 mV, the
  recorded command is +179 mV, and the stimulus NeuroConv rebuilds is -80 mV. Given the recorded channel instead
  (`stimulus_channel_name`), NeuroConv writes the recorded command for all three (run 2027-01-01). At most the two are 259 mV, 56 mV and 52 pA apart.
- **A ramp.** In `model_vc_ramp.abf` (a model cell in voltage clamp, protocol "Cm ramp") the recorded current jumps and then
  slopes for the whole ramp, as a capacitance and a resistance answer one; after a step it would settle and stay flat. The page draws it.

One of the 20 ramps, `user-list-durations.abf`, also has a user list, which pyABF ignores; NeuroConv draws its ramp flat all the same.

## What nwb-roundtrip does with the same files

Of the 45 outputs that used steps it drew 42, all of which agree with pyABF's, and left out the 3 that a user list varies. That
they agree is less than it seems, because its rules for steps are pyABF's. (Neo's own code agrees with 1,260 of this tool's 1,274 ABF 2 command sweeps: [validation](validation.md).) The 2 outputs with no epoch switched on
(`14o08011_ic_pair.abf`, `sine sweep magnitude 20.abf`) it also left out. It drew none of the others. For those it writes the protocol's table and no trace
([the decision](adr/2026-12-17-9a90-a-command-waveform-is-written-only-where-the-abf-epoch-table.md)). The low-pass filter goes in
NWB's own field; the amplifier's gain is in the series' comments, not in a field of NWB's.

## What this does not show

- Anything about PatchMaster files: NeuroConv lists no interface for them.
- NeuroConv's other interface for tags (`AxonEventsInterface`) and its tables for repeats and conditions were not run.
- x-to-nwb, NWB GUIDE and PatchView were not run.

## Where the page's side-by-side table comes from

Read on 2027-01-01. Only the samples and stimuli of NeuroConv were run.

- **NeuroConv 0.11.0** (December 17, 2026): its installed source and documentation. `AxonIntracellularInterface` takes a recorded
  command (`stimulus_channel_name`) and pairs it with the response, and groups sweeps by `repetition` and `condition`. It has no
  interface for PatchMaster; [a developer writes that one is being worked on](https://github.com/catalystneuro/neuroconv/issues/2289).
- **NWB GUIDE 1.1.0** (March 2026): its [list of interfaces](https://github.com/NeurodataWithoutBorders/nwb-guide/blob/main/src/supported_interfaces.json)
  has none for ABF or PatchMaster.
- **[x-to-nwb](https://github.com/byte-physics/x-to-nwb) 0.2.2** ([December 2020](https://pypi.org/project/x-to-nwb/)). Its README says
  "Patchmaster version 2x90". For ABF it writes pyABF's command, so ramps, trains and stimulus files are drawn, and user lists are
  not applied; it takes a recorded command for ABF 1 only (`--stimulusChannelName`). For PatchMaster (`DatConverter.py`,
  `hr_stimsetgenerator.py`, `hr_segments.py`) it draws steps, ramps, square waves and chirps; it stops on leak traces and averaged traces, makes no stimulus when more than one output
  is used, and draws a ramp from 0, where HEKA's manual has it start at the level before. It requires h5py below 3, whose last release, 2.10.0, has
  ready-made builds up to Python 3.8; that it will not install on a later Python is inferred, not tried. It writes no tables for repeats or conditions.
- **[PatchView](https://github.com/ZeitgeberH/patchview)**: its README and `PVdat2NWB.py`.
- **PatchMaster Next 1.6**: HEKA's 1.6.0 release notes (December 15, 2025) say that the format changed and that converting an older
  file keeps a backup of it.
- **DANDI's upload program** leaves out files it does not recognize, outside BIDS datasets, unless given `--allow-any-path`.
