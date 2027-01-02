GRANT 2 MISMATCH — missing Grep, Glob; holds no forbidden tools (held: Read, Bash, WebSearch, WebFetch)

unreached: 2

The two sources are:
- zenodo.4311847: doi.org returned 429, and the Zenodo API then returned no JSON.
- HEKA's support pages at hbioheka.zendesk.com: 403. I used heka.com instead.

Neither is linked from the page itself. Both are cited in the repository's documents.

## Findings

**1. MAJOR: the page understates which PatchMaster versions worked. Verified against the repository's own record: yes.**
- Location: "Will it work on my recordings?", the Yes row.
- Quote: "PatchMaster files: versions 2x73 (2013) to 2x91 (2021) were tested, and PatchMaster Next 1.0 and 1.5."
- Evidence:
  - That range is only the non-public lab set.
  - `docs/demonstration-zenodo-patchmaster.md` lists round trips on v2x65 (2011, 12 files) and v2x67 (2012, 4 files). Two more files in that set were refused for a missing `.pul`, and the version list does not say which versions they were.
  - `docs/demonstration-public-patchmaster.md` lists v1.20 (2004).
  - `docs/status.md` line 124 records one non-public v2x92 recording left as separate files, all seven files identical.
- Effect: someone with 2011 or 2012 recordings reads that their version was not tested, when it was. This is what the owner said the page must not do.
- Fix: "PatchMaster files from 2011 to 2021 (versions 2x65 to 2x92) and one from 2004, and PatchMaster Next 1.0 and 1.5. Clampex ABF 1 and ABF 2 files." Confirm the year of the v2x92 recording first; I did not see one. If it is later than 2021, change the end year.

**2. MINOR: "a fix has been proposed" covers less than the sentence implies. Verified: yes.**
- Location: end of the stimulus section.
- Quote: "The fault is in Neo, the library NeuroConv reads ABF files with, and a fix has been proposed."
- Evidence: python-neo PR 1963 is open and not merged.
  - It draws ramps and trains, and keeps the last level between sweeps.
  - For user lists its text says they "are not reconstructed yet, and the reader now warns about them". So the three user-list errors just described would remain, with a warning.
- This is incomplete, not false.
- Fix: "...and a proposed fix covers all but the user lists, which it warns about."

**3. MINOR: x-to-nwb's PatchMaster stimulus is under-described. Verified in source, not run.**
- Location: side-by-side table, "Stimulus trace, PatchMaster": "Steps; ramps start at 0". Also "Try x-to-nwb if you need ... PatchMaster steps".
- Evidence: `hr_segments.py` also has `SquareSegment` (square-wave trains) and `ChirpSegment`. `RampSegment` does use `np.linspace(0.0, amplitude, ...)`, so "start at 0" is right. Other segment types, sine included, raise an error.
- On a page that compares itself with this tool, leaving out a rival's capability is what a skeptic will find.
- Fix, table cell: "Steps, square waves, chirps; ramps start at 0".

**4. MINOR: the page does not say that another NWB-listed tool reads PatchMaster until the small print under the table. Verified: yes.**
- Location: the opening ("NWB's own converters don't keep the original, and don't read PatchMaster files") and the section "It reads PatchMaster files, in your browser".
- Evidence:
  - NWB's own overview site lists PatchView: "PatchView reads Heka or Axon format files for patch-clamp data, and uses PyNWB to export to NWB files."
  - The claim holds for NeuroConv and NWB GUIDE, and PatchView is not NWB's own. But a reader who knows that listing meets the disclosure late.
- Fix: move the existing PatchView sentence up beside x-to-nwb. No new words are needed.
- Optional, for `docs/neuroconv-comparison.md` only: openworm/wormsenselab_ash is a fork of x-to-nwb, adapted for PatchMaster files before 2x90. I found it by search, and neither the page nor that document names it.

No blocking findings.

## Checked and found right

**Links**
- All 13 external addresses I requested returned 200. That is every link on the page except those into this repository's documents, which the brief excludes.
- www.nwb.org redirects to nwb.org.

**NeuroConv**
- Version 0.11.0 was released 2026-12-17.
- The installed source has no HEKA interface.
- `stimulus_command` is opt-in and ABF 2 only. `stimulus_channel_name` takes a recorded command and works for ABF 1 and 2. `repetition` and `condition` grouping exists.
- Issue 2289 is by h-mayorquin, who says he has "been working on HEKA PatchMaster". "A NeuroConv developer is working on it" is fair. GitHub labels him a collaborator.

**Neo 0.14.6**
- `read_raw_protocol` gives every epoch one flat level and never looks at its kind. That supports "every ramp came out as flat steps" and "the fault is in Neo".

**NWB GUIDE**
- Version 1.1.0 was released 2026-03-10.
- Its interface list has no ABF and no PatchMaster, and does have imaging and behavior.

**x-to-nwb**
- Version 0.2.2 was released 2020-12-07. The README says "Patchmaster version 2x90".
- It raises an error on leak traces and on averaged traces.
- It writes pyABF's command for ABF. `--stimulusChannelName` is ABF 1 only.
- It requires h5py below 3, and its classifiers stop at Python 3.8.
- Its bridge balance is `1/GSeries`.

**PatchView**
- BSD-3-Clause. `PVdat2NWB.py` writes current-clamp series and their stimulus only, as the page says.

**DANDI**
- Its conversion page recommends NWB GUIDE and NeuroConv. NWB's conversion guide has a section on NeuroConv.
- The upload code drops unrecognized files such as `.dat` and `.abf` unless `--allow-any-path` is given. BIDS datasets are the exception, which "ordinary NWB dataset" covers.
- NWB Inspector's DANDI settings make subject ID, species, sex and age critical. Cell ID is a separate check, not in that critical list.

**HEKA**
- The 1.6.0 release notes say the file format changed and that converting an older file makes a backup. Both page statements hold.

**This tool**
- `package.json` agrees with the page: version 0.7.2, Node 24 or later, BSD 3-Clause.

## Not checked

- **x-to-nwb, NWB GUIDE and PatchView were not run.** The page says the same of its own comparison.
- **The comparison's counts** (42, 20, 6 and so on): I read them in `docs/neuroconv-comparison.md` but did not recompute them.
- **HEKA's manual** on ramps, zero offset and bridge balance: I did not open it.
- **PatchMaster Next 1.6 and later:** I ran one general web search and did not look for a public file or format description of my own.
- **Prior art for "keeps your original file":** I checked only the tools the page names. I did not search for other converters that embed the source file. Residual ⚠
- **Correspondence:** I do not know whether anyone has asked the NeuroConv, Neo or x-to-nwb authors about these statements. Residual ⚠
