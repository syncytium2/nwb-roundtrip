GRANT 9 MISMATCH — missing Grep, Glob; holds no editing tools (held: Read, Bash, SubagentHandback)

The search tools were missing. I ran `grep` through Bash instead, so no check was lost.

No blocking findings: 3 major, 5 minor. Paths are under `/Users/tonydefazio/Developer/nwb-roundtrip-worktrees/murderboard-snapshot`.

## Count

Thresholds:
- These are reference documents, not slides, so I did not apply the limit of 40 words per slide.
- I flagged any block over 60 words, where a block is a paragraph, list item or table row.
- I also flagged results or methods sections with no figure, and runs of prose-only sections.
- Counts come from my script and are approximate. It drops link targets and may merge fenced commands into one block.

| Document | Words (`wc -w`) | Largest block | Blocks over 60 words | Figure | Figure share |
|---|---|---|---|---|---|
| docs/review.md | 877 | 57 | 0 | none | 0% |
| README.md | 4,335 | 170 (the crash-recording table row) | 21 | none | 0% |
| docs/validation.md | 1,910 | 105 (amplifier settings) | 6 | none | 0% |
| docs/export-dandi-files.md | 364 | 91 (command block) | 1 | none | 0% |
| docs/demonstration.md | 1,426 | 85 | 1 | none (record table) | 0% |
| docs/demonstration-public-patchmaster.md | 457 | 85 | 2 | none (record table) | 0% |
| site/index.html | 4,564 including code; about 1,500 visible static words | 75 | 3 | yes, the three-panel flow | see below |

**Page measurement.** I measured by eye from an existing 1440 px capture, `/private/tmp/claude-501/s/350085445281/scratchpad/shots4/dark.png`. It shows v0.6.2. `git diff edb76e2 3060bf8 -- site/index.html` shows only three text lines changed since, with no layout change, and `src/page.ts` is unchanged.
- The flow is about 76% of the page width. It fills about two thirds of the first 1440x900 screen and passes the 50% threshold there.
- It is about a fifth of the full page height. Everything below it is text and one table.

## Findings

**1. Major. README.md:235-260, "What is and is not done". Verified: yes.**
- **Issue:** The section is about 1,530 words in a two-column table, with nine blocks over 60 words and one cell near 170. Status, evidence, method and caveat share each cell. README.md:14-15 tells the reader to see this section "before relying on it", and the answer cannot be seen at a glance.
- **Replacement figure:** A status matrix.
  - Rows: PatchMaster bundle, PatchMaster Next 1.0-1.5, PatchMaster Next 1.6 and later, separate files after a crash, ABF 1, ABF 2.
  - Columns: bytes round-trip, samples checked against another reader, amplifier settings, command waveform, opened in a browser.
  - Cells: "public files, N", "private files, N", "simulated only", "not tried" or "refused".
- **Relocate:** Move each present cell whole to docs/validation.md or a new docs/status.md, linked from its row. Delete none of the caveats.

**2. Major. docs/validation.md:46, docs/review.md:44, site/index.html:181: the crashed recording. Verified: yes.**
- **Quotes:** "A PatchMaster recording left as separate files by a crash | 1 (7 files) | all 7 identical"; on the page, "all 7 files".
- **Issue:** README.md:240 says that of the 89.8 MB `.dat`, 82.2 MB is "described by no tree", kept as residual bytes and not presented as a series. So roughly 92% of that file is not readable as NWB data. A `grep` for both figures across README.md, `docs/*.md` and the page finds them only in that README row. The caveat was lost when the result was condensed.
- **Replacement figure:** One horizontal stacked bar, described series (about 7.6 MB) against undescribed bytes (82.2 MB), beside the README or validation entry.
- **Minimum fix:** Add to all three places: "bytes identical; 82.2 of 89.8 MB are in no series, because the crash left them undescribed".

