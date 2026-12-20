GRANT 9 MISMATCH — missing Grep, Glob; holds no forbidden tools (held: Read, Bash, SubagentHandback). I searched through Bash instead; no check was lost to this.

# Role 9, density and figure-first: nwb-roundtrip 0.7.1

**Verdict:** nothing blocking, 1 major, 5 minor. Most of this prose and most of these tables should stay. The one real gap is that the central idea has a good figure on the public page and none in any Markdown document the reviewer is sent to read.

**Thresholds.** These are reading documents, not slides. The role's 40-words-per-slide rule would flag every section and mean nothing, so I did not apply it. I used:
- any single text block over 60 words
- a method or results section with no figure or table
- consecutive prose-only sections
- for the page, figure share and the layout calculated from its CSS

## Counts

Markdown words exclude link targets and code. "Largest block" is the longest paragraph or bullet.

| Document | Prose / table words | Largest block | Figures | Tables |
|---|---|---|---|---|
| docs/review.md | about 890 / 600 | 92 (opening); 79 ("What we add can be wrong") | **0** | 4 |
| README.md | about 2,520 / 455 | 153 ("Which stimulus drove which response") | **0** | 3 |
| docs/status.md | about 950 / 630 | 62 | 0 | 7 |
| docs/validation.md | about 2,200 / 250 | 134 (amplifier settings) | **0** | 2 |
| docs/export-dandi-files.md | about 290 / 270 | 74 | 0 | 2 |
| docs/demonstration.md | 144 / 614 | 85 | 0 | 1 |
| docs/demonstration-public-patchmaster.md | 373 / 139 | 92 | 0 | 2 |
| docs/demonstration-zenodo-patchmaster.md | 223 / 338 | 74 | 0 | 5 |
| site/index.html | about 1,850 in all | 105 (NIH policy) | 1 static SVG, plus traces and byte strips in the three live panels | 1 |

Figure share on the page, from CSS at a 1440 px window:
- The live panels take the full 1,076 px column.
- The byte map is at most 760 px, about 70% of that column and wider than the 90ch text. It has no wasted side margins.

## Findings

### 1. MAJOR. The reviewer never sees the byte map
**Where:** docs/review.md lines 3-7 and 19-27; README.md lines 52-70; docs/validation.md lines 13-28.

**Quoted:** README, "Every byte of the original file goes to exactly one of two places in the NWB file". review.md, "This tool puts the whole original recording inside the NWB file".

**Evidence:**
- A search for images, SVG and Mermaid finds 0 in all the listed Markdown documents.
- The figure exists at site/index.html, under "How it works" (`figure class="map"`).
- review.md never says the two-places idea, though its first claim and its limit ("A byte kept without being understood comes back too") depend on it.
- README explains it in 224 words of prose.

**Replacement figure:** the page's existing byte map (original, then `/acquisition` and `residual`, then the rebuilt file), saved as a standalone SVG such as `docs/byte-map.svg`.
- Place it in review.md directly under "What is claimed", and in README under "How it stays lossless".
- Suggested caption: "Every byte of the original goes to one of two places and is put back from there. Samples are readable NWB; everything else is kept as it was, understood or not."
- The inline SVG takes its colors from the page's CSS variables. A standalone copy needs its own colors and a background that reads in GitHub's light and dark themes.
- Keep README's prose; it carries details the figure does not.

**Verifiable:** yes.

### 2. MINOR. The byte map leaves out one of the two runs it describes
**Where:** site/index.html, "How it works" SVG.

**Evidence:**
- The gray block at the left end of both bars has no arrow. Only the right gray block is joined to `residual` (`M687 44V78`, `M687 130V164`).
- I converted `fixtures/simulated-lp.dat`. Its `residual_runs` are `[[0, 256], [240256, 8120]]`, so the first 256 bytes also go to `residual`.
- As drawn, the header's destination is unstated, in the figure whose message is that every byte has a place.

**Fix:** add a thin elbow line from the left gray block to the `residual` box and back, or bracket both gray blocks to it. Alternatively, add to the caption: "Both gray ends go to `residual`." Do this before copying the figure into the documents.

**Verifiable:** yes.

### 3. MINOR. "Channels take turns" is a spatial pattern told as a formula
**Where:** docs/validation.md lines 24-27 (71 words); site/index.html, "Check it yourself", third list item (68 words); README.md lines 63-65.

**Quoted:** "write `block_bytes` bytes at a time; turn number k, counted from 0, starts at `offset + k * block_skip`"

**Why it matters:** review.md asks the reader to rebuild an original with their own code and report where they had to guess. This is the hardest step of that task.

**Replacement figure:** a small interleaving schematic. These numbers come from my conversion of pyABF's `14o08011_ic_pair.abf`, where both channels have `block_bytes` 2 and `block_skip` 4:

```
byte in the original   4608   4610   4612   4614   4616   4618
channel IN 0           [k=0]         [k=1]         [k=2]
channel IN 1                  [k=0]         [k=1]         [k=2]
IN 0: offset 4608      IN 1: offset 4610      block_bytes 2, block_skip 4
```

