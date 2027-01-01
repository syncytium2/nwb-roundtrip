GRANT 9 MISMATCH — missing Grep, Glob; holds none forbidden (Read, Bash, and the hand-back tool). I searched with grep in Bash, so no check was lost.

# Density, figure and tables

No blocking findings, three major, seven minor. The page is not a wall of text: it has one evidence figure, the live demonstration and five tables, and most of its prose should stay prose.

## Counts

Thresholds are conventions: a text block over 60 words, a figure under about 50% of the canvas, consecutive prose-only sections. I applied the 40-words-per-slide limit to blocks, not sections, because this is a scrolling page. Words are from the HTML, tables included and SVG text excluded. Sizes are read by eye from the renders, to within a few pixels.

| Section | Words | Largest block | Figure or table | Share of the 1,092 px content width |
|---|---|---|---|---|
| Opening, static text only | 157 | 41 | live demonstration, 3 panels | 100% (each plot about 285 x 90 px) |
| Why use this (intro) | 89 | 36 | none | – |
| It reads PatchMaster files | 51 | 43 | none | – |
| Original stays with the data | 72 | 43 | none (the demonstration is its picture) | – |
| Leaves a stimulus out | 241 | **72** | ramp figure and score table | **figure 43%**, table 54% |
| Side by side | 165 | 43 | table | 100% |
| Will it work | 109 | 20 | table | 100% |
| What you get | 95 | 44 | table | 100% |
| What it will ask you | 41 | 36 | none | – |
| Reading the numbers | 121 | 32 | none | – |
| What was checked | 255 | **63** | table | 100% |
| Command line | 164 | 54 | code | 64% |

## Major

**1. The ramp figure does not say what this tool does, and invites a wrong guess.**
- Location: the figure under "It leaves a stimulus out rather than draw it wrong", panel B, "Command voltage (mV), two versions".
- Evidence: the two lines are "drawn by NeuroConv" and "ramp in the protocol". In a comparison of two tools, a quick reader takes the correct blue line for nwb-roundtrip's output. This tool draws no trace: its NWB file for `model_vc_ramp.abf` has an empty `/stimulus/presentation` and the ramp's settings in `/general/stimulus`. The figure therefore seems to contradict its own heading and the "20 left out" beside it.
- Fix, as the caption: "The current slopes, so the voltage was ramping; flat steps would give a flat current. **nwb-roundtrip draws neither line: it writes the ramp's settings.** Model cell, `model_vc_ramp.abf`, mean of 50 sweeps; ramp as read by pyABF."
- Verified: yes.

**2. The demonstration stacks too early, pushing the answer to "why use this" down.**
- Location: `stacked.png`, 1024 px wide; CSS `@media (max-width: 1100px) { .panels {…} }`.
- Evidence: the three panels become full-width rows, each with a plot capped at 480 px and about half the card empty. They take about 1,150 px of height, so "Why use this instead of NWB's own tools?" starts near 1,510 px, against about 700 px at 1440. That is a half-screen laptop window or a tablet.
- Fix: a reflow. Keep three across and lower the breakpoint to about 900 px. At 1024 px each panel would be about 318 px, against 349 px at 1440.
- Verified: the defect yes, the fix no (I may not start a browser). Look at it at 1024 and 920 px.

**3. The second half of "What was checked" is a table typed as prose.**
- Location: "Getting the original back doesn't prove…" and its bullets. The PatchMaster bullet is 63 words, the longest in the lists. The table above leaves its first column about 730 px wide, mostly empty.
- Evidence: a skeptical reader sees green "83 of 83" and "30 of 32", but must read a paragraph to find the 41 mismatches.
- Fix: add a third column, "Numbers in the NWB file":
  - ABF: "All agree with pyABF and Neo"
  - Public PatchMaster: "6,707 of 6,748 traces match the limits PatchMaster stored"
  - Laboratory computer: "Not checked". I found no such check in `docs/validation.md` or `docs/status.md`; the owner should confirm.
