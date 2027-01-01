GRANT 7 MISMATCH — missing Grep, Glob; holds Read, Bash (and SubagentHandback for delivery), no editing tools. Searches were done with grep in Bash.

Role 07, reuse auditor. Paths are relative to `/private/tmp/claude-501/s/239924444695/scratchpad/mb3/artifact/`. My scripts and one `fig.json` are in `mb3/work/07`. Nothing in the artifact, renders or sources was changed.

## Findings

### 1. MAJOR: "No stimulus trace was drawn" appears on files where one was drawn
- **Location:** `site/index.html` lines 405 and 415-416.
- **Quoted:** `undrawn ? ["No stimulus trace was drawn for this protocol. Its settings are in the file."]`
- **The mismatch:** the page re-derives "was a stimulus drawn?" by matching the words `/no command waveform/` in `acceptedAsIs`. That list (`src/batch.ts` lines 12-19) has one remark **per analog output**, including outputs that were switched off. The page already receives the right fact as `o.stimulus` (`src/page.ts` line 266).
- **Evidence:** I ran `planOf` and `acceptedAsIs` on the 83 pyABF files.
  - **7 files** have a drawn stimulus and would still show the sentence. For `19122043.abf`, `handle()` returns `stimulus: 16` plus "DAC 0 'OUT 0' ... (the output's waveform is off)". The panel would say both "16 traces drawn from the protocol" and "No stimulus trace was drawn for this protocol." Others are `18702001-step.abf`, `190619B_0003.abf` and `2015_09_10_0001.abf`.
  - **10 more files** have every listed output off or empty (for example `16d22006_kim_gapfree.abf`). The sentence reads as a shortfall there, when there was nothing to draw.
- **Why it matters:** this reader loads a step protocol and is told it failed.
- **Fix:**
  - When `o.stimulus > 0`, drop the sentence, or say "One output's stimulus was not drawn; see Details." only if that output was on.
  - When every remark's reason is "waveform is off" or "no epoch that is on", say nothing.
  - Keep the current sentence otherwise.
  - Better, have `src/page.ts` send a count of outputs that were on and not drawn, so the page stops parsing prose.
- **Verified:** yes, from the code and `handle()` output. I did not view it in a browser.

### 2. MAJOR (rare trigger): the page's question form forgets earlier answers and has no offset field
- **Location:** `site/index.html` lines 461-467 and 483-489, against `src/batch.ts` `scan`/`resolve` and the `Request` type at `src/page.ts` line 26.
- **Two differences from the command:**
  - The converter accepts `utcOffset`, and its message tells the person to "Give the offset itself". The form offers only a list of zones.
  - Each submit builds a new `answers` object from only the questions on screen. The worker re-asks only what is still open, so earlier answers are lost.
- **Evidence:** I took an ABF 2 file, set its clock to 2026-11-01 01:30 (the repeated hour), and called `handle()` with what the form sends each time:

| Sent | Reply |
|---|---|
| zone New_York + unpaired | asks the time zone only: "happened twice in America/New_York ... Give the offset itself" |
| UTC only | asks the pairing only |
| unpaired only | asks the time zone only, and so on without end |
| `utcOffset: "-04:00"` + unpaired | converts |

- **Who meets it:**
  - ABF files that need a pairing and were recorded in the autumn repeated hour, or whose clock falls in the skipped spring hour, never finish.
  - A `.dat` from that hour finishes only if the person picks a wrong place.
  - None of the 83 public files triggers it as they stand, and no pair the page offers is refused (58 files with pairs checked).
- **Fix:**
  - Merge answers: pass the previous `answers` into `questions()` and start from a copy of them.
  - When `q.says` contains "Give the offset itself", show a text input for `answers.utcOffset`, for example "Offset from UTC, such as −04:00". Delete `timeZone` when it is used, and the reverse.
- **Verified:** yes, through `handle()`. The form's behavior is read from its code.

