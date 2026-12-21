GRANT 3 ok — Read, Grep, Glob
(I also hold SubagentHandback, which only delivers this report. I have no editing tool and no shell, so everything below was read or added up by hand. Nothing was run.)

# Role 03, consistency auditor: nwb-roundtrip 0.7.1

No blocking findings. One major, eight minor. In `docs/review.md` itself I found one minor problem (the undated non-public runs). The major finding is in `docs/status.md` and the README, which it sends the reviewer to read.

Paths are relative to `/private/tmp/claude-501/s/350085445281/scratchpad/round3/artifact`.

## Findings

**1. MAJOR. The filter bandwidth is said to be a field of PatchMaster current-clamp series, and the code does not write it.**
- Where: `docs/status.md:51`, in the PatchMaster section: "The extension's fields | junction potential, pipette offset and filter bandwidth; **in voltage clamp also** the holding potential ...". So the filter bandwidth is claimed for both clamps.
- Evidence: `src/datAmp.ts:138-141` (`extensionFields`) writes only `liquid_junction_potential` and `pipette_offset` for a `CurrentClampSeries`. `lowpass_filter_bandwidth` is written only in the voltage-clamp branch (line 136). `src/dat.ts:184` takes its settings from that function alone.
- The spec agrees with the code: for current clamp, `spec/ndx-roundtrip.extensions.yaml:306` defines the field by Axon's `fTelegraphFilter` only.
- Same error inside every converted PatchMaster file: the Device description (`src/datAmp.ts:195`) says "filter bandwidth are fields of the series", with no limit to voltage clamp.
- `README.md:139` lists the field on `RoundtripCurrentClampSeries`. That is true of the type, but a PatchMaster user will not find it filled. `README.md:144` ("written only when the original holds the value") gives a reader the wrong reason for its absence.
- Why it matters: `docs/review.md:119` asks the reviewer to open a recording whose settings they know and say which are wrong.
- Fix: in `status.md:51` write "junction potential and pipette offset; in voltage clamp also the filter bandwidth, the holding potential ...". Correct the Device description. In the README say the current-clamp field is filled from ABF only. Or write the field, if HEKA's value means the same in current clamp.
- Verified against a source: yes.

**2. MINOR. "Written as 0" is not true of every compensation that is off.**
- Where: `docs/status.md:54`: "A compensation that is switched off is written as 0, not as its dial's value."
- Evidence: `src/datAmp.ts:57-58` and line 108 leave `capacitance_compensation` out when `sCCCFastOn` is 0 ("so it is not read as '0 farads'"). `whole_cell_series_resistance_comp` is left out when C-slow is 0 (lines 94-96).
- Fix: "Series-resistance compensation, the bridge and C-slow are written as 0 when off; the current-clamp C-fast, and the series resistance that goes with C-slow, are left out."
- Verified: yes.

**3. MINOR. Two accounts of whether series-resistance compensation in voltage clamp was seen on real files.**
- Where: `docs/status.md:57`: "**Only on made-up bytes:** series-resistance compensation switched on in voltage clamp."
- Evidence: the bridge decision (`docs/adr/2026-12-18-49a8-...md:17-19`) rests on "voltage-clamp series looked at with the compensation on (86 traces, two settings, lab recordings)". `BRIDGE_ASSUMPTION` (`src/datAmp.ts:82`) repeats that in each PatchMaster file that stores an amplifier state.
- Both may be true: the stored values were read from real files, and the written NWB field was tested only on made-up ones. The page does not say so. The 86 traces are also missing from status.md's "What it rests on" list for the bridge.
- Fix: say "the NWB field `resistance_comp_correction` with compensation on has been read back only from made-up bytes", and add the 86 traces to the bridge list.
- Verified: the contradiction, yes. Which account is right, no; the recordings are not public.

**4. MINOR. The 1.53 GB is the size of the 24 identical files, but is attached to 26.**
- Where: `docs/validation.md:49` ("1.53 GB, chosen by size before any was run ... | 26"), `docs/status.md:13` ("1.53 GB ... | 24 of 26 identical") and `site/index.html:202` ("1.53 GB ... 26").
- Evidence: adding the Bytes column of `docs/demonstration-zenodo-patchmaster.md`, the 24 come to 1,530,177,912 bytes. With the two refused files (5,256 and 115,880,344) the 26 come to 1,646,063,512, or 1.65 GB. That document's own line 3 attaches the size correctly, to the 24.
- Fix: in all three places write "26 files, 1.65 GB; the 24 that came back are 1.53 GB".
- Verified: yes.

**5. MINOR. The bridge figure is given on three different bases.**
- `docs/status.md:73`: "In the twelve recordings of March 2020 it **is** 95 percent of the stored series resistance", with no exception.
- `docs/validation.md:186-187`: 890 series whose bridge is not 0, at 95 percent "in every one looked at".
- The decision's amendment (lines 54-55): 910 current-clamp series, of which 890 are not 0 and 20 store 0, and "in every one looked at".
- So status.md drops both the 20 zeros and the fact that only some were looked at. No document says how many were looked at. `src/datAmp.ts:70-71` goes further and gives all 890 as storing 95 percent.
- Fix: use one sentence everywhere: "Of 910 current-clamp series, 890 store a value that is not 0; in the N looked at it is 95 percent of the stored series resistance." Fill in N.
- Verified: the wording, yes. The recordings, no.

