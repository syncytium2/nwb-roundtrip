GRANT 7 MISMATCH — missing Grep, Glob; holds no forbidden tools (held: Read, Bash, SubagentHandback; searching was done with grep in Bash)

Role 07, reuse audit of nwb-roundtrip 0.7.1. Nothing in the artifact or sources was changed. My files are in /private/tmp/claude-501/s/350085445281/scratchpad/round2/work/07 .
Counts: no blocking, 1 major, 4 minor.

## Findings

### 1. MAJOR. `export` does not recognize this project's own series types, and the checker repeats the same list, so it cannot notice
- **Location:** src/nwbRead.ts:60-61 and 78; tools/export_check.py:31 and 56-59. Claims at README.md:211, README.md:213, docs/review.md "What is claimed" (the `export` item), and the export ADR's decision 1.
- **Quoted:**
  - README:211: "`export` makes ABF files from an NWB file, whoever wrote it".
  - review.md: "`export` makes ABF files from anyone's NWB file".
  - ADR 6ba4: "If the NWB file carries an original, `export` says that `restore` gives it back."
  - export_check.py:15: "So that it cannot hide one, every patch-clamp series is listed here from the NWB file".
- **Cause:** both programs match `neurodata_type` against the same fixed list of NWB core names.
  - The project's own spec (spec/ndx-roundtrip.extensions.yaml:166-167 and 271-272) defines `RoundtripVoltageClampSeries` and `RoundtripCurrentClampSeries` as subtypes of the core types. src/nwb.ts:307 writes them whenever a series has amplifier settings.
  - Core `PatchClampSeries`, which the converter writes for ABF channels with no telegraphed mode, is not in the list either.
- **Evidence:** I converted files with 0.7.1, then ran `export` on the results. The six public PatchMaster files and two pyABF files gave:

| File | Series in /acquisition | Result of `export` |
|---|---|---|
| 2026-05-19_001.dat | 15 RoundtripVoltageClamp, 5 RoundtripCurrentClamp | refused, exit 2 |
| HEKA_Example_File.dat | 187 RoundtripCurrentClamp | refused, exit 2 |
| Evoked_APs.dat | 19 RoundtripCurrentClamp, 19 PatchClampSeries | refused, exit 2 |
| FMN_DemoData.dat | 32 VoltageClamp, 218 RoundtripVoltageClamp, 84 RoundtripCurrentClamp, 518 TimeSeries | exit 0, one ABF with 32 sweeps; 302 clamp series left out |
| DemoData.dat, DemoV9Bundle.dat | 448 TimeSeries each | refused; reasonable for this type |
| pyABF 18702001-step.abf | 3 RoundtripVoltageClamp, 3 PatchClampSeries | refused, exit 2 |
| pyABF File_axon_5.abf | 9 RoundtripCurrentClamp | refused, exit 2 |

  - The message is false: "RoundtripVoltageClampSeries, 15 of them: not a patch-clamp series".
  - A refused file never gets the "restore gives that back" line, because `exportAbf` throws before src/cli.ts:167 is reached.
  - On FMN_DemoData, `tools/export_check.py` printed "agrees ... series: 32 in the NWB file, 32 in the ABF files, 0 left out". That is wrong by 302 series, because the checker shares the exporter's list.
  - The simulated fixture exports (it has no amplifier settings), so the one file a reviewer is likeliest to try hides this.
- **What still holds:** README:235-236, "Every patch-clamp series of the ten files is in an ABF". I listed every type in the eleven DANDI files; the ten use only core clamp types, and 002134 has only TimeSeries.
- **Fix:**
  - In src/nwbRead.ts, resolve a type through the schema cached in the file (`/specifications`, `neurodata_type_inc`), or at least accept the two Roundtrip types.
  - Decide about `PatchClampSeries`. If it stays out, give the true reason: it does not say which clamp.
  - In export_check.py, find series by a different rule (pynwb `isinstance(x, PatchClampSeries)`), so the check does not repeat the exporter's assumption.
  - Print the `restore` hint on refusal too.
  - If the code is not changed before review, say in the README and review.md that files this tool made from real recordings mostly do not export, and to use `restore`.
- **Verified against a source:** yes.

### 2. MINOR. The tool's own rebuild never uses the stored `residual_runs`, so `convert`, `verify` and `restore` do not test the recipe the documents give
- **Location:** src/byteMap.ts:149-151 (`rebuild` calls `residualRanges(size, segments)`); src/nwb.ts:467 and 487 read the stored runs into `map.residual`, and line 513 does not pass them on. Claims at docs/validation.md:21-28 and 39, docs/review.md "What is claimed" (the NWB file alone is enough), and the review.md row "A recording of your own".
- **Evidence:** I set every value of `residual_runs` to 0 in the fixture's NWB file.
  - `restore` exited 0, reported the SHA-256 "as recorded for the original", and wrote an identical file.
  - `tools/restore_check.py` and `spec/rebuild.py` both stopped with an AssertionError on the same file.
  - So the production rebuild differs from its documented reference, and a fault in that dataset would pass `verify`.