### 3. MINOR: the "where Clampex recorded them" count leaves out ABF 1 files
- **Location:** `docs/neuroconv-comparison.md`, "Amplifier gain and filter, where Clampex recorded them (63 channels, 56 files)"; `tools/neuroconv_compare.py`, `row["telegraphed"]`.
- **Evidence:** the script looks only at pyABF's `_adcSection`, which exists for ABF 2 alone. The repository's own reader (`src/abf.ts` lines 232-233) finds 63 channels in 56 ABF 2 files, which agrees exactly, **plus 10 channels in 7 ABF 1 files** (for example `05210017_vc_abf1.abf`, `f1.abf`, `sample trace_0054.abf`). In NeuroConv's output for those 7 files the gain is NaN and there is no filter, so "not written" still holds.
- **Fix:** "where an ABF 2 file records them (63 channels, 56 files)". The page does not use this number.
- **Verified:** yes.

### 4. MINOR: the page depends on the converter's exact wording, and no test holds the two together
- **Location:** `site/index.html` lines 400, 411-417, 459 and 497.
- **Evidence:** these lines match English sentences written in `src/abf.ts` (169, 383), `src/batch.ts` (16, 197), `src/heka.ts` (163) and `src/bytes.ts` (22, 35). The patterns I compared match today. `test/page.test.ts` covers none of them. If someone rewords "the file holds", the "This file is cut short" warning stops appearing with no failing test, and a person could share a damaged copy.
- **Fix:** send fields from `src/page.ts` (such as `cutShort: {held, counted}`), or add one test that runs the page's patterns against the converter's real messages.
- **Verified:** yes.

### 5. MINOR: the unit table is written three times
- **Location:** `tools/neuroconv_compare.py` `SI`, `tools/abf_check.py` `si_factor` (line 42), `tools/export_check.py` `TO`.
- **Evidence:** the first two give the same factor for every recorded channel unit in the 83 files, so no number is wrong.
- **Fix:** optional. `from abf_check import si_factor`, as `abf_check.py` already imports `rebuild` from `restore_check.py`. Not needed for publishing.
- **Verified:** yes, for `SI` against `si_factor`. `TO` was compared by reading.

## Checked and found right
- **`kind()` against `commandOf`** (`src/abfStimulus.ts`): this is a deliberate second copy, and the docstring says why.
  - Its claim of agreement on all 94 outputs holds for what was drawn: the 42 "steps only" outputs are exactly the 42 this tool drew, and it drew none of the other 52.
  - The reasons agree too. The one difference is `user-list-durations.abf`, which `kind()` files under ramps and the converter refuses first for its user list. It is wrong for NeuroConv either way.
- **Output numbering:** in all 83 files an output's position equals its number in Neo's list, so matching by position in `kind()`, `ours()` and `commands[k]` is safe.
- **The 0.01 tolerance:** it is much looser than `abf_check.py`'s 1e-9, but it hides nothing. No NeuroConv output differs from pyABF's by an amount between rounding error and 0.05 of its unit.
- **The ramp figure:** I reran `figure()`. Both plotted curves match the page's coordinates to within 0.07 px. It reports 50 sweeps of 120 ms, with NeuroConv's steps at 1.85 and 51.85 ms, as drawn.
- **`src/page.ts`** calls the converter's own `scan`, `resolve`, `partsAmong`, `possiblePairs`, `toNwb` and `nwbToOriginal`. It does not reimplement them.
- **The file picker's list** of extensions equals `PATCHMASTER_PARTS` plus `.dat` and `.abf`. The rule of one recording at a time is the same in the page and the worker.

## Not checked
- I did not open the page in a browser, so findings 1 and 2 rest on the code and on `handle()` replies.
- I did not rerun `tools/neuroconv_compare.py` in full. I used its functions and the existing NeuroConv output.
- I did not test PatchMaster files for finding 1. The remark it matches is made only for ABF outputs.
