GRANT 10 MISMATCH — missing Grep, Glob; holds no editing tools (I held Read and Bash, and used grep and find through Bash)

**Verdict:** the build is current, and the page works for good ABF and PatchMaster files at 1440 and 390 px. Nothing is blocking. There is one major finding and six minor ones. I could verify every one by running the page or reading the source.

## Findings

**1. MAJOR: a cut-short ABF file is reported as a plain success.**
- **Location:** the status line and the recording panel, script in `site/index.html`, `show()`.
- **Quoted text:** "Done: truncated.abf is converted, and the original comes back out of it exactly." plus the green "✓ Identical to the original".
- **Evidence:** I cut `model_vc_ramp.abf` (50 sweeps) to 20,000 bytes. The page kept 2 of 50 sweeps. The only notice is inside a 15-line "File" paragraph, after the protocol path: "The header counts 120000 samples and the file holds 6672 from the data's start: the file is cut short…". The "To know" row mentions only the stimulus. Cutting just the last 3,000 bytes gives 49 sweeps and the same "Done".
- **Why it matters:** someone with a bad copy could share it without noticing. The page refuses a cut PatchMaster file clearly, so the two formats behave differently.
- **Fix:** when the file is cut short, put this in the status line, in the flag color: "This file is cut short: it holds 2 of 50 sweeps. Look for a whole copy. What is here was converted." Move the existing detail from "File" to "To know".
- **Picture:** `/private/tmp/claude-501/s/239924444695/scratchpad/mb2/work/10/shots/1440-truncated_abf-end.png`

**2. MINOR: files over 2 GB are called "Untested", but the page refuses them.**
- **Location:** the "Will it work on my recordings?" table, against the file picker.
- **Quoted text:** the table says "Untested … Files over about 2 GB." The picker says "Files over about 2 GB are not converted yet."
- **Evidence:** I chose a 2.1 GB empty file. The refusal appeared in the status line, but the panels still showed the demonstration with "Identical to the original", and the line by the button still said "Shown now: a simulated…". The code returns before it clears the panels.
- **Fix:** move it to the "Not yet" row: "Files over about 2 GB, in this page." Show the refusal in the recording panel, as the other refusals do.

**3. MINOR: choosing several recordings gives an awkward message and no way forward.**
- **Quoted text:** "Choose one recording at a time: model_vc_ramp.abf, File_axon_5.abf are 2."
- **Evidence:** two ABF files, at both widths, and a `.dat` with an `.abf`. The line above reads "This recording was not converted."
- **Fix:** "This page converts one recording at a time. Choose one of these, or use the command line for many." Link "the command line" to `#many`.

**4. MINOR: an extra file is dropped without a word.**
- **Evidence:** I chose `Evoked_APs.dat` with an unrelated `part.pul`. It converted, and `part.pul` is named nowhere, even with the collapsed sections counted. `partsAmong` in `src/parts.ts` returns an empty "not taken" list for a bundled `.dat`. For an unbundled one it skips any file whose name has a different stem. The page already has a "Files ignored" row, which never gets these names.
- **Fix:** list every chosen file that was not used in "Files ignored".

**5. MINOR: the pairing question uses internal wording.**
- **Location:** the question form for ABF files.
- **Quoted text:** "This file has channels "Current" (uA), "Voltage" (mV), "YFP" (V), "CFP" (V); commands none made." (`171117_HFMixFRET.abf`). For a one-channel step file the question is "Which stimulus drove which response? Choose".
- **Evidence:** the reader can't tell that leaving the channels unpaired is harmless until the menu is open.
- **Fix:** "Which stimulus went with which recorded channel? If you're not sure, leave them unpaired; the recording converts either way."

**6. MINOR: a wrong file type is called a recording.**
- **Evidence:** `notes.txt`, or a `.pul` alone, gives "This recording was not converted", then "Choose a PatchMaster .dat or an Axon .abf file (for a recording PatchMaster left as separate files, choose the .dat and its parts together)." The rest of the page says "Clampex", not "Axon".
- **Fix:** "Choose a PatchMaster .dat or a Clampex .abf file. If PatchMaster saved separate files, choose the .dat and the others together."

**7. MINOR: after a refusal on a phone, two empty 220 px boxes saying "No file." push the page down.**
- **Location:** 390 px, `.panel.waiting { min-height: 220px }`.
- **Fix:** drop the minimum height below 1100 px, or hide both boxes after a refusal.