- **No wrong file was found.** The runs are written from the same ranges the rebuild recomputes, and the Python checks, which do use them, passed on everything I ran. It matters most for the 166 PatchMaster recordings. validation.md reports only the tool's own round trip for those, so it does not show that their stored instructions work.
- **Fix:** pass `map.residual` to `rebuild`, and throw if it differs from `residualRanges(...)`. Until then, add one sentence to validation.md's section on the round trip by the tool: it recomputes where the residual goes, and the stored table is tested by `restore_check.py` and `recipe_check.py`.
- **Verified against a source:** yes.

### 3. MINOR. "The converter's readers are copied from cerebro" is true, but the copy keeps comments about files that are not here
- **Location:** README.md:275-278; src/heka.ts:11-13, 300, 405, 415; src/hekaTree.ts:8; src/bytes.ts:7.
- **Quoted:** "The stimulus tree (.pgf) is read by hekaStim.ts. Not yet read: the amplifier (.amp) and solution trees."
- **Evidence:**
  - `hekaStim.ts`, `hekaRecover.ts`, `src/node/fileSource.ts` and `docs/parity.md` do not exist in this repository.
  - The sentence contradicts docs/status.md ("The stimulus tree is ... not decoded"; amplifier state "Decoded from the `.amp` tree").
  - A reviewer who opens src/heka.ts to check the PatchMaster scale, which review.md names as a weak point, meets this first.
- **Fix:** correct the header comment of src/heka.ts, and mark the other references "in cerebro".
- **Verified against a source:** yes.

### 4. MINOR. A second PatchMaster sample reader sits unused in src/heka.ts
- **Location:** src/heka.ts:330 (`readTrace`), 387 (`wallClock`), 430 (`readTraceAsIgorWave`); claim at README.md:276-277, "where they are tested against Igor Pro's reading".
- **Evidence:**
  - grep finds no caller of `readTrace`, `readTraceAsIgorWave` or `wallClock` in src, test, scripts or tools.
  - The converter takes samples by its own path: `gatherSegment` and `swapped` in src/byteMap.ts, with `conversion: trace.dataScaler` in src/dat.ts:164.
  - By reading, the two agree: same scaler, zero offset not applied, same interleave rule, same formats. No test here holds them together.
  - So the Igor comparison covers the tree parsing and the scale field, not the code that writes the samples.
- **Fix:** add a test that `readTrace` equals data * conversion for every trace of the fixture and the made-up interleaved and big-endian files. Or remove the unused functions and say in the README what the cerebro testing covers.
- **Verified against a source:** yes for the missing callers; the agreement is by reading only.

### 5. MINOR. Small rules are written twice
None of these is wrong today.
- The `--utc-offset` and `--start` patterns in src/cli.ts:88 and 109 repeat the exported `OFFSET` and `START` in src/batch.ts:86-87.
- `view` in src/page.ts:66 repeats `asTyped` in src/nwb.ts:123.
- `BYTES` in src/dat.ts:17 repeats `BYTES_PER_SAMPLE` in src/heka.ts:29.
- The limit of 1e-6 A for a believable current is written separately in src/abfPlan.ts:91 and src/exportAbf.ts:87.
- **Fix:** import the first copy in each case. This does not affect any document.

## Checked and found right
- **Copied readers.** Against cerebro commit 1e0b2f23, `bytes.ts` and `hekaTree.ts` are identical. `heka.ts` differs only by additions: the time offset, two record views, the refusal of Next 1.6, and the cut-short check. README.md:275-278 is accurate.
- **ABF field offsets.** By reading, src/abf.ts matches pyABF commit 3ad9cd6f for the ABF 1 header and the ABF 2 protocol, ADC, DAC, epoch, tag and synch sections. The scale formula matches too: range / resolution / gains, the telegraph guard, instrument offset minus signal offset. One offset, the ABF 1 alternating-output field at 5876, is not in pyABF, so pyABF cannot support it.
- **Step commands.** src/abfStimulus.ts matches pyABF's waveform.py: the first 1/64, the level and duration increments, and the level held between sweeps. The stated differences are real in pyABF's source: ABF 1 holding level taken from `fEpochInitLevel`, and ABF 1 tag times.
- **Good reuse.** `export` proves its epoch table with the project's own `readAbf` and `commandOf`. The page and the command share one scan, one converter and one companion-file rule. The Python wrapper converts nothing itself, and its 5 tests pass.
- **The Python rebuilds.** `tools/restore_check.py` and `spec/rebuild.py` import nothing from the converter. They gave the same bytes, with the recorded SHA-256, on the fixture, a multiplexed ABF and a single-channel ABF. The steps in validation.md, in `howToRebuild` and in spec/rebuild.py agree.
- **Export tolerance.** `export_check.py` computes its own limit from the NWB file, as validation.md says.
- **Versions.** package.json, package-lock.json and src/nwb.ts all say 0.7.1.

## Not checked
- HEKA's original layout notes. PatchMaster offsets were compared with cerebro only, so they are not independently confirmed.
- The full `verify` and `abf_check.py` sets, the browser check, and the full test suite, which I did not run.
- `export_check.py` on the ten DANDI outputs. I only listed the series types in the NWB files.
- One command was refused by the safety check: it included an unneeded `rm -f` on files of my own. I dropped the removal and wrote to a new folder; nothing was deleted.
