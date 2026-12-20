GRANT 3 ok — Read, Grep, Glob

(I also hold SubagentHandback, which only delivers this report. I have no editing tool and no shell, so everything below was read, not run.)

About the run: my first file listing used the default directory and returned file names from /Users/tonydefazio/Developer/nwb-roundtrip, which the brief puts off limits. I opened nothing there. Everything below comes from the artifact copy and the sources folder.

"Verified: yes" means I checked the finding against a source.

## Findings

**1. MAJOR. The count of files with bad sweep starts is six in the prose and seven in the table.** Verified: yes
- Where: README.md:26-27 and site/index.html:148.
- Quoted: "in six the sweeps' start times are missing, all the same, or closer together than the sweeps are long". Both link to the README table as the list.
- Evidence:
  - The table (README.md:240-249) shows five files as "none in the file": 000008, 000292, 001281, 001545, 001789. It shows 001750 as "overlap" and 000043 as "44 agree; 2 sweeps overlap". That is seven.
  - sources/abf-from-dandi/000043/000043_002_Chirp_20s_DA.json says "the NWB file's starts are closer together than the sweeps are long". Its starts are 469.18 s and 486.35 s, for a 20 s chirp by its name.
  - The README's own "159 of the 520 sweeps" includes those two sweeps (80+14+13+16+6+28+2).
- Fix: in both places write "in seven, the start times of some or all sweeps are missing, ...". Or write "in six ... for every sweep, and in a seventh for two sweeps".

**2. MAJOR. "178 not public" adds two PatchMaster sets that no document says are separate.** Verified: the gap, yes; whether they overlap, no (the recordings are private)
- Where: docs/review.md:30 ("178: 12 listed by hash, 166 given only as a count") and README.md:262 ("178 not public").
- Evidence:
  - The 166 are "found on one lab computer", v2x73 to v2x91, 2013 to 2021 (status.md:7).
  - The 12 are the author's own recordings of March 2020, v2x90.1, which falls inside that range.
  - docs/demonstration-pna-2020.md:6 says the twelve appear in his folders as 26 files, some under a second name.
  - status.md, validation.md and the page list the sets separately and never say whether the 12 are among the 166. If they are, the total is 166.
- Fix: check by hash. Then either say "none of the 12 is among the 166", or give the true number of unique files. If it cannot be checked, drop the sum and say the sets may overlap.

**3. MAJOR. Each NWB file with a bridge value says "Confirmed on one rig"; the documents say only "consistent" and "an assumption".** Verified: yes
- Where: src/datAmp.ts:80 (`BRIDGE_ASSUMPTION`, the sentence written into the file): "Confirmed on one rig: ... he confirms the bridge was set to 95 percent (2026-12-18, from memory, not from a written note)". The comment at src/datAmp.ts:68 also says "Confirmed on one rig".
- Against: validation.md:187-188 ("consistent on one rig"), status.md:19 ("Consistent on one rig") and review.md:45 ("The bridge balance is an assumption. Its support is Tony DeFazio's memory").
- The bridge decision record disagrees with itself. Its first amendment says the agreement "does not settle it"; its second says "The reading is confirmed on one rig".
- Why it matters: a reviewer who opens a converted file meets a stronger claim than review.md makes.
- Fix: change the sentence in the file to "Consistent on one rig", rebuild site/convert.js, and amend the decision record.

**4. MINOR. "Each 95 percent" claims more than the decision record does.** Verified: yes, against the record; not against the recordings
- Where: validation.md:185-186: "890 current-clamp series store a bridge that is not 0 ..., each 95 percent of the series resistance stored beside it". status.md:19 and src/datAmp.ts:68-69 are similar.
- Evidence: the bridge decision's amendment says "In every one looked at, `sRsFraction` is 0.95", without saying that all 890 were looked at.
- Fix: check all 890 and say so, or write "in every one looked at".

**5. MINOR. The page says DANDI's remarks go away "given those on the command line", but some of "those" cannot be given.** Verified: yes
- Where: site/index.html:199: "(subject, cell ID; as suggestions, experimenter, institution, keywords and a description). Given those on the command line, DANDI's only remark is ..."
- Evidence: `convert` takes only `--subject-id`, `--species`, `--sex`, `--age` and `--cell-id` (src/cli.ts:77-79). validation.md:148 has it right: "With subject and cell ID given".
- Fix: "With the subject and cell ID given on the command line, ..."

**6. MINOR. validation.md points to hashes in "the tables above", which hold none.** Verified: yes
- Where: validation.md:156-157: "Each came back identical, with the SHA-256 in the tables above."
- Evidence: no table in validation.md has a SHA-256. They are in demonstration.md and demonstration-public-patchmaster.md.
- Fix: link those two files. Naming the five recordings would help too, since no document says which three PatchMaster and two ABF 2 files were run in the page.

