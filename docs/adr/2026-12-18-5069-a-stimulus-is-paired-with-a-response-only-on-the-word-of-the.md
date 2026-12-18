# ADR 2026-12-18-5069: A stimulus is paired with a response only on the word of the person converting

Status: Accepted, 2026-12-18

Decided by Tony DeFazio, 2026-12-18. Asked whether to build the pairing as stated inputs with NeuroConv's names, written
to NWB's intracellular recordings table, with a recorded monitor channel accepted as a stimulus, he answered: "Sounds
like another adr. Go ahead and consider batch mode decisions for the user."

It carries out point 3 of
[the decision of the same day](2026-12-18-fe3f-the-questions-open-on-2026-12-18-are-settled-as-recommended.md), and
its pairing is one more flag of [the scan](2026-12-18-595f-a-batch-is-scanned-first-and-nothing-is-converted-until-ever.md).

## Context

An ABF file does not say which recorded channel is the cell an output drove. pyABF pairs output n with channel n,
which is a guess. Until now nwb-roundtrip paired nothing, so a reader of the NWB file had the responses and the
commands with nothing between them.

NeuroConv, the converter most people use to make NWB files (CatalystNeuro, BSD 3-Clause, the license this tool has),
settles the same question for ABF by asking. Its documentation says "The interface does not guess which recorded
channel is the cell and which is an auxiliary monitor": the person names the response channel
(`response_channel_name`) and its stimulus, either a command read from the protocol (`stimulus_command`) or a
recorded channel that monitored the command (`stimulus_channel_name`), and the pairing is written to NWB's
`IntracellularRecordingsTable`. Its documentation was read on 2026-12-18 (version 0.11.0 on PyPI); its code was not.

## Decision

1. **The tool pairs nothing itself.** A pairing is an input from the person converting, by the names the file gives
   its channels and outputs. A name must be the file's exactly; a name two channels share, or one the file does not
   have, is refused with the reason and the names it does have.
2. **The inputs carry NeuroConv's names**: `response_channel_name`, with `stimulus_command` or
   `stimulus_channel_name`, one of the two. A pair for each cell recorded.
3. **A stimulus is a command series made from the protocol, or a recorded channel.** A recorded channel gives a
   protocol with ramps or trains a real stimulus where version 0 makes no command waveform. It stays where it is,
   under `/acquisition`, because its samples are bytes of the original.
4. **The pairing is written to NWB's `IntracellularRecordingsTable`**: a row for each sweep of each pair, naming the
   electrode, the stimulus series and the response series. Without a pairing the file has no such table.
5. **It is a flag of the scan** ("unpaired"), for every file that has something to pair: a patch-clamp channel, and a
   command or a second channel. Its choices are the pairs, or "unpaired" (convert with no pairing), or "skip". No
   file is converted with the question left open, and "unpaired" is a choice the person makes, not a default.
6. **In a batch one choice covers the files that share it.** Files with the same channels and commands have the same
   layout. The fixes file lists each layout once, with its files, and a fix given there holds for all of them; a
   file's own fix comes first, and a choice on the command line (`--unpaired`, or a pair) comes last and holds for
   every file. A file that lacks a name in the choice keeps its flag.

## Consequences

- A folder of recordings made with one protocol on one rig takes one pairing decision, not one for each file.
- A file from this tool and one from NeuroConv hold the pairing in the same table, and a person moving between the
  two meets the same words.
- Not taken from NeuroConv: its `mode` input (the clamp type of a series here comes from the channel's stored unit
  and telegraph, as before), one continuous series for each electrode (here each sweep is its own series, as the
  byte map needs), and the tables above the recordings table (simultaneous, sequential, repetitions, conditions).
- A command series stays a plain `TimeSeries` when paired. Whether a paired command should become a
  `VoltageClampStimulusSeries` on the response's electrode is not decided.
- PatchMaster files take no pairing: nothing of their stimulus is written yet. A pairing given for one is refused.
- That each row's references point where they should is checked with pynwb (`tools/pairing_check.py`), on files
  from pyABF's samples; no pairing has been checked against what a rig's owner knows to be true.
