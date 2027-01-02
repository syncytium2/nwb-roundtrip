GRANT 4 MISMATCH — missing Grep, Glob (I hold Read, Bash, and the SubagentHandback delivery tool); holds no editing tools. I searched with grep through Bash, so no check was lost. This is a finding about the run.

# Findings

Nothing is blocking. There are three major and five minor findings. All are verified against a source except where a finding says otherwise.

**1. MAJOR. "Side by side", row "Stimulus trace, ABF", x-to-nwb: "Steps and ramps". Verified (source).**
- This understates the competitor. The page's own yardstick is pyABF, and x-to-nwb writes pyABF's command unchanged. In x-to-nwb `src/x_to_nwb/ABF2Converter.py` line 415 the trace is `abf.sweepC * scale_factor`.
- pyABF does draw trains. I ran it on `18702001-pulseTrain`, `-cosTrain`, `-triangleTrain`, `-biphasicTrain`, `18425108` and `2018_05_08_0028-IC-VC-pair`, and all six gave non-flat commands.
- x-to-nwb also passes a folder for stimulus (ATF) files, and its README documents that.
- So on the page's headline test, by the page's own definition of "right", x-to-nwb would match on the ramps and trains where NeuroConv fails and this tool abstains. An x-to-nwb or NeuroConv developer will spot this.
- Fix for the cell: **"Steps, ramps and trains"**.
- Fix for the box: **"Try x-to-nwb if you need PatchMaster's stimulus, or an ABF ramp or train, as a trace now. This tool doesn't draw them yet."**

**2. MAJOR. Box, "Try x-to-nwb if you need PatchMaster's stimulus as a trace now"; table, "Stimulus trace, PatchMaster: Yes". Verified from source and package metadata; I did not try an install.**
- *Installing it.* This sends a non-programmer to a tool that probably will not install on a current Python. PyPI's metadata for 0.2.2 requires `h5py <3` and `pynwb <2.0.0`. The h5py 2.10.0 release it needs has ready-made builds only up to Python 3.8. The page says "last released in December 2020" further down, but not what that means for the reader.
- *"Yes" is too strong.* `hr_stimsetgenerator.py` and `hr_segments.py` refuse several kinds of stimulus: more than one DAC channel, square waves with a duration factor, base increment or delta, and some voltage sources. `DatConverter.py` line 506 then prints "Can not yet recreate stimset".
- Fix for the box, added to the sentence above: **"It dates from 2020 and needs an old Python (3.8)."**
- Fix for the cell: **"Most kinds"**, or "Yes, some kinds left out".

**3. MAJOR. "Reading the numbers": "In our tests a few traces did not match"; "What was checked": "6,707 of 6,748 traces match. 41 do not: 38 are in one of HEKA's demonstration files". Verified by rerunning.**
- The pooled count hides the structure. I converted `Evoked_APs.dat` and ran `tools/scale_check.py`: **0 of 38 match. Every trace in that file fails.** The repository's `docs/validation.md` and `docs/status.md` say "all 38"; the page drops the "all".
- The unit a reader cares about is the recording. By file, 28 of 30 match throughout, one has 3 odd traces, and one fails completely. "A few traces" and 99.4% suggest scattered noise, not a whole file read differently.
- Fix for the "What was checked" bullet: **"In 28 of 30 public files every trace that has them matches. In one, 3 traces don't. In the last, a HEKA demonstration file, none of the 38 do, by up to 64 mV or more than 100 pA. We don't yet know which is right, and have not compared another program's reading."**
- Fix for the "Reading the numbers" bullet: **"In our tests one file of 30 did not match what PatchMaster had stored about it, and another had three odd traces."**
- *A lead for the owner, not for the page.* In that file the stored holding current is −140 pA on every trace.
  - PatchMaster's stored limits for the current trace are about −138 to +99 pA, which fits that holding.
  - Our samples run from about −1.9 to +5.9 pA, which does not.
  - Our voltage reading (about −88 to +66 mV) does look like an action potential; the stored limits are about −56 to +2 mV.
  - The two traces differ by different factors (about 33 for current, 2.7 for voltage), so this is not one wrong scale. The limits may belong to other samples. I could not settle it.

**4. MINOR. Score table, heading "Stimuli in the protocols", after "We ran NeuroConv 0.11.0 and this tool on 83 public ABF files". Verified.**
- The rows add up to 71 and the reader is not told what was dropped. `docs/neuroconv-comparison.md` lists 94 outputs.
- The 23 missing are 4 driven by a stimulus file (NeuroConv 0 right) and 19 with the output off or no step switched on (NeuroConv **18 right**).
- ABF 1 files are not in the table at all, because NeuroConv's option refuses them. This tool does draw steps for some of them.
- Leaving out the category the competitor gets right, without saying so, is what a NeuroConv developer would quote back.
- Fix, added to the note under the table: **"ABF 2 files only. Not shown: 19 outputs that were off (NeuroConv right on 18) and 4 driven by a separate stimulus file."**

