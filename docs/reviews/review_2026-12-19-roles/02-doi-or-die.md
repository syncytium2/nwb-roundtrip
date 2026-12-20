GRANT 2 MISMATCH — missing Grep, Glob; holds no forbidden tools (held: Read, Bash, WebSearch, WebFetch). Searching was done with grep through Bash, so no check was lost.

Artifact: snapshot at commit 3060bf8, which equals `main` on GitHub today. Identifiers were resolved live by curl, the GitHub, PyPI and DANDI APIs, or WebFetch. No finding is blocking.

## Findings

**1. MAJOR. Another converter writes a different `bridge_balance` from the same bytes, and the documents do not mention it.**
- **Where:** README.md:251 (the `bridge_balance` row); docs/review.md:55-57; docs/validation.md:149-154.
- **Text:** "An assumption, and the file says so ... Confirmed on one rig".
- **Evidence:**
  - byte-physics `x-to-nwb` (PyPI 0.2.2) converts ABF and PatchMaster `.dat` to NWB. In `src/x_to_nwb/DatConverter.py`, lines 673-674 on main, it writes `bridge_balance = 1.0 / ampState.GSeries`. That is the whole series resistance, written even when Rs compensation is off.
  - This project writes `sRsValue`, or 0 when compensation is off. The two disagree by 5 percent at a 95 percent setting, and completely when compensation is off.
  - `git grep` finds no `x-to-nwb`, `x_to_nwb` or `ipfx` anywhere in the snapshot.
  - HEKA's PatchMaster Next manual (`m_PM_Next.pdf`, December 2025, p. 58) supports this project: "In current clamp mode, series resistance compensation will act as a bridge compensation ... setting RS Comp to 100%". The project cites only the EPC 10 USB manual.
- **Fix:** Say that x-to-nwb writes 1/`sGSeries`, and why this tool differs. Cite the Next manual page. Agreement to report: x-to-nwb also writes `capacitance_fast` as `CFastAmp1 + CFastAmp2`.
- **Verified against source:** yes.

**2. MAJOR. The closest prior art is missing, and the "Why" section makes an unsourced claim about other tools.**
- **Where:** README.md:47-49; site/index.html:152.
- **Text:** "often converted long after acquisition by tools that keep the samples and lose what says how to read them: ... no amplifier settings".
- **Evidence:**
  - No tool, dataset or count is given for "often" or for any listed fault.
  - x-to-nwb covers the same two formats and writes amplifier settings from PatchMaster files (gain, C-fast, C-slow, Rs compensation, bridge). The sentence is therefore not true of tools in general.
  - I did not establish that the sentence is false of the files on DANDI. It is unsupported, not refuted.
- **Fix:** Name x-to-nwb and NeuroConv as existing converters and say what differs, namely byte-for-byte rebuilding. Either support the faults with named examples (your own export run found units the numbers cannot be in) or write "some".
- **Verified:** yes for x-to-nwb; the "often" claim has no source to check.

**3. MAJOR. "Written by Clampex 9.2 to 11.1" is false for 9 of the 83 pyABF files.**
- **Where:** README.md:241 ("written by Clampex 9.2 to 11.1"); docs/validation.md:41; site/index.html:177.
- **Evidence:** I read the creator field of all 83 files with pyABF 2.3.8.

| File | Creator field |
|---|---|
| `130618-1-12.abf` | FETCHEX 6.0.3.06 |
| `16d22006_kim_gapfree.abf` | AxoScope 10.3.2.1 |
| `File_axon_2.abf` | AxoScope 9.2.0.9 |
| `File_axon_7.abf` | AXENGN 2.0.2.2 |
| `sample trace_0054.abf` | AXENGN 2.0.2.2 |
| `user-list-durations.abf` | AXENGN 2.0.1.69 |
| `171116sh_0020_saved.abf` | no program named |
| `f1_saved.abf` | no program named |
| `invalidDate-abf1.abf` | no program named |

