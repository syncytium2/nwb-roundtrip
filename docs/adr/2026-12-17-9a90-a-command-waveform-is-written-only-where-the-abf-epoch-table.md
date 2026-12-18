# ADR 2026-12-17-9a90: A command waveform is written only where the ABF epoch table alone decides every sample

Status: Accepted, 2026-12-18

Implemented in version 0.2.0 while Tony was away from the work; accepted by him on 2026-12-18 ([the decision](2026-12-18-fe3f-the-questions-open-on-2026-12-18-are-settled-as-recommended.md)).

## Context

An ABF file does not record the command it sent to the cell. It stores the table Clampex made the command from: for
each analog output, a holding level and up to ten epochs, each a type (step, ramp, pulse train, triangle train, cosine
train, biphasic train), a level, a duration, and what the level and duration change by from sweep to sweep. A reader
of the NWB file wants the command as a waveform beside the response, and NWB has a place for it
(`/stimulus/presentation`).

A waveform in the NWB file is then made by this tool, not copied from the original. That sits beside two of the
repository's rules: nothing is guessed, and samples move as bytes. The second is untouched, since the made samples
are no part of the original and no part of the byte map. The first decides how much may be made.

What is known, and from where:

- The layout of a step protocol: the first 1/64 of a sweep precedes the first epoch; the epochs follow end to end; an
  epoch's level at sweep n (from 0) is its first level plus n times its increment, and likewise its duration; before
  and after the epochs the output is at the holding level, or at the last epoch's level when the output is set to
  stay there between sweeps (`nInterEpisodeLevel`). These are Axon's rules as pyABF's `waveform.py` applies them
  (swharden/pyABF, commit 3ad9cd6f).
- pyABF also makes ramps and trains. How Clampex places their samples is not confirmed against Clampex: a ramp made
  with both ends included (pyABF) differs by a fraction of the ramp at every sample from one that starts an increment
  past the old level, and pyABF's trains are its author's reading. No output of Clampex itself was to hand.
- pyABF does not apply a user list (a list of values that replaces a parameter sweep by sweep), nor alternating
  outputs, nor a stimulus file that is not beside the ABF file.
- For an ABF 1 file pyABF takes the holding level from the first epoch's level. The header keeps the holding level
  in `fDACHoldingLevel` (offset 1394), which agrees with the ABF 2 twin of two sample files (`pclamp11_4ch`,
  `18425108`) and is used here.
- An ABF file does not say which input recorded the cell an output drove. pyABF pairs output n with the nth channel.

## Decision

1. A command series is made for an analog output only when all of these hold: episodic stimulation; every sweep the
   same length; the output's waveform is on and comes from the epoch table; every epoch that is on is a step; no user
   list is on; the outputs do not alternate; no epoch reaches a negative duration; the holding level is a plausible
   number. Otherwise none is made.
2. The epoch table of every output with a waveform or an epoch on is written in `/general/stimulus`, as stored, with
   either the path of the command series made from it or the reason none was made.
3. A command series is a `TimeSeries` under `/stimulus/presentation`, one per sweep and output
   (`sweep_NNNN_dac<N>_<name>`), float64, in the output's unit with a conversion to volts or amperes. Its description
   says it was made from the epoch table and is not in the original file. It is not linked to an electrode or paired
   with a response, because the file does not say which response is its own.
4. Epochs that run past the sweep's end are cut there, and the notes say so.
5. Tags are written as an `AnnotationSeries` (`/acquisition/tags`): each tag's comment and its time from the file's
   start, in the header's synch time units, the clock the sweeps' starts use.

## Consequences

- Step protocols, the common case (69 of the 96 epoch tables in pyABF's 83 sample files), get a command a reader can
  plot against the response. Ramp and train protocols get the table and a reason, no waveform.
- Checked: on pyABF's 83 files the 1,341 command series made agree with pyABF's `sweepC` (for ABF 1, over the
  epochs only, since the holding levels differ as said above), and the 31 tags agree in time and comment
  (`tools/abf_check.py`, which states the two differences from pyABF it allows for). On three voltage-clamp files the
  recorded current jumps 2 to 3 samples after every step of the made command, on one and on two channels, which is the
  amplifier's and filter's delay and not a misplaced epoch.
- Not checked against Clampex or Clampfit, for any file.
- A tool that expects `VoltageClampStimulusSeries` paired with responses in NWB's intracellular tables will not find
  them. Pairing output n with channel n, as pyABF does, would give them and would be a guess; an option that takes the
  pairing from the person converting is the way to add it.
- Ramps and trains wait on a file whose command is known from Clampex itself.
- The round trip is unaffected: 84 of 84 identical with the commands and tags written.
