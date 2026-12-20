GRANT 8 ok — Read, Grep, Glob

(I also hold SubagentHandback, used only to deliver this report. I hold no editing tool.)

**Breach of the round's rules, to record in the ledger.** I read the brief and /Users/tonydefazio/Developer/nwb-roundtrip/docs/review.md (the 0.7.0 copy) in the same step, so I opened a file in the forbidden folder before I had seen the rule. I opened nothing else there. That repository's AGENTS.md was also loaded into my context at the start. So I was not a perfectly cold reader of docs/review.md. Every finding below is on the artifact copy. I saw no earlier review or other role's report.

All paths are under /private/tmp/claude-501/s/350085445281/scratchpad/round2/artifact .

# Findings

No blocking finding. Four major, ten minor. "Verified" means I could check it against a source.

## Major

**1. README.md:77-78. AI readers are presented as readers, with no mention of AI.**
- Quote: "including a rebuild by readers given only an NWB file."
- A stranger takes this to mean that people did it. They were AI agents. docs/review.md:48, docs/validation.md:67-86 and the page (lines 189-191) all say so, but the README does not.
- Evidence: a search of README.md for "Claude", "AI" and "agent" returns nothing. Verified: yes.
- Fix: "including rebuilds by AI agents given only an NWB file; no person outside the project has done one yet."

**2. README.md (whole file) and site/index.html:243. Who wrote the code is absent or under-stated.**
- Page footer quote: "Written by Tony DeFazio, with Claude."
- docs/review.md:112 says Claude "wrote code, tests and documents under his direction". A reader of the footer alone credits the code to Tony DeFazio and may not know what "Claude" is. A reader of the README alone never learns an AI took part, and README.md:280-282 says only that files are "written for this tool".
- Verified: yes.
- Fix: put the docs/review.md sentence in the README, and in the footer write "By Tony DeFazio, with Claude (Anthropic's AI), which wrote code, tests and documents under his direction."

**3. docs/review.md:30, with docs/validation.md:46-47 and site/index.html:179-181. The 178 may count recordings twice, and their owner is not clear.**
- Quotes: "178: 12 listed by hash, 166 given only as a count"; "PatchMaster recordings found on one lab computer".
- A reader takes 12 and 166 as separate files. No document I read says so. The 166 span PatchMaster v2x73 to v2x91, 2013 to 2021. The 12 are from March 2020, v2x90.1, inside that range, and docs/demonstration-pna-2020.md:6 says those twelve appear as 26 files in the author's folders.
- On the page, "one lab computer" sits under a row named "Tony DeFazio's", so it reads as someone else's lab. Only docs/status.md:7 says "the lab's", without naming which lab.
- Verified: the ambiguity, yes; whether they overlap, no.
- Fix: say whether the 12 are among the 166 and whether the 166 are distinct recordings. If unknown, do not add them. Write "on one computer of the DeFazio lab", if that is what it is.

**4. docs/review.md:8-9 against 81-86. The reader is told to review one commit and given commands that fetch another.**
- Quote: "Review the commit you were sent, and name it in what you write: `git rev-parse HEAD`."
- The commands clone the default branch and never check out a commit. A reviewer who follows them reviews whatever is newest, and `git rev-parse HEAD` then names that commit. The expected "95 passed" can also stop matching.
- Verified: yes; there is no `checkout` in the file.
- Fix: add `git checkout THE_COMMIT_YOU_WERE_SENT` after the `cd`, before `npm ci`.

## Minor

**5. docs/review.md:104. An undefined number in the export row.**
- Quote: "Some stop and ask a question first; 002134 is refused, as it should be."
- "DANDI" and "dandiset" appear nowhere in docs/review.md, so "002134" is a bare label and "the files we used" has no source. Verified: yes.
- Fix: "Eleven public files from DANDI, the NWB archive. Ten are exported, some after a question; the eleventh holds no patch-clamp recording and is refused, as it should be."

**6. docs/review.md:20. The claim reads as two independent confirmations.**
- Quote: "agree with two other readers, pyABF and Neo."
- The correction comes at lines 41-43. A reader who stops at the claims takes away more than is meant. Verified: yes.
- Fix: add "(pyABF is where our field offsets came from, so Neo is the independent one)".

**7. docs/status.md:9. A sentence that reads as false.**
- Quote: "None of these is a lab's own recording", of the 83 pyABF files.
- pyABF's own data/readme.md lists protocols such as "Apply ACh with imaging (VC) 2" and "FICurve_Hyperpolarizing_KL". To a patch-clamp reader these look like labs' recordings. Verified: partly; provenance is inferred from the names.
- Fix: say what is meant, for example "They are another project's sample files, some of them re-saved or modified, not a lab's recordings as they came off the rig", if that is so. Otherwise cut the sentence.

**8. README.md:133, 136, 152, 194. One region's time zone in commands meant to be copied.**
- Quotes: `--utc-offset -05:00`, `--time-zone America/New_York`.
- A reader elsewhere who copies these gets wrong absolute times, accepted as "as you chose", and the round trip still passes (docs/validation.md:190-191 says a wrong answer leaves it untouched). docs/review.md uses `YOUR/ZONE`, and the page adds "the place where the rig was". The README's command block has neither. -05:00 is also wrong in US Eastern summer. Verified: yes.
- Fix: use `YOUR/ZONE` in the README block, with one line giving two examples from different countries.

**9. README.md:36-50, site/index.html:113 and 151-154. A US policy with no country named.**
- Quote: "What it is for: sharing data as NIH asks."
- "NIH" is never expanded and the United States never mentioned. A reader elsewhere may conclude the tool is not for them, though nothing in it is specific to the US. Verified: yes.
- If the setting is deliberate, keep it. Write "the US National Institutes of Health (NIH)" at first use and add one sentence saying the same need exists wherever raw data are to be shared.

