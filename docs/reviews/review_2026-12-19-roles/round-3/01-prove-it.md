GRANT 1 MISMATCH — missing Grep, Glob; holds no forbidden tools (held: Read, Bash, SubagentHandback). I searched with grep/find through Bash.

# Findings, role 01 (claim and data verifier), nwb-roundtrip 0.7.1

No blocking finding. The central claims and nearly every headline count reproduced exactly: round trips, hashes, reader comparisons and the export table. Two statements are wrong against the data (major). Six are minor.

## Major

**1. README.md:276. The overlap count for 000025 is wrong.**
- Quoted: "agree; 12 pairs of sweeps overlap, in different ABF files"
- Evidence: I read every start, length and rate in `000025.nwb` with h5py. **29 pairs of sweeps overlap, involving 37 of the 191 sweeps.** Twelve is only the number of *neighboring* sweeps in time order that overlap. For example, the 30 s sweep starting at 152 s overlaps four later sweeps (172, 173, 176 and 180 s).
- The same method gives exactly 1 pair for 000043, as documented.
- Fix: "agree; 37 sweeps overlap another (29 pairs), in different ABF files".
- Verified against source: yes.

**2. docs/status.md:51 (PatchMaster, "Amplifier settings"). A current-clamp field is claimed that is never written.**
- Quoted: "The extension's fields | junction potential, pipette offset and filter bandwidth; in voltage clamp also the holding potential, ..."
- This says filter bandwidth is written in both clamp modes. In `src/datAmp.ts` `extensionFields` (lines 124-143), the CCMode branch writes only `liquid_junction_potential` and `pipette_offset`.
- Evidence from converted public files, current-clamp series that carry `lowpass_filter_bandwidth`:

| File | Series with the field |
|---|---|
| 2017_12_18B | 0 of 308 |
| HEKA_Example_File | 0 of 187 |
| Nov2317A | 0 of 119 |
| FMN_DemoData | 0 of 84 |
| Evoked_APs | 0 of 19 |
| Jan2821C | 0 of 16 |
| 2026-05-19_001 | 0 of 5 |

- The value is in the comments only. The NWB file's own Device description (`src/datAmp.ts:195`) makes the same unqualified statement. The README's table of the extension's types is correct as a definition, because ABF files do write the field in current clamp.
- Fix: "junction potential and pipette offset; in voltage clamp also filter bandwidth, the holding potential, ...". Correct the Device text too, or write the field.
- Verified: yes.

## Minor

**3. docs/status.md:57. A public file contradicts "only on made-up bytes".**
- Quoted: "**Only on made-up bytes:** series-resistance compensation switched on in voltage clamp."
- Evidence: the public `FMN_DemoData.dat` has 28 voltage-clamp series with `sRsOn` set. They are written as `resistance_comp_correction` 61.1458 percent, with `sRsValue` 5,544,127 ohms equal to `sRsFraction / sGSeries`. ADR 49a8 also mentions 86 lab traces with the compensation on.
- Fix: say it occurs in 28 series of FMN_DemoData, and that nobody has compared it with a known setting.
- Verified: yes.

**4. docs/status.md:77 and docs/validation.md:189. The bridge evidence omits a public file the project already runs.**
- Quoted: "Not checked on another amplifier or PatchMaster version"; "is consistent on one rig ... and is not checked on another amplifier or version"
- Evidence: FMN_DemoData (PatchMaster Next 1.5.0) has 84 current-clamp series with a bridge that is not 0: 3,464,924 ohms, `sRsFraction` 1.00168. The stored value equals `sRsFraction / sGSeries`. The amplifier's serial number is 550691.
- So the relation holds on another file that any reviewer can download. No setting written down by a person is known, so the assumption is still unconfirmed. This is the only public evidence a reviewer could inspect.
- All 84 series hold one and the same value, so it is a single observation.
- Fix: add it to both places. The `BRIDGE_ASSUMPTION` text in `src/datAmp.ts` says the same and would need the same change.
- Verified: yes.

**5. docs/status.md:73. Says more than its own record.**
- Quoted: "In the twelve recordings of March 2020 it is 95 percent of the stored series resistance."
- Evidence: the amendment to ADR 49a8 says 890 of the 910 current-clamp series are not 0, 20 store 0, and 95 percent holds "in every one looked at". validation.md:187 keeps that qualifier; status.md drops it.
- Fix: "In the 890 of 910 current-clamp series that store one, it is 95 percent ... in every one looked at."
- Verified: against the ADR only. The recordings are not public.

**6. docs/demonstration-public-patchmaster.md:24-26. The link goes to the wrong HEKA page.**
- Quoted: "HEKA's [support page](...11259827198867-PATCHMASTER) speaks of a file format change for data of versions 1.3 to 1.5.2"
- Evidence: I read that article through Zendesk's public API, because the page itself returns a bot check. It contains no such sentence. It says only that 2x92's "data file is compatible with PATCHMASTER NEXT version 1.3 and higher".
- The sentence is in a different article, **11259964532371, "PATCHMASTER NEXT"**: "Data created with PATCHMASTER NEXT versions 1.3 through 1.5.2 can only be opened with PATCHMASTER version 2x92 due to a file format change, and vice versa."
- Fix: change the link. Consider quoting the "can only be opened with" part, since it bears on reading Next 1.3 to 1.5.
- Verified: yes.

