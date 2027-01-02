GRANT 6 MISMATCH — missing Grep, Glob; holds no forbidden tools (held: Read, Bash, WebSearch, WebFetch; searching was done with grep in Bash, so no check was lost)

# Role 06, methods / domain expert: nwb-roundtrip page

unreached: 0

**Summary.** NeuroConv was used as its documentation intends, and its recorded samples hold up. The score printed for its stimulus is wrong, though. pyABF, the reference, has the same blind spot as NeuroConv, and the recordings themselves show three more failures. Correcting this makes the page truer and its case stronger.

## Findings

### 1. BLOCKING: "right for 45 of the 47" is false; the recordings show 42 of 47
- **Location:** "3. It leaves a stimulus out rather than draw it wrong". The same number is in `docs/neuroconv-comparison.md` (table "Steps only | 47 | 38 | 45").
- **Quote:** "The stimulus it can draw was right for 45 of the 47 that used only steps"
- **Cause:** three of the 45 use a Clampex user list, a list of values that replaces a step's level sweep by sweep. Neither Neo nor pyABF applies it, so they agree with each other and are both wrong. The project's own decision record (`docs/adr/2026-12-17-9a90-...`) says "pyABF does not apply a user list".
- **Evidence:** each of these files also recorded the command, or the quantity it controls, on its second channel. I compared that channel with NeuroConv's output in `cmp/nc2`:

| File | Sweep | User list | Recorded | NeuroConv drew |
|---|---|---|---|---|
| `171117_HFMixFRET.abf` | second | +180 mV | +179.3 mV | −80 mV |
| `171117_HFMixFRET.abf` | third | +160 mV | +159.8 mV | −60 mV |
| `19212027.abf` | last | −105 mV | −106.0 mV | −50 mV (on every sweep) |
| `2020_03_02_0000.abf` | sixth | 25 pA | 23.7 pA | 50 pA |
| `2020_03_02_0000.abf` | last | 600 pA | 598.6 pA | 550 pA |

- In all three files the recorded channel follows the list on every sweep.
- So NeuroConv is wrong on five: these three plus `DM1_0000.abf` and `DM1_0001.abf`.
- These three are also among the five this tool left out. The other two it left out have no step switched on, so their command is flat.
- **Fix on the page:** "The stimulus it can draw was right for 42 of the 47 that used only steps, and for none of the 20 that used ramps, which it drew as flat steps. In one file the cell was stepped to +180 mV and the stimulus it drew says −80 mV."
- **Fix for the next paragraph:** "Of the same 47, this tool drew 42, all correctly. It left out 5: three whose step levels came from a user list, which it does not read yet, and two with no step switched on."
- **Fix in the evidence:**
  - Correct the table and the sentence "The two step outputs that differ".
  - Say that pyABF ignores user lists, and have `tools/neuroconv_compare.py` score those outputs against the recorded channel.
  - "All of which agree with pyABF's" stays true for this tool's 42, because it refuses user lists.
- **Worth considering:** `171117_HFMixFRET.abf` is stronger evidence than the ramp figure, because the truth is a recording and not another program's reading.

### 2. MAJOR: "ABF, steps: drawn as a trace" is not true for user-list protocols
- **Location:** "What is still missing"; also the side-by-side cell "Steps only".
- **Evidence:** the three files above are ordinary step protocols, and this tool draws nothing for them. User lists are common for current-voltage and current-injection families, so this reader will meet it.
- **Fix:** "ABF, steps: drawn as a trace, unless a user list set the levels."
- **Fix for the next bullet:** "ABF, ramps, trains, user lists and stimulus files: the protocol's settings are written out, but no trace is drawn." If stimulus files are added, check that wording: the ABF only names the file.

### 3. MAJOR: DANDI does not require a cell ID
- **Location and quotes:**
  - "What it will ask you": "DANDI also requires a subject and a cell ID."
  - Command-line section: "the subject and the cell ID that DANDI requires".
  - "What was checked": "Once the subject and cell ID are given, they pass DANDI's too."
