GRANT 3 ok — Read, Grep, Glob

(I also hold SubagentHandback, used only to deliver this report. I have no editing tools.)

Role 03, Consistency auditor. All line numbers are in `/private/tmp/claude-501/s/239924444695/scratchpad/mb1/artifact/`. No blocking findings; 5 major, 7 minor.

## Major

**Stimulus score: "correctly" rests on a reader whose rules the tool copies**
- Location: site/index.html:177, and the "right for 45 of the 47" in line 161.
- Quote: "Of the same 47 step protocols this tool drew 42, all correctly, and left 5 out."
- Evidence: docs/neuroconv-comparison.md:43-45 says "That they agree is less than it seems, because its rules for steps are pyABF's." docs/status.md:164 says "Not checked against Clampex." The page never says the yardstick for either score is pyABF. This is a head-to-head in the tool's favor, and the linked document undercuts it.
- Fix, line 161: "The stimulus it can draw matched pyABF, a separate ABF reader, for 45 of the 47…". Line 177: "this tool drew 42, all matching pyABF, whose rules for steps it uses, and left 5 out."
- Verifiable against a source: yes.

**"47" and "20" are command outputs, but the page reads as files**
- Location: site/index.html:161 and 177.
- Quote: "We ran NeuroConv 0.11.0 on 83 public ABF files… right for 45 of the 47 that used only steps, and for none of the 20 that used ramps"; later "the same 47 step protocols".
- Evidence: docs/neuroconv-comparison.md:24-27 gives 47 outputs in 38 files and 20 outputs in 19 files. Grammatically, "the 47" refers back to "83 files". It is also not every step output in those files: NeuroConv's option does not take ABF 1 files (line 11), and the ADR `2026-12-17-9a90` counts 69 step tables of 96.
- Fix: "right for 45 of the 47 command outputs that used only steps (in 38 files), and for none of the 20 that used ramps (in 19 files)"; then "Of the same 47 step outputs".
- Verifiable: yes.

**The page says step stimuli are always drawn, and elsewhere says they are not**
- Location: site/index.html:219, and the "Steps only" table cell at line 189.
- Quote: "ABF, steps: drawn as a trace."
- Evidence: line 177 says 5 of 47 step outputs were left out. docs/status.md:154-156 excludes user lists, alternating outputs and sweeps of unequal length. The next bullet lists only "ramps and trains", so stimulus files (docs/status.md:149, "Not done") are missing too.
- Fix: "**ABF, steps:** drawn as a trace, unless a user list, alternating outputs or sweeps of varying length were used." and "**ABF, ramps, trains and stimulus files:** no trace is drawn; the protocol's settings are written out." Check that second clause for stimulus files: the ABF only names the file.
- Verifiable: yes.

**DANDI validator: the page says "the files", the record shows one**
- Location: site/index.html:249.
- Quote: "the files pass NWB's validator. Once the subject and cell ID are given, they pass DANDI's too."
- Evidence: docs/status.md:179 shows that only "one real PatchMaster recording with subject and cell ID given (0.3.0)" was run that way. The ABF 2 file and the simulated one were run without them. NWB's validator was run on the simulated recording, the 30 public PatchMaster files and two ABF files (status.md:176), not on the 83 ABF files. DANDI's remaining remark was "not inside a Dandiset".
- Fix: "the 30 public PatchMaster files and two ABF files pass NWB's validator. One PatchMaster file, given a subject and cell ID, passed DANDI's too." Or run the ABF files and keep the plural.
- Verifiable: yes.

**The page credits only NeuroConv with something this tool also does**
- Location: site/index.html:177.
- Quote: "If you did record the command on a channel, both tools keep that recording, and NeuroConv can label it as the stimulus."
- Evidence: README.md:203 offers `--response-channel "IN 0" --stimulus-channel "IN 1"` for "a recorded channel monitored the command (this serves a ramp or a train too)". src/pairing.ts:15-16 and 46 implement it, and the page's own form offers "Response X, stimulus channel Y" (index.html:432). Line 214 also says the page asks which stimulus went with which channel. The sentence undersells the tool to the ramp user it is addressing.
- Caveat: this tool links the channel in NWB's recordings table and leaves it under `/acquisition`. The ADR `2026-12-18-5069` (line 55) leaves a stimulus-type series undecided, so "link" is the accurate word, not "label".
- Fix: "If you did record the command on a channel, ramps included, both tools keep that recording and can link it to the response."
- Verifiable: yes for this tool. I did not run NeuroConv's option.

## Minor

**The NeuroConv cell for ABF stimulus omits two limits in the evidence**
- Location: index.html:189. Quote: "Steps; ramps come out flat".
- Evidence: neuroconv-comparison.md:11 says the option does not take ABF 1 files. Line 28 gives trains 0 of 6. This tool does draw steps for ABF 1 (67 series, status.md:158).
- Fix: "ABF 2 only: steps; ramps and trains come out wrong".
- Verifiable: yes.

