GRANT 4 MISMATCH — missing Grep, Glob; holds none (held: Read, Bash, SubagentHandback; searches were done with grep in Bash)

# Reviewer 2 (adversarial), nwb-roundtrip 0.7.1

**Nothing blocking.** The central byte-for-byte claim held wherever I attacked it. There are 3 major findings and 8 minor. "Verified" says whether I could check the finding against a source.

## Major

### 1. The export check passes an ABF whose stimuli are paired with the wrong sweeps, and no document says so
- **Where:** docs/review.md:104, "Ten are exported and each `agrees`"; README.md:264-271 (the list of what was checked); docs/validation.md:152-164.
- **Why it matters:** which command goes with which sweep is what an analyst needs from the ABF.
- **What the check can judge:** `tools/export_check.py` reads the pairing from the exporter's own `.json`. It tests that pairing only against `sweep_number` and the electrode. I ran it on all ten files:
  - It reports "0 pairs agree with the NWB file's sweep numbers" for 000025 (191 pairs), 000148 (86) and 001789 (6).
  - So 283 of the 562 pairs are not judged by sweep number. Electrode identity cannot separate two sweeps of one electrode.
- **The alarm does not ring:** in a copy of the 000025 output I exchanged the stimuli of two sweeps, in both the samples and the `.json` (`000025_004_Rac`, `ics__Rac__004` with `ics__Rac__006`; their samples differ). The check still printed "000025.nwb: agrees. 44 ABF files, 191 sweeps".
- **This has happened before:** it is the pattern of the 0.7.0 fault in validation.md:168-170, where the check took its tolerance from the export's own statement.
- **The real output is right where I could test it:** 000025 and 000148 carry NWB's `IntracellularRecordingsTable`, which states the pairs. All 191 and all 86 exported pairs agree with it, with no contradictions.
- **Fix:**
  - Make `export_check.py` compare pairs with that table when the file has one, and fail on a contradiction.
  - Add the exchanged-stimuli case as a test that must fail.
  - In the README and validation.md, say how many pairs were checked and against what. Say that for 001789 the pairing rests on names alone.
- **Verified:** yes.

### 2. The largest admitted weakness is presented without saying that the project could test it
- **Where:**
  - docs/review.md:54, "PatchMaster samples in SI units rest on our reading alone"
  - docs/review.md:114, which hands the comparison to the reviewer
  - docs/status.md:25, "No other reader's numbers have been compared"
  - README.md:17-18 and 97; docs/validation.md:130 and 208; site/index.html:219
- **Public readers exist:** pyHEKA is cited in these same documents, as the source of a test file and as having its own definitions of the newer layout. It returns samples from `.dat` bundles (`data * trace.DataScaler`, `FileFormat_common.py:690`). `campagnola/heka_reader` does too, but adds `ZeroData`. Thirty public PatchMaster files have already been run. No document says why the comparison was not made.
- **The documents also disagree with each other:** README.md:298-301 says the PatchMaster reading code was "tested against Igor Pro's reading of the lab's recordings" in cerebro. README.md:18 says the samples "have not been compared with another program's numbers". review.md does not mention the Igor comparison at all.
- **Fix:**
  - Best: run the comparison with pyHEKA on the public files and report it. Note that pyHEKA credits heka_reader, so those two are not independent of each other.
  - Otherwise: say that public readers exist and were not used.
  - Either way, make README.md:18 and review.md:54 consistent with README.md:298, for example "not in this repository; the copied reader was compared with Igor Pro elsewhere, which you cannot check".
- **Verified:** the existence of the readers and the contradiction, yes. The sample comparison, no: I tried to run pyHEKA against eight converted files, the command was refused by the permission system, and I did not work around it.

### 3. "Values worked out by hand" supports less than a reader will take from it
- **Where:** README.md:104, "our own tests hold the scale to values worked out by hand"; site/index.html:219; docs/status.md:24; docs/validation.md:131. review.md:55-56 adds "we wrote both the tests and the reader"; the others do not.
- **What the tests do** (`test/dat.test.ts:85-133`):
  - They overwrite the simulated fixture with a scale and, for the 32-bit cases, with counts. They then expect count times that scale.
  - That shows the multiplication is right and the field is read at the offset in HEKA's notes. It cannot show that the stored scale means what the tool takes it to mean in a real recording.
  - The extra comparison inside the test uses the repository's own `heka.ts`, on which the converter's plan also rests, so it is not a second reader.
- **Fix:** everywhere, say "on simulated data with scales we put in; this tests the arithmetic, not the meaning of the scale in a real recording".
- **Verified:** yes.

## Minor

### 4. The opening claim is stronger than the evidence given
- **Where:** docs/review.md:3, "can pass every validator and still have lost what says how to read them"; README.md:3 and 22-25; site/index.html:154.
- **Missing evidence:** no document says a validator was run on the eleven DANDI files.
- **What I found:** `pynwb-validate` reports no errors on all eleven. NWB Inspector 0.7.2 reports 886 issues in 9 of them, 3 critical, but no check it raised concerns units or sweep start times. So the point holds for those two validators. I did not run `dandi validate`.
- **"Lost" is not shown:** no original was available, so the missing start times may never have been in it.
- **The sample needs its limits stated:** export-dandi-files.md:3-6 explains how a file was chosen within a dandiset, not how the eleven dandisets were chosen. One of the eleven (002134) holds no patch-clamp series, so the counts are out of ten.
- **Fix:** name the validators and their results, replace "every validator", say how the dandisets were chosen, and say that one file each is an illustration and not a rate.
- **Verified:** yes.

