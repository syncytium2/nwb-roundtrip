GRANT 11 ok — Read, Grep, Glob
(I also hold SubagentHandback, used only to deliver this report. I hold no editing tool.)

# Role 11, argument order: nwb-roundtrip 0.7.1

**Verdict:** no blocking and no major findings. docs/review.md is in a defensible order. I have eight minor findings, two on review.md and six on the documents it sends the reader to. All rest on reading the files; I ran nothing.

## Spine of docs/review.md (one claim per section)

1. Opening: shared NWB can validate and still have lost how to read it; this tool carries the original inside.
2. If your time is short: run your own recording, and rebuild one original with your own code.
3. What is claimed: five claims, each with its test and what that test does not show.
4. What is read, and what is refused: the claims hold for these kinds of file only.
5. How many files: every counted file came back identical, and this is how many you can get yourself.
6. Where it is weakest: PatchMaster scale rests on our reading alone, then six further weaknesses.
7. Test it: the setup, then one command and expected result per claim.
8. What would help most: six requests.
9. How it was written: by the author with an AI.

**Arc used:** problem → what is asked of you → claim → scope → evidence → weakness → how to test → fuller request → provenance. This departs from the default analysis arc (problem, cost, method, errors, fix, evidence, residual risk). That suits a reviewer's guide, and lines 6-7 state the order.

**Cold open:** the first thing the reader meets is the problem (lines 3-4), then the fix in one sentence. Correct.

## Findings

**1. Minor. docs/review.md:12-17 against :54 and :114. The short path misses the weakness ranked first.**
- Quoted: "do the two things we cannot do ourselves".
- The first weakness is "PatchMaster samples in SI units rest on our reading alone. A wrong scale would pass the round trip, the rebuild and the validator."
- The two short-path tasks are exactly a round trip and a rebuild, so neither can expose it. The request that can, comparing PatchMaster samples with your own program, first appears at line 114.
- A hurried reviewer is therefore sent to the claim that already has the most evidence.
- Fix: add a third bullet: "If you record with PatchMaster, compare one converted trace, in SI units, with what your own program reads", linked to its entry under "What would help most".
- Verifiable: yes.

**2. Minor. docs/review.md:97-105 against :114-116. The test table has no row for that comparison.**
- The table has a row for each claim, including ABF samples as numbers, but none for PatchMaster samples.
- The only instructions, including the zero-offset warning that prevents a false alarm, come after the testing section, inside a request.
- Fix: add a "PatchMaster samples as numbers" row after the ABF samples row, carrying the zero-offset note, and let the request point to it.
- Verifiable: yes.

**3. Minor. README.md:118-146 before :148. Reference material precedes use.**
- The order is done/not done → what a future reader finds → the extension's types and fields → "Use".
- The field-by-field schema does no work for someone who has not yet run the tool.
- The liquid junction potential warning (line 141) also sits inside that schema, where a user will skip it.
- Fix: move "Use" directly after "What is and is not done", and put the future-reader and extension sections after the export section.
- Verifiable: yes.

**4. Minor. README.md:240-294. The export's main limit comes last, and the 0.7.0 fault is absent.**
- The stated purpose is "for programs that read ABF", but "Not tried: Clampfit, or any reader but those two" is the section's last line, after the results table.
- The instruction "ABF files exported with 0.7.0 should be made again" is only in docs/validation.md:170. A search for "0.7.0" in the project's documents finds the fault in review.md and validation.md, not in the README. Version 0.7.0 is the one now public.
- Fix: after "This is not the round trip", add: "Read back with pyABF and Neo only; Clampfit has not opened one. Files exported with 0.7.0 should be made again ([why](docs/validation.md#7-abf-files-made-from-nwb-export))."
- Verifiable: yes.

**5. Minor. docs/export-dandi-files.md:60-71. The check is split from its commands.**
- After the export commands come an explanation of the options, a rerun with floats ("each agrees"), and the refusal of 002134. Only then: "Then, for each:" and the check command.
- "Agrees" is reported before the reader has seen the check that prints it, and "for each" follows a sentence about the one file that yields nothing.
- Fix: order it as export commands, what the options answer, the check ("for each of the ten exported"), then the floats rerun and the refusal as results.
- Verifiable: yes.

**6. Minor. docs/demonstration-public-patchmaster.md:22-33. A digression interrupts the demonstration.**
- Two paragraphs on PatchMaster Next versions, including the refused 1.6 layout, stand between the list of six files and the method and results for them (lines 35-51). None of the six files is of that layout.
- Fix: move both paragraphs below the results table, under a heading such as "What this says about PatchMaster Next".
- Verifiable: yes.

**7. Minor. site/index.html:237-241. Evidence is filed under "Not done yet".**
- Quoted: "Real recordings in this page: eight public ones ... came back identical in Chromium."
- This is a positive result, placed in a list of gaps, and is missing from "What has been checked" (line 194), where a reader would look for it.
- Fix: move the Chromium result to "What has been checked". Leave under "Not done yet" only: "Real recordings in this page in Firefox or Safari."
- Verifiable: yes.

**8. Minor. site/index.html:128 and :148. The opening leads with the tool, and a definition arrives for a word not yet used.**
- The first sentence says what the tool does; the problem is the second sentence. README.md and review.md both put the problem first.
- "What 'lossless' means here" (line 148) is the only occurrence of the word in the page, so it defines a term the reader has not met.
- Fix: open with "A recording shared as NWB can be valid and still have lost...". Then either use "lossless" in that paragraph, or retitle the section "What is claimed".
- Verifiable: yes.

## Checked and found right

- **review.md:** scope precedes the file counts; weaknesses precede the test commands, so the reader knows what to aim at; provenance last is harmless. Each claim carries its limit in the same row. The short-path bullets use commands explained later, but line 12 says so and links there.
- **README.md:** problem, fix, definition of "lossless", state and main caveat all come before any evidence. The "Why" figures precede the table they come from, and are linked to it. I counted that table: three dandisets asked about units, six with no usable starts, two more with some overlap. It matches.
- **docs/status.md:** one job per section, the round trip before the interpretation in each format, and limits beside what they limit. No finding.
- **docs/validation.md:** claim → how to check → what was checked → what that does not cover → not done. Sound. The limit of the round trip (lines 61-62) comes directly after its evidence.
- **docs/demonstration.md:** result, meaning, how to repeat, table. No finding.
- **docs/demonstration-zenodo-patchmaster.md:** selection method and refusals come before the tables. No finding.
- **site/index.html:** the live demonstration comes before the explanation, and the early-version warning directly after it. The remaining order is sound.

## Not checked

- I did not run commands, open the page in a browser, or test whether links resolve. The page's order was judged from its HTML.
- I came across no earlier review, transcript or other role's report. The context I was started with did include the repository's AGENTS.md and recent commit titles; I used neither as evidence.
