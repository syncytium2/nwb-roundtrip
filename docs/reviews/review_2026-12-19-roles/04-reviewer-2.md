GRANT 4 MISMATCH — missing Grep, Glob; holds no forbidden tools (held: Read, Bash, SubagentHandback). I did all searching through Bash, and no check was skipped because of the gap.

Method: I made five scratch copies of the snapshot in /private/tmp/claude-501/s/350085445281/scratchpad/mb1/04. One was unchanged and four each had one deliberate fault. I ran the project's own checks on each, then tried damaged, edited and rescaled files. Every result below is from a run unless marked "read". `git status` in the snapshot was clean afterward. Line numbers in review.md are counted from its printed text and may be off by one.

## Findings

**1. BLOCKING. "A file cut short converts and comes back as it was" is false for PatchMaster bundles.**
- Where: docs/review.md, about line 60: "**A damaged original stays damaged.** A file cut short converts and comes back as it was; the tool says it is cut short where the header shows it, and repairs nothing."
- Evidence: I cut fixtures/simulated-lp.dat twice, to half its length and by its last 4,000 bytes. `verify` gave `FAIL ... read 240256+6028 past end of 124188-byte buffer` and `0 of 1 identical`, and the same error for the second file. `convert` flagged both `cannot-convert`. A truncated ABF (05210017_vc_abf1.abf cut to 700,000 bytes) behaves as the sentence says, including the "cut short" remark.
- The only test of a file cut short is for ABF (test/abf.test.ts:132). The sentence generalizes it to both formats.
- The error is also a raw buffer message. It never says the file is cut short.
- Fix: "An ABF file cut short converts and comes back as it was... A PatchMaster bundle cut short is refused, because its trees are at the end of the file." Add it to the "Refused" row. Best also to give the `.dat` error a plain message and a test.
- Verified: yes.

**2. BLOCKING. The export evidence says the sweeps' starts agree. For 159 of 520 sweeps they were not checked and are invented.**
- Where:
  - docs/validation.md:139-141: "520 sweeps in 113 ABF files: every sample, the rate, the units, the sweeps' starts and each command in the epoch table agree with the NWB file"
  - README.md:216-217: "every sample, the rate, the units, the sweeps' starts", with "yes" in every row
- Evidence: I tallied `sweepStarts` in the .json files beside the exported ABFs. "not known; the sweeps are placed end to end" covers these sweeps:

| Dandiset | Sweeps with starts not known |
|---|---|
| 000008 | 80 of 80 |
| 000292 | 14 of 14 |
| 001281 | 13 of 13 |
| 001545 | 16 of 16 |
| 001750 | 28 of 28 |
| 001789 | 6 of 6 |
| 000043 | 2 of 46 |

- That is six of ten dandisets entirely. tools/export_check.py compares starts only `if real and c == 0`, and `real` is read from the exporter's own .json. When the exporter says "not known", the check is silently skipped.
- For 000043 the NWB file does give two distinct starts, 469.176 s and 486.354 s. The sweeps overlap by the planned length, so the exporter drops the second start. "Not known" is the wrong description there. 001750 also has three distinct starts in the file (0, 2 s, ...).
- Fix: say "the sweeps' starts where the NWB file gives usable ones (361 of 520 sweeps; the other 159 are placed end to end and the .json says so)". Add a column to the README table. Make export_check print how many starts it compared.
- Verified: yes.

**3. MAJOR. Claim 3 says the SI samples "are right". For PatchMaster, no check offered to the reviewer can fail when they are wrong.**
- Where:
  - docs/review.md:12: "its samples in SI units are right", unqualified and covering both formats
  - docs/review.md about 57 and docs/validation.md:123 say PatchMaster samples have not been compared with another reader
- Evidence: two faults put into src/dat.ts in scratch copies.

| Fault | verify | convert's self-check | restore_check.py | recipe_check.py | pynwb-validate | npm test, beyond the stale-build test that any source edit trips |
|---|---|---|---|---|---|---|
| Scale factor x1000 | 1 of 1 identical | identical | "all comparisons hold" | 1 of 1 | no errors | 1 failure (hard-coded 1e-13 in dat.test.ts) |
| Every series starts one sample late | 1 of 1 identical | identical | "all comparisons hold" | 1 of 1 | no errors | 1 failure, by a byte count in the unbundled test; the bundle's own sample test passed |

