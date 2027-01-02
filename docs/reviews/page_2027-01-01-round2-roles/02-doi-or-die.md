GRANT 2 MISMATCH — missing Grep, Glob (not handed to me as tools; I searched with grep in Bash); holds no editing tools. Held: Read, Bash, WebSearch, WebFetch.

Role 02, citations and statements about other tools, archives and formats. All external lookups were made live on 2027-01-01 with curl against the site itself, the GitHub API, PyPI, raw source or doi.org.

unreached: 0

No blocking findings. Every link opens except `docs/neuroconv-comparison.md`, which returns 404 until the merge, as the brief says it will.

## Findings

**1. MAJOR: the side-by-side table credits this tool with a link NeuroConv also makes.**
- Location: table row "Uses a command you recorded".
- Quoted: nwb-roundtrip "Yes, links it"; NeuroConv "Yes".
- Evidence: a reader infers that NeuroConv does not link the two. It does.
  - NeuroConv 0.11.0's `AxonIntracellularInterface(stimulus_channel_name=...)` writes "a paired stimulus series". It records each sweep in NWB's intracellular recordings table (class docstring; `tools/icephys.py`, `_add_intracellular_recordings_to_nwbfile(..., stimulus_series=...)`).
  - This project's own README says the pairing "goes where NeuroConv puts it".
- Fix: put "Yes" in both cells.
- Verified against source: yes.

**2. MAJOR: x-to-nwb's ABF stimulus is understated, in the row where this tool is weakest.**
- Location: table row "Stimulus trace, ABF".
- Quoted: x-to-nwb "Steps and ramps".
- Evidence:
  - `ABF2Converter.py` writes pyABF's `sweepC` as the stimulus. `ABF1Converter.py` does the same for ABF 1.
  - The package requires `pyabf>=2.2.8`. In 2.2.8, `waveform.py` draws Step, Ramp, Pulse, Tri, Cos and BiPhsc.
  - x-to-nwb's README also says it takes custom waveforms from ATF files (`--protocolDir`).
  - So by its source it draws trains and stimulus files too. The page measures correctness by agreement with pyABF, so a skeptical reader who notices will read this as a thumb on the scale.
- Fix: "Steps, ramps, trains and stimulus files".
- Verified against source: yes, by reading. Nobody ran it.

**3. MAJOR: the recommendation of x-to-nwb will waste some readers' time.**
- Location: the "Use NeuroConv instead" card, and the table row "Stimulus trace, PatchMaster", "Yes".
- Quoted: "Try x-to-nwb if you need PatchMaster's stimulus as a trace now."
- Evidence, from `DatConverter.py` and `hr_stimsetgenerator.py`:
  - It stops on the whole file if any trace is a leak trace ("Leak traces are not supported."), if any trace is an average of more than one sweep, or if the file is big-endian.
  - It draws no stimulus when more than one output is active (`ActualDacChannels != 1`).
  - This project's status.md counts 542 leak traces in four of the public files, so leak traces are not rare.
  - It also needs `h5py<3`, and the ready-built h5py 2.10.0 on PyPI stops at Python 3.8. Installing it on a current Python is likely to fail; I did not try.
- Fix: "**Try x-to-nwb** if you need PatchMaster's stimulus as a trace now. It refuses files with leak or averaged traces, and needs an old Python (3.8)." In the table: "Yes, one output at a time".
- Verified against source: yes for the refusals; the install problem is inferred from package metadata.

**4. MINOR: "Not checked" can be answered from the source the page says it read.**
- Location: table row "Uses a command you recorded", x-to-nwb column.
- Quoted: "Not checked", under a note saying the entries "come from their documentation and source".
- Evidence: for ABF 1, `--stimulusChannelName` accepts a recorded channel and writes its samples as the stimulus (`ABF1Converter._addStimulus`, the `adcNames` branch). The ABF 2 converter has no such option.
- Fix: "ABF 1 only".
- Verified against source: yes.

**5. MINOR: the 2 GB caution worries PatchMaster users for nothing.**
- Location: "Will it work on my recordings?", Untested.
- Quoted: "Files over about 2 GB."
- Evidence: HEKA's PatchMaster Next 1.6.0 release notes (15 December 2025) say "The former limitation of the file size to a maximum of 2GB has been removed." So a PatchMaster Next file this tool accepts cannot be over 2 GB. The notes speak of Next. I did not find the same sentence for classic PatchMaster.
- Fix: "ABF files over about 2 GB."
- Verified against source: yes for Next.

