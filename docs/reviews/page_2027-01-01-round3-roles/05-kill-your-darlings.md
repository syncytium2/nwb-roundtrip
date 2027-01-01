GRANT 5 ok — Read, Grep, Glob

(I also hold SubagentHandback, used only to deliver this report. I hold no editing tool and no shell.)

**Prose tool: NOT RUN.** `murderboard_prose.sh` needs a shell, and my grant has none. That is a gap in the run, not a clean result. In its place I ran a Grep over `render/text.txt`, then read the text in full.
- **Banned list searched** (the house list in my role): not just, not about, worth noting, delve, leverage, robust, seamless, crucial, landscape, tapestry, "In today's". No hits.
- **Em-dashes:** none.
- **Singular "data":** none (the data / this / that / your + is, was, has, shows, itself).
- **British spellings:** none. The only matches were "your", "four" and "otherwise".

There are no per-block word counts, because the tool that makes them did not run.

## Findings

No blocking findings. The page is mostly tight. All locations are in `/private/tmp/claude-501/s/239924444695/scratchpad/mb3/artifact/site/index.html`.

| # | Severity | Location and quoted text | Issue | Suggested fix | Verified against a source? |
|---|---|---|---|---|---|
| 1 | major | Line 162: "every trace we could check matches the limits PatchMaster stored for it". Also line 262: "match the limits PatchMaster stored" | "Limits" is undefined here. It is explained only at line 269, far below, and an electrophysiologist may read it as a tolerance or an amplifier range. This is the main evidence for the PatchMaster claim. | Line 162: "in 28 of them, every trace we could check has the smallest and largest values PatchMaster stored for it". Line 262: "28 of 30 files match PatchMaster's stored minimum and maximum". | Yes: `docs/validation.md` lines 140-143 |
| 2 | major | Panels after loading a PatchMaster file (script, lines 405 and 415-417) | The panel never says the stimulus was left out. The Stimulus row appears only when a stimulus was drawn, and the PatchMaster demonstration render shows no row at all. The fact is only in the "What you get" table, so someone who tries a file first will miss it. | For PatchMaster files, add the row: "Stimulus: no trace yet; the settings are inside the stored original". | Yes: `render/light-0.png`, and `src/dat.ts` lines 211-248 supplies no such note. I did not see a real PatchMaster file loaded. |
| 3 | major | Line 231: "versions 2x73 (2013) to 2x91 (2021) were tested" | Someone with 2x92, or anything before 2x73, finds themselves in no row (Yes, Not yet or Untested). `docs/status.md` line 124 records a successful 2x92 round trip, on one unfinished recording. | Yes row: "PatchMaster 2x73 (2013) to 2x91 (2021), and one 2x92 recording". Untested row: add "PatchMaster before 2x73", if that is true. | 2x92: yes. Before 2x73: I found no test, but did not search every document. |
| 4 | minor | Line 185: "The current slopes for the whole 50 ms" | The figure spans 120 ms and shows two 50 ms ramps, so "the whole 50 ms" points at nothing. | "The current slopes throughout both 50 ms ramps, so the voltage was ramping; after a step it would settle and stay flat." | Yes: the plotted ramp runs about 50 ms down, then 50 ms up |
| 5 | minor | Line 159: "Three things are different here: it reads PatchMaster files, it keeps your original, and it leaves a stimulus out rather than draw it wrong." | This previews the three headings directly below almost word for word. "It" also follows "NWB GUIDE, a desktop app", so it first reads as NWB GUIDE. | "NWB and DANDI point people to NeuroConv, a Python library, and NWB GUIDE, a desktop app. nwb-roundtrip differs in three ways." Then change the first heading to "1. nwb-roundtrip reads PatchMaster files, in your browser". | Yes (text) |
| 6 | minor | Line 227: "Your recorded sweeps convert whatever protocol you ran" | Garden path: it first reads as sweeps converting a protocol. This is the section's key reassurance. | "Your recorded sweeps convert, whatever protocol you ran". | Yes (text) |
| 7 | minor | Line 197: "Right means it matches pyABF... Of NeuroConv's five wrong, two miss a setting... In the other three a Clampex user list set the levels. pyABF ignores that list too, so we compared..." | The definition of "right" is broken three sentences later, and the reader has to work out that NeuroConv ignored the list. | "Right means it matches pyABF, whose rules for steps this tool follows. Of NeuroConv's five wrong, two ignore a setting that holds the last level between sweeps, and three ignore a Clampex user list. pyABF ignores that list too, so we judged those three against the command the files recorded: in one sweep +179 mV, where NeuroConv drew −80 mV." | Yes: `docs/neuroconv-comparison.md` lines 41-53 |
| 8 | minor | Line 196: "counts of stimuli... 19 outputs with nothing to draw" | Two words for one thing in adjacent sentences. | "Counts are of stimuli, not files; a file can have several. Not shown: 19 that were empty (NeuroConv right on 18) and 4 that came from a stimulus file." | Yes: same document, lines 35-37 |
| 9 | minor | Line 217: "Uses a command you recorded" | Uses it for what? The row cannot be understood alone. | "Can take the stimulus from a recorded command channel". | Partly: same document, lines 13-14 and 75-82. I did not check this tool's own "Yes". |
| 10 | minor | Line 224: "We ran NeuroConv for its samples and stimuli. Its other entries, and those for NWB GUIDE and x-to-nwb, come from..." | The fact that matters, that two of the tools were not run, is left to inference. | "Of the other tools we ran only NeuroConv, and only for its recordings and stimuli. The rest comes from their documentation and source." | Yes: same document, lines 69 and 73 |
| 11 | minor | Line 271: "**The two PatchMaster files that don't match.** In one..., none of the 38 traces do." | "None do" follows "don't match", so its sense flips on first reading. | "In one of HEKA's demonstration files, Evoked_APs.dat, none of the 38 traces match." | Yes: `docs/validation.md` line 142 |
| 12 | minor | Line 272: "the four we tried (...) had nothing in NWB Inspector's DANDI checks that blocks an upload. We have not yet published a dataset on DANDI with it." | The first sentence is knotted. "It" has no clear antecedent; the nearest candidate is NWB Inspector. | "With the animal's details added, NWB Inspector found nothing that would block a DANDI upload in the four files we tried (two ABF, one PatchMaster, one simulated). We have not yet published a DANDI dataset made with this tool." | Text only; I did not rerun the check |
| 13 | minor | Line 268: "The tool repeats the first check, that the original comes back, on every file it converts, including yours, before it tells you it is done." | The point is buried under three interruptions, and "the first check" sends the reader back to a table column. | "On every file, including yours, the tool checks that the original comes back exactly before it says it is done." | Yes: `AGENTS.md`, "The round trip is the test" |
| 14 | minor | Line 280: "The value we write is our reading of HEKA's manual; x-to-nwb reads it differently, so check it against your notes." | "The value" and both uses of "it" are vague, and the reader needs to know what to check. | "Check the bridge resistance in the NWB file against your notes: HEKA's manual is unclear, and x-to-nwb reads it differently." Use "unclear" only if the author agrees; otherwise "we rely on our reading of HEKA's manual". | Partly: `docs/status.md` line 96 on calls it an assumption. I did not check x-to-nwb's reading. |
| 15 | minor | Line 253: "Always: the rig's time zone. For some ABF files: which stimulus went with which channel. If you're not sure, leave them unpaired... For a few files: the recording date." | Three parallel items run together as fragments, with advice wedged between the second and third. "Them" has no antecedent. | Make it a three-item list: "**Always:** the rig's time zone." / "**A few files:** the recording date." / "**Some ABF files:** which stimulus went with which channel. Not sure? Choose 'Leave them unpaired'; the recorded sweeps are the same either way." | Yes: option text at script line 473 |
| 16 | minor | Line 232: "Files over about 2 GB are too big for this page." | It sits under "Not yet" with no way out, though the page's own error message offers one. | Add: "; the command line might take them, but we haven't tried." | Yes: script line 536 |
| 17 | minor | Panel text: "1 group(s), 19 trace(s)." (`src/dat.ts` lines 214-215) | Programmer's plural, in the first panel every visitor sees. | "1 group, 19 traces". | Yes: `render/light-0.png` |

