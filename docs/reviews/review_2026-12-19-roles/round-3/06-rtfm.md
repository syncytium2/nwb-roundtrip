GRANT 6 MISMATCH — missing Grep, Glob (no such tools were given; I searched with grep and find through Bash); holds no forbidden tools (no Edit, Write or NotebookEdit)

unreached: 0

# Role 06, methods and domain: nwb-roundtrip 0.7.1

No blocking findings. Two major, five minor. Paths are relative to /private/tmp/claude-501/s/350085445281/scratchpad/round3/artifact. Every finding was verified against a source.

## Findings

### 1. MAJOR: PatchMaster's main traces are stored already leak-subtracted, and nothing says so

**Location:** docs/review.md, "What would help most", the request to compare PatchMaster samples in SI units. The same gap is in docs/status.md ("Samples in SI units"), in docs/validation.md ("What the round trip does not cover") and in the NWB files.

**Quoted:** "turn off 'Subtract Zero Offset' in PatchMaster first, or expect a constant difference"

**Evidence from HEKA**
- PatchMaster Next manual, P/n Leak section, p. 104: "The main data are always stored with leak correction performed. I.e., to replay non-corrected data, the leak responses have to be stored."
- HEKA's DataFormat_v1000.pdf: "Traces with leak pulses are stored leak-subtracted."
- The same manual has a separate display switch, "Subtract Leak Traces", beside "Subtract Zero Offset".
- My inference, not tested in PatchMaster: with "Subtract Leak Traces" off, the display adds the leak response back. The difference would then be a waveform, not a constant.