- **Fix:** "74 name Clampex 9.2 to 11.1; the rest name AxoScope, AXENGN or FETCHEX, or no program." This is also a stronger claim, because it shows more variety.
- **Verified:** yes.

**4. MINOR. "No source states a license that allows copying them here" is wrong for one file.**
- **Where:** docs/demonstration-public-patchmaster.md:4.
- **Evidence:** `2026-05-19_001.dat` is in delvendahl/pyHEKA, whose `LICENSE` is AGPL-3.0. That license permits copying under its terms. Modified-EFEL states no license. I found no license statement for the HEKA files, but did not read HEKA's terms page.
- **Fix:** "None is copied here. One is in a repository under AGPL-3.0; we found no license for the others."
- **Verified:** yes.

**5. MINOR. Two different public files are named `Evoked_APs.dat`, and the sources are hard to follow.**
- **Where:** docs/demonstration-public-patchmaster.md:8-13.
- **Evidence:**
  - The table's file comes from the Next 1.7.0 Mac installer (`36a96209...`, 200,396 bytes).
  - HEKA's `patchmaster_demodata.zip`, which the same table cites for DemoV9Bundle, also holds an `Evoked_APs.dat`. It is 198,300 bytes, `348d4246...`, version text "v2x90, 03-Oct-2015".
  - A reviewer who takes it from the zip gets a hash mismatch.
  - The sources are plain text, not links. The HEKA quotation ("can NOT be opened with PATCHMASTER software") has no link.
- **Fix:** Add a note on the second file, and these direct links, all of which answered 200:
  - https://www.heka.com/downloads/software/mac/PATCHMASTER_NEXT_1.7.0_Mac.zip
  - https://www.heka.com/downloads/software/demodata/patchmaster_demodata.zip
  - https://www.heka.com/downloads/software/downloads_patchmaster_next.html (the quotation; in a browser the page sends you to `downloads_main.html#down_patchmaster_next`)
- **Verified:** yes.

**6. MINOR. "PatchMaster Next 1.0 to 1.5 writes the same layout ... only the version text differs" rests on two files and omits HEKA's contrary wording.**
- **Where:** docs/demonstration-public-patchmaster.md:15; the range is repeated at docs/review.md:44 and site/index.html:212.
- **Evidence:**
  - Only files from 1.0.0 and 1.5.0 were run.
  - HEKA's support page (updated 2026-09-18) says: "Data created with PATCHMASTER NEXT versions 1.3 through 1.5.2 can only be opened with PATCHMASTER version 2x92 due to a file format change, and vice versa".
  - HEKA's download page says 2x91 or more recent for the same range.
  - This does not refute the claim, since the 1.5.0 file round-trips. It does mean HEKA reports some change within the range.
- **Fix:** "Files from 1.0.0 and 1.5.0 have been run; 1.1 to 1.4 and 1.5.1 to 1.5.2 have not." Cite HEKA's note.
- **Verified:** yes.

**7. MINOR. The layout notes cited are only the older set.**
- **Where:** README.md:250, "HEKA's `AmplTreeFile_v9.txt` and `PulsedFile_v9.txt`"; "HEKA's published layouts" at validation.md:150 and site/index.html:203.
- **Evidence:**
  - HEKA also issued v1000 notes, headed v2.90.4. They describe files from v2x90.3 on, including most of the public files.
  - I compared the two sets through the copy at github.com/swharden/HEKA-File-Format. `AmplTreeFile` differs only in its heading, so the amplifier-state offsets hold.
  - In `PulsedFile`, the state at offset 472 is renamed `SeOldAmpState`, with the note "the AmplStateRecord is now stored in the .amp file". Offset 128 becomes `SeAmplStateRef`, "0 => use local oldAmpState".
  - No document links to the notes. The address in `src/hekaAmp.ts:4`, `ftp://server.hekahome.de`, timed out twice.
