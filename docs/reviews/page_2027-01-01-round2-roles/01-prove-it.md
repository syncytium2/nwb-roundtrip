GRANT 1 MISMATCH — missing Grep, Glob; holds no forbidden tools (held: Read, Bash, and the report hand-off). Searches were done with grep in Bash, so nothing was skipped for this reason.

No blocking findings. Every number I could recompute matched. The one real factual error is in the x-to-nwb column, and it understates a competitor.

## Findings

**1. MAJOR. Side by side, "Stimulus trace, ABF", x-to-nwb: "Steps and ramps"** (verified against source: yes)
- x-to-nwb also draws trains. `ABF2Converter._createStimulusSeries` and `ABF1Converter._addStimulus` write pyABF's `sweepC`.
- x-to-nwb's `requirements.txt` pins pyABF 2.2.8. Its `waveform.py` draws Step, Ramp, Pulse, Tri, Cos and BiPhsc epochs.
- x-to-nwb's README also says it reads custom ATF waveforms, if you supply the files.
- On a page whose case is that others get the stimulus wrong, a skeptic who finds this will distrust the rest.
- Fix: **"Steps, ramps and trains"**.
- Consider also changing the recommendation card, which offers x-to-nwb only for PatchMaster: "Try x-to-nwb if you need PatchMaster's stimulus, or an ABF ramp or train, as a trace now." That reading comes from source, not a run, and the page already says so under the table.

**2. MINOR. Same table, "Uses a command you recorded", x-to-nwb: "Not checked"** (yes)
- Its source answers this for ABF 1. `--stimulusChannelName` is documented "ABFv1 only" and accepts a recorded (ADC) channel, writing its `sweepY` as the stimulus.
- Fix: **"ABF 1 only"**.

**3. MINOR. Same table, "Stimulus trace, PatchMaster", x-to-nwb: "Yes"** (yes)
- `hr_stimsetgenerator.py` raises "Unsupported ActualDacChannels" unless the protocol uses exactly one output, and then no stimulus is made.
- `DatConverter.py` also raises "Leak traces are not supported" and "Virtual traces are not supported".
- This matters because the page sends readers there for this purpose.
- Fix: **"Yes, for protocols with one output"**.

**4. MINOR. Section on leaving a stimulus out: "We ran NeuroConv 0.11.0 and this tool on 83 public ABF files", then the table "Stimuli in the protocols" (45 / 20 / 6)** (yes)
- The 71 outputs are not all the stimuli in 83 files. NeuroConv's rebuild takes ABF 2 only, so the 15 ABF 1 files (29 channels) are absent.
- Four outputs driven by a stimulus file are also left out: NeuroConv was wrong on 3, and 1 could not be compared. So are 19 outputs with nothing to draw. The linked comparison discloses all of this; the page does not.
- The omission favors NeuroConv, so it is not unfair, but a reader who adds up the rows cannot reconcile them.
- Fix, table heading: **"Stimuli in the 68 ABF 2 files"**. Add to the note below: "Four that came from a stimulus file are not counted."

**5. MINOR. What was checked: "the files made from the 83 ABF and 30 PatchMaster recordings pass NWB's validator … the four files we tried … The full record says how each check was run"** (yes)
- The linked "full record", `docs/validation.md`, section 5, does not contain these runs. It says only "ABF 1 and ABF 2 files" for the validator and never mentions four files for NWB Inspector.
- They are in `docs/status.md` (Valid NWB table, dated 2027-01-01).
- The claim holds for ABF: I ran `pynwb-validate` on the 83 NWB files and got 83 "no errors found".
- Fix: copy the two status.md rows into validation.md. No change to the page needed.

**6. MINOR. Same bullet: "the four files we tried"** (yes)
- `docs/status.md` lists them as the simulated recording, two public ABF files and HEKA's `Evoked_APs.dat`. One of the four is not a real recording.
- Fix: **"the four files we tried (one simulated)"**.

**7. MINOR. Reading the numbers: "In our tests a few traces did not match what PatchMaster had stored about them"** (yes)
- It is 41 traces, including every trace (38 of 38) in one file. In the first voltage trace our range is −88.3 to +65.8 mV against PatchMaster's stored −55.6 to +2.1 mV. "A few" undersells the one case where a whole file disagrees. The section on what was checked states it correctly.
- Fix: **"In our tests every trace in one demonstration file, and three in another file, did not match…"**

## Claim ledger

