# ADR 2026-12-19-6ba4: An NWB file is exported to ABF for programs that read ABF, as a new file that is not the original and says so

Status: Accepted, 2026-12-19

## Context

Tony, 2026-12-19: converting NWB to ABF "will be incomplete but it would allow users to use their analysis code on public
data without an nwb decoder". The same day: ABF alone is enough to start; the ABF "should be ready for anything that
reads abf"; the person is asked whether they want integers or floats.

An NWB file this converter made gives its original back (`restore`). Other NWB files do not hold an original, so an ABF
has to be made from what they say. One file from each of eleven DANDI dandisets was read on 2026-12-19 (000008, 000025,
000043, 000148, 000292, 000934, 001281, 001545, 001750, 001789, 002134):

- One stores 16-bit integers; four store 32-bit floats; the other six store 64-bit floats, which ABF does not have.
- One file can hold many sweep lengths (fifteen in 000025) and sample rates (three in 000934). An ABF has one of each.
- MIES fills a sweep that was stopped early with NaN to its planned length (000934).
- Two state a unit their numbers cannot be in: 000008 gives a resting potential of -75 volts, and 001281's scale makes
  -67 mV into 10^-13 V.
- Start times are missing in one and the same for every sweep in several. Some name no link between a stimulus and its
  response beyond their names.
- 002134 holds no patch-clamp series.

## Decision

1. **It is a command of its own, `export`, and is never called a restore, a round trip or lossless.** If the NWB file
   carries an original, `export` says that `restore` gives it back.
2. **The file is ABF 1.83 when its samples are integers, and ABF 2.6 when they are floats.** Programs that read ABF 2
   read 1.83 too, and older programs read nothing else; but pyABF 2.3.8 refuses floats in ABF 1 and reads them in ABF 2.
   pyABF also takes an ABF 1 output's holding level from the first epoch levels, so the epoch table is laid out to give
   it the right one (an epoch of no length at the holding level, where one is needed).
3. **Integers or floats is the person's choice, asked only when it matters.** Samples that lie on a 16-bit grid are
   written as 16-bit integers with no question. Otherwise the file is flagged, with the largest change each choice makes,
   measured by decoding the samples as a reader does: integers, which every reader opens, or 32-bit floats, which change
   less and which a program written for integers may not open.
4. **One ABF for each run of sweeps that one ABF can hold**: consecutive sweeps with the same rate, length, channels and
   stimulus name (a number at the end of the name is the sweep's own and is ignored). Sweeps are ordered by sweep number,
   else by start time, else by name. Series recorded at once on different electrodes are channels of one sweep.
5. **The command** goes in the epoch table when the table, read back by this repository's own ABF reader, gives every
   sample of it. Otherwise it is a recorded channel whose name begins "Cmd".
6. **What the NWB file does not settle is a flag, under the rule of
   `2026-12-18-595f-a-batch-is-scanned-first-and-nothing-is-converted-until-ever.md`, and nothing is written until each has the person's fix**: the sample
   format; a sweep stopped early (its recorded length, or left out); a stated unit the numbers cannot be in; a stimulus
   linked to its response by name only.
7. **The ABF says what it is.** Its creator is `nwb-roundtrip` and its comment says it was made from NWB and is not an
   original. A JSON file beside it records the NWB file and its SHA-256, the series in it, the choices, the largest
   change, and what was left out.
8. **The check is made with other people's readers**: `tools/export_check.py` reads each ABF with pyABF and with Neo and
   compares every sample with the NWB file read by h5py.

## Consequences

- This is the first thing the tool makes that is not an exact copy. The README keeps it apart from the round trip, and its
  table names the files it was run on.
- Clampfit is not run here. Until someone opens an exported file in it, the README says so.
- The export does not read NWB's tables of sequential recordings and repetitions, nor subject and electrode details into
  the ABF, which has no fields for them.
- PatchMaster `.dat` is not written. The page does not offer the export yet.

## Amendments

- 2026-12-19. Three of the eleven files state a unit their numbers cannot be in, not two: 001545 also, in its stimuli.
- 2026-12-19, version 0.7.1. Samples count as on a 16-bit grid only when no sample moves by more than one part in a million
  of the largest; until then a command of a few levels could be moved by up to 1.4 pA and called exact (found by a review,
  in 000934). `--samples floats` is done whenever it is asked for, though it is asked about only when integers would round.
  The `.json` lists the series left out, and says when the NWB file's starts were not used because sweeps overlap.
- 2026-12-19, version 0.7.1. A series is taken by what its type is made from, as the schema in the file defines it, so this
  tool's own types and any lab's are exported. `PatchClampSeries`, which does not say which clamp, is exported too. The check
  lists the series with pynwb, so that it does not share the exporter's rule.
- 2026-12-19, version 0.7.1. `tools/export_check.py` also holds each pair of a stimulus and a recording to NWB's
  IntracellularRecordingsTable, or to their starts, and says how many rest on names alone.
