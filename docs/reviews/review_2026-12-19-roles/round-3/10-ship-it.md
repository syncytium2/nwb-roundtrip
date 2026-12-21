GRANT 10 MISMATCH — missing Grep, Glob (grep and find used through Bash instead); holds no forbidden editing tools (I hold Read, Bash, SubagentHandback)

# Role 10, build and craft gate: nwb-roundtrip 0.7.1

**Result: nothing blocking, nothing major, six minor findings.** The build is current, the page renders whole from 320 to 2560 px, and every command I ran from docs/review.md worked as written. The main thing I did not do is run the full 83-file `verify` and `abf_check.py` sets, because the brief gives those to role 1.

Pictures are in `/private/tmp/claude-501/s/350085445281/scratchpad/round3/work/10/shots` and `.../work/10/sitecheck`. Browser: Chrome, headless.

## Render table

All rows use `site/index.html` as built. "Box" is measured off the render, in CSS px and as % of window width. No row had a console error, page-level sideways overflow, overlapping SVG labels, or a label outside its drawing.

| Element and width | Render checked | Box | Verdict |
|---|---|---|---|
| Whole page, dark 1440 | dark-1440-full.png, s-dark-1440-flow.png | 4521 px tall | Pass |
| Whole page, light 1440 | light-1440-full.png, light-1440-panels.png | 4521 px tall | Pass |
| Top of page, dark 2560 | dark-2560-top.png | content 1092 px, 43%, centered | Pass; margins of about 730 px each side (geometry only, the layout is role 9's call) |
| Dark 1920 and 1280 | measured, pictures not opened | panels 349 px: 18% and 27% | Pass on measurements |
| Three panels, dark 1101 | s-dark-1101-flow.png | 344 px each, 31% | Pass |
| Panels stacked, dark 1024 | dark-1024-panels.png | trace 978x336, 96% | **Finding: trace labels 30.6 px** |
| Dark 700 and 701 | measured, pictures not opened | trace about 655x225, 93% | **Same finding: labels about 20 px** |
| Whole page, dark 390 | dark-390-full.png, dark-390-top.png | panels 366 px, 94% | Pass except the byte map |
| Light 390 | s-light-390-table.png, otherwise measured | same as dark 390 | Pass except the byte map |
| Whole page, dark 320 | dark-320-full.png | panels 296 px, 93% | Pass except the byte map |
| Trace plots, 1440 | s-dark-1440-flow.png | 327x113 each, 23% | Pass: name and unit in the caption, the same limits (153 / -255 pA) in all three panels |
| Sample strips, 1440 | s-dark-1440-flow.png | 327x14, 23% | Pass: color key directly under the bar, in its colors |
| Byte map, 1440 | s-dark-1440-map.png, light-1440-map.png | 760x226, 53% | Pass: both boxes, four arrows, both labels and the caption are there |
| Byte map, 390 and 320 | dark-390-map.png, dark-320-full.png | 560 px drawing in a 366 or 296 px window | **Finding: second half out of view, no cue** |
| Checks table | s-dark-1440-table.png, s-light-390-table.png | no sideways scroll at any width | Pass: 8 rows |
| Question form | ask-vc_drug_memtest.abf-1440.png | fits its panel | Pass |
| Refused file | refused.png | panels hold | Pass: the reason shows in red under the panels |
| Own file, 171116sh_0014.abf | real-171116sh_0014.abf-1440.png | as the demonstration | Pass, identical |
| Own file, DemoV9Bundle.dat | real-DemoV9Bundle.dat-1440.png; 390 measured only | as the demonstration | Pass, identical |
| Own file, FMN_DemoData.dat | real-FMN_DemoData.dat-1440.png | as the demonstration | Pass, identical |
| Own file, vc_drug_memtest.abf | real-vc_drug_memtest.abf-1440.png | as the demonstration | Identical, but **two findings: series count, and 100.0%** |

The panels look dim in a few pictures (for example dark-1440-top.png). That is a 0.2 s fade caught midway; settled, they are at full strength.

## Findings

All six are minor, and I verified each one against a source.

1. **The page counts a tag list as a series of recorded samples.**
   - Where: `src/page.ts:134`, `` `${names.length} series of recorded samples, stored as the original stored them` ``.
   - Evidence: for vc_drug_memtest.abf the NWB panel says "/acquisition: 483 series of recorded samples", then "segments: 482 rows". The recording panel says 482 series. With h5py, `/acquisition` holds 482 voltage-clamp series and 1 `AnnotationSeries` (the tags).
   - Why it matters: a reviewer comparing the numbers sees one series with no place in the original.
   - Fix: count only the series named in `segments`, and list the annotation series separately. Then rebuild `site/convert.js`.

2. **"samples 100.0%" and "other bytes 0.0%" when there are other bytes.**
   - Where: `site/index.html`, `strip()`, `(100 * s / n).toFixed(1)`.
   - Evidence: the same file has 10,496 bytes that are not samples (0.027%), stated in the same panel as "Not samples 10,496 bytes".
   - Fix: when the rounded value is 0.0 but the bytes are not zero, print "under 0.1%" and "over 99.9%".

3. **The map's caption goes wrong once a visitor loads a file.**
   - Where: `site/index.html:177`, "The simulated recording above."
   - Evidence: the caption and the map's numbers (248,376 bytes) are fixed HTML. After a file is loaded, the panels above show that file, not the simulated one.
   - Fix: "The simulated recording, simulated-lp.dat."

4. **On a phone, half of the byte map is out of view with nothing to say so.**
   - Where: `site/index.html`, `.map svg { min-width: 560px }` inside `.map div { overflow-x: auto }`.
   - Evidence: 194 px are hidden at 390 and 264 px at 320. The `/general/original_file/residual` box, its arrows and the right gray end are cut off, and no scrollbar shows. The sentence above promises "exactly one of two places", and only one is visible. Map text is 9.3 px.
   - Fix: a stacked drawing below about 600 px, or at least "scroll sideways for the rest" beside it.

5. **Trace labels grow far past the page's text when the panels stack.**
   - Where: `site/index.html`, `.panel svg { width: 100% }` with `font: 10px` inside a 320-unit viewBox.
   - Evidence: labels measure 20.4 px at 700 and 30.6 px at 1024, against 13 px body text and 10.2 px at 1440. Each trace is 336 px tall at 1024, so the three panels no longer compare at a glance.
   - Fix: cap the width, such as `.panel svg.trace { max-width: 480px }`, or keep three columns down to about 800 px.

6. **The site check cannot catch the two layout defects above.**
   - Where: `scripts/site-check.mjs`.
   - Evidence: it passed. It tests page overflow and labels leaving their drawing, but not label size or content hidden inside a scroller. Its full-page pictures are only 1440 and 390 wide, so the stacked desktop layout is never photographed.
   - Fix: add one picture at about 1024.

## The commands in docs/review.md

Run from a copy of the artifact, on Node 25.9.0. The copy stood in for `git clone` and `git checkout` of this project.

| Command | What came back |
|---|---|
| `npm ci` | Worked, 0 vulnerabilities |
| `npm test` | `104 passed`, as stated |
| `git clone --depth 1` of pyABF | Commit `3ad9cd6f`, 83 ABF files, 589 MB. With 110 MB for this project, "about 700 MB" is right |
| `verify` | The simulated file plus 38 ABF: 39 of 39. Two files as a reader's own: 2 of 2 |
| `convert YOURS --time-zone Europe/Berlin --unpaired` | Worked on a `.dat` and an `.abf`; the NWB is written beside the recording. The steps in words come first and the script after them, as described |
| `tools/restore_check.py` | `all comparisons hold` on both |
| `tools/abf_check.py` | 2 of 2 agree with pyABF, 2 of 2 with Neo |
| `pynwb-validate` | No errors on both, nor on the NWB downloaded from the page |
| All eleven `export` commands | Ten exported and each `agrees`: 113 ABF files. 002134 refused |
| `--samples floats` on 000008, 000934, 001750 | Each agrees, under one part in a million |
| First four bytes of an exported ABF | `ABF ` for integers, `ABF2` for floats, as stated |
| `export` without the answers, on five files | Each printed its question and wrote nothing |

The page's own `scan`, `restore` and `verify --report` commands worked too, and the restored file was the same by `cmp`. The Python wrapper's 5 tests and `recipe_check.py` on one file passed.

## Also checked and right

- **Build is current:** `build-page.mjs --check` says `site/convert.js` is what the source makes. Comparing content is stronger than file times, which are all the same in this copy.
- **Version and title:** v0.7.1 in the top bar and the footer, matching `package.json` and `src/nwb.ts`. The title and description name this page.
- **`scripts/site-check.mjs`:** passed in Chrome, with three real recordings identical and no request to another address.
- **Downloads from the page:** the rebuilt `.dat` has the original's SHA-256.
- **Contrast:** body, muted, link, warning and verdict text are all at least 4.9 to 1 in both themes.
- **Links:** every relative link and anchor in the eight documents resolves, as do the page's own anchors and the repository files it links to. All table rows have matching column counts.

## Could not check, or did not

- The full 83-file `verify` and `abf_check.py` sets, left to role 1.
- The published page and repository, which still hold 0.7.0; this project's `git clone` and `checkout`; and `pip install`, because I used the existing Python environment.
- Node 24 itself, Firefox, Safari, a real phone, and how GitHub renders the Markdown.

## About the run

- `artifact/tools/__pycache__/restore_check.cpython-314.pyc` appeared in the artifact at 20:19:59. I ran the Python tools only from my copy, so it appears to come from another reviewer's run. It should not be committed.
- A process listing I ran to find leftovers of my own also showed the command lines of two other reviewers' running shells (work folders 01 and 02). I read no report or finding of theirs and used nothing from them.
