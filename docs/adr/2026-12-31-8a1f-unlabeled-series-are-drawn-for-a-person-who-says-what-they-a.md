# ADR 2026-12-31-8a1f: Unlabeled series are drawn for a person, who says what they are before they are exported

Status: Proposed, 2026-12-31

## Context

`export` refused DANDI 002134, saying that it holds no patch-clamp series. The file holds 540 sweeps as plain `TimeSeries` with the unit
"unknown". The numbers look like whole-cell recordings, some in volts and some in amperes, and the stated sampling rates (50 and 25 per
second) look 1,000 times too low.

Asked how to handle unlabeled data that are likely electrophysiology, a first proposal was to ask in words, with the numbers listed. Tony, 2026-12-31: "why not show the
data to the user and ask them to confirm. humans need graphs". Drawn, the sweeps could be told apart at a glance, and the drawing
also showed that one pair of files taken for copies is not the same samples at another scale.

## Decision

1. **A series is a candidate** when it is a plain `TimeSeries` in `acquisition` with a sampling rate and one dimension, and its unit is missing, "unknown" or the
   like, or one of voltage or current. A series of any other type or unit is left out and named, as before. Labeled extracellular
   recordings (`ElectricalSeries`) are not candidates: exporting them is a separate question, not decided here.
2. **Candidates are grouped** by name and description with the sweep's own number taken out, so that one source file and channel is one question.
3. **`export` writes a review page and stops.** The page draws every sweep of each group beside a proposed unit, clamp and rate. The axes follow the choices, so
   a wrong one shows. The person confirms, corrects or leaves out each group, and saves the answers as a file for `--answers`.
4. **A proposal is never used unconfirmed.** Changing a choice withdraws the confirmation. Until every group has an answer no ABF is written, the file's labeled
   recordings included. Where the numbers fit nothing in particular, nothing is proposed.
5. **The answers belong to one NWB file**, by its SHA-256.
6. **The `.json` beside each ABF says that a person said it**: the answer, and the type, unit and rate the NWB file states. When the rate was corrected, the file's start times are
   not used either, and the `.json` says so.
7. **The NWB file is never changed.**

## Consequences

- A file with labeled recordings and unlabeled candidates now stops with a question where it was exported before with the candidates left out. `--unlabeled leave-out` gives the old result.
- The review page holds a drawing of the recording. It is written beside the ABF files, makes no request to any address, and is as private as the recording.
- No check can tell whether a person's answer is right. `tools/export_check.py` counts the sweeps that rest on one.
- An unlabeled stimulus is not paired with an unlabeled response; each is exported on its own.
- The public page does not offer the export, so the review page is the command's only.
