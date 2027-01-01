GRANT 10 MISMATCH — missing Grep, Glob; holds no forbidden tools (held: Read, Bash, SubagentHandback; searching was done through Bash)

**Verdict:** the build is current and every panel renders cleanly. Nothing is blocking. There are 2 major and 5 minor findings, all from using the page or measuring the figure.

## Findings

**1. MAJOR. A recording the page knows is mis-scaled converts with "Done" and no warning.** Verified: yes.
- **Location:** the converter panels, with HEKA's `Evoked_APs.dat`.
- **Evidence:** the page shows "Done: Evoked_APs.dat is converted, and the original comes back out of it exactly. Nothing was uploaded." with a green "✓ Identical to the original". The panel has no "To know" row and no "Notes" section. Further down, the same page says none of this file's 38 traces match the limits PatchMaster stored, and that its current is about 33 times too small.
- **Why it matters:** the page also says "Not sure? Choose the file, and the page tells you." For this fault it does not. A reader with a similar file sees only success.
- **Fix (code):** compare each trace with its stored minimum and maximum during conversion. On a mismatch, add to "To know": "38 of 38 traces don't match the limits PatchMaster stored. Check their scale before you share this file."
- **Fix (if the code waits):** change the "Compare a few sweeps" bullet to "**Compare a few sweeps** with PatchMaster's own display: this page doesn't warn you if the scale is wrong."

**2. MAJOR. If a second file is chosen while a large one is still being read, the first file wins.** Verified: yes, 3 of 3 tries for each case.
- **Location:** `site/index.html`, the `pick` "change" handler.
- **Evidence, second file chosen:** I chose `vc_drug_memtest.abf` (38.6 MB), then at once `Evoked_APs.dat`. After 2.5 s the page showed `vc_drug_memtest.abf` and its questions.
- **Evidence, two recordings chosen second:** I chose the large file, then two recordings together. The "one recording at a time" refusal was replaced by the large file's form.
- **Cause:** `asked += 1` guards only the worker's answers. The `Promise.all(...arrayBuffer())` callback calls `run()` without checking that its choice is still the latest.
- **Reach:** my script switched instantly. A person would need a large file or a slow network drive. The file name shown is correct, so the error is visible.
- **Fix:**
```js
asked += 1; var mine = asked;
...
.then(function (files) { if (mine === asked) run(files, {}, false); },
      function (e) { if (mine === asked) say("The file could not be read: " + e.message, true); });
```

**3. MINOR. An ABF file with no samples left is "converted", with "Infinity" on the axes.** Verified: yes.
- **Location:** the converter panels, with a 3,000-byte stub of `model_vc_ramp.abf`.
- **Evidence:** the red message reads "This file is cut short: it holds 0% of the samples its header counts. Look for a whole copy. What is here was converted." All three plots are empty, with axis labels "Infinity / unknown / Infinity" and "0.00 s". The page still offers an NWB download and a green "Identical". The console logs `<path> attribute d: Expected number, "MZ"` (6 times over my desktop and phone runs).
- **Fix:** draw no plot when there are no finite values, and say: "This file holds none of its samples. Look for a whole copy."

**4. MINOR. "For some ABF files: which stimulus went with which channel" understates how often it is asked.** Verified: yes.
- **Location:** "What it will ask you".
- **Evidence:** I loaded all 83 pyABF files in the page. 58 asked the pairing question, 5 asked for a recording date, and all 83 asked for a time zone.
- **Fix:** "For most ABF files: which stimulus went with which channel."

**5. MINOR. The ramp figure's time axis cannot show the caption's "50 ms".** Verified: yes.
- **Location:** ramp figure, panels A and B.
- **Evidence:** the only time labels are 0 and 120. The caption argues from "the whole 50 ms", and the turn falls at about 52 ms with no tick. Panel A has no time labels of its own.
- **Fix:** add ticks at 50 and 100 ms, with light vertical guides through both panels.

**6. MINOR. A cut-short `.dat` is refused in programmer's terms.** Verified: yes.
- **Location:** the refusal for a truncated PatchMaster file.
- **Evidence:** "half.dat cannot be converted: This PatchMaster file is cut short: its header lists parts up to byte 200396, and it has 100000. What says how to read the samples is at the end of such a file, so it cannot be converted; look for a whole copy of it."
- **Fix:** "This PatchMaster file is cut short: about half of it is missing, including the part that says how to read the samples. Look for a whole copy." Put the byte counts under Details, as the page already does for other refusals.