**7. docs/validation.md:182, site/index.html "Start times", docs/review.md "Where we think it is weakest". A visible fact about start times goes unmentioned.**
- All 12 recordings of Zenodo record 4311847 convert with a start on **2006-01-01**, between 01:36 and 07:37. Their names are dates from Sep 2020 to Apr 2021 (Jan2821C gives 2006-01-01T04:37:49).
- The other 12 converted Zenodo files give dates that match their names. This therefore looks like that rig's clock rather than a reading error; that is my inference.
- The tool prints no remark about it, and the documents mention only sweeps that hold no clock time. A reviewer who opens one of these 12 files will see a date about 15 years off and may take it for a bug.
- Fix: one sentence in demonstration-zenodo-patchmaster.md, and in the start-time caveat: "the clock is written as stored, even when it was plainly wrong".
- Verified: yes.

**8. docs/export-dandi-files.md, table "Whose data they are", row 000025.**
- Quoted: column "First contributor", "Soltuzu, Liviu", under "as DANDI lists them".
- Evidence: DANDI lists "Blue Brain Project, EPFL" (an organization) first and Soltuzu second. Soltuzu is the only one in the citation.
- Fix: rename the column "First person listed" or "First author in DANDI's citation".
- Verified: yes.

# Claim ledger: recomputed and matching

| Quoted | Source or command | Result |
|---|---|---|
| 84 of 84 identical, 273.9 MB | `verify` on the fixture and 83 ABF files | 84 of 84; 273,907,408 bytes; every table row equals mine |
| 6 of 6, 23.1 MB | `verify` | 6 of 6; 23,142,580 bytes; every row equal |
| 24 of 26 identical, 2 refused, 1.53 GB, 4,803 series | `verify` | same; 1,530,177,912 bytes; every row equal; both refusals give the stated reason |
| `104 passed`; typecheck | `npm test`, `tsc --noEmit` | 104 passed; clean |
| 83 of 83 with pyABF 2.3.8 and with Neo 0.14.6 | whole `abf_check.py` set | same |
| 1,783 sweep starts; 4 files read as one sweep | same | same |
| 1,341 command series, 67 from ABF 1; 31 tags in 10 files | same, plus `describe` | same; series made equals series compared, so none was skipped |
| 15 ABF 1, 68 ABF 2; 74 Clampex, 3 AXENGN, 2 AxoScope, 1 Fetchex, 3 none; 1 to 16 channels; 4 files before ABF 1.6 | pyABF headers | same |
| The tag exception: one four-channel ABF 1 file, half the time | header of `19122043.abf` | same |
| Zero offset in 977 of 1,993; 248 sweeps with no clock in three files; 94 traces with a time offset | converted files | same |
| PatchMaster version counts 12/4/4/4/2 | headers | same; the counts include the two refused files |
| Export table: sweeps, ABF counts, questions, largest change, starts; 113 ABFs, 520 sweeps, 361 and 159 starts | all documented commands and `export_check.py` re-run | same except finding 1; my 113 ABFs are byte-identical to those supplied |
| `--samples floats` on 000008, 000934, 001750 | re-run | each agrees, under one part in a million |
| Three impossible units; six files with unusable starts; two more with overlaps | h5py and pynwb | same |
| Five PatchMaster files converted, four exported and agreeing, one refused | re-run | same; DemoV9Bundle, the sixth, is refused too |
| 0.7.0 was up to 1.4 pA off, 240 read as 241.4, and its check passed it | public 0.7.0 run on 000934 | 1.434 pA; 241.43; labeled "on the samples' own grid"; the old check says 48 of 48 agree. 0.7.0 also refuses this tool's own types |
| Before 0.7.1, `residual_runs` was worked out again | source comparison | same |
| DANDI: hashes, sizes, titles, versions, licenses, how files were chosen | DANDI API | all match except finding 8; the choice for 000008 reproduces from the draft listing (position 100 of 400) |
| Zenodo: 66, 89 and 13 `.dat` files; size limits; even spacing; licenses | Zenodo API | same; the published MD5 matched for the files I compared, those under 60 MB |
| First commit 2026-12-17; pyABF `3ad9cd6f` is still current with 83 files | clones | same |
| About 700 MB of disk | fresh clone and `node_modules` | 589 + 112 MB; the Python packages add about 165 MB |
| NIH quotations; HEKA quotations (bridge, section 4.14, Rs-value, "9" to "1000", 1.6 format change, "can NOT be opened") | source pages and PDFs | all present |
| x-to-nwb writes 1/`sGSeries` whether or not compensation is on | its `DatConverter.py` | same |
| HEKA's v1000 amplifier offsets equal v9's | both format notes | all 170 constants equal |

Also confirmed:
- **Setup in review.md:** works in a fresh Python environment. `convert ... --unpaired` works on both formats and writes beside the recording.
- **Cut-short files:** two ABF files come back whole and say they are cut short. A cut PatchMaster file is refused.
- **Validators:** 13 converted files pass `pynwb-validate`. NWB Inspector's findings are as described.
- **Independent rebuilds:** `restore_check.py` and `recipe_check.py` hold on 6 files, including the three named Zenodo recordings.
- **Export formats:** integer files begin `ABF ` and float files begin `ABF2`.
- **Page and links:** `site/convert.js` rebuilds identically. Every relative link and anchor in the README and docs resolves.

# Could not check
- Everything not public: the 166, the twelve (no hash recheck), the crashed recording, the two lab ABF files, and the 890-series figures.
- The page in any browser, including the Firefox and Safari claims (left to role 10). `dandi validate` is not installed here.
- The AI-agent rebuilds as events. I did not re-run their scripts.
- "Current jumps 2 to 3 samples after each step" on three files, because the files are not named.
- HEKA's release notes for 1.3. The addresses I tried did not return them. Those for 1.4.1, 1.5.1 and 1.5.2 mention no data-format change, as stated.
- PatchMaster samples in SI units against another reader. The documents say plainly that this has not been done.

I changed nothing in the artifact or the sources. I saw no earlier review or other role's report. My work is in /private/tmp/claude-501/s/350085445281/scratchpad/round3/work/01 , with logs in its `log` folder.
