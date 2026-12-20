GRANT 2 MISMATCH — missing Grep, Glob; holds no forbidden tools

(I hold Read, Bash, WebSearch, WebFetch and the hand-back tool. I used `grep` and `find` in Bash instead, so no check was lost. The mismatch is about the run, not the artifact.)

unreached: 1

The unreached source is HEKA's own file-format server, `ftp://server.hekahome.de/pub/FileFormat/`. Details are under "HEKA's format server could not be reached" below.

**Result: no blocking findings, one major, five minor. Every DOI and link the documents cite exists. Two citations point to the wrong place, and one attribution counts the laboratories wrong.**

## Findings

### 1. MAJOR: "three groups" on Zenodo are two laboratories
Verified against a source: yes.

**Where**
- `README.md:86`: "26 that three groups published on Zenodo"
- `docs/status.md:13`: "Recordings three groups published on Zenodo"
- `docs/validation.md:49`: "PatchMaster recordings three groups published on Zenodo"
- `site/index.html:202`: "Public PatchMaster recordings that three groups published on Zenodo"

**Evidence** (Zenodo API creators and affiliations, cross-checked in PubMed)
- Record 4311847 (Baleisyte, Schneggenburger, Kochubey): all three authors are at the Laboratory of Synaptic Mechanisms, Brain Mind Institute, EPFL.
- Record 3827171 (Vickers and others, last author Schneggenburger): the same Laboratory of Synaptic Mechanisms, EPFL. Two co-authors, Okur and Scheiffele, are at the Biozentrum, Basel.
- The papers behind both records (PMID 35613578 and PMID 32572071) give the same laboratory, and Schneggenburger's is a contact address on both.
- Record 5794197 (Jiang, McKinney): Baylor College of Medicine.

**Why it matters:** this is the main public evidence on real PatchMaster recordings. All 24 files that came back, and both that were refused, come from two laboratories. 22 of the 24 come from one. The text overstates how independent the sample is.

**Fix:** in all four places write "three records that two laboratories published on Zenodo". In `docs/demonstration-zenodo-patchmaster.md`, add that the first two records are from the same EPFL laboratory. `docs/review.md:61` ("24 are recordings other laboratories published on Zenodo") is true. It would be more candid as "from two other laboratories, 22 of them from one".

### 2. MINOR: the HEKA support page cited for the file format change does not mention it
Verified: yes.

- **Where:** `docs/demonstration-public-patchmaster.md:25`: "HEKA's [support page](…/11259827198867-PATCHMASTER) speaks of a file format change for data of versions 1.3 to 1.5.2".
- **Evidence:** I read that article through HEKA's Zendesk API (updated 2026-06-17). It has no such statement. It says 2x92's "data file is compatible with PATCHMASTER NEXT version 1.3 and higher". The statement is in a different article, 11259964532371, "PATCHMASTER NEXT": "Data created with PATCHMASTER NEXT versions 1.3 through 1.5.2 can only be opened with PATCHMASTER version 2x92 due to a file format change, and vice versa."
- **Fix:** link https://hbioheka.zendesk.com/hc/en-us/articles/11259964532371-PATCHMASTER-NEXT instead.

### 3. MINOR: "section 4.14" does not exist in the PatchMaster Next manual
Verified: yes.

- **Where:** `docs/status.md:69`: "PatchMaster Next manual, section 4.14".
- **Evidence:** I opened the PDF (December 2025). Chapter 4 ends at section 4.3. "4.14" is the number of a figure, "Figure 4.14: Bridge Compensation Options in Current Clamp Mode", which the contents list on page 58. The quoted words are correct and sit just above that figure, in section 4.3, "Amplifier Parameters". The EPC 10 manual has the same sentence above its Figure 5.14, in section 5.3.
- **Fix:** "section 4.3, at Figure 4.14 (page 58)". For the EPC 10 manual, "section 5.3, at Figure 5.14".

### 4. MINOR: first contributor of dandiset 000025
Verified: yes.

- **Where:** `docs/export-dandi-files.md:29`, column "First contributor", under "as DANDI lists them": "Soltuzu, Liviu".
- **Evidence:** DANDI's record lists "Blue Brain Project, EPFL" first (an organization, contact person, not in the citation). Liviu Soltuzu is second, and is the only author in DANDI's citation.
- **Fix:** head the column "First author in DANDI's citation", or write "Soltuzu, Liviu (Blue Brain Project, EPFL)". The other ten rows match DANDI.

### 5. MINOR (residual): HEKA's format server could not be reached
Verified: no.

- **Where:** "has published no description of the new one that we found", in `docs/review.md:34`, `docs/validation.md:202`, `docs/demonstration-public-patchmaster.md:31` and `site/index.html:239`.
- **Evidence:**
  - Importers name `ftp://server.hekahome.de/pub/FileFormat/` as the place HEKA posts its layouts, and `src/hekaAmp.ts:4` quotes that address.
  - By FTP, by IP address and by HTTP, the server timed out. The Wayback Machine has no capture of that folder's listing.
  - HEKA's 1.6.0 release notes, download page, data-conversion guide and support articles give no description of the layout, and two web searches found none.