**6. MINOR: a helpful fact for users of Next 1.6 and later is missing.**
- Location: "Not yet: PatchMaster Next 1.6 and later, which save a new format."
- Evidence: the same release notes say that when Next 1.6 converts an older file, "a backup of the old file will be created", and that older files can be opened read-only. An older recording opened in Next 1.6 or later may therefore still exist in a form this tool reads.
- Fix, one added sentence: "If Next converted an older recording, try the backup copy it made."
- Verified against source: HEKA's behavior yes; not tested on a file.

**7. MINOR: PatchView is undersold.**
- Location: the note under the table.
- Quoted: "PatchView, a free analysis program, can also export PatchMaster sweeps to NWB; we have not run it."
- Evidence:
  - NWB's own overview site has a PatchView page showing conversion of a HEKA `.dat` file to NWB. That qualifies the opening sentence, "NWB and DANDI point people to NeuroConv ... and to NWB GUIDE".
  - `PVdat2NWB.py` also writes the PatchMaster stimulus, for current clamp only.
  - Its README says it imports ABF 1 and 2 as well.
- Fix: "PatchView, a free analysis program that NWB's documentation also lists, exports PatchMaster current-clamp sweeps to NWB with their stimulus; we have not run it."
- Verified against source: yes, by reading.

## Checked and found right
- **NWB and DANDI point to NeuroConv and NWB GUIDE:** nwb.org's conversion page and DANDI's "Converting Data" pages list both. They also list PyNWB and MatNWB, which are programming libraries, so leaving them out is fair.
- **NeuroConv and PatchMaster:** no HEKA interface in 0.11.0. Issue 2289 is open, and h-mayorquin (a NeuroConv collaborator) writes "I have been working on HEKA PatchMaster, WinWCP and Axograph". "A NeuroConv developer is working on it" is fair.
- **NWB GUIDE:** `supported_interfaces.json` has no ABF or HEKA entry on main. In v1.1.0 the only search hit was Axona, a different system. A pull request adding ABF (446) was closed unmerged.
- **Releases:** NeuroConv 0.11.0, 17 December 2026; NWB GUIDE 1.1.0, March 2026; x-to-nwb 0.2.2, 7 December 2020.
- **x-to-nwb:** "PatchMaster 2x90" is its README's wording. It reads the bridge as 1 / `GSeries`, so "reads it differently" is right.
- **NeuroConv's stimulus:** written only if asked; `stimulus_command` is ABF 2 only; repeat and condition grouping exists.
- **The fault is in Neo:** the installed `read_raw_protocol` gives every epoch one level and never looks at its kind. The comparison document's paraphrase of Neo's "may not reconstruct perfectly" is accurate.
- **"A fix has been proposed":** python-neo pull request 1963 is open and unmerged, and describes this fault. By its own text it warns about user lists but does not apply them, as the comparison document says.
- **DANDI's upload program:** dandi-cli drops unrecognized files unless `--allow-any-path` is given. That flag is a development option, and files in BIDS datasets are treated differently, so "in an ordinary NWB dataset ... unless told otherwise" is exact.
- **DANDI's requirements:** NWB Inspector's DANDI settings make subject, ID, species, sex and age critical. Cell ID is a best-practice check, so "requires" and "recommends" are right. Date of birth can stand in for age; not worth page space.
- **PatchMaster Next 1.6:** HEKA confirms the format change. "We have found no description of it from HEKA" holds for what I searched. The pyHEKA project has its own definition of the newer layout, and the evidence document says so.
- **The three Zenodo records** behind "26 from two laboratories": DOIs resolve through doi.org, and titles and authors match.
- **License:** the license file is BSD 3-Clause.

## Not checked
- HEKA's "Data Conversion Guide" and the 1.7 release notes are on a Box site. I saw their links and descriptions but did not open them, so a description of the 1.6 format there is not ruled out.
- HEKA's FTP and web folder of format notes (`server.hekahome.de/pub/FileFormat`) returned nothing to me.
- I did not run x-to-nwb, PatchView or NWB GUIDE.
- The counts (83 files, 20 ramps, 6,707 of 6,748 traces, +179 and −80 mV) belong to the role that reruns the comparison.
- Literatures searched: web, GitHub, PyPI, and the NWB and DANDI documentation. I did not search journal literature for other converters that keep the original file inside. The page makes no "first" claim, so this is a residual ⚠ only.
- Nobody was asked whether the owner has corresponded with the NeuroConv, Neo or x-to-nwb authors. Residual ⚠.

Files read: /private/tmp/claude-501/s/239924444695/scratchpad/mb2/artifact (site/index.html, README.md, parts of docs/), /private/tmp/claude-501/s/239924444695/scratchpad/mb2/render/text.txt. My downloads are in /private/tmp/claude-501/s/239924444695/scratchpad/mb2/work/02. I changed nothing in the artifact, renders or sources.