| Claim on the page | Source | Recomputed | Result |
|---|---|---|---|
| NeuroConv 0.11.0, 83 files | full rerun of `tools/neuroconv_compare.py` | NeuroConv 0.11.0, Neo 0.14.6, pyABF 2.3.8; 83 files, 149 channels converted | match |
| Every current and voltage recording correct, NeuroConv | same rerun | 140 of 140 | match |
| Same, this tool | full rerun of `tools/abf_check.py` | 83 of 83 agree with pyABF, 83 of 83 with Neo | match |
| 45 steps: 40 right, 5 wrong; 42 right, 3 left out | rerun | 42 + 3 outputs; 40 agree, 2 (`DM1_0000`, `DM1_0001`) + 3 wrong; ours 42 agree, 3 left out | match |
| 20 ramps wrong; 20 left out | rerun | 20, 0 agree; ours 20 left out | match |
| 6 trains wrong; 6 left out | rerun | 3 pulse + 1 biphasic + 1 cosine + 1 triangle, 0 agree; ours 6 left out | match |
| Every ramp came out flat | my own read of the 20 stimuli | 0 to 7.7 level changes per sweep, never a slope | match |
| +179 mV recorded, −80 mV drawn | `171117_HFMixFRET.abf`, second sweep | 179.3 and −80.0 | match |
| Three user-list files recorded the real command | rerun | NeuroConv up to 259.3 mV, 56.05 mV and 52.02 pA away | match |
| Figure: −70 to −80 mV and back, 50 sweeps, 120 ms, pA | regenerated with `--figure` | same levels, steps at 1.85 and 51.85 ms; current about −133 to −165 pA | match |
| ABF 83 of 83 came back exactly | `abf_check.py` | 83 of 83 byte for byte | match |
| 30 of 32 public PatchMaster | the two demonstration records | 24 of 26 + 6 of 6 | matches record; not rerun |
| `Evoked_APs.dat`: 38 differ, up to 64 mV or more than 100 pA | converted and ran `scale_check.py` | 38 of 38 differ; first two traces about 63.7 mV and 136 pA | match |
| 6,707 of 6,748, 41 do not | `docs/status.md` | 6,796 − 48 with none stored = 6,748; 6,707 + 41 = 6,748 | arithmetic matches; only the 38 rerun |
| Nothing that blocks an upload, animal's details added | NWB Inspector, DANDI settings, on `Evoked_APs.dat` | 5 suggestions, nothing critical | match, 1 of the 4 files |
| The page's convert and restore commands | run on `Evoked_APs.dat` with the page's options | converted; restored file identical by `cmp` | match |
| Cell ID one recording at a time; Node 24 | `src/cli.ts`, `package.json` | batch refuses `--cell-id`; `>=24` | match |

**Claims about other tools, checked on the web today**
- NWB GUIDE's interface list has nothing for ABF or PatchMaster.
- Latest releases: NeuroConv 0.11.0 on 2026-12-17, NWB GUIDE 1.1.0 on 2026-03-10, x-to-nwb 0.2.2 on 2020-12-07. All match the page.
- x-to-nwb's README says "Patchmaster version 2x90".
- x-to-nwb computes the bridge as 1 / `GSeries`, so "reads it differently" is right.
- In NeuroConv issue 2289 a collaborator writes that he has "been working on HEKA PatchMaster".
- The proposed Neo fix (pull request 1963) is open, not merged, and covers epoch shapes and ABF 1.
- NeuroConv takes a recorded command (`stimulus_channel_name`), groups by `repetition` and `condition`, and rebuilds a command for ABF 2 only.
- DANDI's sharing guide and the NWB overview both name NeuroConv and NWB GUIDE.
- DANDI's upload code omits unrecognized file types in an ordinary dataset unless any path is allowed.
- DANDI's validation page requires species, sex, and age or date of birth.
- PatchView's PyPI text says it imports HEKA data and exports NWB. It also imports ABF, which the page does not mention.
- The public repository was created 2026-12-17, consistent with "first commit December 17, 2026".

## Not reached or not checkable

- The 30 public PatchMaster files other than `Evoked_APs.dat`: round trip, limits and validator were not rerun. I had only that file.
- 166 of 166: not public, and run with version 0.1.1. The page says both.
- NWB Inspector on the other three of the four files.
- Zero offset, leak subtraction and the HEKA manual's wording on the bridge: compared only with this repository's own documents.
- "The recording never leaves your computer" and what the page says on an unsupported file: these need a browser, which is role 10's.
- The script carried inside each NWB file (`tools/recipe_check.py`): not run.
- That no PatchMaster Next 1.6 description or file exists: not searched.
- x-to-nwb, NWB GUIDE and PatchView were read, not run.

My working files are in /private/tmp/claude-501/s/239924444695/scratchpad/mb2/work/01. Nothing in the artifact, renders or sources was changed.
