GRANT 2 MISMATCH: missing Grep, Glob; holds no forbidden tools (held: Read, Bash, WebSearch, WebFetch). I searched with grep and find through Bash, so no check was skipped for this.

**Citation and reference validator: the nwb-roundtrip page, checked 2027-01-01**

No blocking findings. The page's main claims about NeuroConv, NWB GUIDE and DANDI hold up. Four major findings need wording changes.

## Findings

**1. MAJOR. DANDI does not require a cell ID.** Verified against source: yes.
- **Where:** "What it will ask you", the "Works without writing code" row, "NWB and DANDI" under "What was checked", and the command-line section.
- **Quoted:** "DANDI also requires a subject and a cell ID." and "adds the subject and the cell ID that DANDI requires".
- **Evidence, in source:**
  - NWB Inspector's DANDI configuration lists the subject checks as CRITICAL (subject ID, species, sex, age). It does not list the cell ID.
  - `check_intracellular_electrode_cell_id_exists` is a BEST_PRACTICE_VIOLATION. The released dandi 0.86.0 maps that to WARNING (`dandi/files/bases.py`).
  - `dandi/upload.py` stops a file only at ERROR or above.
- **Evidence, by running it:** I converted the simulated fixture with a subject and no cell ID, then ran NWB Inspector 0.7.2 with `--config dandi`. It reported 0 critical findings, 1 best-practice violation (the cell ID) and 5 suggestions. I did not run `dandi validate` itself.
- **Why it matters:** it makes sharing look harder than it is.
- **Fix:**
  - "DANDI also requires a subject (ID, species, sex, age) and recommends a cell ID. This page can't add those yet; the command line can."
  - Command-line section: "adds the subject that DANDI requires and the cell ID it recommends".
  - Checked section: "Once the subject is given, DANDI's validator reports no errors." Run `dandi validate` once without a cell ID before publishing that.

**2. MAJOR. "All correctly" is a circular check, and the page doesn't say so.** Verified: yes, in the project's own documents.
- **Where:** "It leaves a stimulus out rather than draw it wrong".
- **Quoted:** "Of the same 47 step protocols this tool drew 42, all correctly, and left 5 out." The figure caption also says "pyABF, a separate ABF reader".
- **Evidence:** the judge is pyABF, and this tool's step rules were taken from pyABF.
  - `docs/neuroconv-comparison.md`: "That they agree is less than it seems, because its rules for steps are pyABF's."
  - `docs/validation.md` says the same.
  - The page sets "all correctly" beside NeuroConv's 45 of 47. A skeptic who follows the link finds the caveat there and not here.
- **Fix:** "Of the same 47 step protocols this tool drew 42 and left 5 out. All 42 match pyABF, whose rules for steps it uses." For NeuroConv: "The stimulus it can draw matched pyABF's for 45 of the 47…". The caption's "separate" is true of NeuroConv only, so write "pyABF, another ABF reader".

**3. MAJOR. x-to-nwb's PatchMaster "Yes" drops its stated limit.** Verified: yes.
- **Where:** comparison table, "PatchMaster .dat" row, x-to-nwb column.
- **Quoted:** "Yes". The limit "(version 2x90)" appears only in the stimulus row.
- **Evidence:**
  - Its README, under required input: "DAT files acquired with Patchmaster version 2x90."
  - `hr_bundle.py` warns that any other version "might be incompatible and therefore read/interpretation errors are possible".
  - `DatConverter._check` raises an error on leak traces, averaged traces and virtual traces.
- **Why it matters:** the limit belongs to the whole reader, not to the stimulus. This is also a real reason to choose this tool, and the page hides it.
- **Fix:** put "Version 2x90; no leak or averaged traces" in the `.dat` row, and plain "Yes" in the stimulus row.

**4. MAJOR. The command line can't add cell IDs to many files at once.** Verified: yes, in `src/cli.ts` line 214. This is a claim about this tool, found while checking the first finding, so another role may also report it.
- **Quoted:** "The command line converts many at once, and adds the subject and the cell ID".
- **Evidence:** given several files and `--cell-id`, it stops with "--cell-id is one recording's; convert the recordings of different cells one at a time".
- **Fix:** "The command line converts many at once. It can also add the subject and, one recording at a time, the cell ID."

**5. MINOR. "Not described publicly" is stronger than what was established.** Verified: partly.
- **Where:** "Will it work on my recordings?"
- **Quoted:** "which save a new format that HEKA has not described publicly."
- **Evidence:** `docs/validation.md` says "no description of it that we found", that HEKA's format server did not answer, and that HEKA was not asked. The server (`ftp://server.hekahome.de/pub/FileFormat/`) timed out for me too. A public reader, pyHEKA 1.0.1, does claim to read this format, which it calls v2000.
- **Fix:** "which save a new format. We have found no description from HEKA and no file to test."