- The sentence is hedged and I found nothing against it. But the likeliest place for a description was not seen.
- The documents do not say whether anyone asked HEKA. If nobody has, that is the cheapest check left.
- `src/heka.ts:138` and the decision of 2026-12-18 that refuses Next 1.6 files drop "that we found" and state it flatly.
- **Fix:** ask HEKA support, and record the answer with its date. Until then add "HEKA's format server did not answer when we looked, and HEKA has not been asked", if that is true.

### 6. MINOR (residual): the prior-art sentence covers two converters only
Verified: partly.

- **Where:** `README.md:30-32`: "What this one adds is the original itself, rebuilt and compared." Also the matching sentence on the page.
- **Evidence:**
  - I read x-to-nwb's source. It keeps no original bytes.
  - NeuroConv's Axon interface, as far as I read it, writes series and a pairing table, not the file.
  - A web search for this idea in NWB converters found only this project.
  - The same construction exists in another field. JPEG XL stores "JPEG Bitstream Reconstruction Data" (the `jbrd` box) so that the original JPEG can be rebuilt bit for bit (Library of Congress format description fdd000536/538, seen in search results only).
- The sentence is true as a comparison with those two converters and does not claim to be a first.
- **Searched:** NWB and patch-clamp converters, microscopy, image coding. **Not searched:** mass spectrometry, DICOM, audio archiving, digital preservation.
- **Fix:** none required. Do not strengthen the sentence. A nod to JPEG XL would help a reader place the idea.

## Checked and found right

**Links and DOIs.** I requested all 62 distinct addresses live.
- All 11 DOIs resolve through doi.org, and their registered titles match the text.
- Zenodo's pages and HEKA's Zendesk page refuse scripts (403). I read both through their public APIs instead.
- One address gave 404: the page's link to `docs/demonstration-zenodo-patchmaster.md` on GitHub `main`. I take this as the unpublished 0.7.1 and not a finding, but that file must be pushed before the page is deployed.

**DANDI table, all eleven files.**
- Path, size and SHA-256 equal DANDI's records. Titles, licenses and latest versions match.
- The selection rule holds. In each listing (first 400 files) the chosen file is at the quarter mark by size, for example 100 of 400 for 000008 and 001281, and 23 of 94 for 000043.

**Zenodo.**
- Titles, authors, the CC BY 4.0 license and the `.dat` counts (66, 89, 13) match.
- All 26 file sizes match. Their positions are evenly spaced, with the smallest and largest eligible files included and the 120 MB and 260 MB limits as described.
- Record 3827171 holds no `.pul` file, as stated. No newer version of any record exists, and Crossref lists no correction or retraction for the two linked papers.

**NIH policy.** Both quotations, the notice number and the January 25, 2023 date are in NOT-OD-21-013.

**HEKA.**
- These quotations are exact: "To support large data files…" (1.6.0 notes); "can NOT be opened with PATCHMASTER software" (download page); "to make it compatible with PATCHMASTER NEXT" (v2x90.3 notes); "Compensated Series resistance value" (manual).
- The release notes for 1.3, 1.4.1, 1.5.1 and 1.5.2 describe no file format change.
- The manual supports the zero offset being subtracted on screen and in exports. The EPC 10 manual supports the junction potential and Auto-V0 statement.
- HEKA's demo zip holds an `Evoked_APs.dat` of 198,300 bytes, as stated.
- HEKA's v9 and v1000 amplifier notes differ only in a version line. They name `sRsValue` without defining it.

**x-to-nwb.** Its `DatConverter.py:674` writes `bridge_balance = 1.0 / ampState.GSeries` with no test of `RsOn`, as the documents say.

**NeuroConv.** The three argument names are its own, and it writes the intracellular recordings tables.

**pyABF.** Commit `3ad9cd6f`, version 2.3.8, MIT license.

**Neo 0.14.6.**
- Its header says it is a port of the MATLAB readers abfload and abf2load, and that only its string parsing relies on an idea from pyABF.
- So "Neo is the independent one" and the stated limit are both fair. Naming abf2load as Neo's origin would strengthen the claim.

**Other repositories.** pyHEKA is AGPL-3.0, has its own v2000 definitions, and its only recording is the `2026-05-19_001.dat` listed. GitHub's API reports no license for Modified-EFEL, and its `HEKA_Example_File.dat` is 7,019,304 bytes, as listed.

## Not checked
- Anything on HEKA's format server.
- The contents of HEKA's Mac installer. I confirmed only that the link answers.
- The SHA-256 values of the PatchMaster and ABF files, and the Zenodo checksums. I compared sizes only for the Zenodo files.
- cerebro's code and its testing against Igor Pro, which are private. The README says so.
- Whether any unrecorded correspondence exists with HEKA, pyABF, NeuroConv or x-to-nwb authors. A search of the documents found none, and nobody was asked.

I changed nothing in the artifact or the sources. My downloads are in /private/tmp/claude-501/s/350085445281/scratchpad/round3/work/02 .