- **Evidence:**
  - DANDI's [validation page](https://docs.dandiarchive.org/user-guide-sharing/validating-files/) says "only `CRITICAL` warnings will prevent a file from being uploaded".
  - NWB Inspector's missing-`cell_id` check is a best-practice violation. Its DANDI configuration does not raise it to critical, in the installed version or the development branch.
  - dandi-cli maps best-practice violations to a warning, and its upload counts only errors.
  - What is critical: a subject with an ID, species, sex, and age.
  - The project's `docs/status.md` already records the missing `cell_id` as a best-practice violation.
- **Fix:** "DANDI also requires a subject (ID, species, sex and age) and recommends a cell ID."
- **Fix in the command-line section:** "adds the subject DANDI requires and the cell ID it recommends".
- **Related:** the table cell "adding DANDI's subject and cell ID needs the command line" can stay. `src/cli.ts` line 314 prints "DANDI asks for both", which is loose but acceptable.

### 4. MAJOR: the bridge-balance sentence can mislead about the voltages
- **Location:** "Worth knowing when you read the numbers".
- **Quote:** "It describes the amplifier's setting and doesn't change your voltages."
- **Evidence:** HEKA's PatchMaster Next manual, section 4.3, says "In current clamp mode, series resistance compensation will act as a bridge compensation". The amplifier therefore applied it while recording, and the stored voltages are already compensated. An electrophysiologist can read the page's sentence as "my voltages are not bridge-corrected" and subtract it again.
- **Fix:** "The amplifier had already applied it when the voltages were recorded, so don't correct for it again." Keep the first sentence about x-to-nwb: its source does write 1 / `GSeries`.

### 5. MAJOR: the table undersells NeuroConv on recorded commands and oversells it on ABF 1
- **Location:** side-by-side row "Stimulus trace, ABF", NeuroConv: "Steps; ramps come out flat".
- **Evidence** (`AxonIntracellularInterface`, NeuroConv 0.11.0):
  - With `stimulus_channel_name`, a command recorded on its own channel is written as the stimulus exactly, ramps included, for ABF 1 and ABF 2. The page says this in prose, but a reader who only sees the table will call it unfair.
  - `stimulus_command`, which rebuilds the command from the protocol, refuses ABF 1. This tool draws steps for ABF 1 (67 command series, by `docs/status.md`). That is a real advantage the page never mentions.
- **Fix, NeuroConv cell:** "Yes if the command was recorded on a channel. Otherwise steps, in ABF 2 only; ramps come out flat."
- **Fix, this tool's cell:** "Steps only, ABF 1 and 2".

### 6. MAJOR: x-to-nwb's version limit is on the wrong row
- **Location:** side by side. "PatchMaster .dat: Yes" has no qualifier, while "Stimulus trace, PatchMaster: Yes (version 2x90)" has one.
- **Evidence:** x-to-nwb's README lists, as its required input, "DAT files acquired with Patchmaster version 2x90". That covers reading the file at all. Its stimulus generator also raises an error for some segment classes, increment modes and multi-output stimuli, and then writes no stimulus for them.
- **Fix:** put "Yes (written for version 2x90)" on the PatchMaster row and "Common protocols" on the stimulus row.
- **Optional:** after the NeuroConv card, add "If you need the stimulus drawn from PatchMaster 2x90 files, x-to-nwb does that; we have not tested it." It answers the page's own challenge honestly.

### 7. MINOR: the counts 47 and 20 have no unit
- **Location:** section 3. After "83 public ABF files", a reader takes "45 of the 47" and "20" as files.
- **Evidence:** they are command outputs. The 47 come from 38 files and the 20 from 19. The 20 ramp outputs are not independent either:
  - `invalidDate-abf2.abf` and `model_vc_ramp.abf` hold identical samples.
  - Six outputs from the `18702001-*` files show the same 10 mV ramp figures.
  - One ramp output is in micrometers.