- Then drop the ABF bullet and shorten the PatchMaster one: "**41 PatchMaster traces do not match**: 38 are in one of HEKA's demonstration files, off by up to 64 mV or more than 100 pA. We don't yet know which is right, and have not compared another program's reading." Every caveat stays.
- Verified: yes. The counts agree with `docs/validation.md` (6,796 traces, less 48 with no stored limits).

## Minor

**4. The figure gets less width than a six-cell table, with a hole beside it.**
- Evidence: the figure is about 470 px wide (43%) and the table about 590 px. Below the table's note, some 190 px of the right column is empty, while "The fault is in Neo…" starts a new row underneath.
- Fix: a reflow. Raise `.ramp` `max-width` to about 600 px, and move the "The fault is in Neo…" paragraph into the right column under the note.
- Verified: the measurement yes, the new layout no.

**5. "Wrong" and "left out" look the same in the score table.**
- Evidence: every cell is plain ink, though that difference is the section's whole argument. Other tables use color.
- Fix: use the existing `flag` class on "5 wrong", "20 wrong" and "6 wrong", and `ok` on "40 right" and "42 right". Leave "left out" plain. A table is right for six numbers; a bar chart would add height and nothing else.
- Verified: yes.

**6. The table says "5 wrong" and the note explains three.**
- Evidence: `docs/neuroconv-comparison.md` has the other two, `DM1_0000.abf` and `DM1_0001.abf`, which stay at their last level.
- Fix, added to the note: "The other two hold their last level, which NeuroConv misses."
- Verified: yes.

**7. On a phone, the side-by-side table is about 1,240 px of a 7,370 px page (17%).**
- Evidence: `phone-1.png` and `phone-2.png`. Each of ten rows becomes a heading and four lines, so tools can no longer be compared across.
- Fix: keep the row heading full width and set the four tools as a two-by-two grid under it (`.compare tr { display: grid; grid-template-columns: 1fr 1fr }`, `th { grid-column: 1 / -1 }`). That removes roughly two lines per row, about 400 px.
- Verified: the height yes, the fix no.

**8. On a phone, the "What you get" stimulus column is squeezed to about 80 px.**
- Evidence: `phone-2.png`. "Yes, unless a user list or alternating outputs set the levels" wraps to five lines, because `.checks tbody th` is `nowrap` and holds the first column near 180 px. This is the cell that tells readers what they will not get.
- Fix: at 700 px and below, `.gets tbody th { white-space: normal }`.
- Verified: the cause yes, the fix no.

**9. "Reading the numbers" concerns PatchMaster only, but its heading does not say so.**
- Evidence: 121 words that an ABF user reads for nothing, and worries over. It also makes two prose-only sections in a row with "What it will ask you".
- Fix: the heading "Reading PatchMaster numbers". Then drop the repeated name in the bullets: "**The zero offset**…", "**Bridge balance** is our assumption…". Prose is right here: these are instructions, not a pattern to plot.
- Verified: yes.

**10. The 72-word paragraph before the ramp figure is the longest on the page.**
- Evidence: its last clause says what the figure and the "20 wrong" cell already show.
- Fix: end it "…The stimulus did not, when we asked NeuroConv for one (it adds none otherwise):" and let the figure follow.
- Verified: yes.

## Checked and right

- **Ramp figure:** the right form for the claim. Recorded current sits above command voltage on one time axis, lines are labeled directly, units are given, and dashes as well as color separate them. It reads in dark, light and at 390 px. "ramp in the protocol" runs about 5 px past the plot edge but is not clipped.
- **Demonstration:** three identical plots are the point, and "Identical to the original" stands out. It earns its space at 1440 px.
- **Side-by-side table at desktop:** scannable, and it shows the rows where this tool loses. It partly repeats the first reason's prose; I would keep both.
- **"Will it work" table:** the answer is in the first word of each row.
- **Prose that should stay prose:** the "Use NeuroConv instead" card, "What it will ask you" (the page shows the real question, `chosen-asked.png`), and the command-line section.
- **Nothing needs deleting for length.** The caveats are short and sit beside what they qualify.

## Could not check

- Any suggested reflow in a browser.
- The demonstration with a large or multichannel recording; the renders show only the simulated file.
- Widths between 390 and 1024 px, and between 1024 and 1440 px; there are no renders.