- I also edited a finished NWB file, setting `conversion` to 1e-9 and every start time to 999 s. `restore` succeeded, and restore_check.py still said "all comparisons hold".
- So the 166, 12, 6 and 1 PatchMaster round trips say nothing about claim 3. Only the one simulated fixture does, through a few hard-coded values.
- A passing assertion is aimed at the wrong thing. test/dat.test.ts, "the first sample is the int16 at the trace's offset in the original", takes that offset from the `segments` table the converter wrote. It compares the converter with itself. Flip it to a literal offset and literal sample values rather than adding a sibling.
- Fix: scope claim 3: "for ABF, its samples in SI units agree with pyABF's; for PatchMaster they have not been checked against another reader". In the test table, say that the restore_check row tests bytes only. A PatchMaster comparison with another reader on the public files would close the gap.
- Verified: yes.

**4. MAJOR. pyABF is called "independent", but the converter's ABF reader was written from pyABF.**
- Where:
  - README.md:270-271: "Its field offsets are Axon's, taken from the pyABF project's reading of them ... and pyABF is the independent reader the ABF conversion is checked against" (both halves in one sentence)
  - tools/abf_check.py:1: "checked against pyABF, an independent reader"
  - docs/review.md row "The samples as numbers", docs/validation.md section 4 ("against another reader") and site/index.html:194 cite the agreement without the caveat
- Evidence (read): the header of src/abf.ts says the offsets are "as pyABF's headerV1.py and abf2/*.py give them". src/abfStimulus.ts says the step rules are "as pyABF's waveform.py applies them". An error in pyABF's offsets, scaling or epoch rules would be copied and then confirmed. The 1,341 command series agreeing with `sweepC` is the most circular case.
- The check still catches slips in copying the rules.
- Fix: call it "a consistency check against pyABF, from which the field offsets and step rules were taken". Say so in review.md's weakest list. Neo is already used for the export; running it on the 83 originals would be a second check. I did not establish how independent Neo's own reader is.
- Verified: yes, by reading.

**5. MAJOR. The export check cannot see lost sweeps or wrong stimulus pairing, because it takes the series list from the exporter.**
- Where:
  - docs/review.md row "The export": "every ABF agrees in pyABF and Neo"
  - README.md:217: "every sample"
- Evidence: two faults put into src/exportAbf.ts, then export_check.py run on 000292, 000148 and 001281.
  - Dropping the last sweep of every run longer than 3 sweeps: all ABFs "agree". The sweep counts fell from 14 to 13, 43 to 39 and 13 to 12, and nothing was flagged. **All 88 tests also passed.**
  - Giving each recording another recording's stimulus: all ABFs "agree" for all three files. One unrelated-looking export test failed.
- The allowed error is also the exporter's own `largestChange`. For 000934 as integers that is 1.43 pA, shown in the README only as "yes, either way".
- In fairness, I counted series independently. In the project's real output, every acquisition and stimulus series of all ten files is present. The result is right; the check just could not have shown otherwise.
- Fix: have export_check list the NWB file's patch-clamp series itself, and require each to be in an ABF or in a stated left-out list. Re-derive the pairing from sweep number and electrode. Put the largest change in the README table. Until then, say "every sample that was exported".
- Verified: yes.

**6. MAJOR. "Provably, the recorded factual material" does not follow from the hash.**
- Where: README.md:38-39 and site/index.html:148: "What you share is then, provably, the recorded factual material and not a reading of it."
- Evidence: I zeroed 10,000 samples of the fixture and then converted it. `verify`, `convert` and the script carried in the file all reported it identical, "SHA-256 as recorded for the original". The hash is written by whoever converts. It proves the rebuild matches the file that was given to the tool, not that the file is what the rig wrote.
- An NIH-minded reviewer will attack this sentence first.
- Fix: "What you share then includes the file you converted, whole, and anyone can check that. Whether that file is what the rig wrote is for you to vouch for."
- Verified: yes.

