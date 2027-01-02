GRANT 5 ok — Read, Grep, Glob (plus the hand-back tool that delivers this report; no editing tools, no shell)

**Two notes on the run**
- **`murderboard_prose.sh`: NOT RUN.** I have no shell, and the script is not in the artifact. I searched the banned words and singular "data" with Grep instead (results at the end). Word counts below are by hand and approximate. If the run record needs the script's output, the main thread must run it on `site/index.html`.
- My file listing of the review folder showed file names in the work folders of roles 01 and 07. I opened none of them.

Line numbers are for `/private/tmp/claude-501/s/239924444695/scratchpad/mb2/artifact/site/index.html`. No finding is blocking.

## Major

**1. Line 170: a sentence that says this tool got the stimulus wrong too.**
- Text: "**Every current and voltage recording came through correctly in both.** The stimulus did not."
- "Did not" inherits "correctly in both", so a skimming reader concludes both tools failed. The table beside it shows none wrong for nwb-roundtrip.
- Verified: yes (score table, lines 191-193; `docs/neuroconv-comparison.md`, lines 59-61).
- Fix: "The stimulus is where they differ. NeuroConv adds one only if you ask; when we asked, every ramp came out as flat steps."

**2. Line 170: the opening sentence can be read as "the ABF holds no recording".**
- Text: "Unless you recorded the command on its own channel, an ABF file holds only the protocol's settings, and a converter has to work out the stimulus from them."
- It also makes the reader carry an exception before the point.
- Verified: yes, from the text.
- Fix: "An ABF file stores the stimulus as protocol settings, not as a trace, unless you recorded the command on its own channel. A converter has to work it out."

**3. Lines 169-199: the payoff of the stimulus section comes last.**
- The sentence the section exists to deliver is "Where this tool can't work out a stimulus, it writes the protocol's settings and no trace." It sits after about 150 words, a figure, a table and a small-print note.
- Until then, the reader sees "20 left out" with no word on what they get instead.
- Verified: yes.
- Fix: move it to directly after "every ramp came out as flat steps", as "This tool draws steps. For ramps and trains it writes the protocol's settings and no trace." The closing paragraph then shrinks to: "The fault is in Neo, the library NeuroConv reads ABF files with; a fix has been proposed. The full comparison, and how to repeat it".

**4. Line 228 against line 517: the page contradicts itself on large files.**
- The table says "**Untested** … Files over about 2 GB." Choosing one gives "Files over about 2 GB are not converted yet." The page refuses them (`total > 2e9`).
- A reader sent by "Not sure? Choose the file, and the page tells you" gets a different answer from the table.
- Verified: yes, in the page script. `docs/status.md` line 23 says "Not tried", which is true of the command line.
- Fix, table: "Files over about 2 GB: this page doesn't take them, and the command line is untested on them."
- Fix, message: "This page doesn't take files over about 2 GB. The command line might; we haven't tried one that large."

**5. Line 252: a vague warning where the page has the number.**
- Text: "In our tests a few traces did not match what PatchMaster had stored about them (details)."
- "What PatchMaster had stored about them" is undecodable here, and a vague warning alarms more than a count. This reader may decide their PatchMaster files convert badly.
- Verified: yes (line 274: 41 of 6,748).
- Fix: "In our tests, 41 of 6,748 traces did not match the smallest and largest values PatchMaster stored for them, 38 of them in one file (details)."

## Minor

**6. Line 158: an announcement that the next thing interrupts.**
- "Three things are different here, as of January 1, 2027." is followed by a card about when to use other tools, not by the three things. It is also a preview, which the house voice cuts.
- Verified: yes.
- Fix: delete it and put the date with the evidence, at the start of line 219: "As of January 1, 2027. We ran nwb-roundtrip and NeuroConv, but not the other two: …"

**7. Line 167: a sentence that misreads on a skim.**
- Text: "Nobody needs this tool to get the original out."
- The first four words say the opposite of the sales point.
- Fix: "You can get the original out without this tool: each NWB file carries written steps and a short script."
- Verified: yes.

**8. Line 166: "it" has lost its noun.**
- Text: "Uploading it alongside doesn't work well". The nearest nouns are "a mistake" and "someone".
- Fix: "Uploading the original alongside is less reliable: in an ordinary NWB dataset, DANDI's upload program skips `.dat` and `.abf` files unless told otherwise."
- Verified: yes for the grammar. I did not check DANDI's behavior.

**9. Line 196: the small print needs two readings.**
- "Which pyABF ignores too": too, besides whom? "There the files recorded the real command": where?
- Fix: "Right means it matches pyABF, whose rules for steps this tool follows. In three step protocols a Clampex user list set the levels, which NeuroConv and pyABF both ignore. Those three files also recorded the real command: in one sweep it was +179 mV, and NeuroConv drew −80 mV."
- Verified: yes (`docs/neuroconv-comparison.md`, lines 50-53).

**10. Line 248: "It asks" has no antecedent.**
- "It" follows "Recordings don't store everything NWB wants." The list of three, with a parenthesis in the middle, is also hard to parse.
- Fix: "Recordings don't store everything NWB wants, so the page asks. Always: the rig's time zone. For some ABF files: which stimulus went with which channel, which you can leave unpaired. For a few files: the recording date."
- Verified: yes. `src/batch.ts` line 187 raises the pairing question only when a file allows a pair, so "for ABF" overstates it.