It works as a plain code block in validation.md and as a small SVG on the page. Keep the formula beside it. It could also go in the words stored in each NWB file (`howToRebuild` in `src/nwb.ts`), but that changes the output, so it is the owner's choice.

**Verifiable:** yes.

### 4. MINOR. Between about 700 and 1,100 px wide, the page's traces become oversized and push the verdict down
**Where:** site/index.html, `@media (max-width: 1100px) { .panels { grid-template-columns: minmax(0, 1fr); }`, with `.panel svg { width: 100%; height: auto }` and a 320 x 110 trace viewBox.

**Evidence:** calculated from the CSS, not rendered.

| Window width | Trace height | Axis label size |
|---|---|---|
| 1440 px | 113 px | 10 px |
| 1101 px | 111 px | 10 px |
| **1100 px** | **362 px** | **33 px** |
| 900 px | 294 px | 27 px |
| 390 px | 118 px | 11 px |

- At a half-screen or tablet width, two traces about 300 to 360 px tall, plus their panels' text, come before "Identical to the original". The side-by-side comparison, which is the point of the figure, is lost.
- `scripts/site-check.mjs` opens only 1440 and 390 px windows, so it cannot catch this.

**Fix (a reflow):** keep the three columns down to about 860 px. Below that, cap the trace at `max-width: 420px`, or put the trace on the left of each stacked panel and its facts on the right. Add a window of about 1,000 px to the site check. Someone with a browser should confirm it.

**Verifiable:** by calculation, yes; in a render, not by me.

### 5. MINOR. The evidence by kind of recording is split across three places in review.md
**Where:** docs/review.md lines 44-48 (file counts), 54-71 (306 words of bullets) and 21-27 (claims).

**Evidence:** to learn how far PatchMaster has been checked compared with ABF, the reader must combine the claims table, the counts table and four bullets.

**Replacement figure:** a coverage grid beside "Where we think it is weakest", so the empty cells show the weakness:

| | Bytes come back | Samples against another reader | Commands | Amplifier settings against a known rig |
|---|---|---|---|---|
| ABF 1 and 2 | 83 public | pyABF, Neo | pyABF only (its own rules) | not checked |
| PatchMaster, one `.dat` | 30 public, 1 simulated | **none** | not made | bridge only: one rig, from memory |
| PatchMaster, left by a crash | 1, not public | **none** | not made | not checked |

- Shade the cells: checked independently, checked by us only, not checked.
- README lines 101-108 has a close relative, so the smaller fix is one sentence linking to it from this section.
- Keep every bullet. They hold the reasons, and those should not be cut.
- Check the last column against docs/status.md before using it. I built it from what these documents say.

**Verifiable:** yes.

### 6. MINOR. The longest README block is a set of choices written as a paragraph
**Where:** README.md lines 210-219, 153 words, "Which stimulus drove which response is yours to say."

**Replacement:** a four-row table, "What you know / What to give":
- the command came from the protocol: `--response-channel` with `--stimulus-command`
- a recorded channel monitored the command, ramps and trains included: `--response-channel` with `--stimulus-channel`
- several cells: `--pairs`
- you are not stating it: `--unpaired`

Keep the sentence saying the tool does not guess above the table. The notes on NeuroConv's names and the batch `"layouts"` go below it. The README's wording does not say outright that `--stimulus-channel` also needs `--response-channel`; confirm that against the command's help.

**Verifiable:** yes, for the count and text.

## Where prose or a table is right, and should stay

- **review.md, "Where we think it is weakest" and "What would help most":** these are arguments and requests. The caveats are what the reviewer needs on the face of the document.
- **review.md opening (92 words):** over the threshold, but it states the problem, the tool and the page's purpose, and "If your time is short" follows at once.
- **README export table, lines 273-285:** exact values by dandiset with mixed text and numbers. A chart would lose the "What it asked" column. The sweep-start split is 361 of 520 agreeing and 159 not, which one sentence carries.
- **Hash tables in the demonstration documents:** reference data to compare with. In the three listed documents "identical" is the second column, so the result shows before the long hash.
- **validation.md, amplifier settings (134 words):** evidence for an assumption. docs/status.md already gives it as a list, so shortening this one to a link is optional. Nothing should be dropped.
- **NIH section (105-word block):** quoted policy; no picture would help.
- **validation.md, the rebuilds by AI agents (435 words):** a narrative of method and caveats, with its results already in a table.

## Checked and found right

- The page leads with its figure: the three panels come straight after one introductory paragraph.
- Trace captions name the quantity, unit and time axis, and say where the samples were read from.
- The byte map's caption is a caption, and it admits that the gray ends are drawn wider than they are. They are drawn at 11% of the bar; the true share is 3.4%.
- The byte map's numbers (248,376; 240,000; 8,376) match the file I converted.
- The export table's starts add up: 191 + 44 + 43 + 83 = 361, and the remaining rows give 159.

## Could not check

- Anything rendered. I may not start a browser, so the page sizes are calculated from its CSS and the Markdown was judged from source, not as GitHub shows it.

I read nothing outside the permitted folders, except one tool-output file the harness saved automatically, which I did not open. My only files are two converted NWB files and a counting script in /private/tmp/claude-501/s/350085445281/scratchpad/round3/work/09.