- The score also leaves out the 6 train outputs and 4 stimulus-file outputs, none of which NeuroConv got right. That omission favors NeuroConv.
- **Fix:** write "47 command outputs that used only steps" once, then "20 with ramps".

### 8. MINOR: a cell does not record
- **Location:** figure heading "What the cell recorded: current slopes down, then up". The caption also says it is a model cell, that is, a resistor and capacitor.
- **Fix:** "What was recorded: current slopes down, then up".

### 9. MINOR: the 64 mV discrepancy covers voltage only
- **Location:** "What was checked", "where they differ by up to 64 mV".
- **Evidence:** I converted `Evoked_APs.dat` and ran `tools/scale_check.py`. All 38 traces differ, and 19 of them are current traces:
  - First voltage trace: −88 to +66 mV written, −55.6 to +2.1 mV stored.
  - First current trace: −1.9 to +5.4 pA written, −138 to +99 pA stored.
  - The amplifier record holds a current of −140 pA. That fits the stored limits and not the written current.
  - One wrong scale cannot explain it. The ranges differ by a factor of about 0.37 for voltage and about 33 for current.
- I could not tell which is right, and the page says so honestly.
- **Fix:** "where they differ by up to 64 mV, and by more than 100 pA". Put the holding-current clue in `docs/status.md`; it suggests the written current is the one to doubt in that file.

## Checked and found right
- **Interface choice:** `AxonIntracellularInterface` is the one NeuroConv's gallery recommends, and `AbfInterface` is deprecated. Clamp mode was passed explicitly, as required. `stimulus_command` and `stimulus_channel_name` were used and described correctly. NeuroConv 0.11.0 (December 16, 2026) and Neo 0.14.6 are the current releases.
- **Ramps come out flat:** confirmed in Neo's `read_raw_protocol`, which never looks at the epoch type, and on all 20 outputs.
- **The two `DM1` files:** NeuroConv really is wrong. Later sweeps start with a steady current and no transient, as they should if the output stayed at −80 mV between sweeps.
- **The ramp figure's physics:** a 10 mV ramp gives a current jump of about 7 pA (roughly 35 pF) and a slope of about 20 pA per 10 mV (roughly 500 megohms). Both suit a standard model cell. A flat step would give a flat current after its transient.
- **NeuroConv's grouping** by repeat and condition exists in `AxonIntracellularConverter`, from labels the user gives.
- **NWB GUIDE:** its interface list has no ABF or PatchMaster entry ("Axona" is another company). Latest release is March 10, 2026.
- **NeuroConv and PatchMaster:** no interface on the main branch. A maintainer wrote in [issue 2289](https://github.com/catalystneuro/neuroconv/issues/2289) "I have been working on HEKA PatchMaster", so "say they are working on it" is fair.
- **x-to-nwb:** version 0.2.2 is from December 2020, and it writes pyABF's `sweepC` as the stimulus, ramps included.
- **DANDI's upload program** drops generic files such as `.dat` and `.abf` outside a BIDS dataset unless told otherwise.
- **Leak subtraction:** the manual says "The main data are always stored with leak correction performed".
- **Zero offset** is a display subtraction, as the page says.
- **The example protocol**, 500 ms steps from −20 to +100 pA in 10 pA increments, is well formed.

## Could not check
- NWB GUIDE, x-to-nwb and PatchView were not run. I read the source or documentation of the first two; I did not check PatchView's export claim beyond finding its NWB tools-gallery entry.
- I did not rerun the whole comparison (reserved for role 1). I recomputed the stimulus agreement from the existing NWB files and got the same counts against pyABF: 45 of 47 and 0 of 20.
- Nothing was compared with Clampex, Clampfit or PatchMaster itself.

Working files are in `/private/tmp/claude-501/s/239924444695/scratchpad/mb1/work/06`. `ul2.py` reproduces the user-list evidence.
