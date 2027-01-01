# The same ABF files through NeuroConv

Run on 2027-01-01 with NeuroConv 0.11.0, Neo 0.14.6 and pyABF 2.3.8, on the 83 public ABF files of the pyABF project. Repeat it
with (`neuroconv[abf]` is needed in that environment):

    PYTHONPATH=PYABF/src ~/.venvs/nwb/bin/python tools/neuroconv_compare.py PYABF/data/abfs OUTDIR --ours FOLDER

We used the interface NeuroConv recommends, `AxonIntracellularInterface`, one channel at a time, with the stimulus it can rebuild
from the protocol (`stimulus_command`). Without that option it writes none, unless
the command was recorded on a channel of its own, which it can take instead (`stimulus_channel_name`); that is the better source where it exists.
The other channels have no stimulus here: 29 are in ABF 1 files, which that option does not take, and the rest have no matching output or gave an error.

## What was found

| | NeuroConv |
|---|---|
| Files converted | 83 of 83 (149 channels) |
| Samples of the channels in volts or amperes, against pyABF's | 140 of 140 agree |
| Amplifier gain and filter, where Clampex recorded them (63 channels, 56 files) | not written |
| The original file | not kept, and NeuroConv does not say it is |

The stimulus it rebuilt, against pyABF's (they agree when no sample is more than 0.01 of the unit apart):

| What the command output uses | Outputs | Files | Agree |
|---|---|---|---|
| Steps only | 47 | 38 | 45 |
| Ramps | 20 | 19 | 0 |
| Pulse, triangle, cosine or biphasic trains | 6 | 6 | 0 |
| A stimulus file, which the ABF only names | 4 | 4 | 0 (for one, pyABF did not have the file either) |
| Nothing: the output was off | 17 | 14 | 16 |

NeuroConv takes the stimulus from Neo, which gives every epoch one level and does not look at the epoch's kind
([`read_raw_protocol`](https://github.com/NeuralEnsemble/python-neo/blob/master/neo/rawio/axonrawio.py)), so a ramp becomes a flat
step at its last level. Neo's own text says that complex protocols may not be rebuilt perfectly. The two step outputs that differ
(`DM1_0000.abf`, `DM1_0001.abf`) are set to stay at their last level, which Neo does not read.

pyABF's stimulus is a second reading of the protocol, not a recording of what was sent. For one file the recording itself
decides. In `model_vc_ramp.abf` (a model cell in voltage clamp, protocol "Cm ramp") the recorded current jumps and then slopes, as
a capacitance and a resistance answer a ramp; a flat step would give a flat current. The page draws it.

## What nwb-roundtrip does with the same files

Of the 47 outputs that used steps only it drew 42, all of which agree with pyABF's, and left out 5: three whose protocol a user list
varies, one with no step switched on, and one in `sine sweep magnitude 20.abf`. That they agree is less than it seems, because its rules
for steps are pyABF's. It drew none of the others. For those it writes the protocol's table and no trace
([the decision](adr/2026-12-17-9a90-a-command-waveform-is-written-only-where-the-abf-epoch-table.md)). The low-pass filter goes in
NWB's own field; the amplifier's gain is in the series' comments, not in a field of NWB's.

## What this does not show

- Anything about PatchMaster files: NeuroConv lists no interface for them.
- NeuroConv's other interface for tags (`AxonEventsInterface`) and its tables for repeats and conditions were not run.
- x-to-nwb, NWB GUIDE and PatchView were not run. What the page says of the first two is from their documentation and source, read on
  2027-01-01: NWB GUIDE's [list of interfaces](https://github.com/NeurodataWithoutBorders/nwb-guide/blob/main/src/supported_interfaces.json)
  has none for ABF or PatchMaster; x-to-nwb 0.2.2 ([December 2020](https://pypi.org/project/x-to-nwb/)) writes the stimulus of both.
