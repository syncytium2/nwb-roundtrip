GRANT 5 ok — Read, Grep, Glob
(I also hold SubagentHandback, which only delivers this report. I have no editing tool.)

**Run note:** `murderboard_prose.sh` was NOT RUN. It is not in the artifact, and I have no shell. I searched with Grep instead, using my checklist's banned list. Word counts are by eye, so approximate. Treat the mechanical pass as partial, and run the script from the main thread if you have it.

Line numbers are `site/index.html` unless noted. There are no blocking findings.

## Findings

### Major

**1. "45 of the 47" has no noun, and the reader will supply the wrong one.** Line 161
- Quoted: "We ran NeuroConv 0.11.0 on 83 public ABF files... right for 45 of the 47 that used only steps, and for none of the 20 that used ramps"
- Evidence: the sentence reads as 47 and 20 *files*. `docs/neuroconv-comparison.md` lines 24-27 say 47 command *outputs* in 38 files and 20 outputs in 19 files. Line 177 then calls them "47 step protocols", a third name for the same thing.
- Verified against source: yes.
- Fix: "Of the stimulus outputs it could draw, it got 45 of the 47 step protocols right and none of the 20 ramp protocols: it drew each ramp as a flat step."

**2. "Right" and "all correctly" mean "agrees with pyABF", and the page does not say so.** Lines 161 and 177
- Quoted: "this tool drew 42, all correctly, and left 5 out"
- Evidence: the linked record says agreement "is less than it seems, because its rules for steps are pyABF's" (lines 43-45), and that pyABF's stimulus is "a second reading of the protocol, not a recording of what was sent" (line 37). A skeptic who clicks through finds the page stronger than its evidence.
- Verified: yes.
- Fix, line 177: "Of the same 47 step protocols this tool drew 42, all matching pyABF (whose step rules it follows), and left 5 out."
- Fix, line 161: after "83 public ABF files" add "and compared the results with pyABF, a separate ABF reader". The caption can then drop its own gloss of pyABF.

**3. "What is still missing" opens with something that is not missing, and overstates it.** Lines 216-222
- Quoted: "ABF, steps: drawn as a trace."
- Evidence: this is the first bullet under a heading about gaps. It is also unqualified, while line 177 says 5 of 47 step protocols were left out.
- Verified: yes.
- Fix: delete the bullet and change the lead-in to "Your recorded sweeps are in the NWB file either way. What may be missing is the **stimulus**. Most ABF step protocols are drawn; these are not:". Then list only ABF ramps and trains, and PatchMaster.

**4. The PatchMaster numbers paragraph buries its instruction last.** Line 248, about 75 words
- Evidence: the reader needs "compare a few sweeps with PatchMaster's own display". It comes after four counts. "It stores the smallest and largest value" is also ambiguous, because "it" has meant this tool everywhere else. "No other program's reading has been compared" does not say compared with what.
- Verified: counts not checked; the wording is plain from the text.
- Fix: "**PatchMaster:** before you share, compare a few sweeps with PatchMaster's own display. PatchMaster stores the smallest and largest value of each trace, and our numbers match them in 6,707 of 6,748 public traces. **41 do not match**, by up to 64 mV; 38 of those are in one HEKA demonstration file. We don't yet know which is right, and we have not checked against another program."
- Caution: the source sentence ties "up to 64 mV" to the 38. Confirm it covers all 41, or keep it attached to the 38.

**5. The page says a recording is converted while it is still asking for the time zone.** Line 484, seen in `chosen-asked.png`
- Quoted: "Your recording, converted in this page."
- Evidence: in the render this sits beside an unfilled form and two panels reading "Waiting for your recording." The NWB file does not exist yet, and the recording has already been supplied.
- Verified: yes, in the render and the code.
- Fix: set line 484 to "Your recording." and change line 486 to "Waiting for the conversion."

### Minor

**6. Ambiguous comparison of recorded command channels.** Line 177
- Quoted: "both tools keep that recording, and NeuroConv can label it as the stimulus"
- Evidence: this implies the tool here can do nothing with it. The form offers "Response X, stimulus channel Y" (line 432), so it can link the two.
- Verified: yes for the form; I did not trace what is written to the file.
- Fix: "both tools keep that recording. NeuroConv can label it as the stimulus; this tool can link it to the response."

**7. The line 177 paragraph carries five points in about 85 words.** Its payload is "no wrong one to mislead a reader".
- Fix: cut "For PatchMaster files it draws no stimulus yet." The table directly below says it, and so does line 221.

**8. "You find out as soon as you choose the file" has no object, and joins two unrelated facts.** Line 211
- Fix: "Not sure? Choose the file, and the page tells you if it can't convert it. Your original is only read, never changed."

**9. Chart headings are imprecise.** Lines 165 and 168
- Quoted: "What the cell recorded" and "What each says was sent to the cell"
- Evidence: a cell does not record, and "each" has no antecedent.
- Fix: "Recorded current: slopes down, then up" and "Command voltage: the file's protocol and NeuroConv's version".

