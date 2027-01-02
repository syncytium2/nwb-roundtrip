GRANT 4 MISMATCH — missing Grep, Glob; holds no forbidden editing tools (held: Read, Bash, SubagentHandback; I searched with grep/find through Bash, so no check was lost)

# Role 04, adversarial reviewer ("Reviewer 2"), also read as a NeuroConv developer

**Verdict.** The central claim is true: NeuroConv draws ABF ramps flat. The numbers around it do not stand. Some stimuli the page counts as "right" are wrong by the files' own recordings. NeuroConv's side has also had a public fix open since November that the page never mentions. Correcting both makes the page's case stronger.

Scripts are in /private/tmp/claude-501/s/239924444695/scratchpad/mb1/work/04 (b.py, d.py, e.py, g.py, c.py). They read the existing NeuroConv output, and nothing was reconverted.

## Blocking

**1. "Right for 45 of the 47 that used only steps" is false: at least three of the 45 are wrong.**
- **Location:** reason 3, paragraph 1; also the table in docs/neuroconv-comparison.md.
- **Cause:** "right" means "agrees with pyABF". pyABF ignores Clampex user lists, and the repo's own ADR 9a90 says so. Neo ignores them too. Where a user list changes the protocol, both are wrong in the same way and score as agreement. The check cannot fail there.
- **Evidence:** each of the three files recorded its command on a second channel, which settles it.

| File | NeuroConv's stimulus | Command as recorded in the file |
|---|---|---|
| `19212027.abf` | −50 mV in the sweeps printed (first 3 and last 3 of 12); the epoch's level increment is 0 | `Vm_raw`: −50, −55, −60 … −96, −101, −106 mV (matches the user list) |
| `171117_HFMixFRET.abf` | −100, −80, −60 … +100, +120, +140 mV | `Voltage`: −95, 179, 160 … 3, −16, −56 mV (matches the user list) |
| `2020_03_02_0000.abf` | −200, −150, −100 … 450, 500, 550 pA | `I_Com`: −200, −151, −101 … 398, 497, 598 pA (matches the user list) |

- **How it reads now:** these are three of the five outputs this tool "left out". The reader sees NeuroConv 45 right and this tool 42, and concludes NeuroConv is better at steps. In fact this tool was right to leave them out, and this is the best evidence for the heading "It leaves a stimulus out rather than draw it wrong".
- **The other two left out used no step at all:** `14o08011_ic_pair.abf` output 0 and `sine sweep magnitude 20.abf` have an empty epoch list. `kind()` calls an empty set "steps only" (`used <= {"step"}`). They don't belong in the 47.
- **Corrected count:** 45 outputs used steps. NeuroConv was right on 40. It was wrong on 2 that hold their last level (`DM1_0000`, `DM1_0001`) and on 3 with a user list. This tool drew 42 and left out the 3 with a user list.
- **Fix, paragraph 1:** "Of the 45 stimuli made only of steps, it drew 40 correctly. Of the 20 with ramps, none: each ramp became a flat step."
- **Fix, paragraph after the figure:** "Of the same 45, this tool drew 42 and left out 3. Those 3 take their levels from a list that changes sweep by sweep. NeuroConv drew them wrong; the command recorded in the same files shows it."
- **Fix, evidence:** correct docs/neuroconv-comparison.md. In tools/neuroconv_compare.py, separate user-list outputs and outputs with no epoch, and compare user-list files with the recorded command channel. The existing "agrees" result for those three must flip, not gain a sibling beside it.

## Major