**x-to-nwb's "(version 2x90)" has no support in the linked evidence, and applies to one row only**
- Location: index.html:188, against an unqualified "Yes" for PatchMaster `.dat` at line 184.
- Evidence: neuroconv-comparison.md:55 says only that it "writes the stimulus of both". A search of the docs finds no version limit for x-to-nwb.
- Fix: record the source of the limit in neuroconv-comparison.md. If it limits reading as well, put it in the `.dat` row too.
- Verifiable: not in the repository; I had no web access.

**PatchMaster cases the record lists are absent from "Will it work"**
- Location: index.html:205-207.
- Evidence: a PatchMaster file cut short is refused (status.md:21). Interleaved traces are untested on real files (status.md:22). A recording in separate files needs its `.pul`; that appears only in the button's hover title (line 138), though line 239 names a missing companion file as the cause of both public failures. Line 217, "Your recorded sweeps are in the NWB file either way", does not hold for a crashed recording: 82.2 of 89.8 MB were in no series (status.md:125).
- Fix, one added sentence after the table: "If PatchMaster left separate files (.dat, .pul, .pgf and others), choose them all together; without the .pul it can't be read."
- Verifiable: yes.

**Bridge balance is stated more firmly than in the record**
- Location: index.html:229. Quote: "is our reading of HEKA's manual".
- Evidence: status.md:93-96 heads it "The bridge balance is an assumption", and README.md:116 agrees. The NWB file itself says it is assumed.
- Fix: "Bridge balance in PatchMaster files is our assumption from HEKA's manual, and x-to-nwb reads it differently."
- Verifiable: yes.

**The questions listed are not all the questions asked, and the wording differs from the form**
- Location: index.html:214.
- Evidence: a file with no date is also asked for one (form at line 426; README.md:178). The page says "you can skip this"; the form's only way to skip is "Leave them unpaired", in a required field (lines 431 and 437).
- Fix: "(choose "Leave them unpaired" if you'd rather not say)", and add "and, for a few old ABF files, the date".
- Verifiable: yes.

**The command-line example covers only `.dat`**
- Location: index.html:259-267, introduced as the route for all files.
- Evidence: README.md:144-145 and 179 say most ABF files also need `--unpaired` or a pairing. An ABF user who adapts the line gets a refusal.
- Fix, one comment line: `# for an .abf, also add --unpaired, or name the pair (see the README)`.
- Verifiable: yes.

**"–" in the comparison table is not defined**
- Location: index.html:188-190, beside "No", "Not yet" and "Not checked".
- Evidence: in the stimulus rows it means the tool does not read that format. In "Groups sweeps" for NWB GUIDE it could mean no, not applicable or unknown.
- Fix: add to the note below the table, "– : the tool doesn't read that kind of file."
- Verifiable: yes, from the page.

## Checked and consistent
- Round-trip counts: 83 of 83; 26 + 6 = 32, with 24 + 6 = 30 identical and 2 refused for a missing `.pul`; 166 of 166 with version 0.1.1, v2x73 (2013) to v2x91 (2021). README, status and validation agree.
- PatchMaster limits: 6,796 − 48 = 6,748; 6,707 + 41 = 6,748; 38 in `Evoked_APs.dat` plus 3 in `Nov2317A.dat`; up to 64 mV.
- ABF samples against pyABF and Neo, all 83 files: status and validation agree. "Every current and voltage recording came through" matches 140 of 140 channels.
- 42 drawn + 5 left out = 47 (3 + 1 + 1 in the comparison document).
- Figure against text: the ramp runs −70 to −80 mV and back, NeuroConv's line is flat at −80 and then at −70, and the current slopes down and then up. The caption, alt text and comparison document agree with the drawing. The model cell is disclosed in the caption.
- Versions: 0.7.2 in the top bar, footer, package.json and src/nwb.ts; extension 0.3.0 in the footer and namespace file; Node 24; NeuroConv 0.11.0; "as of January 1, 2027" matches the run date.
- The 2 GB limit, and the Next 1.0/1.5, 1.1-1.4 and 1.6+ split, match status.md and the page's code. Zero offset and leak subtraction match status.md.
- Tool order is the same in every row of the comparison table. Dark and light renders carry the same content.

## Could not check
- No project glossary file exists in the artifact, so I judged terms against README and status usage.
- Claims about other tools that need the web: NeuroConv's developers working on PatchMaster, release dates, DANDI's upload program skipping `.dat` and `.abf`, and NWB GUIDE's and x-to-nwb's features. The repository documents I searched do not record a source for the DANDI skip claim; consider adding one.
- I did not rerun the comparison script, and did not open the phone renders.