**11. Line 241: an awkward and uninformative cell.**
- Text: "Not yet. The settings are in the original stored inside."
- Fix: "Not yet. The settings are kept, but only inside the stored original."
- Verified: yes (`docs/status.md` line 117: "kept as bytes and is not decoded").

**12. Line 253: "these" points at nothing.**
- Text: "its values will differ from these by that constant".
- Fix: "If PatchMaster subtracts it on your screen, the values there will differ from the NWB file's by that constant."
- Verified: yes.

**13. Line 255: the instruction is buried under the provenance.**
- Fix: "**Bridge balance**: the amplifier applied it during the recording, so don't correct the voltages again. The value we write for PatchMaster files is our reading of HEKA's manual; x-to-nwb reads it differently."
- Verified: yes (`docs/status.md`, lines 93-110).

**14. Line 274: a clumsy range, with half of it unsupported in the documents I read.**
- Text: "off by up to 64 mV or more than 100 pA" gives a maximum for one unit and a minimum for the other.
- `docs/status.md` and `docs/validation.md` give only the 64 mV. My search of both found no 100 pA figure for these traces.
- Fix: "off by up to 64 mV or N pA", with the real maximum, or drop the pA half.
- Verified: partly. The 64 mV is there; the pA figure is not.

**15. Line 280: a broken parenthesis.**
- Text: "converts many recordings at once (the cell ID one recording at a time)".
- Fix: "The command line adds them and converts many recordings at once. Give cell IDs one recording at a time."
- Verified: the wording, yes. I did not run the command.

**16. Lines 280-293: nothing tells a non-programmer what to replace.**
- `RECORDING.dat`, `MOUSE1` and `CELL1` are never called placeholders.
- Fix, after "PowerShell on Windows": "Put your own file names and details where the capitals are."
- Verified: yes.

**17. Line 212: "Yes, links it" is unexplained.**
- Links it to what?
- Fix: "Yes, if you say which channel it is".
- Verified: yes (`docs/status.md`, lines 166-168).

**18. Question shown after loading a file (`src/batch.ts` line 171, seen in `chosen-asked.png`): "It is not guessed."**
- This is a design rule talking to the developer, in the one spot where the reader must act. The line above already asks them to fill it in.
- Fix: "The file stores the rig computer's clock time without a time zone, and NWB requires one."
- The pairing question (line 191) has the same aside. Fix: "The file does not say which recorded channel a stimulus drove. This file has …"
- Verified: yes.

**19. Error for two recordings chosen together (`src/page.ts` line 204): "Choose one recording at a time: a.abf, b.abf are 2."**
- Fix: "You chose 2 recordings. Choose one at a time here; the command line converts many at once."
- Verified: yes.

**20. Line 438: the success message does not depend on the result.**
- "Done: … the original comes back out of it exactly" is shown even when `x.same` is false and the panel reads "✗ … bytes differ".
- The converter may refuse earlier, so this may be unreachable. I did not trace that.
- Fix: show it only when `x.same` is true.
- Verified: the code, yes; reachability, no.

## Passage test

| Block | Words (approx.) | Its one sentence | Where it sits | What the rest buys |
|---|---|---|---|---|
| Opening, two paragraphs | 85 | Your original is stored inside and comes back exactly | End of first paragraph | Needed. Keep |
| When to use other tools | 45 | Use NeuroConv or x-to-nwb in these cases | First | Credibility with a skeptic. Keep |
| PatchMaster in your browser | 50 | NeuroConv and NWB GUIDE don't list PatchMaster | First | The NWB GUIDE `.abf` and December 2020 facts repeat in the side-by-side table. "NWB GUIDE lists none for Clampex .abf either." can go |
| Original stays with the data | 65 | A mistake can be fixed years from now | First | Needed. Keep |
| Leaves a stimulus out | 195, plus figure and table | It writes settings, not a wrong trace | Last | Evidence a skeptic wants. Promote the payload (finding 3) |
| Reading the numbers | 125 | Compare a few PatchMaster sweeps before sharing | First | Three cautions that prevent double correction. Keep, reworded |
| What was checked | 200, plus table | Originals came back; numbers were checked separately | First | Evidence. Keep |

**Repetition across blocks:** "PatchMaster stimulus: not yet" appears three times (lines 160, 210, 241), and the ABF ramps and trains gap four times (lines 192-193, 199, 211, 240). Each table serves a different question, so I would leave the tables alone. Just don't add a further mention when applying fixes.

## Checked and found right
- **Banned list** (delve, leverage, robust, seamless, crucial, landscape, tapestry, "worth noting", "not just", "not only", "it's not about", "In today's") and em-dashes: no hits in `site/index.html`, `docs/neuroconv-comparison.md`, `src/page.ts` or `src/batch.ts`. I read the visible text for rhythm-only triplets and recap closings and found none.
- **"Data" with a singular verb or pronoun:** no hits in the same files, and none seen across line breaks in the visible text.
- **American spelling:** no British forms in the visible text. Dates on the page are in American prose order, and number formatting is consistent.
- **Bare labels:** none. The three numbered headings carry names and are never referred to by number.
- **"Lossless":** not used on the page.
- **Counts that agree with the documents:** 40/5, 42/3, 20 and 6 in the score table; 30 of 32; 166 of 166; 6,707 of 6,748.

## Could not check
- The prose script, as noted above.
- Anything on the web: the linked issue, the proposed Neo fix, release dates, DANDI's upload behavior.
- The wording of refusals for real bad files, which I read in source only.