**6. MINOR. The README names the wrong amplifier setting for ABF.**
- Where: `README.md:103`, column "Amplifier settings": "the gain, where the amplifier reported it to Clampex".
- Evidence: the one amplifier field written for ABF is `lowpass_filter_bandwidth` (`src/abfPlan.ts:66-68`). The telegraphed gain goes into the samples' scale (`src/abf.ts:208`) and into `comments`; no NWB `gain` field is written.
- The filter bandwidth field is also missing from the ABF section of `docs/status.md`. Line 113 there says "telegraph values are in each series' `comments`", which reads as though none is a field.
- Fix: in the README, "the filter bandwidth, as a field; the gain is in the samples' scale and the comments; both only where the amplifier reported them". Add the field to status.md's ABF table.
- Verified: yes.

**7. MINOR. The note on which non-public runs are old omits three recordings.**
- Where: `docs/review.md:50`: "Of the files that are not public, the 166 were run with version 0.1.1 and the twelve with 0.6.0. They have not been run again."
- Evidence: the table just above also counts 2 ABF files and 1 crashed recording as not public. The ABF pair was run with 0.5.1 (`docs/status.md:101`). I found no version for the crashed recording in any document.
- This matters because `docs/validation.md:57-59` says runs before 0.7.1 did not test the `residual_runs` table, and its table gives no version for these two rows. A reader cannot tell that they are affected.
- Fix: add "the two ABF files with 0.5.1 and the crashed recording with [version]" to review.md, and the versions to those rows of validation.md.
- Verified: yes, except the crashed recording's version.

**8. MINOR. "Overlap" has two meanings in the export results.**
- Where: `README.md:288`: "Where the starts are missing or overlap (159 of the 520 sweeps) the sweeps are put end to end."
- Evidence: the table row for 000025 (line 276) says "agree; 12 pairs of sweeps overlap, in different ABF files". Those are not among the 159: 80+14+13+16+6 = 129 without starts, 28 in 001750 and 2 in 000043 make 159. The export's `.json` files that I read for 000025 say "as the NWB file gives them".
- `docs/validation.md:161-163` has the same gap: it describes the 159 as including "starts closer together than the sweeps are long", without saying within one ABF file.
- Fix: "missing, or overlap within one ABF file (159 of the 520 sweeps)", in both places.
- Verified: yes.

**9. MINOR. Two pointers to "the six PatchMaster files" do not fit what they point at.**
- `docs/validation.md:147-149`: "the six PatchMaster files in demonstration-public-patchmaster.md **that are not from Zenodo**". That document holds exactly six and none is from Zenodo, so the qualifier sends the reader looking for others.
- `site/index.html:241`: "all six PatchMaster files above". The table above it has two rows of public PatchMaster files, one of 6 and one of 26.
- Fix: drop the qualifier in validation.md. On the page write "the six public PatchMaster files that are not from Zenodo".
- Verified: yes.

## Checked and found right

**Round-trip counts**
- ABF: the demonstration table has 83 ABF rows, 15 ABF 1 and 68 ABF 2, plus the simulated file, making 84. Programs: 74+3+2+1+3 = 83.
- PatchMaster: 6+24 = 30 public, 31 with the simulated file. The 12 and the 166, with their possible overlap, are stated alike in review, README, status, validation and the page.
- Zenodo: 12+12+2 = 26 chosen, 12+10+2 = 24 identical, 2 refused. Series add to 4,803, the version list adds to 26, and 26 files are in the sources folder.
- Public PatchMaster: 1,993 series (the total in status.md) and 23.1 MB. Three files come from HEKA's Mac installer, as review.md says.
- Simulated file: 240,000 + 8,376 = 248,376 bytes, 96.6%.

**Export counts**
- 520 sweeps and 113 ABF files. Files per dandiset match the sources folder: 3, 44, 7, 6, 1, 48, 1, 1, 1, 1.
- 361 + 159 = 520. Three files with impossible units, six with no usable start and two with some overlaps all match the table.
- The options in `docs/export-dandi-files.md` match the README's "What it asked" column.

**Agreement between documents and code**
- 104 test cases counted in `test/`, as claimed.
- Version 0.7.1 in `package.json`, `src/nwb.ts`, the page (twice) and the document headers. Extension 0.3.0, wrapper 0.3.0 and Node 24 also agree.
- The quoted outputs (`all comparisons hold`, `agrees`, `identical after the round trip`) are in the tools and `src/cli.ts`. Options named in the README and review.md exist in `src/cli.ts`. The README's five flags are those in `src/batch.ts`.
- The rebuild steps in validation.md, on the page and in the NWB file agree.
- 1,341 commands, 67 from ABF 1, 1,783 sweeps in 70 files, 13 and 4 without starts, and 31 tags agree wherever they appear.
- What is refused and what is not tried agree across all documents. "Lossless" is never used of `export`. The decisions index matches its files.

## Not checked
- Nothing was run. Test results, SHA-256 values and the readers' agreement are taken from the documents.
- I did not add up the 273.9 MB total of `docs/demonstration.md`.
- I opened only some of the 113 export `.json` files; the starts wording was searched across all of them.
- The figures for 248 sweeps, 94 traces and 977 zero offsets agree between documents, but I did not count them in the recordings.
- The project has no glossary, so terms were compared only between documents.
- I came across no earlier review or other role's report.
