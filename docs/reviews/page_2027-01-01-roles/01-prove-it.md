GRANT 1 MISMATCH — missing Grep, Glob; holds no forbidden tools (held: Read, Bash, SubagentHandback; searches were done with grep in Bash)

**Role 01, claim and data verifier. No blocking findings. The page's comparison numbers reproduce. What needs fixing is what some of them count, and one flat statement the page itself contradicts.**

All paths are under /private/tmp/claude-501/s/239924444695/scratchpad/mb1/artifact.

## Findings

**1. MAJOR. site/index.html, "What is still missing": "ABF, steps: drawn as a trace."** Verified: yes.
- This is false as a blanket statement, and it contradicts the page's own "drew 42 … and left 5 out".
- My rerun gives 42 drawn and 5 left out of 47 step-only outputs. docs/neuroconv-comparison.md gives the reasons: three protocols varied by a user list, one with no step switched on, and one in `sine sweep magnitude 20.abf`. docs/status.md also excludes alternating outputs and sweeps of unequal length.
- Fix: "**ABF, steps:** drawn as a trace, except in a few protocols, such as those varied by a user list."

**2. MAJOR. site/index.html, "It leaves a stimulus out…": "We ran NeuroConv 0.11.0 on 83 public ABF files … right for 45 of the 47 that used only steps, and for none of the 20 that used ramps"; later "Of the same 47 step protocols".** Verified: yes.
- After "83 files", a reader takes 47 and 20 as files. They are command outputs: 47 outputs in 38 files, and 20 outputs in 19 files.
- Fix: "Of the stimuli it can draw, it got 45 of 47 right where the protocol used only steps, and 0 of 20 where it used ramps". Then "Of the same 47 step stimuli this tool drew 42…".

**3. MAJOR. Same section: "right for 45 of the 47" and "this tool drew 42, all correctly".** Verified: yes.
- "Right" here means "agrees with pyABF within 0.01 of the unit". The page names pyABF only in the figure caption, and only for the ramp.
- For this tool the check is partly circular. The comparison document says "That they agree is less than it seems, because its rules for steps are pyABF's."
- The two step stimuli scored against NeuroConv (`DM1_0000.abf`, `DM1_0001.abf`) also rest on pyABF's reading. This tool drew both.
- Partial independent support: Neo agrees with 1,260 of this tool's 1,274 ABF 2 command series at every sample. The other 14 differ only in the level held between sweeps.
- Fix: "this tool drew 42, all matching pyABF (whose rules for steps it uses), and left 5 out." For NeuroConv, add "checked against pyABF, a separate ABF reader" once.

**4. MINOR. "Will it work on my recordings?": "Not yet … Files over about 2 GB."** Verified: against the record only.
- README.md, docs/status.md and docs/validation.md all say "not tried", not "fails". The only 2 GB limit my search of `src/` found is in `src/abfWrite.ts`, which is the ABF export. I did not test a large file.
- Fix: move it to the Untested row: "Files over about 2 GB." The "we have found none to try" there should then cover only the PatchMaster items.

**5. MINOR. "What was checked": "the files pass NWB's validator. Once the subject and cell ID are given, they pass DANDI's too."** Verified: first half yes, second half from the record only.
- NWB half: the record claims only one ABF 1 and one ABF 2 file, plus the PatchMaster files. I ran `pynwb-validate` on the 83 converted ABF files in the supplied `cmp/ours` folder, and all 83 had no errors. The statement holds for them, and docs/status.md could now say so.
- DANDI half: the record lists three files: one simulated, one ABF 2, and one real PatchMaster file with subject and cell ID given.
- Fix: "In the few files we tried with the subject and cell ID given, they pass DANDI's too."

**6. MINOR. Same section as finding 2: the page omits NeuroConv's other misses, and trains in particular.** Verified: yes.
- Trains agree for 0 of 6, and stimulus-file protocols for 0 of 4 (for one of those, pyABF had nothing to compare with). The table says only "Steps; ramps come out flat", so a reader who uses trains would assume they are fine.
- Fix, table cell: "Steps; ramps and trains come out wrong".

**7. MINOR. Table, x-to-nwb column.** Verified: yes, in its source on GitHub, main branch.
- "Groups sweeps by repeat and condition: Not checked" can be filled in. None of its two ABF converters, its DAT converter or its utilities calls an NWB grouping table. Fix: "No".
- "PatchMaster .dat: Yes" is generous. Its README limits this to files from version 2x90, and `DatConverter.py` raises an error on leak traces, averaged traces, virtual traces and big-endian files. The version limit appears only in the stimulus row. Fix: "Yes (version 2x90)" in the `.dat` row.