**5. MINOR. Same table, "45 with only steps … 5 wrong". Verified.**
- The note explains three of the five (the user lists). The other two are unexplained and much milder.
- In `DM1_0000.abf` and `DM1_0001.abf`, 4.5% of the samples differ, and `docs/status.md` places the difference outside the steps, where the output is set to stay at its last level. Counting those the same as −80 mV drawn for +179 mV is harsh without a word.
- Fix: **"The other two are wrong only between the steps, where the protocol holds the last level."**

**6. MINOR. "What was checked", NWB and DANDI: "the four files we tried had nothing in NWB Inspector's DANDI checks that blocks an upload". Verified in `docs/status.md`.**
- Directly after "the 83 ABF and 30 PatchMaster recordings", this reads as four of those. They were one simulated recording, two public ABF files, and `Evoked_APs.dat`, the file whose numbers are in dispute.
- So the only real PatchMaster file in this check is the one the page says may be misread.
- Best fix: run the Inspector on a few of the Zenodo PatchMaster files.
- Otherwise: **"the four we tried (two ABF, one PatchMaster, one simulated) had nothing…"**

**7. MINOR. Table, "Uses a command you recorded", x-to-nwb: "Not checked". Verified for ABF 1 only.**
- The note below says the entries come from x-to-nwb's source, and the source answers this. `ABF1Converter.py` accepts a recorded channel as the stimulus (`stimulusChannelName` in `adcNames`). I found no equivalent option in `ABF2Converter.py`.
- An "unavailable" that can be looked up is weak in a comparison table.
- Fix: **"ABF 1 only"**.

**8. MINOR. "Will it work on my recordings?", Untested row. Verified in `docs/validation.md`, "Not yet done".**
- PatchMaster files whose channels are interleaved were tested only on made-up bytes. The page lists the old-Mac half of that same line and drops this half, while saying "Your recorded sweeps convert whatever protocol you ran".
- It probably affects few readers. I would leave the page's wording alone if the linked status page is considered enough.

# Checked and found right

- **The figure supports its claim.** The recorded current slopes during both ramp phases and is flat at the final hold. Flat steps would give a transient and then a plateau. The axes, the mean of 50 sweeps, the model cell and the source of the ramp are all stated.
- **Independence is disclosed.** The page says "Right" means agreement with pyABF, whose step rules this tool follows. The user-list cases are judged against the recorded command, which is a real external reference.
- **"+179 mV" against "−80 mV"** is labeled as one sweep, and the comparison document gives the largest gap for each of the three files.
- **"Getting the original back doesn't prove that the numbers in the NWB file are right"** is the caveat I would otherwise have demanded. The limits check has power against a wrong scale, since it fails on a real file.
- **NeuroConv claims:**
  - 0.11.0 was released on December 17, 2026.
  - The stimulus is optional, and the rebuilt one is ABF 2 only.
  - A recorded command is accepted through `stimulus_channel_name`.
  - The repeat and condition options exist.
  - Neo's own text warns that complex protocols may not rebuild perfectly.
- **Proposed fix in Neo** (pull request 1963) is open and not merged. It covers epoch shapes and ABF 1.
- **"A NeuroConv developer is working on it"** is supported by the linked issue (2289), where the author says he has been working on HEKA PatchMaster.
- **Dates:** NWB GUIDE 1.1.0, March 2026; x-to-nwb 0.2.2, December 2020, with "Patchmaster version 2x90" in its README.
- **x-to-nwb reads bridge balance differently:** confirmed, it uses 1 / GSeries.
- **30 of 32 and 83 of 83** agree with the repository's records, and the two refusals are explained fairly.

# Could not check, or did not

- The 166 private recordings.
- Whether x-to-nwb really fails to install or run today (inferred from its requirements).
- `Evoked_APs.dat` in PatchMaster or another reader.
- PatchView's export, and DANDI's upload program skipping `.dat` and `.abf` files.
- I did not rerun the full NeuroConv comparison, which is role 1's. I recomputed only the two `DM1` files and the kinds of output.

My scripts and downloads are in /private/tmp/claude-501/s/239924444695/scratchpad/mb2/work/04 . Nothing in the artifact, renders or sources was changed.
