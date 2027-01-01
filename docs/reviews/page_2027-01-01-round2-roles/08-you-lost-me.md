GRANT 8 ok — Read, Grep, Glob

(I also hold the hand-back tool that delivers this report. I have no editing tool.)

About the run: my file listing of the review folder showed the names of files in other roles' `work/01` and `work/07`. I opened none of them.

**Verdict.** A cold patch-clamp reader can follow the page. No section is blocking, and none has three or more undefined terms that matter. The three major findings are places where the reader follows the text easily and comes away believing something false.

"Verified" below means I checked the point against a file in the artifact. Line numbers are for `site/index.html`.

## Findings

### Major

**1. The ramp figure invites the reader to take the blue line as this tool's output.** (Section "It leaves a stimulus out rather than draw it wrong", panel B, lines 178-185. Verified: yes)
- Quoted: "B. Command voltage (mV), two versions", with "drawn by NeuroConv" and "ramp in the protocol".
- The section compares NeuroConv with nwb-roundtrip, and the table beside the figure has those two columns. Two lines called "two versions" will be read as the two tools: orange theirs and wrong, blue ours and right.
- This tool draws nothing for a ramp. `docs/neuroconv-comparison.md` and the table ("20 left out") both say so. Only the last words of the gray caption say that the blue line comes from pyABF.
- Fix, panel title: "B. Command voltage (mV): the protocol, and NeuroConv's version".
- Fix, last sentence of the caption: "The ramp is as pyABF, another ABF reader, reads it; this tool draws no trace for a ramp."

**2. "The stimulus did not" says that both tools got the stimulus wrong.** (Line 170. Verified: yes)
- Quoted: "Every current and voltage recording came through correctly in both. The stimulus did not."
- Read literally, this tool's stimuli were wrong too. The table says it got 42 right, left the rest out and got none wrong. The sentence undercuts the page's strongest evidence at the point where it is introduced.
- Fix: "**Every current and voltage recording came through correctly in both.** The stimulus is where they differ. NeuroConv adds one only if you ask; when we asked, every ramp came out as flat steps."

**3. Files over 2 GB are listed as "Untested", but the page refuses them.** (Line 228; the refusal is at line 517. Verified: yes)
- Quoted: "**Untested** … we have found none to try. Files over about 2 GB." The next line is "Not sure? Choose the file, and the page tells you."
- A reader with a 3 GB file is invited to try, then told "Files over about 2 GB are not converted yet." That is the wasted attempt the owner wants to avoid. The fragment also reads as a leftover after "we have found none to try".
- Fix: move it to the "Not yet" row as its own sentence: "Files over about 2 GB." Delete it from "Untested".

### Minor

**4. "38 are in one of HEKA's demonstration files" hides that this is every trace in that file.** (Line 274. Verified: `docs/status.md` line 31, "all 38 of `Evoked_APs.dat`")
- The reader infers a few bad traces scattered through a larger file. The true picture is one file that fails entirely, and the other 29 nearly clean. That is both more honest and more useful.
- "Off by up to 64 mV or more than 100 pA" also jars, because "up to" and "more than" pull in opposite directions.
- Fix: "**41 do not**: all 38 traces of one HEKA demonstration file, some by as much as 64 mV or over 100 pA, and 3 in one other file. We don't know why."
- The line "In our tests a few traces did not match" (line 252) should then become "In our tests one file's traces did not match".

**5. A skeptic will ask why pyABF can read the ramp and this tool can't, and the page doesn't say.** (Line 199. Verified: ADR `2026-12-17-9a90`)
- Quoted: "Where this tool can't work out a stimulus, it writes the protocol's settings and no trace."
- The caption has just said that pyABF read the ramp, so leaving it out looks like a missing feature presented as a virtue. The ADR gives a good reason: how Clampex places the samples of ramps and trains has not been confirmed against Clampex itself.
- Fix: "This tool leaves ramps and trains out until they can be checked against Clampex itself, and writes the protocol's settings instead."

**6. The small print under the score table is the hardest passage on the page.** (Lines 191-196. Verified: comparison document)
- Three things stop a reader:
  - NeuroConv has "5 wrong", but the note explains only three. The other two are protocols set to hold their last level.
  - 45 + 20 + 6 = 71, which doesn't match "83 public ABF files". The counts are of command outputs, not files.
  - "+179 mV" looks like a typo to an electrophysiologist. The document explains that the user list asks for +180 mV.
- Fix: "Counts are of command outputs, not files. Right means it matches pyABF, whose rules for steps this tool follows. For three step protocols, a Clampex user list set the levels; neither NeuroConv nor pyABF reads it, and the recorded command shows both wrong. NeuroConv's other two should hold their last level between sweeps." Drop the +179 mV example.

**7. "Early version" means two different things.** (Lines 266, 277 and the top bar. Verified: `docs/status.md` line 18, version 0.1.1)
- Quoted: "run with an early version of this tool", and later "**This is an early version**". A reader can't tell whether the 166 files were run with what they are about to use.
- Fix in the table: "(not public; run with version 0.1.1)".

