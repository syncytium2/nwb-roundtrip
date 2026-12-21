GRANT 6 MISMATCH — missing Grep, Glob; holds no forbidden tools (held: Read, Bash, WebSearch, WebFetch, SubagentHandback; I searched with grep inside Bash)

unreached: 1 (Axon's own header source, ABFHEADR.H / ABFFIO; see "Could not check")

# Findings

No blocking findings. One major, four minor.

## 1. MAJOR. PatchMaster's stored zero offset is not applied, and no document says so

**Where**
- docs/review.md lines 39-40 and the request at line 58.
- README.md lines 72-73 and the "Samples in SI units" column at line 262.
- docs/validation.md lines 139-140.

**Quoted**
- review.md:39: "PatchMaster samples in SI units rest on our reading alone. A wrong scale would pass the round trip..."
- review.md:58: "Compare the PatchMaster samples in an NWB file, in SI units, with what your own analysis program reads."
- README:72-73 tells the reader that the trace *time* offset "is not added". It says nothing of the *zero* offset.

**What the code does**
- src/dat.ts:164 writes `conversion: trace.dataScaler, offset: 0`.
- `TrZeroData` goes only into the comments JSON, as `zeroData`. The time offset beside it is named `timeOffset_s_not_applied`; this one has no such label.
- A search of README.md, docs/*.md and site/index.html for "zeroData", "zero offset" and "zero line" found nothing.
- In a file I converted, `/general/notes` and the Device description do not mention it either. The notes say "data * conversion + offset gives SI units".

**How often it matters.** I read the six public PatchMaster files with src/heka.ts. 977 of 1,993 traces have a `TrZeroData` that is not 0.

| File | Traces with a zero offset | Size |
|---|---|---|
| 2026-05-19_001.dat | 12 of 20 | up to 138 pA; median 0.96 of the trace's peak |
| FMN_DemoData.dat | 487 of 852 | median 0.54 of the peak; up to 0.70 nA and 53 mV |
| DemoData.dat | 239 of 448 | median 0.012 of the peak |
| DemoV9Bundle.dat | 239 of 448 | median 0.012 of the peak |
| Evoked_APs.dat | 0 of 38 | |
| HEKA_Example_File.dat | 0 of 187 | |

Example: g1_s2_sw1_t1 of 2026-05-19_001.dat has a mean of -137.6 pA in the NWB file and a `zeroData` of -137.5 pA. With the offset subtracted it sits near 0.

**What HEKA and other readers do**
- HEKA's PatchMaster manual (June 2023), "Subtract Zero Offset": "Subtracts the zero offset from the measured signals. The zero offset is the mean value, calculated from the Zero segment." It is a display option.
- The same manual on Export: "Display gain, leak subtraction or zero line subtraction will be applied." So PatchMaster's screen and exports can differ from the NWB file by this amount.
- Myokit's `_patchmaster.py`: `values()` gives raw * scale by default, and raw * scale - zero on request.
- campagnola/heka_reader: `data * trace.DataScaler + trace.ZeroData`, always.

**Assessment.** Leaving the offset unapplied is a sound choice and matches Myokit's default. The defect is that it is undisclosed. A reviewer who does what review.md:58 asks may find a constant offset near the size of the holding current and report a wrong scale.

**Suggested fix**
- README, after the time-offset sentence: "PatchMaster also stores a zero offset for some traces (977 of the 1,993 in the six public files). It is given in the series' `comments` as `zeroData` and is not subtracted. PatchMaster's 'Subtract Zero Offset' display and its exports subtract it, and some readers apply it."
- review.md:58: add "PatchMaster's zero offset is not applied; turn off 'Subtract Zero Offset' first."
- Add it to validation.md's section on what the round trip does not cover.
- If the code may change, rename the comment key to `zeroData_not_applied`, to match the time offset.

Verified against a source: yes.

## 2. MINOR. The bridge balance has more support than the documents say

**Where**
- docs/review.md:44-46.
- docs/status.md:19.
- The `BRIDGE_ASSUMPTION` text in src/datAmp.ts:79-80, which is written into NWB files made from PatchMaster recordings.

**Quoted**
- review.md: "The bridge balance is an assumption. Its support is Tony DeFazio's memory of the setting he used on one rig in 2020".
- In the file: "ASSUMED, not stated by HEKA: ... that sRsValue is the resistance compensated".

**Evidence.** HEKA's format notes do not define the field, as the docs say. HEKA's PatchMaster manual (June 2023) does define the trace parameter of that name:
- Page 216: "Rs-value: Absolute fraction of the compensated R-series value. The value depends on the % of R-series compensation."
- In its analysis functions: "Rs-value: Compensated Series resistance value."
- On Rs Comp: "In current clamp mode, Rs Comp will act as a bridge compensation."

The PatchMaster Next manual says the same three things. Both halves of the assumption therefore have support from HEKA. One step stays inferred: the manual describes the trace's Rs-value, and the tool writes the amplifier state's `sRsValue`.

This also explains the difference from x-to-nwb, whose DatConverter.py has `bridge_balance = 1.0 / ampState.GSeries`. The two agree only at 100 percent compensation, which is the setting HEKA recommends for the bridge.

**Suggested fix**
- review.md: "The bridge balance is our reading of two statements in HEKA's manual (Rs Comp acts as the bridge in current clamp; Rs-value is the compensated part of R-series). It is consistent with one rig's recordings and has not been compared with a written setting."
- Cite the manual in status.md, and correct "not stated by HEKA" in the in-file text.

Verified against a source: yes.

## 3. MINOR. The liquid junction potential does not say that PatchMaster corrects for it online

**Where:** README.md:118-119; spec/ndx-roundtrip.extensions.yaml:215 and 278.

**Quoted (spec):** "It is the setting, not a statement that the recorded values were or were not corrected by it."

**Evidence**
- HEKA's PatchMaster manual, section 7.1.9: LJ "works in conjunction with the V0 operation" to give an online correction, and "No correction is performed if LJ = 0."
- Myokit reads this the same way: if the value is non-zero, "No further a posteriori correction is necessary."

**Why it matters.** A reader who finds `liquid_junction_potential = 0.010` may subtract it a second time. This is the usual error with this field.

**Suggested fix.** Add to the README, and to the spec at its next version: "HEKA's manual describes a non-zero value as an online correction made while recording, when Auto V0 was run first. Do not correct again without checking."

Verified against a source: yes.

## 4. MINOR. ABF sweep starts can now be called checked against another reader

**Where:** docs/status.md:11.

**Quoted:** "Checked by hand on two files against the protocol's start-to-start interval, not against another reader".

**Evidence.** I compared the starts from `readAbf` with Neo 0.14.6's `segment_t_start` on the 83 pyABF files. All 70 files with a synch array agree (1,783 sweeps, none differ). The other 13 have no synch array, so there was nothing to compare. This tested the reader's values, not starts read back from a converted NWB file.

**Suggested fix.** Add this comparison to tools/abf_check.py and state the result, or leave the sentence as it is. It is accurate today, only weaker than it could be.

Verified against a source: yes.

## 5. MINOR. The limit of Neo as a second reader is not stated

**Where:** docs/review.md:42-43; docs/validation.md:133; README.md:283-284.

**Quoted:** "Neo is other people's reader and agrees on the samples".

**Evidence**
- The statement is true, and Neo's sample reading is a port of the Matlab abfload/abf2load.
- Neo's own docstring says its parsing of the ABF 2 strings section "relies on an idea presented in pyABF". ABF 2 channel names and units come from that section, so agreement on *units* there is not fully independent.
- All three readers use the same gain formula. All 83 files have a signal gain of 1 and a signal offset of 0, so agreement on them does not test those two terms.

**Suggested fix.** One clause in validation.md: "Neo takes its way of finding ABF 2 names and units partly from pyABF; its reading of the samples is its own. No file here has a signal-conditioner gain other than 1."

Verified against a source: yes.

# Checked and found right

**ABF reading**
- The offsets used for samples, scaling, synch array, epochs and telegraphs match pyABF at commit 3ad9cd6f and, where Neo reads them, Neo's tables. `nAlternateDACOutputState` at protocol + 182 in ABF 2 matches Neo's layout.
- The step rules (first 1/64 of the sweep, level and duration increments, level between sweeps) match pyABF's waveform.py.
- Two stated pyABF behaviors are real: it takes an ABF 1 holding level from the first epoch levels, and it refuses ABF 1 floats.
- `abf_check.py` on four files, including the multichannel ABF 1 with tags and one with an instrument offset: 4 of 4 agree with pyABF and with Neo.

**PatchMaster**
- Trace scale, interval, start and zero offsets match HEKA's PulsedFile_v9 notes. Myokit and heka_reader also scale by `TrDataScaler`.
- The amplifier fields I compared (gain, Rs, C-slow, G-series, holding, junction potential) have the same offsets in HEKA's v9 and v1000 notes, as status.md says.
- The EPC 10 manual supports C-Fast Total as the sum of the two amplitudes, and has the "bridge" and "negative capacitance" wording.
- The time-offset count in README:73 is right: 70 traces (24 + 46). DemoV9Bundle.dat has another 24; its counts match DemoData.dat's in every field I tallied, so "two public files" should be three, or should say why that one is left out.

**NWB**
- `pynwb-validate` found no errors on one public PatchMaster file and one ABF file converted with 0.7.1.
- The choice of clamp type follows the telegraphed mode or HEKA's recording mode.

**Export**
- By reading: the header fields written match the offsets the readers use. Integers go to ABF 1.83 and floats to ABF 2.
- `export_check.py` on 000043, 000292, 001281 and 001789: all agree. The starts compared match the README table (44 and 2 for 000043; none for the other three).

# Could not check

- **Axon's header source (ABFHEADR.H / ABFFIO).** I did not find it. I read the ABF 2.0.9 user guide, which gives no field offsets. From memory only, Axon's library applies the signal gain and offset only when `nSignalType` is not 0; this tool, pyABF and Neo apply them always. No file here would show a difference.
- **Two ABF 1 positions:** the user-list switch at 3360 agrees with pyABF only, and the alternating-output flag at 5876 is in neither pyABF nor Neo.
- **Clampfit:** not available. The documents say so.
- **The private recordings** behind the 95 percent bridge figure.
- I did not run the full `verify` or `abf_check.py` sets, or the export checks on the other six dandisets, as the brief directs or for scope.

I saw no other reviewer's report. I ran none of the downloaded code. My scripts and downloaded references are in /private/tmp/claude-501/s/350085445281/scratchpad/round2/work/06; nothing in the artifact or the sources was changed.
