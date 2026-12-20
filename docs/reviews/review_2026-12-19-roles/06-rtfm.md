GRANT 6 MISMATCH — missing Grep, Glob (I used grep and find through Bash instead); holds no forbidden tools (held: Read, Bash, WebSearch, WebFetch, SubagentHandback)

Artifact: snapshot at commit 3060bf8. I changed nothing in it. My work is in /private/tmp/claude-501/s/350085445281/scratchpad/mb1/06.

No blocking findings. 4 major, 4 minor.

## Findings

### 1. MAJOR: the sweep starts were not compared for 159 of the 520 exported sweeps
Verified against a source: yes.

**Location and text**
- docs/validation.md:139-141: "520 sweeps in 113 ABF files: every sample, the rate, the units, the sweeps' starts and each command in the epoch table agree with the NWB file in pyABF 2.3.8 and Neo 0.14.6".
- README.md:216-231 says the same. Its table answers "yes" for every dandiset except the refused 002134.

**Evidence**
- `tools/export_check.py` compares starts only when `real` is true, that is, when the `.json` says "as the NWB file gives them". Otherwise it skips them without a word.
- I counted the `.json` files in scratchpad/ex, one sample format per dandiset. 9 of 113 ABF files, holding 159 of 520 sweeps, say "not known; the sweeps are placed end to end".
- Those 9 files are all of 000008 (80 sweeps), 000292 (14), 001281 (13), 001545 (16), 001750 (28) and 001789 (6), plus 2 sweeps of 000043.
- In most of these the NWB file gives NaN or one repeated start, so there is nothing to compare.
- `000043_002_Chirp_20s_DA` is different. Its two sweeps start at 469.176 s and 486.354 s, 17.18 s apart, and each is 20.55 s long. `src/exportAbf.ts` discards those starts because the sweeps would overlap, and its `.json` then says the starts are "not known". That is wrong: the NWB file states them.

**Fix**
- Say: "the sweeps' starts where the NWB file gives usable ones (361 of 520 sweeps); the other 159 are placed end to end, and the `.json` says so".
- Add that to the README table.
- Have `export_check.py` print how many starts it compared.
- Give the overlap case its own wording in the `.json`, for example "the NWB file's starts overlap; placed end to end".

### 2. MAJOR: `--samples floats` is silently ignored on most files, and the reviewer is asked to rely on it
Verified against a source: yes.

**Location and text**
- docs/review.md:69: "Open an exported ABF in Clampfit: one made with `--samples integers` and one with `--samples floats`."

**Evidence**
- `src/exportAbf.ts` has `const float = rounds && choices.samples === "floats"`. Floats are written only when the samples are off a 16-bit grid.
- I ran `export 000292.nwb --samples floats`. It wrote an ABF 1.83 integer file that begins `ABF `. The output said "Samples: 16-bit integers, on the samples' own grid", with no warning that the choice was not used.
- A reviewer could therefore open two integer ABF 1 files and report that the float ABF 2 file works in Clampfit.

**Fix**
- In review.md, name files that do ask the question: 000008, 000934 and 001750. Say that a float file begins `ABF2`.
- Also have the command honor `--samples floats`, or say that it was not used.

### 3. MAJOR: ABF 1 files that alternate their outputs are not detected, but the documents and the NWB file say they are excluded
Verified against a source: yes for the header layout and the behavior, on a made-up file. I found no real file with the flag set.

**Location and text**
- README.md:246: a command waveform is made "only for step protocols with sweeps of one length, no user list and no alternating outputs".
- The same promise is written into `/general/stimulus` of each NWB file.

**Evidence**
- `src/abf.ts:269` hard-codes `alternating: false` for ABF 1, and its type comment treats the field as ABF 2 only.
- Axon's ABF 1 header has the field: "GROUP #22 - Alternating episodic mode", `nAlternateDACOutputState`. I read it in the copy of `abfheadr.h` in the Stimfit repository. Counting back from the 6144-byte header end puts it at byte 5876.
- I set that field to 1 in a copy of `pclamp11_4ch_abf1.abf` and converted it. The tool still made 20 command series, with no remark, and wrote "no alternating outputs" into the file.
- The field is 0 in all 11 public ABF 1 files with the long header, so no published result changes.
- pyABF does not read the field either ("missing entries" in `headerV1.py`), so `abf_check.py` cannot catch this.