**8. MINOR. "(NeuroConv's developers say they are working on it.)" has no link.** Verified: yes.
- The claim is supported. In NeuroConv issue 2289 (December 2, 2026) a collaborator writes "in parallel I have been working on HEKA PatchMaster".
- It is one developer, and a skeptic can't check it from the page. Fix: "(One of NeuroConv's developers is [working on it](https://github.com/catalystneuro/neuroconv/issues/2289).)"

**9. MINOR. docs/neuroconv-comparison.md, "Repeat it with … --ours FOLDER".** Verified: yes.
- The document does not say how to make FOLDER. Only the script's docstring does (`convert --unpaired`, files named `NAME.abf.nwb`). The page promises "how to repeat it".
- Fix: add that one command.

**10. MINOR. docs/validation.md, "109 automated tests".** Verified: yes. The suite now runs 110, all passing. This is not on the page.

## Claim ledger

| Quoted on the page | Source | Recomputed | Result |
|---|---|---|---|
| NeuroConv 0.11.0 on 83 ABF files | full rerun | 83 files, 149 channels, all converted | match |
| Every current and voltage recording correct | rerun | 140 of 140 channels in volts or amperes agree with pyABF | match |
| 45 of 47 steps; 0 of 20 ramps | rerun | 45/47; 0/20 | match, but these are outputs (finding 2) |
| "drew them as flat steps" | the 20 stimuli NeuroConv wrote | each holds only 2 to 14 distinct levels | match |
| 42 drawn, 5 left out, no ramps drawn | rerun | 42, 5, 0 | match |
| Ramp figure: 3 curves, 50 sweeps, 120 ms, −70 to −80 mV | `--figure` output against the SVG paths | 120 points each; largest error 0.025 pA and 0.011 mV | match |
| ABF round trip 83 of 83 | `verify` | 85 of 85, counting the 2 simulated files | match |
| ABF samples agree with pyABF and Neo | `abf_check.py` | 83 of 83 with each; Neo reads the sweeps of 4 files as one | match |
| 6,748 = 6,707 + 41 | docs/status.md | 6,796 − 48 = 6,748; the sum holds | arithmetic matches; only Evoked_APs rerun |
| 38 in one HEKA file, up to 64 mV | `Evoked_APs.dat`, `scale_check.py` | 38 of 38 differ; 63.7 mV in the trace printed | match |
| 30 of 32 PatchMaster (26 + 6) | demonstration records | 24 + 6; the two refused lack their `.pul` | matches the record; I reran 1 (Evoked_APs, identical) |
| 166 of 166, 2013 to 2021 versions | docs/status.md | not public | matches the record; unverifiable |
| NWB GUIDE lists neither format | its `supported_interfaces.json` | no Axon, ABF or HEKA entry | match |
| NeuroConv has no PatchMaster support | installed 0.11.0 | no mention of HEKA or PatchMaster in the package | match |
| NeuroConv groups by repeat and condition | installed source | its Axon converter builds those tables | present in source; not run |
| Latest releases | PyPI, GitHub | NeuroConv Dec 17, 2026; GUIDE Mar 10, 2026; x-to-nwb Dec 7, 2020 | match |
| x-to-nwb draws ABF stimulus | its source | uses pyABF's command, so ramps are included | match |
| x-to-nwb reads the bridge differently | its source | 1 / GSeries | match |
| DANDI's upload skips `.dat` and `.abf` | dandi-cli source | unrecognized files are not returned by default; only a hidden developer option allows them | match |
| PatchView exports PatchMaster to NWB | its README | imports HEKA and ABF, exports NWB | match |
| Node 24 or later | package.json | `>=24` | match |

I also ran the rebuild script's equivalent for ABF: `abf_check.py` rebuilt all 83 files byte for byte with h5py.

## Not checked
- The public PatchMaster files other than `Evoked_APs.dat`: round trips, limits, and the 3 differing traces in `Nov2317A.dat`. I did not download them.
- DANDI's validator, which is not installed here.
- What the page asks about ABF stimulus pairing, and "You find out as soon as you choose the file". I saw only the time-zone prompt, in chosen-asked.png.
- The stored rebuild script (`recipe_check.py`). That call was cut off by your message.
- "First commit 2026-12-17": the copy has no git history.
- NWB GUIDE's "Original file kept inside: No", and the "Combines with imaging or behavior" row.
- The zero-offset and leak-subtraction statements, beyond agreement with docs/status.md.
- Whether the sources leave out a lab record of withdrawn recordings. I did not look for one behind the 166 private files.

## About the run
- My own files are in /private/tmp/claude-501/s/239924444695/scratchpad/mb1/work/01.
- I ran `npm test` and the Python tools from inside the artifact folder. I edited nothing there, but those programs may have left cache files (`node_modules`, `tools/__pycache__`).
- One text search also matched a single line of docs/review.md, the guide for outside reviewers. I did not open that file or any other role's work.
