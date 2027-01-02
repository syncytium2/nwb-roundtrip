# ADR 2027-01-01-dc58: A PatchMaster file whose numbers disagree with the limits it stores is converted with a warning and not corrected

Status: Accepted, 2027-01-01 (Tony DeFazio: "Build the warning with a clear explanation of what it is and why we don't know why")

## Context

The round trip says nothing about the numbers a reader of the NWB file sees. PatchMaster stores the smallest and largest value of
each trace, so a file carries something to check its own numbers against. In HEKA's demonstration file `Evoked_APs.dat` all 38
traces disagree with it, and the tool reported only "identical". Three reviewers of the page asked for a warning.

The file says some of what happened. All 76 stored limits are whole digitizer steps of the scale stored with the trace, to 0.0002
of a step, so the scale looks right. No stretch of the file holds samples with those limits. So the samples PatchMaster measured
are not in the file. HEKA's two editions of the file (2015 and 2018) are alike in this. What was done to the samples, the file
does not say.

## Decision

- Every trace of a PatchMaster file is compared with its stored limits whenever the file is read, by the rule of
  `tools/scale_check.py` (one part in a thousand of the largest sample).
- When any disagree, the file is still converted. The warning says what was found, with the trace furthest off; why no more can be
  said; and what to do. It is shown by `scan`, `describe`, `convert` and `verify` and in the page, and written into the NWB file's
  notes; each trace concerned says so in its comments.
- It says that the scale looks right only when every stored limit concerned is a whole step of it and no one factor explains the difference.
  It always says that this tool may be at fault.
- Nothing is corrected, and the person is not asked to choose: it is not a flag.
- When all agree, that is said too, with how many could not be compared.

## Consequences

- The samples are read as numbers for this check. They still go into the NWB file as bytes.
- Agreement does not show that every number is right: samples in another order, or a wrong sampling rate, would pass.
- An ABF file stores no such limits that we know of, and its numbers are not checked when it is converted.
- `scale_check.py` stays the independent check: it reads the NWB file and the original with code of its own.

## Amendments

- 2027-01-01: when all but a few samples of a trace fit its limits (at most 1 in 1,000 outside), the warning says that, and where
  the first is, and not that the recording's numbers may be wrong. In `Nov2317A.dat` 1, 1 and 45 of 100,900 samples in three traces
  lie above the stored limit. They run on smoothly from the samples beside them, so the stored limit may be what missed them.