**Fix**
- Read the int16 at 5876 for ABF 1 files of version 1.6 and later.
- Until then, say in the README that alternation is checked for ABF 2 only.

### 4. MAJOR: "only the version text differs" goes beyond the evidence, and HEKA reports a format change inside that range
Verified against a source: yes for HEKA's statements. What changed at 1.3 I could not find.

**Location and text**
- docs/demonstration-public-patchmaster.md:15: "PatchMaster Next 1.0 to 1.5 writes the same layout as PatchMaster from v2x90.3 on; only the version text differs."
- docs/review.md:44 and site/index.html:212 state the 1.0 to 1.5 range as read.

**Evidence**
- The evidence is two files, one from 1.0.0 and one from 1.5.0.
- HEKA's support article for PATCHMASTER NEXT says: "Data created with PATCHMASTER NEXT versions 1.3 through 1.5.2 can only be opened with PATCHMASTER version 2x92 due to a file format change, and vice versa."
- HEKA's download page gives a different minimum, "2x91 (or more recent)", for the same versions.
- Files from both sides of 1.3 do round-trip, so this is a wording problem and not a known failure.

**Fix**
- Say: "Files from Next 1.0.0 and 1.5.0 were run, and both read with the layout used for PatchMaster v2x90.3 and later. HEKA reports a format change at Next 1.3 that we have not characterized; 1.1 to 1.4 were not run."

### 5. MINOR: "in pyABF and Neo" is too broad for two of the items listed
Verified against a source: yes.
- **Location:** docs/validation.md:140-141; README.md:216-219.
- **Evidence:** in `export_check.py`, epoch-table commands are compared only with pyABF's `sweepC`, and sweep starts within a file only with Neo's `segment_t_start`. Samples, rate, units and sweep count are checked in both.
- **Fix:** say which reader checked which item.

### 6. MINOR: "every sample agrees" leaves out the rounding
Verified against a source: yes.
- **Location:** docs/validation.md:140; README.md:217.
- **Evidence:** the check allows the largest change each `.json` states, plus float32 rounding. With `--samples integers`, the largest stated change is 1.43 pA in 000934, and 6 of its 48 files are rounded. It is 0.0011 mV in 000008 and 0.0013 pA in 001750.
- **Fix:** add "within the change each `.json` states (at most 1.4 pA, in 000934 as integers)".

### 7. MINOR: the NWB Inspector findings are listed incompletely
Verified against a source: yes.
- **Location:** docs/validation.md:129-130, "the only findings are about what a recording does not hold (subject, cell ID)". The page says the same.
- **Evidence:** I ran NWB Inspector 0.7.2 on 8 converted files. Each also drew four suggestions: experimenter, experiment description, institution and keywords. README.md:255 mentions the suggestions.
- **Fix:** "(subject and cell ID; and, as suggestions, experimenter, experiment description, institution and keywords)".

### 8. MINOR: an existing open reader for Next 1.6 is not mentioned
Verified against a source: yes.
- **Location:** docs/validation.md:166-167; docs/demonstration-public-patchmaster.md:16-18.
- **Evidence:** "HEKA has published no description" matches what I found. But pyHEKA, already cited in that table for its test file, ships `FileFormat_v2000.py` with 64-bit offsets and a 352-byte bundle header. `src/heka.ts` mentions this; the documents do not.
- **Fix:** add one sentence saying pyHEKA describes the layout, and that it is not relied on without a real file.

