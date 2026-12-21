GRANT 5 ok — Read, Grep, Glob (plus SubagentHandback, the report channel; no editing tool)

Scope: docs/review.md first, then README.md, docs/status.md, docs/validation.md, docs/export-dandi-files.md, the three demonstration files, and the text of site/index.html, including the strings its script shows.

**`murderboard_prose.sh`: NOT RUN.** It is not in the artifact folder and I have no shell. I replaced its banned-word, plural-"data" and spelling searches with Grep; the results are at the end. There are no tool-made word counts. Counts marked "about" are by eye.

There are no blocking findings. Nine are major and eighteen are minor. "Verified" answers whether I could check the finding against a source.

## Major

**1. docs/review.md:26: "so Neo is the independent one"**
- Another document in the packet contradicts this. validation.md:124-125 says "Neo takes part of its way of finding ABF 2 names and units from pyABF".
- Neo's own source agrees: `axonrawio.py` lines 18-19 and 984-989 credit pyABF for the parsing of the strings section.
- The claim in that row is about samples "in SI units", so the unit string matters. review.md:63-65 and status.md:108 ("Neo's reading of samples is its own") need the same limit.
- Fix: "Our field offsets came from pyABF. Neo was written by others, but finds ABF 2 names and units partly by pyABF's method."
- Verified: yes.

**2. docs/review.md:50: the age of the 166-file run is given, but not what that means**
- Quoted: "the 166 were run with version 0.1.1 and the twelve with 0.6.0. They have not been run again."
- validation.md:57-59 gives the consequence: before 0.7.1 the tool worked `residual_runs` out again instead of reading it, "so the runs above with older versions do not test that table".
- 166 is the largest number in the review.md table, and that table stands behind the claim that the NWB file alone is enough. The reader has to find the limit mid-paragraph in another file.
- The sentence also omits the other non-public files: the two ABF recordings (version 0.5.1, status.md:101) and the crashed recording, whose version is stated nowhere.
- Fix: add "Versions before 0.7.1 did not read the stored map of the non-sample bytes when rebuilding, so the 166 do not test it. The twelve were also rebuilt by the script each file carries." Give versions for the other three files, or say they are not known.
- Verified: yes.

**3. README.md:36 and site/index.html:158: "The US National Institutes of Health (NIH) asks for this"**
- "This" has no antecedent. After a section about losing nothing, it reads as "NIH asks for byte-exact originals".
- The policy text quoted next asks for a plan, compliance with it, and use of repositories. review.md:120 invites the reviewer to hunt for exactly this kind of overclaim.
- Fix: delete the first sentence. Open with "The NIH's Final Policy ... requires a Data Management and Sharing Plan ...". Say separately: "It does not ask for the original file; we think the original is worth depositing."
- Verified: yes, against the quotations in the document. I did not open the policy.

**4. docs/review.md:3: "can pass every validator and still have lost what says how to read them"**
- "Every validator" is a universal claim in the opening sentence, and nothing in the packet supports it. The eleven DANDI files are described by their defects. No document says a validator was run on them. A search of docs/adr found no such run either.
- README.md:3 makes the weaker claim, "can be valid".
- README.md:22-25 and index.html:154 have the same gap. They go from "Validators check the form" straight to "We opened one file from each" without saying whether those files validate.
- Fix: use "can be valid NWB and still have lost ...". Or run `pynwb-validate` on the files and report the count.
- Verified: yes, that no support is given.

**5. README.md:288 (and docs/validation.md:161-163): the sentence on overlapping sweeps contradicts the table above it**
- Quoted: "Where the starts are missing or overlap (159 of the 520 sweeps) the sweeps are put end to end".
- README.md:276 says 000025 has "12 pairs of sweeps overlap, in different ABF files", and lists their starts as "agree". Those sweeps overlap and are not put end to end.
- The 159 is right only without them: 80+14+13+16+6+28+2 = 159.
- Fix: "Where the starts are missing, or overlap within one ABF file (159 of the 520 sweeps), ...". Make the same change in validation.md.
- Verified: yes.

**6. docs/status.md:73: an observation stated more strongly than its source**
- Quoted: "In the twelve recordings of March 2020 it is 95 percent of the stored series resistance."
- validation.md:186-187 says "in every one looked at". The decision record (adr/2026-12-18-49a8, lines 54-55) says the same, and that 20 of the 910 current-clamp series store 0.
- No document says how many were looked at.
- Fix: "890 of the 910 current-clamp series store a value that is not 0; in the N we looked at it is 95 percent of ...". Fill in N, or say it was not recorded.
- Verified: yes.

