GRANT 11 ok — Read, Grep, Glob

(I also hold SubagentHandback, used only to deliver this report. I hold no editing tool.)

**Verdict:** nothing blocking; four major and four minor findings. The limits are stated honestly everywhere. The recurring fault is that the problem arrives late (README, page) or never (docs/review.md), and that the reviewer is told what is wanted from them last.

**Arc used:** problem → cost → method → what it gets wrong → fix → evidence → residual risk. For docs/review.md I used a reviewer-guide variant: why this exists → claims → where it is weakest and what is wanted → scope → how to test → provenance. No document states that it departs from the default arc.

## Spines, one claim per section

**docs/review.md**
1. Opening (3-5): you can test this without trusting us.
2. Claimed (7-14): the round trip is exact, the NWB file suffices, the NWB is valid and its values are right, and export is not lossless.
3. Test it (16-38): these commands reproduce each claim.
4. Read and refused (40-46): these formats work, these are refused, these are untried.
5. Weakest (48-61): most PatchMaster evidence is not checkable by you, and no outside person has rebuilt a file.
6. Would help most (65-74): your own recordings, your own rebuild, Clampfit, known amplifier settings, overclaims.
7. How written (76-79): by the owner, with an AI.

**README.md**
1. Lossless means byte for byte (1-10).
2. It is early and unreviewed (12-15).
3. ABF ramps and trains get no command waveform (17-22).
4. NIH asks for data that can validate and replicate; valid NWB can fail that (24-43).
5. Shared NWB often loses what says how to read it (45-52).
6. Every byte goes to one of two places (54-72).
7. 84 of 84 files came back (74-94).
8. The file explains itself (96-105).
9. The extension's fields (107-121).
10. How to run it (123-193).
11. Export works on ten of eleven dandisets and refuses the other (195-233).
12. What is and is not done (235-260).
13. Where the readers come from (262-271).

**site/index.html**
1. Headline and live demonstration: a file goes to NWB and back (119-136).
2. Early version warning (138).
3. Meaning of lossless (140).
4. NIH purpose (145).
5. Why: shared NWB loses meaning (151).
6. How it works (155).
7. Check it yourself (163).
8. What has been checked (172).
9. What the round trip does not cover, and not done yet (200-217).
10. Use it (219).

**docs/validation.md:** claim → how to check it → seven checks → what the round trip does not cover → not yet done.

**docs/export-dandi-files.md:** files → commands and answers → check.

**docs/demonstration.md:** result → method → table.

**docs/demonstration-public-patchmaster.md:** sources → layout caveat → result → method → table.

## Findings

Each was verified by reading the snapshot. I ran nothing.

**1. MAJOR · docs/review.md:3-14 · The problem never appears.**
- Quoted: "Thank you for looking. This page says what is claimed, how to test each claim yourself, and where we think the work is weakest."
- Evidence: the first substantive thing a cold reader sees is the claim of byte identity. No section says what goes wrong with ordinary conversion or why byte identity matters. That is in README.md:32-34 and 47-49, and review.md never links the README (line 71 only names it). The reviewer can test whether the claim is true but not judge whether it is worth making.
- Fix: before "What is claimed", add two or three sentences condensed from README.md:47-52, and link the README. For example: "Recordings shared as NWB often keep the samples and lose what says how to read them: scale, sweep times, amplifier settings. This tool keeps every byte of the original inside the NWB file, so that loss can be ruled out by a test."
- Verifiable: yes.

**2. MAJOR · docs/review.md:65-71 · What is wanted from the reviewer comes after the work is laid out.**
- Quoted: "## What would help most"
- Evidence: the test section (16-38) comes first, and several of its rows repeat checks the project already ran (84 of 84, 83 of 83). The requests only an outsider can meet come almost last: recordings from another rig, a rebuild with their own code, Clampfit, known amplifier settings. They answer the weaknesses at 48-61, which also follow the tests. A reviewer working top to bottom may spend their time on the least informative checks.
- Fix: order the page as claims → weakest → would help most → read and refused → test it → how written. The smaller alternative is one sentence in the opening: "If your time is short, run it on a recording from your own rig and rebuild one original with your own code; the reasons are under 'Where we think it is weakest'."
- Verifiable: yes for the order; the effect on the reader is a judgment.

