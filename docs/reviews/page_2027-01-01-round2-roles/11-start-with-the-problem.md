GRANT 11 ok — Read, Grep, Glob
(I also hold SubagentHandback, which only delivers this report. I hold no editing tool.)

**Verdict:** the sections are the right ones and the case is honest. Nothing is blocking. The main fault is in the section that answers the challenge. It promises three differences, then sends the reader to other tools before giving one. Its first reason also arrives without its evidence.

## Spine (each section's claim)
1. **Opening:** any converter can misread a recording, so this one keeps your original inside. Try it now.
2. **Demonstration:** a recording becomes NWB, and the original comes back identical.
3. **"Why use this instead":** three things are different here.
4. **Card:** use NeuroConv or x-to-nwb in these cases.
5. **PatchMaster:** NWB's own tools don't read it, and this does.
6. **Original kept:** later mistakes can be found and fixed.
7. **Stimulus:** this tool leaves out what it can't work out, where NeuroConv draws it wrong.
8. **Side by side:** what each tool does and doesn't do.
9. **"Will it work":** your sweeps convert, except from Next 1.6 and later. Below that are what you get, what it asks, and cautions about the numbers.
10. **"What was checked":** the originals came back, and the numbers mostly agree, with 41 PatchMaster exceptions.
11. **Command line:** DANDI needs the animal's details, and this is how to add them.

**Arc used:** problem → answer to "why not the usual tools" → evidence → does it apply to me → residual risk → how to do it. This suits a tool page. The departures from it are the findings below.

## Findings

**1. Major. The reasons to leave come before the reasons to stay.**
- **Location:** start of "Why use this instead of NWB's own tools?"
- **Quote:** "Three things are different here, as of January 1, 2027." The next line is "Use NeuroConv instead if your recordings are ABF files...", in the only highlighted box in the section.
- **Evidence:** light-0.png and index.html lines 158-160. The box interrupts the promised list. It also relies on "PatchMaster's stimulus as a trace", which isn't explained until the stimulus section. A reader who skims gets the redirect as the answer.
- **Fix:** put the answer first: "Three things are different here, as of January 1, 2027: it reads PatchMaster files, it keeps your original, and it leaves a stimulus out rather than draw it wrong." Move the box below the third reason, just above "Side by side", with the heading "When another tool is the better choice". Keep the box; it earns trust.
- **Verified against a source:** yes.

**2. Major. The first reason has no evidence beside it.**
- **Location:** "1. It reads PatchMaster files, in your browser"
- **Evidence:** the paragraph covers only what other tools lack. Proof that this tool reads PatchMaster correctly comes two main sections later, in "What was checked". The ABF reason has a figure, a score table and a bold accuracy sentence right where it is claimed. A skeptical HEKA user gets nothing at that point, not even a link.
- **Fix:** add one sentence: "In public PatchMaster files, 6,707 of 6,748 traces match the range PatchMaster stored for them (<a href="#checked">what was checked</a>)."
- **Verified against a source:** yes, against the page's own text. I did not recheck the counts.

**3. Major. The opening does not touch the reader's challenge.**
- **Location:** first lead paragraph
- **Quote:** "Any converter can misread a recording, so your whole original file is stored inside the NWB file, and anyone can get it back exactly."
- **Evidence:** the opening does state a problem, which is right. The comparison with NWB's tools first appears below the whole demonstration: about 700 px down on the desktop render and about 1,640 px down on the phone render. The strongest differentiator, PatchMaster, is not presented as one at the top.
- **Fix:** add after that sentence: "NWB's own converters don't read PatchMaster files or keep the original (<a href="#why">how they compare</a>)." Leave the demonstration where it is.
- **Verified against a source:** yes, against the page's side-by-side table.

**4. Major. The advice on x-to-nwb doesn't match the table below it.**
- **Location:** the "Try x-to-nwb" line, compared with the "Stimulus trace, ABF" row
- **Quotes:** "Try x-to-nwb if you need PatchMaster's stimulus as a trace now." The table says x-to-nwb does "Steps and ramps" for ABF, and this tool does "Steps".
- **Evidence:** the longest argument on the page is about ABF ramps, and it ends with this tool leaving all 20 out. A reader with ABF ramps finds the alternative only in the table's last column.
- **Fix:** "Try x-to-nwb if you need the stimulus as a trace now, from PatchMaster or for ABF ramps. This tool doesn't draw those yet." The table's note already says x-to-nwb wasn't run.
- **Verified against a source:** yes for the mismatch on the page; no for x-to-nwb's behavior.

**5. Minor. The cautions about numbers come before the evidence for them, in the wrong section.**
- **Location:** "Reading the numbers", under "Will it work on my recordings?"
- **Quote:** "In our tests a few traces did not match what PatchMaster had stored about them (details)."
- **Evidence:** the reader is told to double-check before learning what was tested or how many traces matched, and has to jump ahead for that. Zero offset, leak and bridge balance are about using the output, not whether a file will work. They end the section meant to reassure on a doubt.
- **Fix:** move the block to just after the three accuracy bullets in "What was checked". Cut its first bullet to: "**Before you share PatchMaster recordings**, compare a few sweeps with PatchMaster's own display." The match counts will then be directly above it.
- **Verified against a source:** yes.

**6. Minor. The stimulus reason gives its benefit last.**
- **Location:** "3. It leaves a stimulus out rather than draw it wrong"
- **Quote:** "Where this tool can't work out a stimulus, it writes the protocol's settings and no trace."
- **Evidence:** this sentence tells the reader what they get instead, but it follows the figure, the score table and a note on user lists. Until then, "20 left out" reads as a failure.
- **Fix:** move that sentence to the end of the opening paragraph, before the figure. Leave "The fault is in Neo..." and the link to the full comparison where they are.
- **Verified against a source:** yes.

## Checked and found right
- **Demonstration:** it belongs second. It shows the central promise working before the reader is asked to believe it, and the load button is above it.
- **DANDI limit:** the need for the command line is stated in the opening, not sprung at the end.
- **The ramp figure:** the recorded current comes before the two commands, so the reader can judge which one fits.
- **"Every current and voltage recording came through correctly in both"** comes before the criticism of NeuroConv, which is fair and well placed.
- **"Will it work":** it opens with the reassurance, then the exceptions.
- **"Side by side" and "What you get":** they overlap on stimulus but do different jobs, one comparing tools and the other answering for a recording type. Keep both.
- **"Getting the original back doesn't prove that the numbers in the NWB file are right":** it comes right after the round-trip counts, where that doubt arises.
- **Command line last:** right for a reader who isn't a programmer.

## Not checked
- The external links, and what the other tools actually do.
- Any recount of the figures. I read the page text, its HTML and docs/neuroconv-comparison.md.
- Most of the phone layout. I viewed light-0, light-1, light-2, phone-0 and chosen-asked; the end of the page I read as text only.

**About the run:** the repository's AGENTS.md and a short git status were loaded into my context automatically. I opened nothing in that repository and no earlier review.
