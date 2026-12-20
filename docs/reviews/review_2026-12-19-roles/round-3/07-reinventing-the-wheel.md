GRANT 7 MISMATCH — missing Grep, Glob (used grep/ls through Bash); holds Read, Bash and SubagentHandback. No editing tool held.

**Summary:** no blocking finding. 1 major, 4 minor. No check in `tools/` imports the converter, and where the checks re-implement it they match it. Two of the minors are about independent evidence the documents leave unused or do not mention.

Paths are relative to /private/tmp/claude-501/s/350085445281/scratchpad/round3/artifact.

## Findings

### 1. MAJOR: PatchMaster start times depart from the Igor reading that the README cites as the test, and no document says so
- **Location:** README.md, "Where the file-reading code comes from" (about line 298). Missing from docs/review.md "Where we think it is weakest" and docs/validation.md "Start times" (line 182).
- **Quoted:** "`src/heka.ts`, `src/hekaTree.ts` and `src/bytes.ts` are copied from cerebro ..., where they are tested against Igor Pro's reading of the lab's recordings."
- **Evidence, read:**
  - The converter uses `acquisitionClock` (src/dat.ts:100), not the Igor-matching `wallClock`.
  - src/heka.ts:385-409 says Igor's clock is "6 h 28 min 16 s earlier than this", because HEKA's note gives two recipes.
  - The only stated check of the recipe used is against the modification times of three recordings.
  - The "Start times" bullet covers only the 248 sweeps with no clock time.
  - Grepping the README, docs and site for Igor, "6 h" and "28 min" finds only the README sentence quoted here.
- **Evidence, run:** for Oct1215A.dat the NWB start is 2015-10-12T14:04:49, and the Igor recipe gives 07:36:33.
- **Why it matters:** every PatchMaster NWB file carries this time. A reviewer who compares with Igor code will see a 6.5-hour difference with no explanation. Intervals between sweeps are unaffected.
- **Fix:** say in the README and in review.md's weakest list that the absolute start follows HEKA's Windows recipe, is 6 h 28 min 16 s later than the lab's Igor reading, and was checked only against three files' modification times. The next finding gives supporting public evidence.
- **Verified against a source:** yes for the code and the difference; no for which recipe is right.

### 2. MINOR: twelve of the 24 identical Zenodo recordings start on 2006-01-01, and the record does not say so
- **Location:** docs/demonstration-zenodo-patchmaster.md, "What this shows and does not" and the table for record 4311847.
- **Evidence, run:** I read every trace's stamp with `src/dat.ts`. All twelve files of that record (v2x65) have every trace on 2006-01-01, with first starts from 01:36 to 07:37. Their names appear to be dates in 2020 and 2021 (Sep2420I, Jan2821C, Apr2221C). `describe` on Jan2821C prints "start: 2006-01-01T04:37:49.077" with no remark. In files from the other Zenodo record that I read, the date matches the name (2017_12_18B, Oct1215A, W2019_04_26A).
- **Inference:** the rig's clock had probably reset. Every start falls just after midnight under the converter's recipe. In the six I also ran through the Igor recipe, five fall on the evening of 2005-12-31. That favors the recipe used, but does not prove it.
- **Fix:** add a sentence to that page saying the stored clock reads 2006-01-01 in these twelve, is written as stored, and is probably wrong. Optionally have `scan` mention a start that disagrees with a date in the file name.
- **Verified:** yes for the stamps; the cause is inferred.

### 3. MINOR: a second reader for ABF commands is already installed, and was not used
- **Location:** docs/review.md, "Agreement with pyABF is not independent". Also docs/validation.md section 4 and docs/status.md "The command".
- **Quoted:** "nobody but pyABF has been asked about the commands."
- **Evidence, read:** the sentence is true, but Neo 0.14.6, which `abf_check.py` already imports, has `AxonRawIO.read_raw_protocol()`. It builds ABF 2 step commands from the epoch table in its own code.
- **Evidence, run:** I compared it with `commandOf` for all 1,341 command series.

| Command series | Count | Result |
|---|---|---|
| ABF 2, same at every sample | 1,260 | agree |
| ABF 2, DM1_0000.abf and DM1_0001.abf | 14 | differ; in the first sweep of each, only after the last epoch (samples 20328 to 20999) |
| ABF 1 | 67 | Neo does not offer it |

