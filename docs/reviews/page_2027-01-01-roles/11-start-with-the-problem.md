GRANT 11 ok — Read, Grep, Glob

# Argument order: nwb-roundtrip public page

**Verdict:** the order is sound overall. "Why this one", "Will it work", "What was checked" and "Many files" is the sequence this reader asks in, and no section needs to swap places. The defects are facts that arrive too late. Three limits reach the reader only after they have acted on the claim the limit qualifies. No blocking findings; 4 major, 4 minor.

## Spine (claims, in page order)

1. Lead: this converts your .dat/.abf to NWB and keeps the original inside; try it now, nothing to install.
2. Demonstration: here is a recording, its NWB file, and the identical original taken back out.
3. Why, intro: NWB's own tools are good and sometimes better; this one differs in three ways.
4. Reads PatchMaster: NeuroConv and NWB GUIDE don't.
5. Original kept: any converter can misread, and DANDI's uploader skips originals, so keep the original inside.
6. Stimulus: NeuroConv draws ABF ramps wrong; this tool leaves them out.
7. Side by side: this tool leads on some rows and trails on others; x-to-nwb also reads PatchMaster.
8. "Use NeuroConv instead": when to go elsewhere.
9. Will it work: sweeps from nearly all versions convert.
10. What it will ask: time zone and pairing; DANDI's fields need the command line.
11. Still missing: some or all of the stimulus.
12. Reading the numbers: offset, leak and bridge caveats.
13. What was checked: originals come back; ABF numbers are confirmed; 41 PatchMaster traces don't match.
14. Command line: many files, and files DANDI accepts.

**Arc used:** a tool page for a skeptic. What it is and try it → the problem → why this rather than the alternatives → will it work for me → evidence and remaining risk → next step. Putting the demonstration before the problem departs from "problem first". That is defensible here, because trying the tool is the quickest proof, but only if the lead carries the problem in a sentence. It doesn't yet (see the cold open finding).

## Findings

**MAJOR: the page's own output can't go to DANDI, and the reader learns this after converting.**
- Location: lead; it surfaces in the comparison table, then "What it will ask you".
- Quoted: "the format the DANDI archive takes" ... "There is nothing to install".
- Evidence: the lead joins DANDI to "nothing to install". The correction, "This page can't add those yet; the command line can", is about two-thirds of a screen past the table, well below the Download button. `src/page.ts` contains no mention of subject, cell ID or DANDI. A reader who has to share will convert, download, and then find the file is not ready. This is the "wasted my time" case the owner ruled out.
- Fix, end of the second lead paragraph: "To upload to DANDI, which also needs a subject and a cell ID, use [the command line](#many)."
- Also rename the nav link "Many files" to "Many files, DANDI", since that section is the only DANDI route.
- Verifiable: yes.

