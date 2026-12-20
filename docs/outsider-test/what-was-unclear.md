# What the first two AI readers found unclear

2026-12-18, on files written before version 0.6.0. None of it stopped either rebuild, and all of it was answered in 0.6.0
([validation.md](../validation.md), the section on rebuilds by AI agents).

- The recipe was only in the extension's definition. The group itself had no description, and the file's notes named our
  program instead of giving the steps.
- `residual_runs`: nothing on the dataset said its columns were offset and length.
- Channels that take turns: the formula for where turn k goes was implied, not written.
- `offset`: it was not said to be this dataset's own first sample, as against the start of the shared block.
- The numeric kind of the samples (integer or float) is the HDF5 dataset's; the table gave only the width.
