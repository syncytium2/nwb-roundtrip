GRANT 4 MISMATCH — missing Grep, Glob; holds no forbidden tools (held: Read, Bash, and the hand-back tool; searches were done with grep in Bash)

# Role 04, adversarial reviewer: nwb-roundtrip public page

No blocking findings. There are five major and six minor ones.

## Major

**1. The page understates which PatchMaster versions work, and may turn away readers whose files would convert.**
- Location: "Will it work on my recordings?", the Yes row.
- Quote: "PatchMaster files: versions 2x73 (2013) to 2x91 (2021) were tested".
- Evidence:
  - `docs/demonstration-zenodo-patchmaster.md` line 36 lists the versions of the 26 public files: v2x65 of 2011 (12 files), v2x67 of 2012 (4), v2x73.2 (4), v2x90.2 (4), v2x90.5 (2).
  - `docs/demonstration-public-patchmaster.md` line 18 adds `DemoV9Bundle.dat`, v1.20 of 2004, which came back identical.
  - So up to 16 of the 26 Zenodo files are older than the stated floor. The range quoted is that of the private files, whose numbers were never checked.
  - A reader with a 2011 rig concludes "not tested", which is what the owner said must not happen.
- Fix: "PatchMaster files: tested from version 1.20 (2004) to 2x91 (2021), and PatchMaster Next 1.0 and 1.5."
- Verified: yes.

**2. The page implies that steps were checked against Clampex. They were not.**
- Location: third reason, second paragraph.
- Quote: "This tool draws steps. It leaves ramps and trains out until they can be checked against Clampex itself".
- Evidence:
  - `docs/status.md`, "The command", says "**Not checked** against Clampex" of the step commands.
  - The page's "42 right" means agreement with pyABF, whose rules the tool copied. The page does admit that, but in small print.
  - The NeuroConv ramps are also scored "wrong" against pyABF, the reader this page does not trust enough to draw a ramp from. A NeuroConv developer will point to that double standard.
  - There is a better argument available: Neo's separate code gives the same steps in 1,260 of 1,274 ABF 2 sweeps (`docs/validation.md`).
- Fix: "This tool draws steps, where two other readers, pyABF and Neo, almost always agree. It leaves ramps and trains out, and writes the protocol's settings instead. None of these has been checked against Clampex itself."
- Verified: yes.

**3. The most dramatic NeuroConv failure disappears if NeuroConv's other documented option is used.**
- Location: note under the stimulus table.
- Quote: "we compared with the command those files recorded: in one sweep +179 mV, where NeuroConv drew −80 mV."
- Evidence:
  - All three user-list files recorded the command on its own channel, and NeuroConv takes such a channel (`stimulus_channel_name`).
  - I ran NeuroConv 0.11.0 with that option on `171117_HFMixFRET.abf`, `19212027.abf` and `2020_03_02_0000.abf`. In each, the stimulus it wrote equals the recorded channel, to rounding (largest difference 3e-5 of the unit).
  - `docs/neuroconv-comparison.md` calls that option "the better source where it exists". The page mentions it only as a "Yes" in a later table.
  - As written, this is the page's easiest point to discredit.
- Fix: append "Told to use that recorded channel instead, NeuroConv gets these three right."
- Verified: yes, by running it.

**4. The tool says nothing when a PatchMaster file's numbers disagree with the file's own limits, and the page doesn't say so.**
- Location: "What was checked"; also the green "Identical to the original" in the converter panel.
- Quote: "The tool repeats the first check, that the original comes back, on every file it converts, including yours".
- Evidence:
  - I converted `Evoked_APs.dat`, whose current comes out about 33 times too small. `convert` printed only "rebuilt from the NWB and compared: identical". `verify` printed "ok".
  - The notes in the NWB file, as far as I read them (the first 1,800 characters), don't mention it. I found no check of the limits in `src/*.ts`; it is only in `tools/scale_check.py`.
  - The reader gets a green check on a file with wrong numbers. The page says the second check was done "separately", but not that the reader's own file won't get it.
- Fix for the page: "The second check is not run on your file, so compare a few sweeps with PatchMaster's own display." This can replace the "Compare a few sweeps" bullet.
- Better fix, in the tool: compare each trace with its stored limits during conversion and warn. That would turn this weakness into a fourth reason to use it.
- Verified: yes on the command line. I did not run the browser page on this file.

**5. The main caveat on PatchMaster numbers is in the README but missing from the page.**
- Location: first reason, and the PatchMaster row of "What was checked".
- Quote: "in 28 of them every trace we could check matches the limits PatchMaster stored for it".
- Evidence:
  - The README says "above all, PatchMaster samples have been compared with the limits PatchMaster stored, and not yet with another program's reading."
  - The page's ABF row boasts "two other readers", and the PatchMaster row is silent about having none.
  - Matching a minimum and maximum tests scale. It would not notice samples in the wrong order, a wrong sampling rate or swapped channel names.
  - PatchMaster support is the page's first reason, so this is where a hostile reader looks.