**MAJOR: the cold open gives the solution but never the problem.**
- Location: title, lead and demonstration.
- Quoted: "your whole original file is stored inside it, so you or anyone else can get it back exactly."
- Evidence: the third panel's payoff, "Identical to the original", answers a worry the reader hasn't been given. The reason to care ("Any converter can misread a recording, including this one"; DANDI's uploader skips originals) first appears under "2. Your original file stays with the data".
- Fix, replacing the lead's last sentence: "Any converter can misread a recording, so your whole original file is stored inside the NWB file, and anyone can get it back exactly. The NWB file still opens in ordinary NWB software."
- Then open the second reason with "If the original is inside, a mistake can be found and fixed years from now...", so the page doesn't grow.
- Verifiable: yes.

**MAJOR: the first reason is undercut later by a tool it doesn't mention.**
- Location: "1. It reads PatchMaster files", against the "Side by side" table.
- Quoted: "NeuroConv and NWB GUIDE list no support for PatchMaster .dat files."
- Evidence: the table then shows x-to-nwb reading PatchMaster *and* writing its stimulus, which this tool does "Not yet". x-to-nwb has no introduction before its column heading. A skeptic who finds the rival in a table will feel it was held back. The PatchMaster stimulus gap is likewise first stated after the ABF ramp figure, in "For PatchMaster files it draws no stimulus yet", where a PatchMaster user may have stopped reading.
- Fix, add to the first reason: "An older tool, x-to-nwb (last release December 2020), reads them and also writes the stimulus, which this one doesn't yet; it doesn't keep the original."
- Then delete "For PatchMaster files it draws no stimulus yet." from the third reason.
- Verifiable: yes, against the page's table and `docs/neuroconv-comparison.md`. I did not check x-to-nwb itself.

**MAJOR: the one thing a PatchMaster user must do before sharing is buried in the evidence section.**
- Location: "What was checked", PatchMaster bullet.
- Quoted: "Before you share PatchMaster recordings, compare a few sweeps with PatchMaster's own display."
- Evidence: this is an instruction, placed fifth in a bullet about counts. The section written for it, "Worth knowing when you read the numbers", comes earlier and omits it. That section also holds the zero-offset caveat, which the reader needs to make the comparison correctly. Someone who stops at "Will it work" leaves without the warning.
- Fix: move the sentence to the top of "Worth knowing when you read the numbers" as "**Before you share PatchMaster recordings**, compare a few sweeps with PatchMaster's own display: 41 of 6,748 public traces didn't match the range PatchMaster stored ([details](#checked))." Keep the zero-offset bullet directly after it, and keep the counts and the 64 mV in "What was checked".
- Verifiable: yes (`docs/status.md` line 31, `docs/validation.md` line 143).

**MINOR: "Use NeuroConv instead" arrives long after it is promised.**
- Location: the card after the table.
- Evidence: the intro says "for some recordings they are the better choice", but which recordings comes only after three reasons, a figure and a nine-row table. On a phone that is several screens. The card needs nothing from the table to be understood.
- Fix: move the card directly under the intro paragraph and cut "and for some recordings they are the better choice" from the intro. This sends the wrong reader away early and earns trust with the rest.
- Verifiable: yes.

**MINOR: the figure splits the comparison in the third reason.**
- Location: "3. It leaves a stimulus out rather than draw it wrong".
- Quoted: "right for 45 of the 47" ... [figure] ... "Of the same 47 step protocols this tool drew 42, all correctly, and left 5 out."
- Evidence: the two results are meant to be compared but sit on either side of a two-panel figure. The reader sees the rival's failure at length before learning that this tool draws no ramp at all.
- Fix: put "This tool drew 42 of the 47, all correctly, and left 5 out. It draws no ramps: it keeps the protocol's settings and adds no trace." before the figure. Leave the recorded-command sentence and the link after it.
- Verifiable: yes.

**MINOR: the files that won't convert are listed far below the button that invites them.**
- Location: "Load your own recording", against the "Not yet" row.
- Evidence: PatchMaster Next 1.6 and later and files over about 2 GB are named only in the "Will it work" section. The cost is small, because the tool refuses quickly.
- Fix, one small line by the button: "Takes ABF 1 and 2, and PatchMaster files except Next 1.6 and later. [Details](#works)"
- Verifiable: yes.

**MINOR: the bridge balance bullet has no job in the argument.**
- Location: "Worth knowing when you read the numbers".
- Quoted: "Bridge balance in PatchMaster files is our reading of HEKA's manual, and x-to-nwb reads it differently."
- Evidence: by its own words it "doesn't change your voltages", so it helps nobody decide or read a trace. `docs/status.md` already has a full section, "The bridge balance is an assumption", and the page links to that file directly below the list.
- Fix: delete the bullet. That makes room for the comparison advice above.
- Verifiable: yes.

## Checked and found right

- **Main section order:** each section answers the question the previous one raises, and the nav matches it.
- **"Will it work" opens well:** it leads with the reassurance ("Your recorded sweeps convert whatever protocol you ran") before the exceptions, so a limit doesn't read as a refusal.
- **"Still missing"** follows the statement that the sweeps are present, and ends with what to do about it.
- **"What was checked"** puts the byte check first, then says what that check doesn't prove, then the separate check of the numbers.
- **Command line last** is right for a reader who doesn't program, once the lead points DANDI users to it.
- **Demonstration:** its three panels run in the order of the claim, and after a file is chosen the questions appear in the first panel, before conversion.
- **Phone layout** keeps the same order.

## Could not check

- Anything about the other tools beyond what the page and `docs/neuroconv-comparison.md` say; I have no web access.
- Live behavior. I judged from the renders and the page's source.
- I did not open `phone-2` to `phone-4`, `light-1` to `light-3`, `chosen.png` or `stacked.png` separately; the full-page dark and phone renders covered the sequence.

**Note on the renders:** the numbered dark and light images are not in page order. `dark-0.png` and `light-0.png` start mid-page, at the end of the ramp figure, and `dark-3.png` is the whole page. A reviewer who took the first numbered image as the opening screen would misjudge the cold open. I used `dark.png` and `phone.png`.