**10. README.md:273. "Where the readers come from" uses "readers" in a third sense.**
- Elsewhere in the README "readers" are people (line 98), the AI agents (line 78) and other programs. Here it means the source files that parse recordings. Verified: yes.
- Fix: "Where the file-reading code comes from."

**11. docs/review.md:59-60. A test that cannot be done from what is written.**
- Quote: "one made with `--samples integers` (it begins `ABF `)".
- It does not say that the first four bytes of the file are meant, or how to look. It asks for exported files without saying where the commands are.
- Fix: "(the file's first four bytes are `ABF` and a space)", and link docs/export-dandi-files.md there.

**12. docs/review.md:100. The check at the end is left to the reader.**
- "Expect: The SHA-256 of your original" does not say what a SHA-256 is or how to get one. The row also omits that `convert` writes the `.nwb` beside the recording (src/cli.ts:222). Verified: yes.
- Fix: say that a SHA-256 is a fingerprint of a file's bytes, give `shasum -a 256 FILE`, and name the output.

**13. README.md:54-70, 88-96, 113-123. Field names before concepts.**
- The section on how it stays lossless introduces `residual`, `residual_runs`, `segments`, "pulsed" and "telegraphs"; the last two are never explained. "Fixture" is used at line 80 without a definition, and "epoch" at line 17.
- Fix: lead with the plain words the page already uses ("a block of leftover bytes"), gloss "telegraphed" as "reported by the amplifier to the recording program", and replace "fixture" with "simulated file".

**14. site/index.html:111 and 243. "born 2026-12-17".**
- "Born" is explained only in a hover title, which a phone does not show. docs/review.md never says the project is two days old at this version, which a reviewer would want among its weaknesses. Verified: yes.
- Fix: "first commit 2026-12-17", and one line in docs/review.md's list of weaknesses.

# Verdict for each section

"Undefined" means used there without a definition. HEKA, sweep, clamp and bridge balance are ordinary words to a patch-clamp reader, but not to a reviewer from software or data archiving.

| Section | Undefined at first use | Can a cold reader follow it? |
|---|---|---|
| docs/review.md, opening and claims | SI units; pyABF and Neo are called "readers" and not introduced | yes, but see finding 6 |
| docs/review.md, how many files | none | yes, but see finding 3 |
| docs/review.md, weakest | bridge balance, field offsets | yes for the field; partly for others |
| docs/review.md, what would help | "begins `ABF `" | partly, finding 11 |
| docs/review.md, read and refused | none; "bundle", "big-endian" and "interleaved" are glossed | yes |
| docs/review.md, test it | 002134, SHA-256 | partly, findings 4, 5, 12 |
| Page, opening and demonstration | series, SHA-256 (its use is explained) | yes |
| Page, version notice | command waveform, step protocol | partly; add "the voltage or current the rig was told to apply" |
| Page, what lossless means, why, NIH | NIH | yes |
| Page, how it works, check it yourself | HDF5 | yes |
| Page, what has been checked | GnRH, AXENGN, Fetchex | yes |
| Page, what is not covered | bias current, bridge balance | yes for the field |
| README, opening to demonstration | epoch, pulsed, telegraphs, fixture, `residual` | **no: three or more undefined terms, README.md:54-96** |
| README, extension table | C-fast fields, junction potential | yes for the field |
| README, use | none that stops a reader | yes, finding 8 |
| README, NWB to ABF | epoch table | yes; "none" is defined under the table |
| README, what is and is not done | telegraphed | yes |
| docs/validation.md | synch and epoch terms, float32 rounding | yes; the clearest of the long documents |
| docs/status.md | `sRsOn`, `sRsValue`, `sGSeries`, C-slow, synch array, residual, trees | **no: far more than three, in table cells up to a paragraph long.** The README calls it the full record, so this is tolerable if docs/review.md never sends a reader there first, and it does not |
| docs/export-dandi-files.md | none; the options are explained after the commands | yes |
| Both demonstration documents | `patchmaster-bundle` | yes |

By the rule of three undefined terms my checklist marks the two "no" rows as blocking for that section. I do not rate them as blocking the release: docs/review.md, the main deliverable, has no such section.

# The page's figures

Judged from the code (site/index.html and src/page.ts), not from a render. What a cold reader should see:
- **The recording:** one current or voltage trace against time, with units and end values, above a bar that is mostly blue.
- **The NWB file:** the same trace, then a list of what is in the file.
- **Converted back:** a green line saying it is identical, two matching SHA-256 values, the same bar, the same trace.

No false friend found. The trace has time across and the measured value up, as a patch-clamp reader expects. The bar resembles a progress bar, and its caption says it is not one. The trace is a filled band between the least and greatest value in each column, which nothing on the page says; on a noisy recording it will look like a thick line, as in acquisition programs.

# Checked and found right

- docs/review.md says early what the round trip does not show (lines 17-18), and puts the two most useful requests first.
- "Lossless" is denied for `export` in docs/review.md:22-23 and README.md:212.
- The AI readers are plainly identified in docs/review.md, docs/validation.md and the page.
- Quoted outputs exist in the code: `all comparisons hold` (tools/restore_check.py:156), `agrees` (tools/export_check.py:195).
- docs/review.md:100 describes `how_to_rebuild` correctly: words first, then the script (src/nwb.ts:53-97). I could follow those words without knowing the original format.
- Sentence case throughout. I noticed no "data" used as singular and no British spelling, but did not search for them systematically.

# Could not check

- Nothing was run and no page was rendered. Layout, legibility and the questions shown after loading a file are unverified.
- Whether the 12 and the 166 overlap, and where the pyABF files came from.
- I read docs/adr only through searches, not whole.