- Fix, in the numbers cell: "28 of 30 files match the limits PatchMaster stored. Not yet compared with another reader."
- Verified: yes.

## Minor

**6. "26 from two laboratories" hides how lopsided the sample is.**
- Evidence: 22 of the 24 that converted are from one laboratory (`docs/demonstration-zenodo-patchmaster.md`).
- Fix: "26 from two laboratories (24 of them from one)". The 24 is the count run, including the two refused.
- Verified: yes.

**7. The biggest reason to choose another tool is missing from the two places that compare them.**
- Location: "When another tool is the better choice" and "Side by side".
- Quote: "Latest release: December 2026 | December 2026".
- Evidence: that row makes a project whose first commit was December 17, 2026 look level with NeuroConv. "No one outside the project has reviewed it" comes much later, and the first-commit date is only in the footer.
- Fix: add to the nwb-roundtrip cell "December 2026 (first release that month; no outside review yet)".
- Verified: yes.

**8. "A fix has been proposed" leaves out who proposed it.**
- Evidence: Neo pull request 1963, still open, is by h-mayorquin, who also wrote the NeuroConv issue the page links to for PatchMaster. Neo's own source also warns that "Some complex protocols may not reconstruct perfectly".
- Fix: "The fault is in Neo, the library NeuroConv reads ABF files with. Neo warns that complex protocols may come out wrong, and a NeuroConv developer has proposed a fix."
- Verified: yes.

**9. NeuroConv's use case is drawn too narrowly.**
- Quote: "Use NeuroConv if your recordings are ABF files, you work in Python, and you want sweeps grouped by repeat and condition, or combined with imaging or behavior."
- Evidence: this reads as if all the conditions must hold. NeuroConv's developers would say that ABF plus Python is enough when you don't need the original kept.
- Fix: "Use NeuroConv if your recordings are ABF files and you work in Python, above all if you want sweeps grouped by repeat and condition, or combined with imaging or behavior."
- Verified: judgment.

**10. "Anyone can get it back exactly" has a condition the page doesn't give.**
- Location: lead paragraph and second reason.
- Evidence: `docs/validation.md`, "Not yet done", says the rebuild works only while the sample datasets and `/general/original_file` are kept as written, for a file another NWB tool has repacked, recompressed or copied to another form.
- Fix, once, in the second reason after "a short script": "It works as long as no other program has rewritten the file's contents."
- Verified: against the document only; I did not repack a file.

**11. One of the 20 ramps is scored against a reference that is itself incomplete.**
- Location: stimulus table, "20 with ramps".
- Evidence: `user-list-durations.abf` has an active user list (`nULEnable` 1, one parameter varied). pyABF ignores it, and `kind()` in `tools/neuroconv_compare.py` labels the output "ramp" without noting the list. The verdict stands, because NeuroConv still draws the ramp flat.
- Fix: one sentence in `docs/neuroconv-comparison.md`; nothing on the page.
- Verified: yes.

## Checked and found right

- **"Every ramp came out as flat steps."** I recomputed all 20 ramp outputs from the NeuroConv files. Each differs from pyABF by at least 10 units at its worst point, over 3 to 93 percent of samples. All 6 train outputs differ too, by 2.5 to 1,000 units. None is a tolerance artifact.
- **The ramp figure supports its caption.** The recorded current slopes through both ramps, and a flat command would not give that.
- **The stimulus-file outputs are disclosed** as not shown. Leaving them out favors NeuroConv, which got none of the four right.
- **NeuroConv:** 0.11.0 was released December 17, 2026. Its developer does write of working on HEKA PatchMaster. The protocol stimulus is off unless asked for, and is for ABF 2 only.
- **NWB GUIDE:** the list of interfaces has none for ABF or PatchMaster. Version 1.1.0 is from March 2026.
- **x-to-nwb:** the source stops on leak traces and on averaged traces, and starts ramps at 0.0. It requires h5py below 3, and its maintainers removed Python 3.9 support. The last commits I saw are from December 2020.
- **DANDI's upload code** skips unrecognized files unless told to allow them.
- **`Evoked_APs.dat`** is disclosed prominently and honestly on the page.

## Could not check, or did not

- What Clampex really sent for any ramp, beyond the one recorded current in the figure.
- The 166 private recordings.
- x-to-nwb, NWB GUIDE and PatchView in use. Their entries were checked from source or documentation only, and PatchView not at all.
- The full comparison script (left to role 1) and the page in a browser (left to role 10).
- The phone renders and three of the four dark ones. I read the light ones and `chosen-asked.png`.

My scripts and two NWB files are in /private/tmp/claude-501/s/239924444695/scratchpad/mb3/work/04 . Nothing else was changed.