- **Fix:** Cite both sets and link the GitHub copy. The main thread should have someone confirm that `src/hekaAmp.ts` follows the v1000 rule for choosing the state. I did not test that.
- **Verified:** yes for the notes; no for the code's behavior.

**8. MINOR. Provenance points to a private repository.**
- **Where:** README.md:264-266.
- **Text:** "copied from cerebro (commit `1e0b2f23`) ... where they are tested against Igor Pro's reading".
- **Evidence:** The commit and its three files exist, but `syncytium2/cerebro` is PRIVATE. An outside reviewer can check neither the commit nor the testing claim.
- **Fix:** Say the repository is private and that the testing is the author's statement.
- **Verified:** yes.

**9. MINOR. The datasets are credited by number only.**
- **Where:** docs/export-dandi-files.md:7-19; README.md:219-231.
- **Evidence:** All eleven have authors and titles. Eight have published versions with DOIs, for example 10.48324/dandi.000008/0.211014.0809. 000025, 000043 and 000148 are drafts that can change. Ten are CC-BY-4.0 in whole or part; 000292 is CC0.
- **Fix:** Add title, first contributor, and version DOI or "draft".
- **Verified:** yes; the DOIs are from DANDI's API and were not each resolved at doi.org.

**10. MINOR. The NIH quotation drops its qualifier.**
- **Where:** README.md:29-30; site/index.html:146.
- **Evidence:** The notice reads "strongly encourages the use of established repositories **to the extent possible** for preserving and sharing scientific data".
- **Fix:** Add "to the extent possible".
- **Verified:** yes.

## Checked and right
- **Links:** every external URL in the in-scope files answered 200, except that I did not request the demonstration files' bare GitHub paths as URLs (their contents were fetched directly). No relative link is broken.
- **DANDI:** for all 11 rows, the dandiset, path, asset ID, byte count and SHA-256 equal DANDI's record. All are open.
- **Public PatchMaster files:** I downloaded all six. Every SHA-256 matches, and the version texts of the three installer files match. The installer was unpacked, not installed.
- **HEKA quotations:** "can NOT be opened with PATCHMASTER software" is verbatim. The EPC 10 USB manual (March 2023) says what is attributed to it on C-Fast Total and on the bridge.
- **PatchMaster Next 1.6 layout:** I found no HEKA description in the 1.7.0 release notes, the Next manual (term search) or the conversion guide. pyHEKA ships its own v2000 definitions. "None published" is therefore consistent with what I found, not proven.
- **NIH:** number, effective date, scientific-data definition, and the plan and compliance requirements.
- **NeuroConv:** the three parameter names, "does not guess", and one `IntracellularRecordings` row per sweep. Its `stimulus_command` works for ABF 2 only.
- **pyABF:** commit `3ad9cd6f` exists, MIT license, 83 ABF files, version 2.3.8.
- **Versions that exist:** Neo 0.14.6, pynwb 4.2.0, nwbinspector 0.7.2, dandi 0.82.0, NWB schema 2.11.0.
- **Extension:** `ndx-roundtrip` is not in the NWB extensions catalog, as stated.

## Residual ⚠
- **Prior art searched:** web and GitHub, for lossless or embedded-original NWB conversion and for NWB-to-ABF export. I found no equivalent of either. pyABF's own `writeABF1` writes ABF 1 from arrays and is the nearest relative of `export`. Not searched: journal databases, other fields' archival formats, and non-English sources. The documents do not claim novelty.
- **Correspondence:** nothing in the documents shows anyone asked HEKA for the 1.6 layout or the meaning of `sRsValue`. Ask Tony; one email could settle both.
- **Lab attribution:** "the DeFazio lab" (README.md:265) was not independently confirmed. Ask Tony whether that is the lab's proper name and whether the 166 recordings belong to it.
- **Not checked:** the Firefox 162 and Safari 26.6 version numbers, and anything resting on private recordings.

unreached: 0