**6. MINOR. One contributor's remark is given as the developers' position, with no source.** Verified: yes.
- **Quoted:** "(NeuroConv's developers say they are working on it.)"
- **Evidence:** NeuroConv issue 2289, opened 2026-12-02 by a repository collaborator, says "in parallel I have been working on HEKA PatchMaster". I found no PatchMaster pull request and no PatchMaster code in the repository.
- **Fix:** "(A NeuroConv developer [is working on it](https://github.com/catalystneuro/neuroconv/issues/2289), as of December 2026.)"

**7. MINOR. "You can't" is too absolute for uploading the original.** Verified: yes, in dandi 0.86.0.
- **Quoted:** "You can't simply upload the original alongside: in an ordinary NWB dataset, DANDI's upload program skips .dat and .abf files."
- **Evidence:** the skipping is true. But the program's own warning says "use --allow-any-path if intentional". That option's help text reads "For development: allow DANDI 'unsupported' file types/paths".
- **Fix:** "DANDI doesn't treat .dat and .abf files as data: in an ordinary NWB dataset its upload program skips them unless told otherwise."

**8. MINOR. "Not checked" can be filled in.** Verified: yes, from source.
- **Where:** "Groups sweeps by repeat and condition", x-to-nwb column.
- **Evidence:** its converters set only `sweep_number`. I found no use of NWB's simultaneous, repetitions or conditions tables.
- **Fix:** "No".

**9. MINOR. The page undersells how close PatchView is.** Verified: yes, from source, not run.
- **Quoted:** "PatchView, an analysis program, can also export PatchMaster recordings to NWB; we have not compared it."
- **Evidence:** the sentence is true. PatchView is also a graphical program needing no code. Its exporter writes the stimulus and exports the sweeps the user selects. `PVdat2NWB.py` builds current-clamp series only, and voltage clamp is on its to-do list.
- **Why it matters:** it is the closest alternative for a PatchMaster user who doesn't program.
- **Fix:** "PatchView, a free analysis program, also exports selected PatchMaster sweeps to NWB without code. Its source writes them as current clamp only; we have not run it."

**10. MINOR, but must be done before the page goes live. One link is dead today.**
- `…/blob/main/docs/neuroconv-comparison.md` returns 404. It is the evidence link for the whole comparison. The file is in the artifact but not yet on `main`. Push it before deploying the page.

## Checked and right

**Links.** I fetched every external link on the page, and those in the README, `status.md`, `validation.md` and the comparison document. All returned 200 except the one above.

**NWB and DANDI**
- NWB's conversion page and DANDI's documentation both recommend NWB GUIDE and NeuroConv. NWB's page calls them a downloadable application and a Python library.

**NeuroConv 0.11.0** (released 2026-12-17)
- It has no HEKA or PatchMaster interface.
- `AxonIntracellularInterface` is the recommended one; the older `AbfInterface` is deprecated in its favor.
- `stimulus_channel_name` labels a recorded command as the stimulus.
- `stimulus_command` takes ABF 2 only, as the comparison document says.
- `AxonIntracellularConverter` writes the repetition and condition tables.
- Neo's own text says "Some complex protocols may not reconstruct perfectly".

**NWB GUIDE 1.1.0** (2026-03-10)
- Its interface list has nothing for ABF or PatchMaster, both at the release tag and on main.
- It is described as a no-code desktop app.

**x-to-nwb 0.2.2** (2020-12-07)
- It is a command-line tool for ABF and DAT, and writes the stimulus for both.
- Its bridge balance is 1 / `GSeries`, so "reads it differently" is right.

**HEKA**
- The PatchMaster Next manual confirms the optional on-screen "Subtract Zero Offset".

## Not checked

unreached: 2

- HEKA's format server (timed out).
- HEKA's support page for PatchMaster Next (HTTP 403). I did not work around the refusal.

Other limits:
- I did not run x-to-nwb, NWB GUIDE or PatchView. What I say of them is from source and documentation.
- I did not rerun the NeuroConv comparison, so the counts 45 of 47, 0 of 20 and 42 are taken from the comparison document.
- **Prior art:** I searched the web and GitHub for converters from PatchMaster or ABF to NWB. Several small ABF-to-NWB projects exist, such as `nimh-dsst/abf2nwb` and `vijithan99/abf-nwb-converter`. I did not open them. I did not search the literature for other tools that store the original inside the NWB file. The page does not claim to be first.
- **Correspondence:** `docs/validation.md` says HEKA was not asked. I saw no sign that the NeuroConv, x-to-nwb or PatchView authors were asked either. That is worth one question to Tony.

My working files, including the other tools' source, are in `/private/tmp/claude-501/s/239924444695/scratchpad/mb1/work/02`. Nothing in the artifact was changed.
