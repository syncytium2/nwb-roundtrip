# ADR 2026-12-18-fe3f: The questions open on 2026-12-18 are settled as recommended

Status: Accepted, 2026-12-18

Decided by Tony DeFazio, 2026-12-18. He was given each open question with its choices and a recommendation, and
answered: "That's an adr. Run it in the background. Keep moving." That is read here as taking every recommendation.
The reading is the tool's; a part he meant otherwise is changed by an amendment.

## Context

After version 0.2.1 these questions waited on a decision: whether the time zone stays a required input; which ABF
commands are made into a waveform; whether a command is paired with a response; how a recording PatchMaster crashed
during is converted; whether subject and cell details can be given; the license; whether the C-fast of a
current-clamp series goes into an NWB field; whether the ADR rules are checked before a commit.

## Decision

1. **The time zone stays required.** `convert` refuses to run without `--utc-offset`. PatchMaster and ABF store the
   acquisition computer's clock with no time zone, NWB needs one, and neither the converting computer's zone nor UTC
   is a fact about the recording.
2. **ABF commands: steps only.** The rule in
   [the command-waveform decision](2026-12-17-9a90-a-command-waveform-is-written-only-where-the-abf-epoch-table.md)
   is accepted as written. Ramps, trains and the other epoch types get a waveform only after a file's command is
   known from Clampex itself.
3. **A command is not paired with a response by the tool.** The file does not say which input recorded the cell an
   output drove. A later version may take the pairing from the person converting, as a stated input; it is never
   assumed from the channel numbers.
4. **A crashed PatchMaster recording is kept as its separate files.** The `.dat` and the `.pul`, `.pgf`, `.amp` and
   other files beside it go into one NWB file, each rebuilt byte for byte. Samples that a tree describes are series;
   samples no tree describes are kept as bytes and are not presented as a series. The recording is not repaired
   first: a repair supplies a start time and amplifier settings the files do not hold.
5. **Subject and cell details are optional inputs.** `--subject-id`, `--species`, `--sex`, `--age` and `--cell-id`
   are written when given and left out when not. Nothing is filled in for them.
6. **The license is BSD 3-Clause**, as pynwb's and the NWB schema's.
7. **Current-clamp C-fast goes into `capacitance_compensation`**: the sum of the two stored C-fast amplitudes, by the
   reasoning of [the C-fast decision](2026-12-17-2b7b-nwb-s-capacitance-fast-is-the-sum-of-patchmaster-s-two-c-fas.md).
8. **The ADR rules are checked before a commit**, by the kit's Claude Code hook.

## Consequences

- Every conversion needs one flag a person must know. A file converted without subject details still draws DANDI's
  two findings (no subject, no cell ID).
- ABF files with ramps or trains carry the epoch table and no command waveform. No converted file says which command
  drove which response.
- The extension changes to hold more than one original file. Files written by earlier versions must still rebuild.
- Not decided here, because each needs something only Tony has: a real PatchMaster recording that may be named in the
  public demonstration, an ABF file from the lab's own rigs, and who the extension names as its contact.
