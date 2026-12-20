# ADR 2026-12-18-8f88: A PatchMaster Next 1.6 file is refused by name until a real one round-trips

Status: Accepted, 2026-12-18

Decided by Tony DeFazio, 2026-12-18. He asked that both cerebro and nwb-roundtrip be checked against PatchMaster
Next, "the latest version", and accepted the three steps proposed from what was found: name the public files in the
demonstration, refuse the newer layout plainly, and settle it with a real file.

## Context

PatchMaster Next is HEKA's current program. A search of public sources on 2026-12-18 found two files it wrote
(versions 1.0.0 and 1.5.0) and four classic PatchMaster files; all six rebuild byte for byte
([demonstration-public-patchmaster.md](../demonstration-public-patchmaster.md)). Next 1.0 to 1.5 writes the layout of
PatchMaster v2x90.3 and later: the same record sizes, the same bundle header, file format number 1000. Only the
version text differs. HEKA's release notes for PatchMaster 2x90.3 say the format number was changed from 9 to 1000
"to make it compatible with PATCHMASTER NEXT".

For Next 1.6 and later HEKA says: "Data created with PATCHMASTER NEXT 1.6 (or more recent) can NOT be opened with
PATCHMASTER software." HEKA has published no description of that layout. One open reader, pyHEKA, gives it as format
2000: bundle items of 24 bytes with 64-bit start and length, and a trace record 16 bytes longer. No public file of
that kind was found, so that description could not be checked against bytes.

This program reads bundle items as 16 bytes with 32-bit start and length. On a file laid out as pyHEKA says it would
read wrong offsets. What it would then do (fail, or convert something that is not the recording) is not known.

## Decision

A bundle is refused, with a message that names PatchMaster Next 1.6, when its version text is three numbers at or
above 1.6 or its file format number is 2000 or more (`newerLayout`, `src/heka.ts`). It is not read, and no layout is
taken from another reader's source alone. The same refusal is in cerebro's reader.

The layout is added when a real Next 1.6 file is on hand, and it is called read only when that file round-trips.

## Consequences

- A person with a current PatchMaster Next gets a plain refusal, not a wrong conversion. The scan lists such a file
  as one that cannot be converted, with the reason.
- The refusal rests on the version text and one number. A Next 1.6 file that carried neither sign would not be
  caught; none has been seen to say whether that can happen.
- The rule against calling a kind of file lossless without a real file of that kind already forbade claiming Next 1.6.
  This makes the tool say so itself.

## Amendments

- 2026-12-19. Of PatchMaster Next 1.0 to 1.5, only files of 1.0.0 and 1.5.0 have been run. 1.1 to 1.4 have not.