## Checked and found right
- **HEKA quotation:** "can NOT be opened with PATCHMASTER software", for Next 1.6 and later, is on HEKA's download page. HEKA's 2x90.3 release notes confirm the file format number changed from 9 to 1000.
- **Amplifier readings:** the EPC 10 USB manual (March 2023) says C-Fast Total is the sum of Amplitudes 1 and 2. It also says that in current clamp C-fast becomes a "negative capacitance" adjustment and Rs Comp a "bridge" adjustment. The documents call the meaning of `sRsValue` an assumption, which is fair.
- **NWB fields:** the names and units used for gain, bridge balance, bias current and the capacitance and resistance compensations match the schema shipped with pynwb 4.2.0.
- **Validation:** `pynwb-validate` found no errors on 9 files: the simulated recording, the public pyHEKA recording and 7 ABF files (ABF 1 and ABF 2).
- **Extension:** plain pynwb opened a `RoundtripVoltageClampSeries` and read its filter bandwidth.
- **DANDI:** dandi 0.82.0, on the simulated file with subject and cell ID given, reported only "Path is not inside a Dandiset".
- **Round trips:** all 9 unaltered files I converted were identical. `restore_check.py` held on the simulated file.
- **pyABF comparison:** `abf_check.py` agreed on the 2 files I ran. The full set of 83 is role 1's.
- **pyABF statements:** its source confirms that it takes an ABF 1 holding level from the first epoch levels, refuses ABF 1 float data, and times ABF 1 tags by sample interval. It imports without matplotlib, so review.md's list of requirements is sufficient for it.

## Not checked
- **PatchMaster samples against another reader.** I wrote a comparison with pyHEKA on its public test file, but auto mode blocked the command that would have run it, and I did not try another way. The documents already say this comparison has not been done. It would be a cheap way to close that gap, if the owner approves running pyHEKA.
- **HEKA's own format notes** (`PulsedFile_v9.txt`, `AmplTreeFile_v9.txt`). HEKA's FTP server timed out, so the field offsets and the interleave definition are not checked against them.
- **PatchMaster Next 1.6 release notes.** I did not find them.
- **Clampfit and Clampex behavior**, and the NIH policy text.

For the record: the DANDI check installed dandi 0.82.0 into my scratch folder, and the run made an automatic version lookup to rig.mit.edu, which failed.

unreached: 2

---

# Addendum to the role 6 report: HEKA's format notes and the PatchMaster Next release notes

Both sources are now read. Result: 1 new major, 1 new minor, and finding 4 of my report drops from major to minor with new wording. The snapshot is unchanged. From HEKA's zip I only unpacked files in my scratch folder; nothing was installed and no HEKA program was run. To see which rules real files follow, I also ran short read-only scripts that use the snapshot's own reader on HEKA's three demo files and pyHEKA's test file. The three demo files match the SHA-256 values in docs/demonstration-public-patchmaster.md.

## New findings

### 9. MAJOR: PatchMaster's stored trace time offset is neither applied nor mentioned, but the README promises the real start time
Verified against a source: yes.

**Location and text**
- README.md:58-60: samples are stored with "the sampling rate and the real start time beside them".

**Evidence**
- HEKA's notes list `TrTimeOffset` at byte 80 of the trace record, in both the v9 and v1000 sets. No file in `src/` reads it.
- `src/dat.ts` computes the start as sweep time plus `TrXStart`. The series' comments do not carry the offset either.
- It is not 0 in 70 traces of two public files: 24 in DemoData.dat (0.05 ms) and 46 in FMN_DemoData.dat (0.5 or 1 ms).
- In all 70 it is exactly half the sampling interval, and all 70 are written as plain `TimeSeries`, not amplifier channels.
- That fits the PATCHMASTER NEXT manual (December 2025): for compressed traces "The Time Offset is set to the middle of the compression interval". The manual also defines it generally as "Time delay of DA or AD channels".
- The effect seen is at most half a sample. The round trip is not affected, because the value stays in the residual.

**Fix**
- Put the stored offset in each series' comments, and decide whether to add it to `starting_time`.
- Until then, say in the README that the start is the sweep's time plus the trace's X start, and that a stored time offset is not applied.

### 10. MINOR: the fallback to the amplifier state in the series record can read leftover memory in newer files
Verified against a source: yes for the notes and the bytes. No wrong value was produced in the files I read.

