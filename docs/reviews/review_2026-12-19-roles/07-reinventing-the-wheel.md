GRANT 7 MISMATCH: missing Grep, Glob; holds no forbidden tool (held: Read, Bash, plus the hand-back tool). I searched with grep through Bash, so no check was lost.

Snapshot: commit 3060bf8. I wrote only in /private/tmp/claude-501/s/350085445281/scratchpad/mb1/07. Paths below are relative to the snapshot. "Verified" means I ran it or read it in the source.

# Findings

## 1. MAJOR: the export writes a 240 pA command as 241.43 pA, labels it "on the samples' own grid", and `export_check.py` passes it
- **Location:** docs/review.md:37 ("every ABF agrees in pyABF and Neo"); docs/validation.md:139-141 ("every sample ... agree with the NWB file"); README.md:210-211 and the 000934 row at README.md:226. Code: src/grid.ts:8-14, tools/export_check.py:95.
- **Evidence, real file.** I re-ran the documented export of 000934 (`--short-sweeps keep --samples integers`) with the snapshot's code.
  - In the 021 ABF, `/stimulus/presentation/data_00027_DA0` holds three levels: -81.625, 0 and 240.0 pA. pyABF reads the last as 241.4338 pA.
  - The `.json` says `16-bit integers, on the samples' own grid`, with `largestChange` 1.434.
  - `export_check.py` printed `1 of 1 ABF files agree` and exited 0.
  - In the existing export of this dandiset, 7 `Cmd` channels labeled "own grid" have changes above 0.001 pA. The largest are 1.43, 1.43, 1.30, 0.33 and 0.16 pA.
- **Cause.** `fits()` accepts a sample within `NEAR = 0.02` of a *step*. For a command with few levels the "step" is about 80 pA, so errors up to about 1.6 pA count as "exact".
- **No question is asked.** `exact: true` also suppresses the integers-or-floats question. I called `exportAbf` with integer responses, this kind of three-level command and no choices. It asked nothing and wrote integers "on the samples' own grid". README.md:210 says it asks "when 16-bit integers would round the samples".
- **Fix:**
  - Code: require the grid's error to be within storage rounding (absolute or relative to the value), not 2% of a step. Otherwise set `exact` to false, which uses the fine 65534-step grid.
  - Until then: say in review.md, validation.md and the README that "agrees" means within the change the `.json` states, and that this was up to 1.4 pA for commands in 000934.
- **Verifiable against a source:** yes.

## 2. MAJOR: the export check takes its tolerance from the exporter it is checking
- **Location:** tools/export_check.py:95 (`e <= ch["largestChange"] * 1.0001 + slack`); docs/review.md:37; docs/validation.md:139-141; README.md:216-217.
- **Evidence:**
  - I changed one sample of a 001789 export by 3000 counts. The check failed it correctly (off by 18.8 mV).
  - I then raised `largestChange` in the `.json`. The same damaged ABF passed: `1 of 1 ... agree`, exit 0.
  - The check does not count what is missing. One of the 44 ABFs from 000025 gives `1 of 1 ... agree`. No ABF at all gives `0 of 0 ... agree`. Both exit 0.
- The tool's own docstring states the tolerance rule. The three documents do not.
- **Fix:**
  - Tool: print the largest stated change per unit, and fail above an independent limit (for integers, half of range/65534). Compare the series covered with all patch-clamp series in the NWB file, and fail on zero ABFs.
  - Documents: add "within the change each `.json` states; series left out are not checked".
- **Verifiable:** yes.

## 3. MAJOR: agreement with pyABF is offered as independent, but the ABF reader and the command rules come from pyABF
- **Location:** docs/review.md:35 ("83 of 83 agree with pyABF"); docs/validation.md:117 ("against another reader") and :121 ("The command waveforms the tool makes ... agree with pyABF's"); site/index.html, "Against other software"; README.md:271 ("pyABF is the independent reader").
- **Evidence:**
  - src/abf.ts:3-4 says the field offsets are "as pyABF's headerV1.py and abf2/*.py give them (commit 3ad9cd6f)".
  - src/abfStimulus.ts:18 says the rules are "as pyABF's waveform.py applies them". That includes the 1/64 pre-epoch stretch, the same as pyABF's waveform.py:447.
  - The comparison checkout is the same commit, 3ad9cd6f.
- So the check catches porting mistakes. It cannot catch an offset or epoch rule that pyABF itself has wrong, and the 1,341 commands are a port compared with its source. README.md:270-271 discloses the offsets. review.md, validation.md and the page do not, and no reader-facing document says so for the command rules.
- **Fix:**
  - Add to "Where we think it is weakest": "Our ABF field offsets and step-command rules were taken from pyABF, so agreement with pyABF shows we read as it does, not that both are right."
  - Put the same sentence in the validation.md section on the samples as numbers, and drop "independent" at README.md:271.
  - Neo's AxonRawIO is already used in `export_check.py`. Running it on the 83 originals would add a second reader at little cost.