**7. MAJOR. "Lossless even for ... file versions it has not seen" contradicts the refusals.**
- Where: README.md:71-72 and site/index.html:161.
- Evidence: PatchMaster Next 1.6 and later is refused by name (test/next.test.ts:28, README.md:239). A `.dat` whose trees cannot be read does not go into the leftover bytes; it fails (first finding). The catch-all works only after the trees parse. The sentence also breaks the project's rule against saying lossless for a kind of file not run.
- Fix: "Header fields the tool does not understand are kept too. A file whose layout it cannot read is refused, not converted."
- Verified: yes.

**8. MINOR. The headline round-trip count has less power than it looks, and the reader is not told.**
- Where: docs/review.md claim 1 and the "84 of 84" line.
- Anything not called a sample is carried verbatim, so a byte comparison passes however badly the file was understood, provided it parses. The faults in the third finding show this.
- The "In series" column of docs/demonstration.md (for example 74.3% for 171116sh_0015.abf) is the only hint, and review.md never points to it.
- Fix: one sentence under claim 1: "This shows nothing was lost. It does not show the samples were understood; the comparison with pyABF is for that."
- Verified: yes.

**9. MINOR. "In pyABF and Neo" overstates the command check.**
- Where: docs/validation.md:139-141 and README.md:216-217.
- Evidence (read): the epoch-table loop in tools/export_check.py uses only pyABF's `sweepC`. src/exportAbf.ts shapes the epoch table around pyABF's own reading (comments: "in an ABF 1 file pyABF takes the second output's holding level from the first output's second epoch"). That makes the agreement partly built in.
- Only five of the ten dandisets (000008, 000148, 000934, 001281, 001750) have a command in the epoch table.
- Fix: "each command in the epoch table agrees in pyABF (Neo was not asked)", and note the accommodation. It bears directly on opening a file in Clampfit.
- Verified: yes.

**10. MINOR. For ABF 1, command agreement covers the epochs only.**
- Where: docs/validation.md:120-121, "The command waveforms the tool makes for step protocols agree with pyABF's", and README.md:246 ("1,341").
- Evidence: 67 of the 1,341 are ABF 1. abf_check.py leaves out the stretches before and after the epochs, because pyABF's holding level is judged wrong there. The decision record says this; the two documents do not.
- I also checked whether any of the 1,341 were silently skipped. None were.
- Fix: add "(for the 67 ABF 1 series, over the epochs only)".
- Verified: yes.

**11. MINOR. The bridge "confirmed" is arithmetic plus a memory.**
- Where: docs/review.md about 56 ("an assumption confirmed on one rig") and README.md:251.
- Evidence (read): the stored value equals the stored fraction (0.95) divided by the stored conductance, which is internal consistency. The confirmation is the author's recollection. docs/validation.md:152-153 says "from memory, not a written note"; review.md and README do not.
- Fix: "consistent on one rig with the experimenter's memory of the setting".
- Verified: yes, by reading.

**12. MINOR. The reviewer's expected counts rest on an unpinned clone.**
- Where: docs/review.md:24-28 clones pyABF's current head, then promises `84 of 84` and "83 of 83". README.md:271 names commit 3ad9cd6f.
- Fix: give the commit to check out, or say the count holds for that commit.
- Verified: by reading; I did not clone.

## Checked and found right
- The unchanged copy gives `88 passed`. The fixture round-trips, restores, rebuilds from its own script and validates.
- The byte claim has a real alarm. The comparison is on SHA-256 of files written to disk, and the test that changes one sample gives a different hash.
- 1,341 command series over 83 ABF files: reproduced exactly.
- 520 sweeps, 113 ABF files, and the sweep and ABF counts for each of the ten exported dandisets: reproduced from the output files.
- A truncated ABF converts, comes back identical and is announced as cut short.
- The limits on AI readers, the private recordings, Clampfit and the page are stated plainly.

## Not checked
- The full 83-file `verify` and abf_check.py runs, and anything in a browser (other roles' work).
- The private recordings (166, 12, 2 and the crashed one), and the six public PatchMaster files, which I did not download.
- Whether any PatchMaster SI value is actually wrong. I show that the evidence could not reveal it, not that it is.
- Clampfit.