**Location**
- `src/hekaAmp.ts`, `stateFor`. It bears on README.md:250, "Decoded from the `.amp` tree or the series record".

**Evidence**
- If the `.amp` lookup fails, the code falls back to the state at byte 472 of the series record, even when the reference at byte 128 is not 0.
- The v1000 notes rename that field `SeOldAmpState` and say the state "is now stored in the .amp file". They allow the local copy when the reference is 0.
- In FMN_DemoData.dat (Next 1.5.0), the local copy I printed is not a state: its version text is unprintable and its gain is 5e-310. `parseAmplifierState` rejects only all-zero bytes, so a mode byte that happened to be 1 or 2 would pass as valid.
- In the files I read, every trace with an amplifier number found its state in the `.amp` tree, so the fallback was never used.

**Fix**
- Use the local copy only when the reference is 0 or the file has no `.amp` tree, and require a plausible version text such as `EPC_v9`.

## Revision of finding 4: now MINOR

**Location and text**
- docs/demonstration-public-patchmaster.md:15: "PatchMaster Next 1.0 to 1.5 writes the same layout as PatchMaster from v2x90.3 on; only the version text differs."

**What the sources say**
- **At 1.3:** the 1.3 and 1.4.1 release notes describe no format change. They say Next 1.3 reads files from PatchMaster 2x91 or later, and that 2x91 can open Next 1.3 files. The 1.5, 1.5.1 and 1.5.2 notes mention no data format change either.
- The "due to a file format change" sentence for 1.3 to 1.5.2 appears only in HEKA's support article, which names 2x92 where the release notes say 2x91.
- **In the bytes:** FMN_DemoData.dat (Next 1.5.0) has the same `.pul` and `.amp` record sizes and format number 1000 as DemoData.dat (PatchMaster v2x90.4). This supports the document's sentence. I did not inspect the Next 1.0.0 file.

**Fix**
- Keep the claim but state its basis: "The files from Next 1.0.0 and 1.5.0 read with the same layout as PatchMaster v2x90.3 and later. Versions 1.1 to 1.4 were not run. HEKA's support page mentions a format change for 1.3 to 1.5.2; its release notes describe none."

## Checked and found right
- **Field offsets.** I compared 152 offsets in `src/heka.ts` and `src/hekaAmp.ts` with the notes by script. All match v9. All match v1000 too, where bytes 128 and 472 keep their place but are renamed `SeAmplStateRef` and `SeOldAmpState`.
- **Interleave.** HEKA's `DataFile` notes define the skip as the distance "from beginning of an interleave block to the beginning of the following interleaved block". The code and the README use it that way. None of the four files I read is interleaved, so "tested on made-up bytes only" stands.
- **The rule at byte 128.** A reference of 0 means use the local state. The code has no explicit test for 0, but it gets the same result: no `.amp` tree I read has a series numbered 0, so the lookup fails and the local state is used. The 17 series with reference 0 are all in DemoData.dat, which has no amplifier traces.
- **The flag at byte 124.** The v1000 notes say a value above 0 means load the local state. The code ignores the flag, and on these files that is the right choice. Where I printed it, the value was 472, which is the old v9 meaning (the state's byte offset). In FMN_DemoData.dat, 10 amplifier traces have the flag above 0; there the `.amp` state matches the trace's own series conductance and bandwidth, and the local copy matches neither. In Evoked_APs.dat the two copies are the same. A comment in `stateFor` recording this would help.
- **Byte order.** The per-trace little-endian bit is set in every trace of the four files, which agrees with the bundle header the code uses.
- **Format change at 1.6.** The 1.6.0 release notes (15 December 2025) confirm it: "To support large data files, the file format had to be changed slightly." They give no layout. The documents' statement that HEKA has published no description of it agrees with everything I found. The 1.7.0 notes describe no further format change.

## Still not checked
- PatchMaster samples against another reader, for the reason in my report: the command was blocked by auto mode, and I have not tried it another way.

This replaces the "Not checked" entries in my report for HEKA's format notes and the Next 1.6 release notes. The format notes were read from the GitHub mirror, not from HEKA's own server.

unreached: 0
