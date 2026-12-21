GRANT 10 MISMATCH — missing Grep, Glob; holds Read, Bash (and the hand-back tool), no editing tool. grep and find were run through Bash, so no check was lost.

# Role 10, build and craft: nwb-roundtrip 0.7.0, snapshot 3060bf8

**Verdict:** the build is current and the live site is the snapshot, byte for byte. Nothing is blocking. One major and nine minor findings.

All renders are under `/private/tmp/claude-501/s/350085445281/scratchpad/mb1/10/`:
- `local/` and `live/`: the pictures from `scripts/site-check.mjs`
- `extra/`: my own page states
- `md/`: GitHub's rendered HTML, photographed

## Findings

Every finding below was verified against a render or a source, except where it says otherwise.

| Severity | Location | Issue and evidence | Suggested fix |
|---|---|---|---|
| **Major** | `site/index.html`, `.topbar { position: sticky; top: 0 }` with `#nih`, `#validation`, `#limits` | **In-page links land with their heading hidden behind the top bar.** After clicking each link, the heading's top was at 0 px, under a bar 34 px high at 1440 wide and 76 px at 390 wide. "Validation" opens with "What has been checked" invisible; on the phone the table's header row is hidden too. "What it does not do" in the warning card fails the same way. Renders: `extra/anchor-dark.png`, `extra/anchor-phone.png`. The bar was 98 px at 320 wide. `site-check.mjs` does not click these links. | `scroll-margin-top` on elements with an id, sized to the wrapped bar (at least 100 px on narrow screens, about 44 px on wide). Add a check that the heading clears the bar. |
| Minor | `site/index.html`, `strip()`: "one bar for each run of stretches with the same share, so that no seam shows between them" | **The file map shows dozens of false dark lines inside the solid blue.** The caption says gray is "everything else", so they read as non-sample bytes among the samples. Shares that should equal 1 differ by floating-point error (heights `12`, `11.999999999999995`, `11.999999999999973`), so `share[j] === share[i]` does not merge them. Seen in dark, light and phone renders, and denser on a real ABF. Renders: `extra/strip.png`, `md/strip-zoom.png`, `extra/done-abf-desk.png`. | Round the shares before comparing (`Math.round(v * 1e6) / 1e6`), or count whole bytes per stretch. Add `shape-rendering: crispEdges`. |
| Minor | `site/index.html`, `trace()` | **Plot axes carry units but no names.** The labels are "153 / pA / -255" and "0 / 3.00 s". Neither "current" or "voltage" nor "time" appears. | "Current (pA)" or "Voltage (mV)", and "Time (s)". |
| Minor | `site/index.html`, `.load { color: #fff; background: var(--accent) }` | **The main button has low contrast in the dark theme, which is the default:** white on `#5aa9e6` measures 2.54:1, below the 4.5:1 usual for text this size. Light measures 6.09:1. | Dark text in the dark theme, or a darker blue. |
| Minor | `site/index.html`, first panel | **While the demonstration is converting, the page says "This needs JavaScript: the converter runs in the page."** It shows to visitors whose JavaScript is working, beside "Converting the demonstration file in this page…". Seen with the demonstration file held back 4 s. Renders: `extra/before-dark.png`, `before-light.png`, `before-phone.png`. The flow then grows from 132 px to 829 px (phone: 348 px to 1994 px), pushing down whatever is being read. | Put that sentence in `<noscript>`, show "Converting…" in the panels, and reserve some height. |
| Minor | `site/index.html`, error branch of `worker.onmessage` | **After a refused file, the page contradicts itself.** The second and third panels still say "Waiting for your recording." and the line above says "Your recording, converted in this page." The first panel says "Nothing was converted." and no longer names the file. The red message itself is clear. Render: `extra/bad-desk.png`. | Clear the two waiting panels and change the source line on error. |
| Minor | `docs/demonstration-public-patchmaster.md`, "Where it is" column | **The sources are not links.** GitHub does not link bare `github.com/...`, and "heka.com downloads" gives no address. GitHub's rendering of the file has no external link, yet `docs/review.md` sends the reviewer there for "where they are", as the only real PatchMaster files they can run. The two GitHub repositories do answer 200. | Full `https://` links to the two folders, the HEKA download page and the zip. I did not look up the HEKA addresses. |
| Minor | `docs/demonstration.md`, `docs/demonstration-public-patchmaster.md`, `docs/demonstration-pna-2020.md` | **The result column is off-screen.** "Rebuilt from the NWB file" comes last, after the 64-character hash. At 830 px of text width the tables need 1300, 1219 and 1149 px, so the reader sees no "identical" without scrolling sideways. They scroll correctly and no text is lost. Widths come from GitHub's HTML with my approximation of its style sheet. | Put the result column before the hash, in the report writer. |
| Minor | `README.md`, "Use" code block | **The comments are cut off at the right.** The block needs 1293 px in 830, so most explanations need sideways scrolling. The export commands in `docs/export-dandi-files.md` need 1252 px; the last one is cut inside its options. | Put each comment on its own line above the command, as the page already does. Break the long export command with `\`. |
| Minor | `docs/review.md`, "What is read, and what is refused" | **The table renders with an empty header row**, a blank strip above "Read". Render: `md/docs_review.md.html-894.png`. | Head the columns "State" and "Files", or use a list. |

### For the main thread, not a defect I am grading
`docs/review.md` says "**The page has converted only the simulated file.** A real recording in a browser has not been tried." `README.md` ("Not tried on a real recording in a browser") and the page ("on the simulated file only") say the same.

In this review the snapshot's page converted a public pyABF recording, `14o08011_ic_pair.abf`, in headless Chromium:
- 7,205,376 bytes, two channels taking turns
- run twice, at desktop and phone width, with UTC and "Leave them unpaired"
- each run ended in "Identical to the original, byte for byte"; the hash shown was `abe426dd…2144`, the one in `docs/demonstration.md`

The sentences were true when written. They can now be updated if you accept this run or repeat it. No real PatchMaster file has been tried in a browser.

## Render table: the page

Panel and figure boxes are in CSS pixels, with width as a share of the window.

| State | Render checked | Overlap or overflow | All elements present | Boxes as rendered | Result |
|---|---|---|---|---|---|
| Dark, 1440, after the flow | `local/dark.png`, `live/dark.png`, `extra/flow-dark.png` | none | yes | panels 349 × 768 (24%); traces 327 × 113 (23%); strips 327 × 14 | Pass, except false strip lines, axis names, button contrast |
| Light, 1440, after | `local/light.png`, `extra/flow-light.png` | none | yes | same | Pass, except false strip lines, axis names |
| Phone dark, 390, after | `local/phone.png`, `extra/flow-phone.png` | none | yes; arrows turn downward | panels 366 wide (94%), 565, 774 and 463 high; traces 344 × 118 (88%) | Pass, same exceptions as dark |
| Phone light, 390, after | `extra/flow-phonelight.png` | none | yes | same as phone dark | Pass, same exceptions as light |
| Before the flow: dark, light, phone | `extra/before-*.png` | none | panels two and three empty but for headings | flow 132 px high (phone 348) | Wrong JavaScript message |
| JavaScript off | `extra/nojs.png` | none | message shown, correct here | as before the flow | Pass |
| Chosen `.dat`, asking | `local/chosen-asked.png` | none | yes; no zone preselected | panels 349 wide | Pass |
| Chosen `.dat`, done | `local/chosen.png` | none | yes; America/New_York, -05:00 | as dark | Pass, same exceptions as dark |
| Public ABF, asking, desktop and phone | `extra/ask-abf-desk.png`, `ask-abf-phone.png` | none; both menus fit | zone and pairing both asked | panel 349 and 366 wide | Pass |
| Public ABF, done, desktop and phone | `extra/done-abf-desk.png`, `done-abf-phone.png` | none | yes | traces 23% and 88% | Pass, same exceptions as dark |
| Refused file, desktop | `extra/bad-desk.png` | none | message in red | n/a | Contradictory panels |
| Links to sections | `extra/anchor-dark.png`, `anchor-phone.png` | **bar covers the heading** | heading hidden | n/a | **Fail** |
| Code block on the phone | `extra/pre-phone.png` | scrolls inside its box (607 in 364) | yes | 364 wide | Pass |
| Widths 320, 360, 701, 768, 901, 1024 | measured on the live page, not photographed | 0 px overflow at each | not checked | n/a | Pass |

Other checklist rows for the page:
- **Scales:** the three traces show one series on the same limits (153 to -255 pA; 38.4 to -65.9 mV).
- **Panel names:** panels have headings ("The recording", "The NWB file", "Converted back") and no text refers to them by position, so letters are not needed.
- **Color:** the strip's blue and gray are named in words directly above it, though the words are not colored. Blue against gray measures 4.69:1 dark and 4.50:1 light. Other text measured 4.99:1 or better.
- **Geometry, for the layout role:** text columns stop near 740 px inside a 1092 px block, leaving about 350 px empty on the right at 1440. The first and third panels are about a third or more empty.

## Render table: the Markdown files

I rendered these with GitHub's own converter at commit 3060bf8 and photographed them with a style sheet approximating GitHub's. All seven are the same on public `main` as in the snapshot. I found no broken table, no raw Markdown left showing, no missing linked file and no broken anchor.

| File | Render (under `md/`) | Tables, rows × columns including header | Relative links | Result |
|---|---|---|---|---|
| `docs/review.md` | `docs_review.md.html-894.png`, `-390.png` | 8 × 3, 4 × 2 | all exist | Pass, except the empty header row |
| `README.md` | `README.md.html-894.png` (viewed reduced) | 6 × 2, 12 × 5, 23 × 2 | all exist | Pass, except the cut-off code block. Tallest table row is 337 px |
| `docs/validation.md` | `docs_validation.md.html-894.png` | 8 × 3, 3 × 4 | all exist | Pass |
| `docs/export-dandi-files.md` | `docs_export-dandi-files.md.html-894.png` | 12 × 4 | exists | Pass; the hash column and last command scroll |
| `docs/demonstration.md` | `docs_demonstration.md.html-table.png` | 85 × 7, so 84 files | none | Result column off-screen |
| `docs/demonstration-public-patchmaster.md` | `docs_demonstration-public-patchmaster.md.html-894.png` | 7 × 3, 7 × 7 | none | No links to sources; result column off-screen |
| `docs/demonstration-pna-2020.md` | measured, picture not viewed | 13 × 7 | none | Result column off-screen |

**External links:** every one in these files and on the page answered 200. The eleven DANDI downloads answered 302, a redirect; I did not download them.

## Build and identity

| Check | Result |
|---|---|
| `site/convert.js` against its source | `build-page.mjs --check`: "site/convert.js is what the source makes" |
| Live against snapshot | Page, converter, icon and demonstration file identical on both tonydefazio.com and workers.dev |
| Hashes in `DEPLOYED.md` | Page and converter hashes equal the snapshot's |
| Demonstration file | `site/demo/simulated-lp.dat` is the same as `fixtures/simulated-lp.dat` |
| `site-check.mjs`, local and live | Both exit 0: no console error, no request to another address |
| Title, description, version | Title and description name this tool; v0.7.0 and 2026-12-19 in the top bar and footer agree with `package.json` |
| Snapshot after my work | `git status` clean |

## Not checked
- Firefox and Safari; everything here ran in headless Chromium.
- GitHub's live pages in a browser. I used its converter's output, so exact column widths may differ a little.
- A recording made of several files, or one with no date, in the page.
- Clicking the download buttons and comparing the saved files.
