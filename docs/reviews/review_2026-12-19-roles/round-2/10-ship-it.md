GRANT 10 MISMATCH — missing Grep, Glob; holds no forbidden editing tools (held: Read, Bash, SubagentHandback)

**Verdict:** the build is current, `scripts/site-check.mjs` passes, and all six public PatchMaster files and four ABF files came back identical in the page. I found no blocking defect. There are three major findings: a lost minus sign on an axis, impossible dates on three public files, and headings hidden behind the top bar at common window widths.

All renders are mine, under `/private/tmp/claude-501/s/350085445281/scratchpad/round2/work/10/`: `site/` (site-check's pictures), `crops/` (2x crops), `md/` (Markdown renders). `node scripts/build-page.mjs --check` was run without writing. The documents and site files I hashed at the start still matched, and no file outside `node_modules` was newer.

## Findings

**1. MAJOR: the axis label loses its minus sign**
- **Where:** `site/index.html`, `trace()` (`label(num(lo), 30, bottom, "end")`, with `x()` starting at 34).
- **Evidence:** `crops/DemoV9Bundle.dat.png`. The lower label is `-68750` but renders as `68750`, under an upper label of `31250`, so the axis reads as inverted. The label overruns the SVG's left edge by 6.4 px, in all three panels.
- **Why it matters:** this is one of the six public files the reviewer is sent to download. Any label of six characters can do this. The other ten recordings rendered (nine real, one simulated) had no clipped or overlapping labels.
- **Fix:** widen the left gutter to fit the longest label, or rescale the unit (nA). Add an assertion to site-check that no `.trace text` leaves its SVG.
- **Verified:** yes.

**2. MAJOR: three public PatchMaster files are given impossible dates, with no warning**
- **Where:** the page's "Recorded" and "Start" rows, and the NWB files themselves.
- **Quoted:** `Recorded 1990-01-01 06:28:16.033, by the rig's clock` (FMN_DemoData, written by PatchMaster Next 1.5.0). DemoV9Bundle and DemoData show `1990-01-01 06:28:16.048`.
- **Cause (my inference):** 06:28:16 is what HEKA's recipe gives for a stored time of about zero, so some series in these files probably have an unset clock. The files' own header times decode to 2023-01-27 (FMN) and 2004-07-07 (the other two).
- **Effect in the NWB, read with h5py after conversion:**

| File | `session_start_time` | Largest `starting_time` | Series within a day of the start |
|---|---|---|---|
| FMN_DemoData | 1990-01-01 | 5,340,099,109 s (about year 2159) | 200 of 852 |
| DemoV9Bundle, DemoData | 1990-01-01 | about 2.2e8 s (7 years) | 48 of 448 |

- **What is said about it:** the notes say only that "Times are the acquisition computer's clock". Searching `README.md`, `docs/*.md` and `docs/adr` for "1990" found nothing.
- **Why it matters:** the round trip is unaffected. But the README and page criticize other NWB files for bad sweep start times, and an outside reviewer running these files will see this.
- **Fix:** detect stamps near zero or after the present, then flag them in `scan`, the page and the notes. At the least, state it in `docs/demonstration-public-patchmaster.md`, `docs/validation.md` and the weaknesses in `docs/review.md`.
- **Verified:** the values, yes. Why the stamps are near zero, no.

**3. MAJOR: in-page links hide their heading at 701 to 1280 px wide**
- **Where:** `site/index.html`, `.methods [id] { scroll-margin-top: 48px; }`.
- **Evidence:** I clicked the links to `#nih`, `#validation` and `#limits` at 15 widths.

| Window width | Top bar height | Heading relative to the bar |
|---|---|---|
| 320 to 700 px | 54 to 98 px | 9 to 54 px clear |
| 701 px | 76 px | 28 px behind (wholly hidden) |
| 768 to 1280 px | 54 px | 6 to 7 px behind |
| 1440 px | 34 px | 14 px clear |

- `crops/anchor-960.png` shows the heading touching the bar's rule with no gap. Site-check misses this because it tries only 1440 and 390 px.
- **Fix:** set the margin from the bar's measured height, or use 108 px up to about 1400 px. Add 701, 1024 and 1280 px to `headingsClear`.
- **Verified:** yes.

**4. MINOR: wrong electrode count after pairing**
- **Where:** `src/page.ts:145`, built into `site/convert.js`.
- **Evidence:** `crops/14o08011_ic_pair.abf.png`. The recording panel lists two electrodes (`electrode_adc0, electrode_adc1`); the NWB panel says `3 electrode(s)`. The code counts every key except `filtering`, so the recordings table is probably counted once a pairing is chosen.
- **Related:** DemoV9Bundle shows `0 electrode(s) and the amplifier settings`.
- **Fix:** count only `IntracellularElectrode` groups.
- **Verified:** the mismatch, yes. The cause, by reading the code.

**5. MINOR: the convert command's comment is cut off**
- **Where:** `site/index.html`, "Use it": `--time-zone America/Detroit   # the place where the rig was`.
- **Evidence:** `site/dark.png` and `site/light.png` end at `# the place`. The block is 836 px wide in a 700 px box (364 px on a phone). It scrolls, but no scrollbar shows.
- **Fix:** put the comment on its own line above the command.
- **Verified:** yes.

**6. MINOR: the color key is not shown in its colors, and the gray is faint**
- **Where:** `site/index.html`, `strip()`: "Samples are 96.6% of it (blue); headers and everything else are gray."
- **Evidence:** the key is gray caption text with no swatch. It does sit directly above the bar. The gray segment against the card is about 1.4:1 in both themes.
- **Fix:** add two swatches or color the words, and darken the gray or outline the bar.
- **Verified:** yes.

**7. MINOR: axis text gets small at middle widths**
- **Evidence:** axis text renders at 8.2 px in a 920 px window (`crops/demo-800.png`), against 10.2 px at 1440 px and 10.8 px on a phone. It scales with the SVG.
- **Fix:** stack the panels below about 1100 px instead of 900 px.
- **Verified:** yes.

**8. MINOR: "Run in the page" can now say more**
- **Where:** `README.md` ("3 public files, 1 simulated"; "2 public files"), `site/index.html` ("five public ones (three PatchMaster, two ABF)"), `docs/validation.md`, `docs/status.md`.
- **Evidence:** the statements are not false, but all six public PatchMaster files and four ABF files came back identical in Chromium in this run.
- **Fix:** optional; update the counts if you adopt this run.
- **Verified:** yes.

## Table: the page

Every row was checked against a render made after the build check. "Identical" is the page's own verdict. For the six PatchMaster files I also matched the SHA-256 to `docs/demonstration-public-patchmaster.md`.

| Surface | Render | Result | Axes: name, unit, limits | Overlap or clipping |
|---|---|---|---|---|
| Whole page, dark, 1440 px | `site/dark.png` | identical | yes; same limits in all three panels | command comment cut |
| Whole page, light, 1440 px | `site/light.png`, `crops/demo-light.png` | identical | yes | command comment cut |
| Phone, 390 px | `site/phone.png`, `crops/demo-phone.png` | identical; no sideways overflow | yes | command comment cut |
| 920 px window | `crops/demo-800.png` | identical | yes, 8.2 px text | heading links hidden |
| Chosen file, question form | `site/chosen-asked.png` | zone not preselected | n/a | none |
| ABF question form | `crops/14o08011_ic_pair.abf-asked.png` | two questions, both shown | n/a | none |
| Refused file (DemoData cut to 1,000,000 bytes) | `crops/cut.png` | refused, reason shown in red | n/a | none |
| Evoked_APs | `site/recording Evoked_APs.dat.png` | identical | yes (mV) | none, by measurement |
| HEKA_Example_File | `site/recording HEKA_Example_File.dat.png` | identical | yes (mV) | none, by measurement |
| 2026-05-19_001 | `site/recording 2026-05-19_001.dat.png` | identical | yes (pA) | none, by measurement |
| DemoData | `site/recording DemoData.dat.png` | identical; date impossible | not measured or viewed | not measured or viewed |
| FMN_DemoData | `crops/FMN_DemoData.dat.png` | identical; date impossible | yes (pA) | none |
| DemoV9Bundle | `crops/DemoV9Bundle.dat.png` | identical; date impossible | minus sign lost | label clipped |
| 14o08011_ic_pair.abf | `crops/14o08011_ic_pair.abf.png` | identical; electrode count wrong | yes (mV) | none |
| 18808025, File_axon_1, 171116sh_0020 (.abf) | `crops/` | identical | yes (pA) | none, by measurement |

"By measurement" means label and trace boxes were compared by script and I did not view that picture.

**Rendered boxes**

| Window | Panel | Trace | Bar |
|---|---|---|---|
| 1440 px | 349 px wide (24.3%) | 327 x 113 px (22.7%) | 327 x 14 px |
| 920 px | 284 px (30.9%) | 262 x 90 px (28.5%) | 262 x 14 px |
| 390 px | 366 px (93.8%) | 344 x 118 px (88.2%) | 344 x 14 px |

At 1440 px the third panel is about 40% empty below its download button.

**Other page checks**
- **Build:** `site/convert.js` is what the source makes. The demonstration file equals the fixture.
- **Elements:** all sections, panels, table rows and the footer in the source are present in the render. Panels are identified by headings, not by position.
- **Contrast:** no text under 4.5:1 by computed color. That measure ignores the 45% opacity on waiting panels, whose text is visibly faint.
- **Downloads:** the `.dat` download has the original's SHA-256. The `.nwb` download is 344,156 bytes, as shown.
- **Properties:** title, description and version (top bar and footer) name this file. No leftover template author.
- **Console and network:** site-check reported no errors and no outside requests.

## Table: the Markdown documents

Rendered with pandoc's GitHub-flavored reader and GitHub-like styling at 1012 px.

| Document | Render | Tables, code, lists | Note |
|---|---|---|---|
| `docs/review.md` | `md/review.png` | all render | fits |
| `README.md` | `md/README.png` | all render | fits |
| `docs/status.md` | `md/status.png` | renders | fits; long cells |
| `docs/validation.md` | `md/validation.png` | all render | fits |
| `docs/export-dandi-files.md` | `md/export-dandi-files.png` | all render | both tables scroll sideways |
| `docs/demonstration.md` | `md/demonstration.png` | renders | hash column needs scrolling (1298 px in 948) |
| `docs/demonstration-public-patchmaster.md` | `md/demonstration-public-patchmaster.png` | all render | hash column needs scrolling (1217 px in 948) |

- **Links:** 99 links in 24 Markdown files; every relative path and anchor resolves. Table rows all have the right cell count, and no raw Markdown shows.
- **Page to repository:** all five links to repository files resolve in the artifact, including `#nwb-to-abf-for-programs-that-read-abf`.
- **External links:** all answered 200, except the 11 DANDI downloads, which refuse a HEAD request and answered a normal ranged GET.

## Not checked
- **GitHub's own renderer:** using it would have meant posting the documents, so the Markdown result is a close local equivalent.
- **Firefox and Safari:** Playwright's matching WebKit build is not installed and I did not try Firefox. The documents' statements about both are unchecked by me.
- **Separate files left by a crash, in the page:** not run; no such public recording exists.
- **`npm test`:** not run. I checked the build directly instead.