- In the 14, the output is set to stay at its last level. Neo's code never reads that setting; pyABF's does, and the converter follows pyABF.
- **Fix:** add this comparison to `tools/abf_check.py`, allowing for the stay-at-last-level case by name. Then replace the sentence with the result. It removes most of a stated weakness.
- **Verified:** yes. Scripts are `cmd.mjs` and `neocmd.py` in work/07.

### 4. MINOR: the export check cannot judge the stimulus-response pairs of three files by sweep number, and the documents do not say so
- **Location:** README.md "NWB to ABF" bullets; docs/validation.md section 7.
- **Evidence, run:** `export_check.py` prints "0 pairs agree with the NWB file's sweep numbers" for 000025, 000148 and 001789. That is 283 pairs, against 279 judged in the other seven files. It compares electrodes where both are stated, but never start times. The documents list samples, commands, starts and completeness, and are silent on pairing.
- **The pairs themselves hold up:** I compared the NWB start times of all 283, and none differs. For 001789 this is weak evidence, because the file gives no usable starts and the pairs rest on names.
- **Fix:** have `pair()` compare `starting_time` where the starts are distinct, and state in section 7 how many pairs were judged and by what.
- **Verified:** yes.

### 5. MINOR: ABF tag times rest on pyABF plus the tool's own rule, and Neo disagrees
- **Location:** docs/status.md line 112, "The 31 tags in 10 files agree with pyABF's, but for one ABF 1 file with four channels".
- **Evidence, read:** for every ABF 1 file with a synch time unit, `tools/abf_check.py:179-184` rescales pyABF's tag times by the rule the converter uses before comparing. The exception is disclosed. That Neo also reads tags, and was not compared, is not.
- **Evidence, run:** Neo matches on one of the ten files (File_axon_4). Neo looks wrong in the cases I checked: it puts tags of 16d05007_vc_tags.abf at 695.9 and 1179.4 s in a recording that ends at 374 s, where the converter gives 174.0 and 294.9 s.
- **Fix:** add "Neo gives other times, past the recording's end in at least one file, so it was not used as a check".
- **Verified:** yes.

## Checked and found right
- **Independence of the Python checks.** `restore_check.py`, `recipe_check.py`, `pairing_check.py` and `export_check.py` import nothing from `src/`. `abf_check.py` runs the command to convert, then uses `restore_check.rebuild`, as validation.md says.
- **The rebuild implementations agree.** I read `src/byteMap.ts`, `restore_check.py`, `spec/rebuild.py` and the written steps in `src/nwb.ts` side by side. Offsets, turn-taking, short last turn, byte order and the written-once check match. Both Python rebuilds read the stored `residual_runs`.
- **Rebuilds run.** The simulated recording and 14o16001_vc_pair_step.abf are identical by `recipe_check.py`. The ABF also passes `restore_check.py` and `abf_check.py`.
- **The checks fail when they should.**
  - With `residual_runs` shifted one byte, `restore_check`, `recipe_check` and `restore` all fail, and `restore` writes nothing.
  - On a copy of the 001281 export, a command off by 0.6 pA and one changed sample both fail. So does the changed sample when the `.json` is edited to excuse it, which is the fault version 0.7.0 had.
- **Export.** `export_check.py` on all ten files and 113 ABF files exits 0: 520 sweeps, 361 starts compared, 159 not, no series left out, largest changes 0.0011 mV and 0.0013 pA, as documented. None of the ten has a patch-clamp series outside the two groups searched.
- **ABF reading against its references.** Scaling, including signal offset and telegraphed gain, matches Neo's formula. The step rules match pyABF's `waveform.py` at commit 3ad9cd6f, including the first 1/64 and the stay-at-last-level setting. The counts 1,341, 67 and 31 tags in 10 files are right, and `abf_check.py` skips no command on these files.
- **Claims about pyABF and Neo.** pyABF takes the ABF 1 holding level from the epoch levels and refuses ABF 1 floats. Neo takes its strings parsing from pyABF. All three are as stated.
- **The page.** It runs the same converter source; only the platform file differs. Its own SHA-256 is tested against Node's.

## Could not check
- x-to-nwb's source: the download from GitHub failed, so the statements about its series-resistance value and its time recipe are unchecked.
- PatchMaster samples against another reader: none is installed, and Neo has none. The documents state this gap correctly.
- cerebro is private, so "copied from" and "tested against Igor" cannot be confirmed.
- I did not run the full `verify` or `abf_check.py` sets, a browser, or `npm test`.

I changed nothing in the artifact or the sources, and came across no earlier review.