### 5. "For patch-clamp recordings the repository is in practice DANDI" is unsupported, and the project's own evidence is against it
- **Where:** README.md:41; site/index.html:158.
- **Evidence:** docs/demonstration-zenodo-patchmaster.md lists three Zenodo records that together hold 168 PatchMaster `.dat` files. No source is given for the sentence.
- **Fix:** "DANDI is a repository for this kind of data, and takes NWB."
- **Verified:** the contradiction, yes.

### 6. "Checked with pynwb" is a read-back, not a check of the values
- **Where:** docs/status.md:55 (amplifier settings, "Checked with pynwb on two real recordings") and status.md:129 (pairing).
- **Issue:** pynwb returns whatever the tool wrote, so a wrong gain or a wrong pair would pass.
- **Fix:** say "read back with pynwb, which shows that they were written, not that they are right". If the settings were compared with something independent, name it.
- **Verified:** by reading; I found no independent reference named.

### 7. The bridge-balance evidence hides its denominator
- **Where:** docs/validation.md:186-189, "95 percent of the series resistance ... in every one looked at".
- **Issue:** 890 series are named, but not how many were looked at. The decision record (2026-12-18-49a8) does not say either, and gives one worked example. status.md:73 drops the qualifier and says "In the twelve recordings ... it is 95 percent".
- **Fix:** compute the ratio for all 890 series and give the range, or state the number examined. Correct status.md to match.
- **Verified:** the omission, yes. The recordings are not public.

### 8. Neo is called independent without its two limits
- **Where:** docs/review.md:26, "Neo is the independent one"; review.md:64; README.md:307; site/index.html:218.
- **Issue:** only validation.md:125 says that Neo takes part of its way of finding ABF 2 names and units from pyABF, and that no file has a signal-conditioner gain other than 1. An untested gain term is a possible scale error and belongs in the guide's list of weaknesses.
- **Fix:** add one sentence to review.md under "Agreement with pyABF is not independent".
- **Verified:** yes, from the project's own text.

### 9. The age of the non-public runs is only partly given
- **Where:** docs/review.md:50, "the 166 were run with version 0.1.1 and the twelve with 0.6.0".
- **Issue:** the same table counts two ABF files, run with 0.5.1 according to status.md:101, and the crashed recording, whose version I found nowhere. validation.md:57-59 says runs before 0.7.1 did not test the stored `residual_runs`, which bears on all of these. review.md does not say so.
- **Fix:** give all four versions and repeat that limit.
- **Verified:** yes.

### 10. The PatchMaster-to-ABF export result cannot be repeated
- **Where:** README.md:290-292, "five public PatchMaster recordings were converted, and four were exported"; docs/validation.md:166.
- **Issue:** the files are not named, and no commands are given, unlike the DANDI set.
- **Fix:** name the five, and say which was refused.
- **Verified:** yes.

### 11. The epoch-table result has no count, and its limits have no reason
- **Where:** README.md:269, "pyABF gives each command in the epoch table, to one part in 100,000"; README.md:287, "one part in a million".
- **What I counted:** 221 of the 562 stimuli are in epoch tables, from five of the ten files. The others are stored as channels and were checked as samples. Only validation.md:159 says the table "is laid out so that" pyABF agrees.
- **The constants:** the documents do not say why 1 in 100,000 and 1 in a million were chosen. The second is explained only in the tool's docstring.
- **Fix:** give "221 commands in five files", carry the "laid out so that" caveat into the README, and add half a sentence on each limit.
- **Verified:** yes.

## Checked and found right
- **Round trip of damaged files:** twelve truncated ABF copies (ABF 1 and ABF 2, cut to 99.95, 98, 50 and 3 percent) all came back identical, and each was reported as cut short. A truncated PatchMaster file was refused with a clear reason.
- **Valid NWB:** I converted 18 varied files: the simulated one, 9 ABF, 6 public PatchMaster and 2 from Zenodo. `pynwb-validate` found no errors. NWB Inspector found only the missing items the documents name (subject, cell ID, experimenter, description, institution, keywords). This is broader than the sample status.md:137-139 claims.
- **Export table:** all ten files agree when re-run. The totals of 520 sweeps, 113 ABF files and 159 sweeps without usable starts add up. The largest changes, 0.0011 mV and 0.0013 pA, reproduce. No patch-clamp series is left out.
- **The export check can fail in other ways:** it caught one changed sample and one withheld ABF file. Its limit on rounding is worked out independently of the exporter.
- **DANDI claims:** the stated units, and the missing, repeated or overlapping starts I inspected, match README.md:22-25. 001750 gives 0, 2 and 3 s for 28 sweeps.
- **ABF commands:** `describe` reports 1,341 command series on the 83 files, the number said to be compared, so none is silently skipped.
- **Caveats:** the limits of the AI-agent rebuilds, of `export` as not lossless, of Clampfit, and of the bridge being an assumption are stated plainly.

## Not checked
- PatchMaster samples against pyHEKA (refused, as said in finding 2).
- The whole `verify` and `abf_check.py` sets, `npm test`, and the page in a browser, which I left to the other roles. I read the page as text only and did not look at its rendered figures.
- Anything resting on recordings that are not public, HEKA's manuals, or the NIH policy text.

I saw no earlier review or other role's report. I wrote only in my work folder, /private/tmp/claude-501/s/350085445281/scratchpad/round3/work/04. It also holds clones of pyHEKA and heka_reader from GitHub; their code was read and not run.
