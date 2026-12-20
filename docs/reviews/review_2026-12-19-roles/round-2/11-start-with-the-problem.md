GRANT 11 ok — Read, Grep, Glob
(I also hold SubagentHandback, used only to deliver this report. I hold no editing tool.)

**About the run.** I requested `docs/review.md`, `README.md` and `site/index.html` from `/Users/tonydefazio/Developer/nwb-roundtrip` in the same batch as the brief, before I had read that the brief forbids that folder. They were the 0.7.0 copies. I discarded them. Every finding and quotation below comes from the artifact folder. I opened no earlier review or other role's report. I ran no commands, because my grant has none.

Paths below are relative to `/private/tmp/claude-501/s/350085445281/scratchpad/round2/artifact/`.

**Arc used:** the problem → what it costs → the method → what the method gets wrong → the fix → the evidence → the residual risk. For `docs/review.md` I adapted it to a reviewer's guide: why it matters → what is claimed and for which files → evidence → weaknesses → how to test → what we ask of you.

## Spines (one claim per section)

**docs/review.md**
1. Opening: valid NWB can lose how to read a recording; this tool carries the original along.
2. Short on time: run your own recording and rebuild one original.
3. Claims: the bytes return, the file alone suffices, it is valid NWB, and `export` is not lossless.
4. Counts: 90 files can be run by you; 181 are not public.
5. Weakest: PatchMaster evidence and scaling, pyABF dependence, amplifier settings, no outside person, no Clampfit.
6. Asks: six things would help.
7. Read and refused: which formats are in scope.
8. Test: commands and expected results.
9. How it was written: with Claude.

**README.md**
1. Opening: conversion is lossless, defined as byte for byte.
2. State: 0.7.1, early, not reviewed.
3. ABF command waveforms exist for step protocols only.
4. Why: valid NWB can lose essentials; eleven DANDI files show it.
5. NIH: the deposit can carry the original.
6. Mechanism: every byte goes to one of two places.
7. Demonstration: 84 public or simulated files return.
8. The file explains itself.
9. The extension's fields.
10. Use.
11. `export` makes new ABF files, checked on ten NWB files.
12. Done and not done: PatchMaster samples are not compared, among other gaps.
13. Where the readers come from.

**site/index.html**
1. Opening: the original can be rebuilt; NWB can otherwise lose how to read it.
2. Live demonstration: it comes back.
3. Early version, with limits.
4. Meaning of "lossless".
5. Why, with the eleven files.
6. NIH.
7. How it works.
8. Check it yourself.
9. What has been checked.
10. What the round trip does not cover, and what is not done.
11. Use it.

## Findings

