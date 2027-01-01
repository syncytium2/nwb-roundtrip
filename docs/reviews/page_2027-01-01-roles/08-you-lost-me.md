GRANT 8 ok — Read, Grep, Glob (plus SubagentHandback, used only to deliver this report; no editing tools)

I read the renders first, then the source to check what ambiguous lines mean. "Verified" says whether I could check the finding against a file in the artifact.

## Findings

**BLOCKING: the command-line section cannot be followed by this reader, and it is the only route to a DANDI-ready file.**
- Location: "Many files, or files for DANDI: the command line".
- Quoted: "git clone ...", "npm install", "--age P60D", "It needs Node 24 or later."
- Evidence: git, npm, Node and P60D are undefined, and nothing says where to type the commands. Git is also needed but not mentioned. The convert command continues with a trailing "\", which works in a Mac terminal but not in Windows PowerShell or Command Prompt. Many rigs run Windows.
- Fix: "Type these in Terminal (Mac) or PowerShell (Windows). You need Git and Node 24 or later, both free." Put the convert command on one line. Add a comment: "# P60D means 60 days old".
- Verified: yes for the page text. The shell behavior is general knowledge; I did not run it.

**BLOCKING (three or more undefined items in one panel): the "Side by side" table.**
- Undefined where the reader meets them: "x-to-nwb" (a column header that appears nowhere earlier), "version 2x90", and the "–" cells.
- Fix: introduce x-to-nwb above the table (wording in the next finding). Write "Yes (PatchMaster 2x90 files)". Replace "–" with "Doesn't read them".
- Verified: yes.

**MAJOR: the table raises the sharpest challenge and the page never answers it.**
- Location: x-to-nwb column.
- What the reader infers: x-to-nwb says Yes to PatchMaster, Yes to ABF, and Yes to both stimulus rows, where this tool says "Not yet" and "Steps only". So "x-to-nwb does more; why not use that?" The only replies are a "No" and a "December 2020" left for the reader to interpret. The section opens with only NeuroConv and NWB GUIDE.
- Fix, before the table: "An older command-line converter, x-to-nwb, reads both formats and also writes the stimulus. Its last release was in December 2020, and it doesn't keep your original."
- Verified: yes, against docs/neuroconv-comparison.md.

**MAJOR: the opening promises sharing, and the limit comes too late.**
- Location: heading and lead: "Share patch-clamp recordings as NWB", "the format the DANDI archive takes", "There is nothing to install".
- What the reader infers: convert here, upload to DANDI. In fact a file made on this page lacks the subject and cell ID DANDI requires. That first appears in a green table cell, then under "What it will ask you". A reader who converts first has wasted the time the owner wants to protect.
- Fix, added to the second lead paragraph: "To upload to DANDI you also need to add the animal and a cell ID, which for now takes the command line."
- Also, the table cell is green throughout although it contains the limit. Color only "Yes, in this page".
- Verified: yes.

**MAJOR: "47" and "20" will be read as files.**
- Location: "3. It leaves a stimulus out rather than draw it wrong".
- Quoted: "We ran NeuroConv 0.11.0 on 83 public ABF files. ... right for 45 of the 47 that used only steps, and for none of the 20 that used ramps"; later, "the same 47 step protocols".
- Evidence: the comparison document counts command outputs: 47 outputs in 38 files, and 20 in 19 files. The page's noun is files, then "protocols"; both are wrong. A reader will also add 47 and 20 and wonder about the other 16 files.
- Fix: "These files hold 47 step commands and 20 ramp commands that it can draw. It got 45 of the steps right and none of the ramps, which it drew as flat steps." Later: "Of the same 47 step commands..."
- Verified: yes.

**MAJOR: "all correctly" credits more than was shown.**
- Location: "this tool drew 42, all correctly, and left 5 out".
- Evidence: the page's own evidence says of this agreement: "That they agree is less than it seems, because its rules for steps are pyABF's." The reader hears independent confirmation. A skeptic who follows the link finds the page's claim undercut.
- Fix: "this tool drew 42, all matching pyABF (whose step rules it follows), and left 5 out."
- Verified: yes.

**MAJOR: a reader whose recordings are several files is not told they work.**
- Location: load button and "Will it work on my recordings?"
- Evidence: the instruction to choose .dat, .pul and .pgf together is only in the button's hover title. That is invisible on a phone and easily missed elsewhere. "Will it work" says only "PatchMaster files". The checks table then mentions "a companion file they need", with no explanation.
- Fix, in the Yes row: "If PatchMaster saved yours as separate files (.dat, .pul, .pgf), choose them all together."
- Verified: yes, site/index.html line 138.