**3. MAJOR · README.md:12-22, 24-52 · A detailed limitation comes before the problem and the method.**
- Quoted: "**What version 0 does not give you for ABF files.**"
- Evidence: this paragraph uses the command waveform, the epoch table, `scan` and stimulus pairing before the reader knows why the tool exists (24-52), how it works (54) or what `scan` does (123 onward). It is intelligible at the earliest after "How it stays lossless". Also, "Why" (45), which states the problem, follows the NIH section (24), which already says "This tool closes that gap" (36).
- Fix: move "Why" directly under the definition of lossless, then the NIH section. Keep the short "State" paragraph near the top. Move the ABF paragraph to "What is and is not done", leaving one clause in "State": "some ABF protocols get no command waveform".
- Verifiable: yes.

**4. MAJOR · site/index.html:119-153 · The page opens on the fix; the problem is far down.**
- Quoted: "nwb-roundtrip converts PatchMaster .dat and Axon .abf recordings to NWB so that the original file can be rebuilt from the NWB file, exactly."
- Evidence: the problem first appears at line 147, inside the NIH section, and in full at line 152. Before it come the live demonstration, the version warning and the definition of lossless. A visitor sees three matching panels without knowing what usually fails to match. Opening on the demonstration is defensible, but the problem needs to be there with it.
- Fix: keep the demonstration first, and put one sentence of the problem in the paragraph at line 120, before the demonstration, taken from line 152. Put "Why" before the NIH section.
- Verifiable: yes.

**5. MINOR · docs/review.md:32 and 40-46 · Scope comes after the instruction that depends on it.**
- Evidence: the first row of the test table asks for "A recording of your own". Only afterward does the reader learn that PatchMaster Next 1.6 and later is refused and that files over about 2 GB are untried.
- Fix: put "What is read, and what is refused" before "Test it".
- Verifiable: yes.

**6. MINOR · docs/review.md:37 and docs/export-dandi-files.md:25-40 · The answers come before the questions.**
- Evidence: the review row gives a bare `export FROM_DANDI.nwb --out-dir OUT` and expects "every ABF agrees". The linked page says to "give the answers below" and lists `--stored-unit`, `--short-sweeps`, `--samples` and `--link-by-name` without saying what was asked. The explanation is only in README.md:207-214 ("The export stops and asks"). By the project's own table, five of the ten exported files asked something.
- Fix: in the review row, add "it may stop and ask; the answers we gave are on that page". On the DANDI page, add one sentence before the commands saying what each option answers, or link the README section there.
- Verifiable: yes for the text; I did not run export.

**7. MINOR · docs/validation.md:80-90 · Resolved faults read as current until the end of the list.**
- Quoted: "What they said was unclear, which is the to-do list for the file's own wording:"
- Evidence: five faults follow, including "the file's notes name our program instead of giving the steps". Only line 89 says all were answered in version 0.6.0. A reader at line 82 meets a contradiction with lines 17-18.
- Fix: lead with the outcome: "What they said was unclear in the file as it then was; all of it was answered in version 0.6.0:".
- Verifiable: yes.

**8. MINOR · docs/demonstration-public-patchmaster.md:3-20 · The result comes after the sources and a caveat.**
- Evidence: "6 of 6 identical after the round trip" is at line 20, after a source table and the PatchMaster Next 1.6 caveat. Its sibling docs/demonstration.md gives its result at line 3.
- Fix: move the result sentence to the opening paragraph.
- Verifiable: yes.

## Checked and found right
- docs/validation.md puts claim, self-check, evidence and residual risk in a sound order. "Follows the four steps above" (line 54) does point backward to steps already given.
- docs/demonstration.md leads with its result, then method, then table.
- On the page, the limits follow the evidence they qualify, and the early warning at line 138 links to them.
- In docs/review.md, the statement that export is not lossless arrives with the export claim itself, before any export test.
- In the README, the "not the round trip" warning comes before the export command and its results.
- No section lacks a job. The nearest are README "Where the readers come from" and review.md "How it was written"; both are provenance and rightly last.

## Not checked
- The rendered page in a browser; I judged its order from the HTML source.
- docs/demonstration.md past line 60, which is the continuing file table.
- The decision records and docs/demonstration-pna-2020.md.
- Whether any number or command is correct; that is outside this role.