**7. MINOR. AGENTS.md and a decision record say PatchMaster Next 1.0 to 1.5 is read; the reviewed documents say 1.1 to 1.4 were never run.** Verified: yes
- Where: AGENTS.md:46 ("PatchMaster Next 1.0 to 1.5 writes PatchMaster's layout and is read") and the decision on refusing Next 1.6 ("Next 1.0 to 1.5 writes the layout of PatchMaster v2x90.3 and later").
- Against: review.md:73, README.md:263, validation.md:204 and demonstration-public-patchmaster.md:20-22. The last also reports HEKA's mention of a format change for versions 1.3 to 1.5.2.
- review.md:113 sends the reviewer to AGENTS.md.
- Fix: in AGENTS.md write "1.0.0 and 1.5.0 were run and are read; 1.1 to 1.4 were not run". Amend the record.

**8. MINOR. AGENTS.md is behind the evidence in two other places.** Verified: yes
- AGENTS.md:87-88 still lists "a real file from a lab" as to do for ABF. Two ABF 1.84 recordings from a lab have been run (status.md:9, validation.md:50).
- AGENTS.md:40 calls `simulated-lp.ext-0.1.0.nwb` "the test's file" for older layouts. There is also `simulated-lp.ext-0.2.0.nwb`, used at test/extension.test.ts:88.
- Fix: update both lines.

**9. MINOR. The C-fast decision and status.md count what looks like the same collection differently, with no explanation.** Verified: the mismatch, yes; its cause, no
- Where: the C-fast decision's table has "Bundles read (duplicates removed) ... 167" and "Series read 3,576". status.md:7 has "166 of 166 ... 151,529 series".
- Evidence: both describe one lab computer, v2x73 to v2x91, 2013 to 2021. The twelve recordings of March 2020 alone hold 15,691 NWB series, so the two documents probably mean different things by "series" (possibly a PatchMaster series against one NWB series per trace).
- Fix: amend the record to say what "series" counts there and why it has 167 bundles rather than 166. In status.md write "151,529 NWB series".

**10. MINOR. The decision on the page is out of date about real recordings in a browser.** Verified: yes
- Where: the record's Consequences: "A real recording in a browser is not tried, and the page says so."
- Against: five public recordings were run in Chromium (index.html:217, status.md:25, validation.md:155), and the page now says that.
- Fix: add an amendment.

**11. MINOR. status.md opens a row with "Round trip works" for kinds tried only on made-up bytes.** Verified: yes
- Where: status.md:7. The row is headed "any sample type, either byte order, interleaved traces" and its state begins "Round trip works". The end of the same cell says big-endian and interleaved files are "unit-tested on made-up bytes only; no real file tried".
- This sits badly with the AGENTS.md rule against claiming a kind of file without a real one. review.md:73 and README.md:268 have it right.
- Fix: take those two kinds out of the row's heading and give them their own row.

## Checked and found right

- **Versions:** 0.7.1 in package.json, src/nwb.ts, README, validation.md, both current demonstrations and both places on the page. Extension 0.3.0 and Python wrapper 0.3.0 agree. DEPLOYED.md says 0.7.0, as the brief expects.
- **ABF counts:**
  - 83 files are 15 ABF 1 (counted in demonstration.md) and 68 ABF 2.
  - The program names sum to 83 (74+3+2+1+3).
  - 84 with the simulated file. Two not public.
- **PatchMaster counts:** 6 public and 1 simulated agree everywhere. The public files' bytes sum to 23.1 MB.
- **Export:**
  - The table sums to 520 sweeps and 113 ABF files; the sources folder has one .json for each of the 113.
  - 361 and 159 sweeps sum to 520.
  - Three files with impossible units agree with the commands in export-dandi-files.md and the amended decision.
  - The eleven dandisets are the same in all places.
- **Tests:** 95 test definitions in test/, matching "95 passed" and "95 automated tests".
- **Commands and messages:**
  - Every option in the documents exists in src/cli.ts.
  - The quoted results `identical after the round trip` and `agrees` match the code.
- **Other figures:** the 1,341 commands (67 from ABF 1), 31 tags, 4 files with no sweep starts, and 82.2 of 89.8 MB in seven files agree wherever they appear.
- **Scope statements:** what is read, refused and not tried agrees across review.md, README, validation.md and the page. `export` is called not lossless, or not the round trip, wherever it is described.
- **Decision index:** every title and status I compared with its record matches.

## Not checked

- Nothing was run, so test results, reader agreement, hashes and the 700 MB figure are taken as written.
- I did not open the decision on where the page is served beyond its index entry.
- There is no project glossary in the artifact, so I compared terms only between documents.
- The private recordings behind the findings on the 178 total, the 890 bridge values and the 167 bundles.