**8. The bridge balance bullet never says what is assumed.** (Line 255. Verified: `docs/status.md` line 95)
- Quoted: "Bridge balance in PatchMaster files is our assumption from HEKA's manual, and x-to-nwb reads it differently."
- The reader learns that something is uncertain but not what to check.
- Fix: "**Bridge balance** in current clamp is taken from PatchMaster's stored series-resistance value, our reading of HEKA's manual; check it against your notes. The amplifier already applied it, so don't correct the voltages again."

**9. Owners of older PatchMaster files can't tell whether "Yes" includes them.** (Lines 226, 163 and 206. Verified: `docs/status.md`, v2x73 to v2x91)
- The "Yes" row names only the Next versions. "2x90" is used against x-to-nwb as a limit, without saying that it is a PatchMaster version, or which versions this tool covers. The demonstration file on the page is itself v2x90.3.
- Fix, "Yes" row: "Clampex ABF 1 and ABF 2 files. PatchMaster files (v2x73 of 2013 to v2x91 of 2021 tested), and PatchMaster Next 1.0 and 1.5."

**10. The first answer to "Why use this instead?" is "Use NeuroConv instead".** (Lines 158-160. Judgment)
- The text promises "Three things are different here". The next thing, in bold and boxed, sends the reader away twice before giving any of the three. The box is candid and worth keeping, but a hurried PatchMaster user may stop there.
- Fix: move the box below the three reasons, just above "Side by side", with the heading "When to use something else".

**11. "What it will ask you" makes the pairing question sound risky.** (Line 248. Judgment)
- Quoted: "which stimulus went with which channel (you can leave them unpaired)". The reader doesn't know what is lost by skipping it, and may fear corrupting something.
- Fix: "(you can leave them unpaired; the sweeps are the same either way)". Confirm this against the converter before using it.

**12. "Describe the protocol in your dataset" doesn't say where.** (Line 245. Judgment)
- For every PatchMaster user this is the workaround for the missing stimulus, so it needs a place.
- Fix: "describe the protocol in the dataset's description on DANDI, for example: …".

**13. The command-line section promises "many files" but shows only one.** (Lines 279-293. Verified: README line 158)
- "converts many recordings at once (the cell ID one recording at a time)" is hard to parse, and no batch command appears. A non-programmer also isn't told what to type in place of `RECORDING.dat`.
- Fix, the sentence: "It converts many recordings at once; if you add cell IDs, convert one at a time."
- Fix, the first comment: "# replace RECORDING.dat with your file; dragging it into the window types its location".
- Add a batch example taken from the README.

**14. "Your whole original file" has a consequence for sharing that the page doesn't state.** (Line 138. Partly verified: the page and README say the whole file is stored; that a `.dat` may hold several cells is from general knowledge)
- A PatchMaster `.dat` often holds a whole day: several cells, abandoned recordings and typed comments. A reader about to publish may not realize that all of it goes public.
- Fix, one sentence after "Nobody needs this tool to get the original out": "Everything in the original is shared with it, including other cells and your comments." This hedge earns its place, because finding out after publishing is worse.

## Per-section verdict

| Section | Terms first used and not defined there | Cold reader follows? |
|---|---|---|
| Opening and load button | "Next 1.6" (linked) | yes |
| Three panels, demonstration | none that matter | yes |
| Why this instead (opening and box) | "grouped by repeat and condition" | yes, but sent away first |
| Reads PatchMaster files | "2x90" | yes |
| Original stays with the data | none | yes |
| Leaves a stimulus out | "user list" (known to Clampex users) | partly: misled by the figure and by "did not" |
| Side by side | "links it" | yes |
| Will it work on my recordings | none | yes, except the 2 GB entry |
| What you get / will ask | "alternating outputs", "unpaired" | yes |
| Reading the numbers | the bridge balance assumption | partly |
| What was checked | "NWB Inspector", "validator" (clear from context) | yes |
| Command line | the `RECORDING.dat` placeholder | partly, for a non-programmer |
| Footer | "first commit", "extension" | yes, harmless |

## What a cold reader sees in each figure
- **Three trace panels:** a current-clamp step family with sweeps overlaid, the same picture three times. This is a familiar chart used in the usual way.
- **Panel A:** a current that jumps and slopes down, then jumps and slopes up. It follows voltage-clamp convention and is clear.
- **Panel B:** a solid V-shaped ramp against a dashed square step. The shapes are clear, but whose line is blue is not (the first major finding).

## Checked and found right
- I read every dark and phone render, the first two light renders, the page after a file is loaded, and the visible text.
- The question panel after loading is clear: it says why the time zone is needed and what to do next.
- "Your recorded sweeps convert whatever protocol you ran" answers the main worry directly.
- The page separates "the original came back" from "the numbers are right", and says so plainly.
- "Lossless" does not appear on the page. I saw no British spelling, no singular "data", and no reference to an item by a bare number.
- No foreign setting that needs fixing: the New York time zone is an example, and UTC is labeled as the demonstration's.

## Couldn't check
- The expanded "Details", "What is in it" and "How we know" sections, the ABF pairing question, and a refused file as rendered. No render shows them, so I read only their code.
- What the other tools' public documentation says. I have no web access, and other roles hold that check.