**Evidence from the files** (my own reader, written from HEKA's PulsedFile_v9 notes)
- Main traces with `TrLeakTraces` > 0: 158 in DemoData.dat, 158 in DemoV9Bundle.dat, 225 in FMN_DemoData.dat, 1 in 2026-05-19_001.dat. Each file holds the same number of separate traces flagged as leak.
- `TrAverageCount` is above 1 in 226, 226 and 100 traces of the first three files.

**Evidence from the converted files**
- FMN_DemoData: 112 leak traces become ordinary voltage-clamp series (96 `RoundtripVoltageClampSeries`, 16 `VoltageClampSeries`). 2026-05-19_001 has 1 more.
- The only sign is PatchMaster's own label, "Leak_1", inside `description`.
- `comments` do not give `TrDataKind`, `TrLeakTraces` or `TrAverageCount`. `/general/notes` does not mention leak.
- A grep for "leak" and "averag" in review.md, README.md, status.md, validation.md, site/index.html, src/dat.ts and src/nwb.ts finds nothing.

**Why it matters:** a reader can take a leak response for a cell's response to the protocol, or leak-subtract a second time.

**Fix**
- Now, in the documents: add to review.md "and turn on 'Subtract Leak Traces': PatchMaster stores the main trace already leak-subtracted". State it in status.md and in validation.md's list of what the round trip does not cover.
- Later, in the code: put the leak, virtual and average-count fields in each series' `comments`, and a sentence in the notes when a file has leak traces.

### 2. MAJOR: the README says the gain is the ABF amplifier setting written; the field written is the filter

**Location:** README.md line 103, column "Amplifier settings".

**Quoted:** "the gain, where the amplifier reported it to Clampex"

**Evidence**
- src/abfPlan.ts writes one setting for ABF, `lowpass_filter_bandwidth`, from the telegraphed filter.
- I converted 05210017_vc_abf1.abf (telegraphed gain 20, filter 2000 Hz). Its 12 series hold `lowpass_filter_bandwidth` and no `gain`. 14o08011_ic_pair.abf gives the same pattern.
- The telegraphed gain is applied inside `conversion` and is given in `comments` as `telegraph.additGain`.
- docs/status.md's ABF section does not say that the filter is written.

**Why it matters:** review.md asks the reviewer to open a recording whose settings they know and say which are wrong. An ABF user following the README will look for NWB's `gain` and find none.

**Fix:** README: "the low-pass filter, where the amplifier reported it to Clampex; the reported gain is in the scale and in each series' `comments`, not in NWB's `gain`". Add a matching row to status.md's ABF table.

### 3. MINOR: status.md says PatchMaster current-clamp series carry the filter bandwidth; they do not

**Location:** docs/status.md, "Amplifier settings", row "The extension's fields".

**Quoted:** "junction potential, pipette offset and filter bandwidth; in voltage clamp also the holding potential, the two C-fast amplitudes and their time constant"

**Evidence**
- `extensionFields` in src/datAmp.ts writes only `liquid_junction_potential` and `pipette_offset` in current clamp.
- None of the 5 current-clamp series of 2026-05-19_001.dat, nor the 187 of HEKA_Example_File.dat, has `lowpass_filter_bandwidth`.
- The extension's own text says that the current-clamp field is for Axon's telegraphed filter.

**Fix:** "junction potential and pipette offset; in voltage clamp also the filter bandwidth, the holding potential, ...". Say that in current clamp the stored bandwidth is in `comments`.

### 4. MINOR: "our reading alone" leaves out evidence that is already in the files

**Location:** docs/review.md, "PatchMaster samples in SI units rest on our reading alone". The same idea is in the claims table, in README.md ("not compared"), and in status.md and validation.md section 4.

**Evidence**
- PatchMaster stores each trace's minimum and maximum, `TrYmin` at byte 224 and `TrYmax` at 232, in the trace's unit. The artifact never uses them.
- I compared them with raw samples × `TrDataScaler` for all 6,796 traces of the 30 public files that can be read:

| Result | Traces |
|---|---|
| Agree within 0.1 percent of the largest sample | 6,707 |
| Both stored values are 0, so nothing to compare | 48 |
| Disagree | 41 |

- In 2,363 of the traces that agree, subtracting the zero offset would break the agreement. That supports leaving it unsubtracted.
- Of the 41, 38 are every trace of Evoked_APs.dat. Its stored limits do not match the samples, yet the ones I printed are whole multiples of the same scale. I could not explain them. The other 3 are in Nov2317A.dat: the minimum matches and the maximum is 0 against a stored value a few steps below.

**Limits:** this is PatchMaster's own number, read at offsets from the same HEKA notes. It is strong support for the scale, and not a second reader.

**A second reader exists too:** pyHEKA, which the documents already cite, returns `data * trace.DataScaler` with no zero offset. x-to-nwb returns `data * DataScaler + ZeroData`. I read both and ran neither.

**Fix:** add the stored-limits comparison as a tool and report its counts, with the Evoked_APs.dat exception. Until then, soften to "rest on our reading of HEKA's notes; not yet compared with another reader". Name pyHEKA as the ready comparison.

### 5. MINOR: wrong section number for the bridge quotation

**Location:** docs/status.md line 69.

**Quoted:** "PatchMaster Next manual, section 4.14"

**Evidence:** there is no section 4.14. The sentence is on page 58, in section 4.3 "Amplifier Parameters", above **Figure** 4.14. The quotation itself is exact, and the EPC 10 manual has the same sentence in its section 5.3.

**Fix:** "section 4.3, page 58 (December 2025 edition)".

### 6. MINOR: one untested ABF scale term is named and others are not

**Location:** docs/validation.md section 4.

**Quoted:** "no file here has a signal-conditioner gain other than 1, so that term is untested"

**Evidence:** I ran the artifact's `readAbf` over the 83 files, counting integer files for the scale terms.

| Term | Files where it has any effect |
|---|---|
| Signal gain not 1 | 0 |
| Signal offset not 0 | 0 |
| Programmable gain not 1 | 1 (File_axon_3.abf) |
| Instrument offset not 0 | 2 |
| Telegraphed gain not 1 | 40 |

**Fix:** "no file has a signal-conditioner gain other than 1 or a signal offset other than 0, so those two terms are untested; the programmable gain rests on one file".

### 7. MINOR: HEKA's bridge instruction is a better test than the one described

**Location:** docs/review.md, the bridge bullet, and the request about known amplifier settings.

**Evidence**
- The paragraph status.md quotes goes on: best compensation comes from Auto C-Slow in whole-cell mode, then current clamp with "RS Comp to 100%".
- At 100 percent the tool's number (`sRsValue`) and x-to-nwb's (1 / `GSeries`) should coincide, so a recording made as HEKA advises cannot tell the two readings apart.

**Fix:** ask for a current-clamp recording with the compensation at a written-down value well below 100 percent, 50 for example, and one with it off.

## Checked and found right

**PatchMaster**
- The amplifier-state and trace-record offsets I compared with HEKA's v9 notes match, as do the mode, amplifier and data-format lists. The AmplifierState layout is the same in the v1000 notes, as status.md says.
- The interleave fields are used as HEKA's text describes them.
- Exact counts confirmed: zero offset in 977 of 1,993 traces; time offset in 94 traces, half a sample each; 248 sweeps with no clock time.
- The quotations on C-fast as "negative capacitance", Rs Comp as "bridge", C-Fast Total as a sum, and "Compensated Series resistance value" are in the manuals.
- The junction-potential warning matches the manuals.
- x-to-nwb does write 1 / `GSeries` as the bridge whenever a state exists, whether or not compensation is on.
- HEKA's release notes and download page support the statements on format 1000, the 1.6 change and "can NOT be opened".
- Computed (virtual) traces in the two large Zenodo files have no amplifier. In the one I converted they become `TimeSeries`, not clamp series.

**ABF**
- The scale formula and the offset sign match the formulas in pyABF's and Neo's source.
- `abf_check.py` on File_axon_3, 14o08011_ic_pair and 180415_aaron_temp: 3 of 3 agree with both readers.
- The step-command rule and its limits are stated fairly.

**NWB**
- Field meanings and units match NWB's own schema for the fields used.
- `pynwb-validate` found no errors on one PatchMaster and one ABF 2 file.
- `restore_check.py` holds on 2026-05-19_001.
- All nine files I converted (six PatchMaster, three ABF) came back identical.

**Export**
- `export_check.py` agrees for 000008, 000043, 001281, 001545, 001750 and 001789. The largest changes are 0.0011 mV and 0.0013 pA, as stated.
- The README's 159 of 520 sweeps adds up.
- The stored numbers support the unit answers for 000008, 001281 and 001545.
- "Not lossless" is kept for `export` throughout.

## Could not check, or did not

- Nothing was opened in PatchMaster, Clampex or Clampfit.
- Axon's own header file (ABFHEADR.H) was not read. ABF was judged against pyABF and Neo only.
- pyHEKA and x-to-nwb were read, not run, as the brief requires.
- The non-public recordings, including those behind the 95 percent bridge figure, were not available.
- The full 83-file and 84-file runs, and the browser, were left to the roles assigned to them.
- For 000025, 000148, 000292 and 000934 I did not repeat the export check.

My scripts, downloads and converted files are in /private/tmp/claude-501/s/350085445281/scratchpad/round3/work/06. The stored-limits comparison is /private/tmp/claude-501/s/350085445281/scratchpad/round3/work/06/scripts/kinds.py, with its reader in pm.py beside it. I changed nothing in the artifact or the sources, and came across no earlier review or other role's report.