- **Verifiable:** yes.

## 4. MINOR: "shares nothing with the tool" is too strong
- **Location:** docs/validation.md:52 ("by code that shares nothing with the tool") and :54-55; docs/review.md:34; README.md:94, :184.
- **Evidence:**
  - It is true that `restore_check.py` imports nothing from src/.
  - However, spec/rebuild.py is part of the tool: src/nwb.ts:95 embeds it in every file. Its `companions()` is nearly line for line the one in restore_check.py.
  - `abf_check.py` has no rebuild of its own. Line 24 is `from restore_check import rebuild`. "Both ... are independent code" therefore counts one implementation twice.
- **Fix:** "`restore_check.py` imports none of the converter's code; `abf_check.py` uses the same rebuild. Same authors, same description of the layout."
- **Verifiable:** yes.

## 5. MINOR: `restore_check.py` crashes on some valid files that the converter and `rebuild.py` handle
- **Location:** tools/restore_check.py:34-36.
- **Evidence:**
  - When a turn-taking trace is shorter than one block, `whole` is 0 and the slice's stop goes negative and wraps.
  - With a PatchMaster-like layout (offset 256, 1000 int16 samples, block 8192, skip 16384) it raised `ValueError: could not broadcast input array from shape (0,) into shape (1,)`.
  - In 60 random maps it failed on 1. spec/rebuild.py and the converter's `nwbToOriginal` got all 60 right.
- This matters because review.md:46 lists interleaved PatchMaster files as untried and review.md:67 asks for PatchMaster recordings. A reviewer could see the independent check fail on a good file. ABF files are not affected, since their block is one sample.
- **Fix:** guard the loop with `if whole:`, or reuse the per-turn loop from spec/rebuild.py:60-63. Add the case to the tests.
- **Verifiable:** yes.

## 6. MINOR: `restore_check.py` does not do the fourth step it is said to follow
- **Location:** docs/validation.md:54 ("follows the four steps above"). The fourth step (line 28) includes "writes every byte exactly once".
- **Evidence:** I made a map that omits a run of six zero bytes. spec/rebuild.py refused it ("not every byte ... exactly once"), and so did the converter. `restore_check.py` accepted it, because its buffer starts as zeros and the SHA-256 matches.
- **Fix:** add the write counter from spec/rebuild.py:27 and :65, or say the tool compares only the SHA-256 and the bytes.
- **Verifiable:** yes.

## 7. MINOR: the written steps in validation.md are missing two cases the file's own steps have
- **Location:** docs/validation.md:21-28, compared with `howToRebuild()` at src/nwb.ts:80-89.
- **Evidence:** the validation.md version does not say that the last turn may be short, or that the other files of a multi-file recording are in `CompanionFile` groups. The other copies agree on the procedure: `howToRebuild()`, spec/rebuild.py and the extension's definition.
- **Fix:** add both clauses, or point to `how_to_rebuild` as the full text.
- **Verifiable:** yes.

## 8. MINOR: duplicated code (no present disagreement; maintenance only)
- `view()` in src/page.ts:66-69 is the same as `asTyped()` in src/nwb.ts:123-126. Export and reuse it.
- `BYTES` in src/dat.ts:17 repeats `BYTES_PER_SAMPLE` in src/heka.ts:29.
- README.md:264 says heka.ts, hekaTree.ts and bytes.ts "are copied from" cerebro at `1e0b2f23`. hekaTree.ts and bytes.ts are identical to that commit. heka.ts has additions: the `record` fields and the Next 1.6 refusal (`newerLayout`). Say "copied, with additions to heka.ts".

# Checked and found right
- **Rebuild logic:** the converter, spec/rebuild.py and `restore_check.py` gave the same bytes on random maps with both byte orders, four numeric types, 1 to 4 channels and short last turns, apart from the crash above.
- **Embedded script:** test/extension.test.ts:73 asserts that the script stored in each file equals spec/rebuild.py.
- **Cerebro copy:** the copied parts of heka.ts match both the cited commit and cerebro's current HEAD, so no upstream fix has been missed.
- **Command count:** planning all 83 pyABF files gives 1,341 command series. None falls under the silent skip at abf_check.py:95, so the README's number holds. 67 of them are ABF 1, compared over the epochs only. The README does not mention that limit; the linked decision does.
- **Page and command line:** both call the same `toNwb`, `nwbToOriginal` and `scan`. I did not read python/nwb_roundtrip/__init__.py, so "runs the command and converts nothing itself" is unchecked by me.

# Not checked
- The full `verify` and `abf_check.py` runs, and the page in a browser (other roles' work).
- Field offsets against Axon's own ABFHEADR.H, which is not here.
- src/hekaAmp.ts and src/datAmp.ts against HEKA's notes.
- Whether site/convert.js matches a fresh build of src/page.ts.
