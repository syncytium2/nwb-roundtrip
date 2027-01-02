GRANT 6 MISMATCH — missing Grep, Glob (searched through Bash instead); holds no editing tools

Role 06, methods / domain expert. No blocking findings; 3 major, 4 minor.
unreached: 0 (HEKA's PatchMaster manual of June 2023, x-to-nwb source, the Neo pull request and the installed Neo and NeuroConv source were read directly, each in the parts that bear on the claims.)

## Findings

### 1. MAJOR: the explanation given for Evoked_APs.dat is not supported by the file
**Location:** site/index.html line 271. The same reading is in docs/validation.md section 4 and docs/status.md, "Samples in SI units".

**Quoted:** "Its current comes out about 33 times smaller than the file's own protocol and stored limits say, because the scale factor in the file doesn't agree with them."

**Evidence.** I read the samples, trace records and stimulus tree directly. The file's SHA-256 is 36a96209…, the one listed in the demonstration document. No single scale factor reconciles the file.

- **The ratio is not 33 at either end.** In the first sweep the samples times the stored scale run from -1.90 to +5.37 pA. The stored limits are -138.2 to +99.0 pA. That is 73 times at the low end and 18 times at the high end. Only the peak-to-peak span gives 33 (237 / 7.3).
- **The steps are not proportional to the protocol.** The protocol is -140 pA holding, +100 pA, then 0. The recorded levels are about -1.8, +5.2 and +0.2 pA. The step up is 225 counts for 240 pA; the step down is 161 counts for 100 pA. An added constant does not fix that either.
- **The samples drift and the limits do not.** From the first sweep to the last, the current samples move up by 15 counts (raw -61..172 becomes -46..187). The stored limits stay at -138.2 and about 99.0 pA. No fixed scale, with or without an offset, can do that.
- **By its stored scale the voltage looks like an ordinary action potential:** about -85 mV at rest, a +66 mV peak and an undershoot to -88 mV. The stored limits are -56 to +2 mV.

So the samples and the stored limits disagree, and the cause is unknown for the current as well as the voltage. The page blames the scale factor, which the file contradicts. That also suggests to readers that their own currents could be mis-scaled.

**Fix, page:** "In one of HEKA's demonstration files, `Evoked_APs.dat`, none of the 38 traces do: the current and voltage samples don't fit the limits or the protocol stored in the same file, and no single scale factor would make them fit. We don't know why, so don't rely on that file's numbers. In the other file, 3 traces differ slightly."

**Fix, validation.md and status.md:** replace "some 33 times smaller" and "so the current in its NWB file is wrong by the file's own protocol" with: "The span is some 33 times smaller, but the low end is 73 times and the high end 18 times, and the samples drift by 15 counts over the 19 sweeps while the limits stay the same. So a wrong scale alone does not explain it."

Verified against a source: yes.

### 2. MAJOR: the page understates the PatchMaster versions tested, which turns away people it works for
**Location:** site/index.html, "Will it work on my recordings?", the Yes row.

**Quoted:** "PatchMaster files: versions 2x73 (2013) to 2x91 (2021) were tested"

**Evidence.**
- docs/demonstration-zenodo-patchmaster.md line 36 lists `v2x65, 19-Dec-2011` (12 files) and `v2x67, 09-May-2012` (4 files). Only 2 of the 26 were refused, both for a missing companion file, so at least 10 of the v2x65 files converted.
- docs/demonstration-public-patchmaster.md has DemoV9Bundle.dat, `v1.20, 07-Jul-2004`: identical, and not among the files that fail the limits check.
- 2x73 to 2x91 is the range of the private laboratory set only.

A reader with 2012 recordings would conclude theirs are untested. This breaks the owner's requirement not to make people think their files won't work.

**Fix:** "PatchMaster files: tested on versions from 1.20 (2004) to 2x91 (2021), and PatchMaster Next 1.0 and 1.5."

Verified: yes, against the repository's own records.

### 3. MAJOR: the bridge-balance advice is wrong when the bridge was off
**Location:** site/index.html, "Before you share PatchMaster recordings".

**Quoted:** "the amplifier applied it during the recording, so don't correct the voltages again."

**Evidence.** HEKA's manual, section 7.1: "In current clamp mode, Rs Comp will act as a bridge compensation", and it has an "Rs Comp Off" setting. src/datAmp.ts line 111 writes `bridge_balance` 0 when `sRsOn` is 0. Many people record with the bridge off and correct afterward. Followed literally, this advice leaves their series-resistance voltage drop in the data.

**Fix:** "**Bridge balance:** if it was on, the amplifier already applied it, so don't correct the voltages again. If it was off, the NWB file says 0. The value is our reading of HEKA's manual; x-to-nwb reads it differently, so check it against your notes."

Verified: yes.

### 4. MINOR: PatchMaster's display can differ for leak traces too
**Location:** the same list, "Leak subtraction" and "Compare a few sweeps".

**Evidence.** The manual (Display menu) has a "Subtract Leak Traces" switch beside "Subtract Zero Offset". Stored traces are already leak-subtracted ("Traces with leak pulses are stored leak subtracted", section 26.1.2). That the display differs with the switch off is my inference from the two passages, not tried.

**Fix:** "Compare a few sweeps with PatchMaster's own display, with Subtract Leak Traces on and Subtract Zero Offset off." The zero-offset bullet can then lose its second sentence.

### 5. MINOR: the figure caption says "the whole 50 ms", but the figure shows two 50 ms ramps
**Location:** figure caption under "It leaves a stimulus out rather than draw it wrong".

**Quoted:** "The current slopes for the whole 50 ms, so the voltage was ramping"

**Evidence.** pyABF gives ramps from 1.85 to 51.85 ms and from 51.85 to 101.85 ms. Nothing on the axis marks 50 ms.

**Fix:** "The current slopes throughout both 50 ms ramps, so the voltage was ramping; after a step it would settle and stay flat."

### 6. MINOR: the step row reads as if this tool was independently checked
**Location:** the stimulus table, "42 right", and the note "Right means it matches pyABF, whose rules for steps this tool follows."

The disclosure is there and true, but "follows" is easy to miss. docs/neuroconv-comparison.md is plainer: "That they agree is less than it seems".

**Fix, about the same length:** "Right means it matches pyABF. This tool copies pyABF's rules for steps, so its 42 are not an independent check."

### 7. MINOR: x-to-nwb's "Steps, ramps and trains" omits the user-list failure charged to NeuroConv
**Location:** the side-by-side table, "Stimulus trace, ABF".

**Evidence.** x-to-nwb writes `abf.sweepC` (ABF1Converter.py line 222, ABF2Converter.py line 415). That is pyABF's command, which ignores user lists. The page counts that same error as wrong for NeuroConv.

**Fix:** "Steps, ramps and trains; ignores user lists".

## Checked and found right
- **Figure.** The command is -70 to -80 to -70 mV, and the mean is of 50 sweeps. Neo's code gives every epoch one flat level, which produces the drawn dashed line. The recorded current jumps about 7 pA, then slopes about 18 pA per 10 mV, which is how a capacitance and a resistance answer a ramp; the argument holds.
- **User lists.** In `171117_HFMixFRET.abf`, second sweep, the recorded command is +179.3 mV, the list says 180, and pyABF's table gives -80. `19212027.abf` and `2020_03_02_0000.abf` also follow their lists. Judging these by the recorded command is the right method.
- **The two other step misses.** In `DM1_0000.abf` and `DM1_0001.abf`, later sweeps start at the last level (-80) and not at holding (0). Neo's code does not read that setting.
- **Neo pull request 1963.** Open; covers ramps, trains, the held last level and ABF 1, and warns about user lists. NeuroConv's rebuilt stimulus is optional and for ABF 2 only.
- **This tool's output.** For `model_vc_ramp.abf` and the user-list file it writes the protocol table and no stimulus trace, as the page says.
- **x-to-nwb.** It stops on leak traces and on averages other than 1, and draws ramps with `np.linspace(0.0, amplitude)`, where HEKA's manual starts a ramp at the previous segment's amplitude. It takes a recorded command for ABF 1 only, writes the bridge as 1/GSeries, requires h5py below 3, and lists Python 3.6 to 3.8.
- **HEKA's manual** supports the statements on stored leak subtraction, zero offset and the bridge acting through Rs compensation.
- **Evoked_APs.dat, the rest.** 38 traces; all differ from the stored limits; the largest voltage difference is about 64 mV; the current differs by more than 130 pA.

## Could not check, or did not
- Ramps, trains or steps against Clampex itself, or any file in PatchMaster's own display.
- I did not rerun the full NeuroConv comparison (role 1 has it), so the table's totals are from the document and the script's logic, apart from the files named above.
- I did not run x-to-nwb, NWB GUIDE or PatchView, and did not check the NWB GUIDE or PatchView entries.
- Why Evoked_APs.dat disagrees with itself.

My scripts and the downloaded sources are in /private/tmp/claude-501/s/239924444695/scratchpad/mb3/work/06 (`hk.py` and `ev.py` reproduce the Evoked_APs.dat numbers; `ev2.py` prints its stimulus segments). Nothing in the artifact, renders or sources was changed.