## Passage test (judgment, no counts)

| Block | What it exists to say | Verdict on the rest |
|---|---|---|
| Lead (lines 139-140) | Converts to NWB with the original inside; try it now | Earns its place. The DANDI sentence prevents a wasted trip. |
| "It reads PatchMaster files" | NeuroConv and NWB GUIDE don't; this does, and it was checked | Earns its place once "limits" is explained. |
| "Your original file stays with the data" | A mistake can be fixed later | Payload is first. Keep the warning about other cells and comments. |
| "It leaves a stimulus out" | NeuroConv's ramps come out as flat steps; this tool leaves them out | The payload ends the first paragraph, but the heading already carries it, so leave it. The two small notes under the table are the densest text on the page; the rewrites above fix them. |
| "When another tool is the better choice" | Use NeuroConv or x-to-nwb in these cases | Earns its place. It builds trust. |
| "What was checked" | Originals came back; 28 of 30 files match; two don't | The `Evoked_APs.dat` detail is what a skeptic would demand. Keep it. |
| "Before you share PatchMaster recordings" | Four things to check | Earns its place. |

## Checked and found right
- **Spelling and dates:** American spelling throughout. Prose dates are American ("January 1, 2027"). The ISO dates in the panels are file readouts, not prose.
- **"Lossless":** not used on the page.
- **Bare labels:** none referred back to by number. The figure's A and B label its panels and are not cited in the text.
- **Table arithmetic:** the stimulus counts (45, 20, 6, 19 and 4; 40 right and 5 wrong; 42 right and 3 left out) agree with `docs/neuroconv-comparison.md`.

## Could not check
- The prose script, as above.
- The panel text for a real ABF or PatchMaster file. I saw only the demonstration file and the question form, and read the rest from the script.
- The claims about other tools' source, and whether the links resolve.
