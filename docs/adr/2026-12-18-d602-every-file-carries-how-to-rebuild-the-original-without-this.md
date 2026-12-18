# ADR 2026-12-18-d602: Every file carries how to rebuild the original without this program

Status: Accepted, 2026-12-18

Decided by Tony DeFazio, 2026-12-18. His questions: "are we lossless because we wrote the files? can an outsider read
the nwb and recreate the abf/dat file with their own code? can we embed this info in the file for future users?" And
then: "embed the recipe in the nwb files".

## Context

The claim "lossless" is about the NWB file: it records the original's size and SHA-256, and a rebuilt file matches or
does not. Up to version 0.5.1 every rebuild had been done by this program or by a check its authors wrote.

On 2026-12-18 two readers (AI agents) were each given one NWB file and nothing else, and each rebuilt the original on
the first try ([validation.md](../validation.md)). What they reported:

- The steps were only in the extension's definition under `/specifications`, which a reader who does not know NWB's
  conventions may never open. The file's notes said only to run `nwb-roundtrip restore`.
- `residual_runs` did not say on its face that its columns are offset and length.
- Where each turn of a channel goes when channels take turns was implied, not written.
- `offset` was not said to be the dataset's own first sample.
- The numeric kind of the samples was left to the dataset's type without saying so.

A file may outlive the program, its repository and its page.

## Decision

Every NWB file the tool writes carries what a reader with that file and nothing else needs:

1. **`/general/original_file/how_to_rebuild`**, a text dataset: the steps in plain words, then a complete Python
   script (h5py and numpy only) that carries them out, checks that every byte was written exactly once, and compares
   the SHA-256. The script is `spec/rebuild.py`, stored whole.
2. **`/general/notes`** gives the four steps in short and says where the full text is, beside the line that names
   this program.
3. **The definitions say what the readers had to infer**: the two columns of `residual_runs`; that `offset` is the
   dataset's own first sample; that a turn k starts at `offset + k * block_skip`; that elements are written back in
   the dataset's own numeric type; that `count` is the dataset's number of elements. The same sentences are the
   `description` of each column in the file.

This is version 0.3.0 of the ndx-roundtrip extension (one new dataset in `OriginalFile`) and version 0.6.0 of the tool.
Files written with earlier versions still rebuild; `fixtures/simulated-lp.ext-0.2.0.nwb` is kept to test that.

`tools/recipe_check.py` is the check: it takes the script out of an NWB file, runs it in an empty folder, and compares
what it writes with the original. Nothing of nwb-roundtrip is run.

## Consequences

- Each file grows by about 6 kilobytes of text.
- The script in a file is the script of the version that wrote it. If the layout changes, the script changes with it
  in the same version, and `test/extension.test.ts` fails when the stored script is not `spec/rebuild.py`.
- The script is Python. A reader without Python has the words, which are meant to be enough.
- The rebuild still depends on the file keeping its sample datasets and `/general/original_file` as written. A tool
  that rescales the data or drops the group breaks it, and the recorded SHA-256 shows that it did.
- `how_to_rebuild` is made text and no part of the byte map: the round trip is unchanged.