**7. MINOR. Dropping a file on the page is not handled.** Verified: partly.
- **Location:** the "Load your own recording" button.
- **Evidence:** there is no drop handler in the source, and a dragover event on the button was not handled. I did not do a real drag from the desktop; browsers normally open or download a dropped file instead.
- **Fix:** accept drops on the converter section and pass them to the same handler.

## Render table

The supplied renders are timestamped 17:40:57–59, after `index.html` and `convert.js` (17:40:51). My own run of `site-check.mjs` reproduced dark, light, phone, stacked and chosen byte for byte. `chosen-asked.png` differed between the runs; I did not trace why, and the supplied one reads correctly.

| Section | Render checked | Overlap or off page | All elements present | Labels, units, colors | Result |
|---|---|---|---|---|---|
| Top bar, intro, button | dark-0, light-0, phone-0 | none | yes | n/a | pass |
| Three converter panels (demo) | dark-0, light-0, phone-0, my details.png | none | yes | voltage (mV), time (s); strip has a color key | pass |
| Question form | chosen-asked, my phone-form.png | none; Convert button ends at 803 of 844 px on phone | yes | n/a | pass |
| Results for a chosen file | my screenshots | none | yes | units correct | findings 1, 3 |
| Ramp figure, panels A and B | dark-1, light-1, phone-1 | none | yes | lettered; pA, mV, ms; both lines labeled in their own color | finding 5 |
| Stimulus score table | dark-1, light-1, phone-1 | none | yes | colors repeat the words | pass |
| Better choice, side-by-side table | dark-1 and -2, light-1 and -2, phone-2 | none; stacks properly on phone | yes, 10 rows by 4 tools | pass | pass |
| Will it work, What you get | dark-2, light-2, phone-2 and -3 | none | yes | pass | finding 4 (wording) |
| What was checked | dark-2 and -3, light-2 and -3, phone-3 and -4 | none | yes | pass | pass |
| Command line, footer | dark-3, light-3, phone-4 | none; commands wrap | yes | n/a | pass |

**Measured figure boxes**
- **Ramp figure:** 540 × 386 px at 1440 px wide, which is 49% of the 1092 px content width; the score table sits beside it. On the phone it is 366 × 261 px, 94% of the width, with text boxes 11–12 px tall.
- **Each converter plot:** 327 × 113 px at 1440 px wide, 30% of the content width.

## Checked and found right

- **Build:** `build-page.mjs --check` says `convert.js` is what the source makes. All 7 tests in `test/page.test.ts` pass.
- **Site check:** passes on dark, light and phone, plus `model_vc_ramp.abf` and `Evoked_APs.dat`. There were no console errors and no request to another address.
- **All 83 pyABF files, one after another in one page:** 83 of 83 "Identical", with no clipped labels, sideways overflow or console errors. The slowest took 3.9 s.
- **Downloads:** the original downloaded at both widths has the same SHA-256 as the source file.
- **Wrong files:** text renamed `.abf` or `.dat`, a `.txt`, an empty file, a lone `.pul` and two recordings at once are each refused with a reason. A good file works straight afterward.
- **Half-length ABF 1 and ABF 2 files:** converted, with a clear red warning that the file is cut short.
- **Other use:** an uppercase extension works, and so does an ABF file named `.dat`. Submitting without a time zone keeps the form open. The file button shows keyboard focus.
- **Phone, 390 px:** no sideways overflow in any of the 16 cases.
- **Navigation and properties:** top-bar links leave headings clear of the bar. The title, description and version name this page. Without JavaScript the page says it needs it.

My screenshots show the second and third panels dimmed. That is a 0.2 s fade caught midway, not a defect; they are at full opacity when checked 1.5 s later.

## Couldn't check

- A PatchMaster recording saved as separate files, a PatchMaster Next 1.6 file, and a file over 2 GB: I had none.
- Safari, Firefox and a real phone: only headless Chromium was used.
- External links were not opened.

The artifact's `node_modules` is a link into `/Users/tonydefazio/Developer/nwb-roundtrip`, so the browser library and build tool loaded from there. I read nothing else in that folder. My scripts, test files and screenshots are in `/private/tmp/claude-501/s/239924444695/scratchpad/mb3/work/10`. The browsers and servers I started are stopped.