**MAJOR: the 41 mismatches can be read as "it may corrupt my voltages by 64 mV", or passed over as jargon.**
- Location: "What was checked", PatchMaster bullet.
- Quoted: "it stores the smallest and largest value ... We don't yet know which is right, and no other program's reading has been compared."
- Problem: "it" could be this tool or PatchMaster, "which" has no clear referent, and the method is never stated.
- Keep the disclosure; it is honest and belongs there. Fix: "PatchMaster saves each trace's smallest and largest value, so we compared ours with those. In the public files 6,707 of 6,748 traces match. **41 do not**: 38 are in one HEKA demonstration file, off by up to 64 mV, and we don't yet know why. Before you share, compare a few sweeps with PatchMaster's display."
- This drops "no other program's reading has been compared". If the owner wants it kept, add "We have not compared another program's reading."
- Verified: yes, docs/validation.md and docs/status.md ("We do not know why").

**MINOR: the page says "converted" before anything is.**
- Location: chosen-asked.png, beside the load button: "Your recording, converted in this page." The panel below is still asking for a time zone.
- Fix: "Your recording. It stays on this computer."
- Verified: yes, site/index.html line 484 sets it when the file is chosen.

**MINOR: figure headings.**
- "What each says was sent to the cell": "each" has no referent. Fix: "The command voltage: the file's ramp, and NeuroConv's version".
- "What the cell recorded": cells do not record, and the caption says it is a model cell. Fix: "The recorded current slopes down, then up".
- The two line labels are both in plain ink. Color each to match its line, or add a short line sample.

**MINOR: a foreign setting nobody asked for.**
- Location: command block, "such as Europe/Berlin". The brief specifies American conventions.
- Fix: "such as America/New_York".

**MINOR: footer dates.**
- "2026-12-22; first commit 2026-12-17" is in prose. Fix: "December 22, 2026; first commit December 17, 2026".

**MINOR: "subject".**
- "DANDI also requires a subject and a cell ID." Outside NWB, "subject" suggests a human participant or a topic.
- Fix: "DANDI also requires the animal (ID, species, sex, age) and a cell ID."

**MINOR: "Both can still be worked out from the original stored inside."**
- Location: "What is still missing", PatchMaster bullet. By whom, and with what?
- Fix: "Anyone with PatchMaster can still see both by taking the original back out." I did not verify that PatchMaster opens such a file, so confirm before using it.

## Per-section verdict

| Section | Terms first used here | Defined here? | Cold reader follows? |
|---|---|---|---|
| Heading and lead | NWB, DANDI | DANDI as an archive, NWB as its format; both linked | Yes, but misled about DANDI readiness |
| Three panels (demo) | UTC, "1 group(s), 19 trace(s)" | Familiar to a PatchMaster user | Yes |
| Panels, file chosen | time zone question | Yes | Yes, except the "converted" line |
| Why use this; reads PatchMaster | NeuroConv, NWB GUIDE | Yes | Yes |
| Original stays with the data | "ordinary NWB dataset" | No | Yes |
| Leaves a stimulus out | command, pyABF | pyABF in the caption | Partly: the counts mislead |
| Ramp figure | "each" | No | Yes, after a pause |
| Side by side | x-to-nwb, version 2x90, "–" | No | **Blocking** |
| Use NeuroConv instead | none | n/a | Yes |
| Will it work on my recordings | PatchMaster Next, PowerPC | Enough for a user of them | Yes, except separate files |
| What it will ask you | subject, cell ID, link | No | Mostly |
| What is still missing | none | n/a | Yes |
| Worth knowing | zero offset, leak pulses, bridge balance | Field terms | Yes |
| What was checked | companion file, Neo, validator | Neo as "reader"; the others no | Partly: PatchMaster bullet |
| Command line | git, npm, Node, P60D | No | **Blocking** |
| Footer | ndx-roundtrip, extension | No | Skippable; harmless |

## What a stranger sees in each picture
- Demo traces: a family of overlaid current-clamp sweeps, with spikes during a step. Reads correctly as voltage against time.
- Upper ramp plot: a current that jumps, slopes down, jumps, slopes up, then settles.
- Lower ramp plot: a V-shaped blue ramp and a dashed orange rectangular step.
- Resemblance check: the ramp figure looks like a standard voltage-clamp display, current above command, and its axes mean exactly that. No false friend.

## Checked and found right
- "No one outside the project has reviewed it" and the Claude credit grant no false standing.
- "Identical to the original" is explained under "How we know" in plain words.
- The recommendation to use NeuroConv is clear and builds trust.
- "Your recorded sweeps convert whatever protocol you ran" answers the main worry directly.
- Sentence case is consistent, and lists are formatted as lists.

## Could not check
- The ABF pairing question, the error states and the opened "Details" panels were not in the renders I viewed. I read only their source.
- I did not open every light and phone slice. I saw the full page in dark and at phone width, plus one light slice.
- I did not check the claims about x-to-nwb, NWB GUIDE or DANDI's upload program against outside sources.