| # | Location | Issue | Severity | Suggested fix | Verified against a source |
|---|---|---|---|---|---|
| 1 | `README.md:25-27`; the same sentence at `site/index.html:148` | **The evidence for the problem does not match the table it links to.** The text says "in six the sweeps' start times are missing, all the same, or closer together than the sweeps are long". The table at `README.md:238-250` gives seven: "none in the file" for 000008, 000292, 001281, 001545 and 001789; "overlap" for 001750; "2 sweeps overlap" for 000043. The sweeps of those seven add up to the stated 159 only if 000043's two are counted (80+14+13+16+6+28+2). This is the only evidence offered for the problem, so it is the first number a reader will check. | major | Say "in seven", or "in six for every sweep, and in a seventh for two sweeps". Change both places. | yes, by counting the table; I did not open the NWB files |
| 2 | `README.md:3-27` | **The cold open is the fix, not the problem.** The reader meets "Lossless conversion", the SHA-256 check, the release state and an ABF waveform limit before "Why" at line 21. The page and `docs/review.md` both now state the problem in their opening paragraph; the README does not. | major | Put one or two sentences of the problem directly under the title, before the definition of lossless. The page's wording at `site/index.html:122` would serve. | yes |
| 3 | `docs/review.md:11-12`, against lines 67-73 and 97-100 | **The first request arrives before the reader can act on it.** "run it on a recording from your own rig, and rebuild one original with your own code" has no command and no link. Whether the reader's file is supported comes 60 lines later, and the commands come at lines 99-100. This paragraph is for the reader least likely to get that far. | major | Put the `verify YOURS` command in that paragraph, with links to "What is read, and what is refused" and to the own-code row under "Test it". | yes |
| 4 | `docs/review.md:54-105` | **The asks come before the scope and the tests they depend on.** "What would help most" uses converted files, `--samples integers`, `--samples floats`, and files that are "refused". Conversion and refusal are explained only in the two sections after it. The roadmap at lines 5-6 ("what is claimed, where we think it is weakest, and how to test it") names neither the asks nor the scope section, so the deviation is unstated. | major | Order: claims → what is read and refused → counts → weakest → test it → what would help most → how it was written. The short-on-time paragraph keeps the main asks at the top. Update the roadmap sentence to match. | yes |
| 5 | `docs/review.md:16`, against lines 71-73 | **The first claim is stated without its scope.** "A PatchMaster (`.dat`) or Axon (`.abf`) recording ... is byte for byte the original" has no exception there. Refusal of PatchMaster Next 1.6 and later and of cut-short PatchMaster files comes 55 lines later. | minor | Add "of the kinds listed under What is read, and what is refused", with a link. Moving that section up, as above, also helps. | yes |
| 6 | `README.md:257-271` | **The main limits come last, after a side product.** Line 14 tells the reader to see "What is and is not done" before relying on the tool, but it sits behind the extension's field list, the full usage text and the `export` section. That the PatchMaster samples are "not compared" with another reader first appears at line 262. The evidence section (lines 75-96) mentions the ABF comparison and is silent on PatchMaster. | major | Move "What is and is not done" to directly after "The demonstration". Make the mention at line 14 a link. Add one sentence to the demonstration section saying that PatchMaster samples have not been compared. | yes |
| 7 | `README.md:17-19` | **A narrow limit is placed before the reader can judge it.** The ABF waveform paragraph uses "epoch", "the protocol's table" and `scan` before the problem, the method or the commands. It is also singled out over a weightier limit, the uncompared PatchMaster samples. | minor | Move it to "What is and is not done", where the Command waveform column already covers it. If one limit stays at the top, use the PatchMaster one. | yes |
| 8 | `README.md:72-73` | **This paragraph has no job where it stands.** The note on PatchMaster's half-sample time offset is in "How it stays lossless" but concerns how a start time is interpreted, not how bytes are kept. | minor | Move it to `docs/status.md`, which has a start-time row for ABF and none for PatchMaster. | yes |
| 9 | `docs/review.md:35-50` | **The weakness list does not lead with the weightiest.** Its first item repeats the table just above it ("as the table shows"). The next one, that a wrong PatchMaster scale "would pass the round trip, the rebuild and the validator", is the one that could make a converted file scientifically wrong. "No person outside the project has rebuilt an original" is fifth, though line 11 makes it one of the two main requests. | minor | Lead with the PatchMaster scale, then the absence of an outside rebuild. Fold the first item's download note into the counts section. | yes |
| 10 | `docs/validation.md:172-174`, absent from `docs/review.md:50` | **A known past failure of the checking method is out of the reviewer's path.** Version 0.7.0's `export` wrote some commands up to 1.4 pA off, and the check "took its tolerance from the export's own statement and passed them". A reviewer deciding how far to trust `export_check.py` needs this, but the guide's export bullet mentions only Clampfit. | minor | Add one sentence to that bullet, linking to the validation section on `export`. | yes |

## Checked and found right

- **`docs/review.md` opening:** the problem comes first (lines 3-5), before claims or commands. Counts precede weaknesses, so "as the table shows" is intelligible when it arrives.
- **The page:** the problem is in the first paragraph and the live demonstration follows at once. The limits card comes straight after it and links down to the limits. Evidence precedes limits, and "Use it" comes last, which is reasonable because a visitor can already load a file at the top. I recommend no reordering.
- **"Why" before NIH:** right in both the README and the page; the general problem precedes the policy use.
- **"Three state a unit their numbers cannot be in":** matches the table (000008, 001281, 001545).
- **`docs/validation.md`:** claim, how to check, what was checked, what is not covered, not yet done. This order suits a record.
- **`docs/status.md`:** a reference table with no argument to order. Keeping it out of the README is right.

## Not checked

- The page as rendered; I read its source only.
- The sweep start times in the DANDI files themselves; the count of seven rests on the README's own table.
- Whether the quoted commands and counts are correct; that belongs to other roles.