**3. Major. site/index.html:189: the third AI reader. Verified: yes.**
- **Quote:** "The third ... rebuilt the file from the words alone."
- **Issue:** docs/validation.md:98-99 says "It had glimpsed the top of the stored script before writing its own, so the words were not tested entirely alone." The shortened version drops the caveat and then states the opposite.
- **Fix:** "rebuilt the file from the words, having glimpsed the top of the stored script". Prose is right here; three trials do not need a figure.

**4. Minor. docs/review.md:7-14 and 49-61, claims and weaknesses. Verified: yes.**
- **Issue:** The main deliverable has no figure. Claims, tests and weaknesses sit in three separate lists, so the reviewer must join them to see which claim is thinly supported.
- **Replacement figure:** A small evidence chart after "What is claimed": horizontal bars of files run per kind, colored by whether the reviewer can obtain them.
  - ABF: 83 public, 2 private.
  - PatchMaster: 6 public and 1 simulated; 166 + 12 + 1 private.
  - This shows the first weakness at once: 7 of 186 PatchMaster files can be checked by an outsider.
- The rest of this guide should stay prose and tables. No block exceeds 60 words, and the test table suits its job.

**5. Minor. README.md:54-72, docs/validation.md:19-28, site/index.html:155-161 and 163-170, where the bytes go. Verified: yes.**
- **Issue:** A spatial mechanism is told in words four times. Turn-taking channels are the hardest part: "turn number k starts at `offset + k * block_skip`". validation.md:101-102 records that a short form omitting this case would have led to a wrong file.
- **Replacement figure:** One schematic, reused in all three.
  - Top: the original file as a strip of header, interleaved channel 1 and channel 2 samples, and trailer.
  - Middle: arrows to `/acquisition` series and to `residual`.
  - Bottom: arrows back, labeled `segments` (`offset`, `block_bytes`, `block_skip`) and `residual_runs`.
- Keep the numbered steps beside it, because a person rebuilding needs the exact words. The page's blue and gray strip shows the proportions but not this mapping.

**6. Minor. README.md:123-193, "Use". Verified: yes.**
- **Issue:** About 790 words with six blocks over 60. The time zone, batch, date, subject and pairing rules are consecutive prose describing one decision path.
- **Replacement figure:** A flowchart: `scan` → flags (no time zone, no date, unpaired, output exists, cannot be converted) → the option that answers each → `convert` → rebuilt and compared → NWB file or error. A flag-to-option table would also do.
- **Relocate:** Move the paragraphs to docs/use.md and keep the command block in the README.

**7. Minor. site/index.html:192-197, "Against other software". Verified: yes.**
- **Issue:** The page reports the pyABF agreement but not that PatchMaster samples have not been compared with another reader. validation.md:123 and review.md:57 both say so. A `grep` of the page for "another reader" and "not been compared" returns nothing.
- **Fix:** Add one sentence to this list. No figure needed.

**8. Minor. site/index.html:37-47, layout below the flow. Verified: yes, from the v0.6.2 capture.**
- **Issue:** Text is held to 90ch inside an 1100 px column, so at 1440 px the right third of that column is empty from the version notice to the footer, except beside the checks table.
- **Fix (reflow):** In "How it works", put the byte-map schematic from finding 5 in that empty right-hand space, with the text on the left. Keep the 90ch line length.

## Checked and found right
- The page leads with its figure. The three panels repeat the same trace with the verdict in the third, and the trace axes show units and duration.
- The flow's captions say what is shown and do not carry the argument.
- The flow stacks to one column in the phone capture.
- The hash tables in the two demonstration files and export-dandi-files.md should stay tables. They are records to look up.
- The export table at README.md:219-231 is compact and right as a table.
- The "What has been checked" tables are right as tables. Every result is 100%, so a chart of pass rates would show nothing.

## Not checked
- The live page and a v0.7.0 render, because only role 10 may start a browser.
- How the Markdown renders on GitHub.
- docs/demonstration-pna-2020.md beyond its word count; the brief does not list it.
- The 82.2 MB and 89.8 MB figures against the recording, which is private. I compared the documents only with each other.
