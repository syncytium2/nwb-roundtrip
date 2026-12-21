GRANT 2 MISMATCH — missing Grep, Glob; holds no forbidden tools (held: Read, Bash, WebSearch, WebFetch, and the hand-back tool)

The search tools were replaced by `grep` and `find` in Bash, so no check was lost. I used the 0.24.0 role text, as instructed.

unreached: 1

The unreached source is HEKA's file-format archive, `ftp://server.hekahome.de/pub/FileFormat/`. It timed out three times, and a port 21 probe failed while a control FTP site answered. One Wayback lookup for it returned the local network's "malware" block page, and I did not work around that. No reviewed document cites the archive. It is named in a comment at `src/hekaAmp.ts:4`, and it bears on the "HEKA has published no description" finding below.

## Result

No fabricated, dead or misattributed reference was found. There are no blocking findings, one major and five minor.

## Findings

### 1. MAJOR: about 168 more public PatchMaster recordings appear to exist, and the documents do not mention them
- **Location:** `docs/review.md:30` and `:37-38`; also `docs/demonstration-public-patchmaster.md:5`, `README.md:262`, `site/index.html:180`.
- **Quoted:** "7: one simulated and in the repository, six to download", and "**Most of the PatchMaster evidence cannot be checked by you,** as the table shows."
- **Evidence:** A Zenodo API search for "Patchmaster" found three CC-BY-4.0 records holding PatchMaster `.dat` files:

| Zenodo record | `.dat` files | Total size | Version text in the files sampled |
|---|---|---|---|
| 4311847 (medial amygdala channelrhodopsins) | 66 | 2.3 GB | `v2x65, 19-Dec-2011` |
| 5794197 (CNO-DREADD raw recordings) | 13 | 5.5 GB | `v2x90.5, 09-Apr-2019` |
| 3827171 (PV interneuron LTP, BMP) | 89 | 8.1 GB | `v2x90.2, 22-Nov-2016` |

- I read only the first 40 bytes of three files per record. All nine begin with `DAT2`, the bundle signature. I did not convert any, so the other 159 are inferred from their names.
- The documents' statements are true of what was run. But the weakness they call the worst is one the project could reduce, with real lab recordings under an open license. v2x65 is also older than anything in the 166-file lab set (v2x73 to v2x91).
- **Fix:** Run `verify` on a few from each record and list them with hashes. If there is no time before release, name the three records in `docs/review.md` as public recordings not yet run. The 171128 files are 216 and 339 MB, so they also test larger sizes.
- **Verified against a source:** yes for existence, license and the sampled headers; no for the round trip.

### 2. MINOR: HEKA's own sentence about the 1.6 change is not cited, and two places overstate HEKA's silence
- **Location:** `docs/review.md:72` "changed the layout and has not described it"; `site/index.html:215` "has published no description of it"; `docs/demonstration-public-patchmaster.md:24-26`.
- **Evidence:** HEKA's release notes for 1.6.0 (https://www.heka.com/downloads/software/release_notes/PMNext_1.6.0_ReleaseNotes.pdf, HTTP 200) say under "Data Format Change": "To support large data files, the file format had to be changed slightly. Data files recorded with PATCHMASTER NEXT version 1.5.2 or earlier can be loaded in read-only mode."
- That is a statement of the change and its reason, not a layout. So the claim is incomplete, not false. I found no layout description, but HEKA's format archive could not be reached.
- `docs/validation.md:201-202` and `docs/demonstration-public-patchmaster.md:26` already say "that we found". The other two places are absolute.
- **Fix:** Cite the 1.6.0 notes where the new layout is discussed. Use "has published no description of the layout that we found" in both absolute places.
- **Verified:** yes.

### 3. MINOR: a HEKA statement is paraphrased with no link
- **Location:** `docs/demonstration-public-patchmaster.md:21-22`.
- **Quoted:** "HEKA's support page speaks of a file format change for data of versions 1.3 to 1.5.2; its release notes for those versions describe none".
- **Evidence for the first half:** True. The page is https://hbioheka.zendesk.com/hc/en-us/articles/11259827198867-PATCHMASTER: "Data created with PATCHMASTER NEXT versions 1.3 through 1.5.2 can only be opened with PATCHMASTER version 2x92 due to a file format change, and vice versa."
- **Evidence for the second half:** The notes for 1.3, 1.4.1, 1.5.1 and 1.5.2 describe no format change. I did not find notes for 1.5.0: the two addresses I guessed returned 300, "multiple choices".
- The 1.3 and 1.4.1 notes also say such data "can also be opened by PATCHMASTER 2x91", which supports the document's reading.
- **Fix:** Link the support page and the release notes. Say which versions' notes were read.
- **Verified:** yes, except the 1.5.0 notes.

### 4. MINOR: the layout boundary at v2x90.3 has a primary source that is not cited
- **Location:** `docs/demonstration-public-patchmaster.md:20`.
- **Quoted:** "read with the layout PatchMaster has from v2x90.3 on".
- **Evidence:** HEKA's notes (https://www.heka.com/downloads/software/release_notes/rn_patchmaster_v2x9.html) say: "The File Format Version number was changed from "9" to "1000" to make it compatible with PATCHMASTER NEXT." The sentence is correct, but the reader is given no source.
- **Fix:** Add the link.
- **Verified:** yes.