**7. docs/validation.md:49, docs/status.md:13, site/index.html:202: "1.53 GB" is attached to the wrong number of files**
- All three give 1.53 GB as the size of the 26 Zenodo recordings.
- The byte columns in demonstration-zenodo-patchmaster.md add up to about 1.530 GB for the 24 identical files. The two refused files add 0.116 GB, so the 26 are about 1.65 GB.
- Line 3 of that file attaches the figure correctly to the 24.
- Fix: "26 recordings, 1.65 GB; 24 identical (1.53 GB)".
- Verified: yes, added by hand to two decimals.

**8. docs/validation.md:184-190: a long bullet that repeats another section**
- The bullet is about 130 words. It links to status.md's bridge section, then repeats most of it: the 95 percent, the experimenter's memory, the missing note, and x-to-nwb's whole series resistance. review.md:66-70 is a third version.
- The two long copies have already drifted apart (finding 6).
- Payload: "The bridge balance is an assumption, consistent on one rig." Only the 890 and the megohm range are new here.
- Fix: end the bullet after "the bridge balance in current clamp is one ([what it rests on])". Move the 890 and the range to status.md.
- Verified: yes.

**9. README.md:287: the key to the results table cannot be parsed**
- Quoted: "'None' is under one part in a million of the largest sample, and the rounding of 32-bit floats."
- It is unclear whether "none" means both, either, or the larger. The cell says "none" when there may be a change, and the explanation comes after the table.
- Fix: put this before the table: "'None' means no sample changed by more than one part in a million of the largest sample, apart from 32-bit float rounding." Better still, write "under 1 in a million" in the cells.
- Verified: the ambiguity, yes; the intended meaning, no.

## Minor

**10. docs/review.md:16: "the second row of [the tests]"**
- This is a bare positional label, which the owner's rule forbids. It breaks if a row is added.
- Fix: "(the row 'The rebuild with your own code' in [the tests])".

**11. docs/demonstration-zenodo-patchmaster.md:15-16: "for the second record, and over 260 MB for the third"**
- The reader has to count rows.
- Fix: "for the Vickers record, and over 260 MB for the Jiang and McKinney record".
- validation.md:46, "the twelve in the next row", has the same fault. Use "the twelve of March 2020", as index.html:203 does.

**12. docs/review.md:114-116: the zero-offset advice fits only one case**
- The item asks for a comparison with "your own analysis program", then says to turn the offset off "in PatchMaster first". That changes only what PatchMaster shows and exports. status.md:30 says "some readers always apply it".
- Fix: "If your numbers are PatchMaster's exports, turn off 'Subtract Zero Offset' first. Other programs may always subtract it: then expect a constant difference."

**13. docs/review.md:61-62: the second sentence does not say why it is there**
- Quoted: "Of those that are, 24 are recordings other laboratories published on Zenodo, and three are inside HEKA's installer". That is 27 of the 30 public files, and the weakness is left to the reader.
- Fix: cut it, or name the weakness and account for all 30.

**14. docs/review.md:104: the "Expect" cell is the least readable in the table**
- It holds three sentences. "Our answers" appears twice, and "as it should be" adds nothing.
- Fix: "Ten of the eleven files are exported and each `agrees`. 002134 holds no patch-clamp recording and is refused."
- Move the gloss "DANDI, the archive for NWB" to the first place DANDI is named.

**15. README.md:23: DANDI is used before it is explained**
- "eleven DANDI dandisets" comes 18 lines before DANDI is introduced (line 41), and "dandiset" is never explained.
- Fix: "eleven datasets (dandisets) on DANDI, the public archive for NWB".

**16. docs/review.md:6-7 and docs/validation.md:3: previews of the page**
- Quoted: "This page says what is claimed ..., where we think it is weakest, how to test it, and what would help most" and "This page says what has been checked, how, by whom, and what has not."
- The headings already do this.
- Fix: cut both. Keep the version and date in validation.md.

**17. docs/validation.md:173: "Not opened in Clampfit or any other program."**
- pyABF and Neo read these files, as the same section says.
- Fix, matching README.md:294: "Not opened in Clampfit, or read by anything but pyABF and Neo."

**18. docs/validation.md:166: a refusal is left out**
- Quoted: "Four public PatchMaster recordings ... were exported and checked in the same way: all agree."
- README.md:291 says five were converted and the fifth was refused. Neither document names the files.
- Fix: "Of five public PatchMaster recordings, four were exported and agree; the fifth holds no amplifier series and is refused." Name them.