## Build

| Check | Result |
|---|---|
| `site/convert.js` against its source | `build-page.mjs --check`: "is what the source makes" |
| `test/page.test.ts` | 7 of 7 pass |
| `scripts/site-check.mjs` | passes: no console errors, no outside requests, both script policies in force |
| Supplied renders against mine, made now | dark and phone identical byte for byte. Light is the same size but not byte-identical; the supplied one looks caught during the panels' 0.2 s fade. Not a page defect. |
| Version | 0.7.2 in the top bar, footer and `package.json` |
| Title and description | name this page |

## Render table

| Section | Render checked | Measured box | Result |
|---|---|---|---|
| Header, lead, load button | dark-0, light-0, phone-0 | text wraps near 715 px of 1440 | No overlap or clipping; focus outline visible |
| Three demonstration panels | dark-0, light-0, phone-0, stacked | 1092×347 (76% of width); each trace 327×113, or 344×118 on a phone | All present; quantity and units labeled; text inside the panels |
| Question form | chosen-asked, my 1440 and 390 shots | in the first panel | Fits; submitting it blank is blocked |
| Use NeuroConv or x-to-nwb, first two reasons | dark-0, light-0, phone-1 | card about 811 px | Clean |
| Ramp figure, panels A and B | dark-1, light-1, phone-1, my close-up | 470×336 (33% of width); phone 366×261 (94%) | Lettered; units given; both lines labeled in their own colors, one dashed. A has no time axis of its own and shares B's; acceptable. |
| Stimulus score table | dark-1, light-1, phone-1 | 590×142; phone 366×161 | Clean |
| Side by side | dark-1, light-1, phone-1, phone-2, stacked | 1092×336; phone 366×1205 | All 10 rows and 4 tools present at both widths |
| Will it work, What you get | dark-2, phone-2, phone-3 | 1092×92 and 1092×122 | Clean |
| What was checked | dark-2, phone-3 | 1092×181; phone 366×298 | Clean |
| Command line, footer | dark-3, phone-3, phone-4 | code box about 702 px | Wraps, nothing cut off |

No sideways scrolling in any state at either width.

## Used as a person would

| File | Result |
|---|---|
| `model_vc_ramp.abf` (ramp), 1440 and 390 | Asked only the time zone; identical; says no stimulus trace was drawn |
| `File_axon_5.abf` (steps), 1440 and 390 | Asked time zone and pairing; identical; 9 stimulus traces |
| `abf1_with_tags.abf` (ABF 1, 36 MB, gap-free), 1440 and 390 | Identical |
| `171117_HFMixFRET.abf` (4 channels), 1440 | Identical; warns that the file's current unit looks wrong |
| `Evoked_APs.dat` (HEKA), 1440 and 390 | Identical. The downloaded `.dat` equals the source byte for byte, and the downloaded `.nwb` passes `pynwb-validate`. |
| PatchMaster file cut short, by half or by 3 kB | Refused clearly: "This PatchMaster file is cut short… look for a whole copy of it" |
| First 150 bytes of a `.dat`; a text file renamed `.dat` or `.abf` | "doesn't look like a complete PatchMaster (or Clampex) recording", with Details |
| Empty file | "the file is empty" |
| ABF named `.dat`, HEKA file named `.abf` | Recognized by content and converted correctly |

Also right:
- The ramp figure agrees with pyABF at the nine time points I sampled, for both current and ramp.
- The page's `convert` command, with `--unpaired` added as its comment says, ran on both a ramp and a step ABF file.

## Not checked
- Real PatchMaster recordings saved as separate files, and a Next 1.6 file: I had none.
- Files that ask for a recording date.
- Safari, Firefox, and a real phone: I used headless Chromium only.
- Whether the outside links open.
- `git clone` and `npm install` as the page gives them.

**One side effect:** running the page test wrote vitest's small cache file, `node_modules/.vite/vitest/da39a3ee5e6b4b0d3255bfef95601890afd80709/results.json`. `node_modules` in the artifact is a link, so the file landed in the real repository's `node_modules`. No artifact file changed. My browsers and servers are stopped. My scripts, output and pictures are in `/private/tmp/claude-501/s/239924444695/scratchpad/mb2/work/10`.