### 5. MINOR: the manual behind the bridge-balance assumption is named but not linked
- **Location:** `docs/status.md:19`.
- **Quoted:** "as HEKA's manual says", and "HEKA's PatchMaster Next manual also says that in current clamp the Rs compensation acts as the bridge".
- **Evidence:** Both are right. The PatchMaster Next manual (https://www.heka.com/downloads/software/manual/m_PM_Next.pdf, p. 58) says: "In current clamp mode, series resistance compensation will act as a bridge compensation." The EPC 10 manual (https://www.heka.com/downloads/hardware/manual/m_epc10.pdf) has the same sentence, and also "Rs Comp becomes a "bridge" adjustment".
- The project calls this its weakest reading, so a reviewer will want to open the source.
- **Fix:** Link both manuals, with the page number.
- **Verified:** yes.

### 6. MINOR: "What this one adds is the original itself" does not say what was searched
- **Location:** `README.md:33-34`; `site/index.html:149`.
- **Evidence:** The sentence is limited to x-to-nwb and NeuroConv. I found nothing in x-to-nwb's source that stores the original file. I checked NeuroConv's ABF interface and changelog only for names and pairing, not for this.
- I searched the web for NWB converters and extensions, the nwb-extensions catalog listing, NWB-to-ABF exporters, and one query across mass spectrometry, microscopy and EEG. I found no earlier tool that embeds the original's bytes in NWB, and no NWB-to-ABF exporter.
- **Not searched:** digital preservation and archiving, extracellular formats in depth, and patents. These stay as a residual ⚠. pyABF already has a small ABF 1 writer (`abfWriter.writeABF1`), but it does not read NWB.
- **Fix:** No change is needed while the sentence stays limited to the named converters. Do not strengthen it to "first" or "only".
- ⚠ **Nobody was asked:** I found no record of anyone writing to HEKA about the 1.6 layout or the meaning of `sRsValue`, or to the authors of x-to-nwb or pyHEKA. Ask Tony whether anyone has. One email to HEKA could settle both questions.
- **Verified:** partly.

## Checked and found right

**DANDI files** (DANDI API, doi.org and DataCite, all live)
- All 11 asset links resolve. Path, size and SHA-256 equal DANDI's record for all 11, and the copies in `sources/dandi` have the same hashes.
- All 8 DOIs resolve at doi.org and are "findable" at DataCite, with matching titles and licenses. Each is the latest published version.
- 000025, 000043 and 000148 have no published version, as the document says.
- All 11 titles, first contributors and licenses match DANDI. DataCite's creator lists differ for some, but the document says "as DANDI lists them".
- For 000008, the linked asset is the draft's. The published version holds the same path under another asset ID, with identical size and SHA-256, so the DOI does cover the file.
- The selection rule (a quarter of the way up the first 400 by size) reproduces for 10 of 11. 000148 is at zero-based position 12 of 46, where the others follow position 11. That still fits "a quarter of the way up".

**Public PatchMaster files**
- I downloaded HEKA's Mac installer and demo zip. `FMN_DemoData.dat`, `DemoData.dat`, `Evoked_APs.dat` and `DemoV9Bundle.dat` have the hashes listed. The zip's other `Evoked_APs.dat` is 198,300 bytes, as stated.
- The Modified-EFEL and pyHEKA files match the copies in `sources/patchmaster` by git object ID. Both are in the folders named.
- pyHEKA is AGPL-3.0, and GitHub reports no license for Modified-EFEL. pyHEKA's code puts 1.5.0 and below in one layout and 1.6.0 and above in another, as described.
- The quotation "can NOT be opened with PATCHMASTER software" is exact.

**Other programs and attributions**
- **x-to-nwb:** reads ABF and DAT. `DatConverter.py:674` is `bridge_balance = 1.0 / ampState.GSeries`, set whether or not compensation is on, exactly as described.
- **NeuroConv:** the three parameter names exist in `AxonIntracellularInterface`, which writes one intracellular-recordings row per sweep.
- **pyABF:** commit `3ad9cd6f` exists and is the current head, with 83 ABF files, the MIT license and version 2.3.8.
- **Neo 0.14.6, NWB Inspector 0.7.2, pynwb 4.2.0, NWB 2.11.0 and dandi 0.82.0:** all are real releases. All but dandi are the versions installed here; I did not find dandi in that environment.
- **HEKA-File-Format:** the repository exists. Its v9 and v1000 amplifier layouts differ only in the version line, and the state embedded in the series record is at offset 472 in both. So "the same offsets" is right.
- **`ndx-roundtrip`:** not in the extensions catalog, as stated.
- **cerebro:** its page resolves, and GitHub's API returns 404 for `syncytium2/cerebro` (the name I assumed), which fits "private".

**NIH policy:** NOT-OD-21-013 resolves. The effective date, both quotations and "plan as approved" match the notice.

**Links:** every other external link in the named documents and the page returned 200. Every relative link and heading anchor in the README and `docs/*.md` resolves.

## Could not check
- HEKA's FTP archive (above), and HEKA's 1.5.0 release notes.
- cerebro commit `1e0b2f23` and its testing against Igor Pro, because the repository is private. The README says so itself.
- Tony DeFazio's memory of the bridge setting, which the documents state is undated by any note.
- The absence of a public 1.6+ file. I searched the web and Zenodo and found none. I did not search Figshare, Dryad, OSF, GIN or GitHub code.

I changed nothing in the artifact or the sources, and read no other role's report. Downloads and scripts are in /private/tmp/claude-501/s/350085445281/scratchpad/round2/work/02