**2. The page does not say that a fix is already proposed.**
- **Location:** reason 3; the table cell "Steps; ramps come out flat".
- **Evidence:** python-neo pull request 1963 (https://github.com/NeuralEnsemble/python-neo/pull/1963), by h-mayorquin, opened 2026-11-09 and still open. It lists the same faults: every epoch drawn as a step, "use last epoch level" ignored, ABF 1 refused, and user lists "get a wrong waveform without any message". It proposes drawing all six epoch shapes.
- **Why it matters:** the page credits NeuroConv with working on PatchMaster but is silent here, which a NeuroConv developer would call unfair. It is also the best independent confirmation the page could cite, and it shows the claim will expire.
- **Fix, after the results sentence:** "The cause is in Neo, the library NeuroConv reads ABF with, and its developers have [a fix in progress](https://github.com/NeuralEnsemble/python-neo/pull/1963)." Also cite it in the comparison document.

**3. The page does not say that NeuroConv draws this stimulus only when asked.**
- **Location:** reason 3, heading and paragraph 1.
- **Evidence:** `stimulus_command` defaults to `None` in `AxonIntracellularInterface`. The comparison document says "Without that option it writes none"; the page does not. By default NeuroConv also leaves the stimulus out, so the heading's contrast holds only for people who turn the option on.
- **Fix:** replace "The stimulus it can draw was right for…" with "Asked to draw the stimulus too (it is optional), it …".

**4. "All correctly" has no stated yardstick, and the yardstick is not independent.**
- **Location:** "this tool drew 42, all correctly".
- **Evidence:** the tool's step rules are pyABF's, and the reference is pyABF. The comparison document concedes "That they agree is less than it seems". The page names pyABF only in the figure caption.
- **Partial independent support I found:** in both DM1 files the recorded current before the first epoch is about −2 pA in sweep 1, then −21 to −30 pA in the later sweeps I printed. That is the −80 mV level, so this tool's held level is right there and NeuroConv's return to 0 mV is wrong.
- **Fix:** "drew 42, all matching pyABF, a separate ABF reader whose rules for steps it follows". Use "matched" rather than "right" for NeuroConv's 40 as well.

**5. The advice on when to use another tool leaves out x-to-nwb.**
- **Location:** the "Use NeuroConv instead" box.
- **Evidence:** by the page's own table, x-to-nwb reads both formats and writes the stimulus for both. Its source has a ramp segment class for PatchMaster, and it takes ABF commands from pyABF's `sweepC`, which draws ramps. For a PatchMaster user who needs the stimulus trace it is the only tool listed that provides one. A skeptic finds this in the table and wonders why the page didn't say it.
- **Fix, add to the box:** "**Try [x-to-nwb](https://github.com/byte-physics/x-to-nwb)** if you need PatchMaster's stimulus as a trace. It was made for version 2x90 and last released in 2020; we have not run it."

## Minor

**6. "For none of the 20 that used ramps: it drew them as flat steps" overstates the size and breadth.**
- The 20 outputs come from 19 files but only 7 protocols by name. Nine are one membrane test ("0201 memtest"), three "0204 Cm ramp", and three "0111 continuous ramp".
- In eight of the nine membrane-test outputs the steps are right and only the ramp is wrong, 10 to 17 percent of the samples. The ninth, `18702001-ramp.abf` output 1, is wrong over half.
- The fault is certain from Neo's code, so the count adds little.
- **Fix:** "each ramp became a flat step" (used in finding 1). Put the protocol breakdown in the comparison document only.

**7. "47" and "20" have no unit.**
- The sentence before says "83 public ABF files", so the reader takes them as files, and 47 + 20 doesn't make 83. They are command outputs: 47 in 38 files, 20 in 19.
- Another 27 outputs (6 trains, 4 stimulus files, 17 switched off) are not mentioned.
- **Fix:** the word "stimuli", as in finding 1. The rest can stay in the document.

**8. The figure doesn't say why it settles the matter.**
- I opened it. The picture supports the claim: the recorded current slopes in both halves, which a constant voltage on a model cell would not produce. A skeptic has to work that out.
- NeuroConv's line also has two levels (−80, then −70), but is labeled "a flat step".
- **Fix, caption:** "The current slopes, so the voltage was ramping; a flat step would give a flat current." **Label:** "NeuroConv's stimulus: flat steps".

**9. "ABF, steps: drawn as a trace" has known exceptions.**
- **Location:** "What is still missing". User lists, alternating outputs and sweeps of unequal length get no trace (ADR 9a90). A reader with an I–V run from a user list will find none.
- **Fix:** "**ABF, steps:** drawn as a trace, unless a user list or alternating outputs set the levels; then the settings are written out."

**10. An advantage the page misses: step stimuli in ABF 1 files.**
- NeuroConv's `stimulus_command` refuses ABF 1. This tool wrote step commands for 6 of the 15 ABF 1 files. For those files pyABF agreement was checked over the epochs only.
- **Fix, table cell, nwb-roundtrip:** "Steps only, ABF 1 and 2". **NeuroConv:** "ABF 2 only; ramps come out flat".

## Checked and found right
- **Ramps:** NeuroConv's stimulus differs materially from pyABF's in all 20 outputs (10 to 160 units at most). This is not a tolerance effect.
- **Trains and stimulus files:** none match, as the comparison document says.
- **PatchMaster support:** NeuroConv issue 2289 supports "developers say they are working on it".
- **DANDI upload:** dandi-cli's source skips generic files unless a development-only flag is given. "Skips .dat and .abf" is fair.
- **PatchMaster limits:** I reproduced the mismatch in `Evoked_APs.dat` from the raw file, with about 64 mV as the largest gap. This tool's voltages run about −88 to +66 mV, plausible for action potentials; the stored limits are −56 to +2 mV. That leans toward the samples but doesn't prove it. "We don't yet know which is right" is honest and should stay.
- **Round trip versus correct numbers:** the page separates the two clearly. "Early version", "no one outside the project has reviewed it" and the 166 private files are properly disclosed.
- **Evidence document:** it is more careful than the page. Most of findings 3 and 4 is wording that was lost on the way to the page.

## Could not check
- x-to-nwb and NWB GUIDE were read or looked up, not run.
- Which value is right in `Evoked_APs.dat`; that needs PatchMaster itself.
- Whether `sine sweep magnitude 20.abf` had a real command: its unit is "?" and no protocol is named.
- The 140 of 140 sample agreement was read from the document, not rerun (role 1 has the full rerun).
- The 166 private recordings.