**19. docs/validation.md:198 and site/index.html:235: "The values behind each of these are in the NWB file as the original stored them"**
- The lists above include the time zone and the stimulus pairing. The same lists say the original stores no zone and that the pairing is the person's statement.
- Fix: "Where the original stores a value, the NWB file keeps it as stored, ...".

**20. site/index.html:237-244: finished work listed under "Not done yet"**
- "eight public ones ... came back identical in Chromium" is done. What is not done (Firefox and Safari) comes second. The PatchMaster Next item ends the same way, with what has been run.
- Fix: "Real recordings in Firefox and Safari: those two have converted the simulated file only." Move the Chromium result to "What has been checked".

**21. docs/validation.md:143-150: a paragraph under the wrong heading**
- "The program's own tests" opens with "on simulated and made-up data only". The next paragraph reports eight real recordings run in a browser.
- Fix: give the browser runs their own heading.

**22. "Any reader" claims**
- README.md:58: "`pynwb` and every other reader see it".
- site/index.html:171: "as series any NWB reader opens".
- demonstration.md:7-8 and demonstration-public-patchmaster.md:37-38: "any NWB reader sees".
- The packet names pynwb as the NWB reader used. index.html:180 has the better form: "`pynwb` and other readers open".

**23. README.md:69 and site/index.html:183: "Because the second place takes whatever the first does not"**
- Positional labels again. On the page the list is bulleted, not numbered.
- Fix: "Because the leftover bytes are whatever is not a sample, ...".

**24. README.md:267: "to the change in the table"**
- The table has not appeared yet.
- Fix: "as the NWB file has it, apart from the rounding listed under 'Largest change to a sample'".

**25. docs/status.md:112: no verdict on a disagreement**
- Quoted: "where pyABF's time is half of what the header's time unit gives". It does not say which time the tool writes.
- Fix: "We write the header's time", if that is so. I did not check the code.

**26. docs/status.md:150: "version 0.6.2 or later"**
- This hedges around something not known.
- Fix: "The version was not recorded; it was 0.6.2 or later."

**27. docs/demonstration-public-patchmaster.md:22: "The files ... read with the layout PatchMaster has"**
- It scans wrongly at first.
- Fix: "are read with the layout".

## The passage test

| Block | Payload | Where it sits | The rest |
|---|---|---|---|
| review.md:3-10 | The NWB file holds the whole original; rebuild it and check | Third sentence | The page preview can go |
| review.md:66-70, bridge balance | It is an assumption that fits one rig | Second and third sentences | Earns its place for this reader |
| review.md:57-60 | No outside person; the tool is new | First sentences | Good |
| README.md:210-219, pairing | You say which stimulus drove which response | First | Dense but needed |
| README.md:36-42, NIH | DANDI takes NWB, and the policy favors repositories | Last | First sentence misleads (finding 3) |
| validation.md:57-59 | Older runs do not test `residual_runs` | Last sentence | Promote it (finding 2) |
| validation.md:72-113, AI agents | The file carries enough; no person has tried | Middle | Evidence a skeptic would ask for; keep |
| validation.md:184-190 | Bridge balance is assumed | Second sentence | Duplicate (finding 8) |
| validation.md:168-171, the 0.7.0 fault | Make 0.7.0 exports again | Fourth sentence | Promote to first |

## Checked and found right

- **Banned constructions**, by Grep, case-insensitive, over README.md, docs/*.md and site/index.html: not just, not only, it's not about, worth noting, delve, leverage, robust, seamless, crucial, landscape, tapestry, "In today's". Zero hits. This is the list in my role's checklist.
- **Em or en dashes:** zero in those files, so no em-dash pivots.
- **"Data" with a singular verb or "this data":** zero, including across line breaks for the commonest forms. The one Grep hit was the folder name `tests/` next to `data`-like text in a table and not a use of the word.
- **Spelling:** no British forms among -ise, -our, -lled, centre, licence, grey, judgement, defence, programme and similar. Dates are consistently ISO in records and American in prose.
- **Bare labels of the form "step 4" or "option 2":** zero. The positional ones are findings 10, 11 and 23.
- **"Lossless":** always defined, and never applied to `export`. review.md:27 and README.md:243 deny it outright.
- **Sums that agree:** 520 sweeps and 113 ABF files in the export table; 4,803 Zenodo series; 1,993 series and 23.1 MB for the six public PatchMaster files; three, six and two datasets with defects (README.md:23-25) against the table.

## Could not check

- `murderboard_prose.sh` and exact word counts.
- Anything that needs a command run, including the expected outputs in review.md ("104 passed", "84 of 84", "about 700 MB").
- The wording of the outside sources (NIH, HEKA).

I kept to the artifact folder, the brief and Neo's installed source. I came across no earlier review or other role's report.