**10. Caption syntax trips the reader.** Line 175
- Quoted: "The file's ramp is as pyABF, a separate ABF reader, works it out."
- Fix: "Ramp worked out from the file by pyABF." This needs pyABF introduced in the text above, as proposed for the "all correctly" wording.

**11. x-to-nwb enters as a table column with no introduction.** Line 182
- Evidence: the section names only NeuroConv and NWB GUIDE. The reader meets a fourth tool with "Yes" in both stimulus rows and learns what it is only in the small print below.
- Fix: add one sentence above the table: "x-to-nwb, an older command-line converter, also reads both formats."

**12. "Yes (version 2x90)" can be read as x-to-nwb's version.** Line 188
- Fix: "Yes (PatchMaster 2x90 files)".
- Verified: no. I inferred the meaning; the main thread should confirm it.

**13. Three different marks for "no" or "unknown" in the table.** Lines 188-191
- Evidence: "No", "–" and "Not checked" all appear, and the dash is never explained. NWB GUIDE's dash under "Groups sweeps" reads as missing information.
- Fix: add to the note below the table: "– means the tool does not read that format."

**14. The subject and cell ID limit is stated four times.** Lines 186, 214, 249 and 254
- Fix: keep it under "What it will ask you" and in the command-line section. Shorten the table cell to "Yes, in this page" plus "(command line for DANDI)".

**15. ISO dates in prose.** Line 271
- Quoted: "v0.7.2, 2026-12-22; first commit 2026-12-17"
- Evidence: the brief asks for American dates in prose, and line 152 uses "January 1, 2027", so the page is mixed.
- Fix: "v0.7.2, December 22, 2026; first commit December 17, 2026".
- Check `test/` first: a test reads the version from the page and may match this string.

**16. Throat-clearing.** Lines 152 and 225
- Quoted: "Here is where this one differs, as of January 1, 2027." and "Worth knowing when you read the numbers"
- Evidence: the first previews the headings that follow, but its date is load-bearing. The second is a near-variant of the banned "it's worth noting".
- Fix: "Three things differ, as of January 1, 2027:" and "Reading the numbers".

**17. The refusal is stated three times at once.** Lines 466, 469 and 470
- Quoted: "Your recording could not be converted." / "Nothing was converted. The reason is below." / "None: nothing was converted."
- Fix: keep the first, change the second to "The reason is below.", and leave the other panels with "No file."

**18. Terse form fallback.** Line 435
- Quoted: "This page cannot answer that; the command line can."
- Evidence: the person answers, not the page.
- Fix: "You can't enter this here yet. The command line takes it."

## Passage test (word counts approximate)

| Block | Words | Payload | Position | Verdict |
|---|---|---|---|---|
| Lead paragraphs, 133-134 | 70 | Converts, and the original comes back exactly | End of first paragraph | Earns its length |
| PatchMaster support, 155 | 30 | The other two list no PatchMaster support | First | Good |
| Original kept inside, 158 | 80 | A misreading can be fixed later | Second sentence | Good; the DANDI sentence answers a real objection |
| NeuroConv test, 161 | 75 | Ramps come out as flat steps | Last | Acceptable; fix the noun |
| This tool's result, 177 | 85 | No wrong trace is written | Middle | Trim |
| Table note, 196 | 50 | Two tools were not run | Second sentence | Good |
| What it will ask, 214 | 60 | Time zone and pairing | First | Good |
| PatchMaster numbers, 248 | 75 | Compare a few sweeps yourself | Last | Promote |
| Command line, 254 | 35 | Converts many, adds DANDI fields | Second sentence | Good |

## Checked and found right
- **Banned constructions:** a Grep of `site/index.html`, `docs/neuroconv-comparison.md`, `src/page.ts` and `src/batch.ts` for "not just", "not only", "it's not about", "worth noting", delve, leverage, robust, seamless, crucial, landscape, tapestry, "In today's" and em-dashes found no hits. The one near-variant is "Worth knowing", reported above.
- **"Data" as plural:** no singular use found by the same search, or by reading the page.
- **American spelling:** no British forms in the visible text.
- **Bare enumerated labels:** the three reasons are numbered, but nothing refers back to them by number.
- **"Lossless":** does not appear in the visible text.
- **Plain voice:** "Any converter can misread a recording, including this one" and the "Use NeuroConv instead" card are direct and worth keeping as they are.

## Could not check
- The prose script, as noted at the top.
- Line-break rendering on the phone and light versions. I opened only `dark-0.png` and `chosen-asked.png`, and read the rest from `text.txt` and the HTML.
- The PatchMaster trace counts and the claims about other tools. I checked their wording only.
- Error messages raised deeper in the converter, beyond `src/page.ts` and the flag texts in `src/batch.ts`.
