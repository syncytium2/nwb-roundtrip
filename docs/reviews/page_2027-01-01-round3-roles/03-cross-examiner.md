GRANT 3 ok — Read, Grep, Glob

(SubagentHandback is also present, for delivery only. No editing tool.)

Seven findings: one major, six minor, none blocking. "Verified" means I checked it against a file in the artifact.

## Findings

**1. MAJOR. "Will it work on my recordings?", the "Yes" row** (site/index.html line 231)
- Quoted: "PatchMaster files: versions 2x73 (2013) to 2x91 (2021) were tested, and PatchMaster Next 1.0 and 1.5."
- Issue: this range covers only the 166 non-public files. The page's own public files include older versions, all of which came back identical:
  - docs/demonstration-public-patchmaster.md: `DemoV9Bundle.dat`, "v1.20, 07-Jul-2004".
  - docs/demonstration-zenodo-patchmaster.md: "v2x65, 19-Dec-2011 (12); v2x67, 09-May-2012 (4)". That covers 16 of the 26 Zenodo files.
  - docs/review.md, "What is read": "versions 1.20 to 2x91".
- Why it matters: a reader with 2005 to 2012 recordings concludes they are untested. The owner forbids exactly that mistake.
- Fix: "PatchMaster files: versions from 1.20 (2004) to 2x91 (2021) were tested, and PatchMaster Next 1.0 and 1.5."
- Leave the "2013 to 2021 versions" in the 166-file row of "What was checked". It is right there.
- Verified: yes.

**2. MINOR. Ramp figure caption against the figure** (line 185)
- Quoted: "The current slopes for the whole 50 ms, so the voltage was ramping".
- Issue: the figure shows two 50 ms ramps, down from about 2 to 52 ms and up from about 52 to 102 ms, on an axis labeled only 0 and 120. The current slopes for about 100 ms, and nothing in the picture is marked 50. The figure's hidden title says "down, then up".
- Fix: "The current slopes all through both 50 ms ramps, so the voltage was ramping; after a step it would settle and stay flat."
- Verified: yes, from the SVG coordinates and light-1.png.

**3. MINOR. `Evoked_APs.dat`: the page gives a cause its companions say is unknown** (line 271)
- Quoted: "Its current comes out about 33 times smaller than the file's own protocol and stored limits say, because the scale factor in the file doesn't agree with them. Its voltage differs by up to 64 mV, and we don't know why."
- Issue: docs/status.md and docs/validation.md say of the current "Why, we do not know", and docs/review.md says "we do not know why" of both files. The page limits "don't know why" to the voltage.
- Fix (shorter): "Its current comes out about 33 times smaller than the file's own protocol and stored limits say, and its voltage differs by up to 64 mV. The scale stored in the file disagrees with the rest of it, and we don't know why."
- Verified: yes.

**4. MINOR. How often an ABF file raises the pairing question** (line 253)
- Quoted: "For some ABF files: which stimulus went with which channel."
- Issue: README says "a stimulus and a response to pair (most ABF files)". The page's own command block tells every `.abf` user to add `--unpaired`.
- Fix: "For most ABF files: which stimulus went with which channel."
- Verified: the contradiction, yes. The true share of files I did not count.

**5. MINOR. "What you get", the ABF steps row: exceptions are incomplete** (line 245)
- Quoted: "Yes, unless the protocol used a user list or alternating outputs".
- Issue: docs/status.md also requires "whole sweeps of one length". src/abfStimulus.ts (lines 49 to 65) also refuses a command that came from a stimulus file. The page counts 4 stimulus-file outputs above, but no row here says what happens to them.
- Fix: "Yes, unless the protocol used a user list, alternating outputs, a stimulus file or sweeps of different lengths".
- Verified: yes.

**6. MINOR. One population, two names: "stimuli" and "outputs"** (line 196)
- Quoted: "These are counts of stimuli, not files; a file can have several. Not shown: 19 outputs with nothing to draw (NeuroConv right on 18) and 4 that came from a stimulus file."
- Issue: the table and the first sentence count "stimuli", and the next sentence counts "outputs", a word not explained there. Both are the command outputs of docs/neuroconv-comparison.md. An output with nothing to draw is not a stimulus, so the reader cannot tell whether the basis changed.
- Fix: "We counted each command output (Cmd 0, Cmd 1), not each file. Not shown: 19 that were off or empty (NeuroConv right on 18) and 4 that used a stimulus file."
- Verified: yes.

**7. MINOR. "In your browser", followed by a count that was not run in the browser** (lines 161 to 162)
- Quoted: "1. It reads PatchMaster files, in your browser … Here, 30 public PatchMaster files converted".
- Issue: under that heading, "Here" reads as "in this page". README ("Run in the page") and docs/validation.md section 7 say 6 public PatchMaster files were run in the page. The records for all 30 are `verify` runs on the command line.
- Fix: replace "Here, 30 public PatchMaster files converted" with "With this tool, 30 public PatchMaster files converted". That removes the false reading without a hedge.
- Verified: yes.

## Claim with no companion support
- Line 232: "If Next converted an older recording, try the backup copy it made." I searched the artifact's .md, .ts, .py and .html files for "backup", and it appears only on the page. It needs a source in docs/status.md, or confirmation from the role checking outside sources. I did not check HEKA's documents.

## Optional
- The "Will it work" table does not mention that a PatchMaster file cut short, or a `.dat` whose `.pul` is missing, is refused (docs/status.md, docs/review.md). The loader hint and the page's refusal message partly cover this, so I would not lengthen the page for it.

## Checked and found consistent
- **Stimulus table against docs/neuroconv-comparison.md:**
  - Steps: 42 + 3 = 45, of which NeuroConv has 40 right and 5 wrong (2 held-level, 3 user-list). This tool has 42 right and 3 left out.
  - Ramps 20, trains 6, nothing to draw 17 + 2 = 19 (NeuroConv right on 16 + 2 = 18), stimulus files 4.
  - The +179 mV and −80 mV example.
- **PatchMaster counts:**
  - 26 + 6 = 32, and 24 + 6 = 30 came back, with 2 refused.
  - 28 of 30 files match the stored limits; the two exceptions are 38 traces and 3 traces.
  - Section 1's "30 … 28" agrees with the "What was checked" table.
- **Other counts:** ABF 83 of 83; the 166 files with version 0.1.1; the validator run on 83 + 30 files; the four Inspector files (two ABF, one PatchMaster, one simulated).
- **Side-by-side table** against the prose, the "better choice" card and the comparison document: versions, release months, x-to-nwb's limits, NWB GUIDE's lack of ABF and PatchMaster, and "ABF 1 only" for a recorded command. Columns keep the same order on desktop and phone.
- **Versions:** 0.7.2 in the top bar, footer, package.json and src/nwb.ts. Extension 0.3.0 in the footer, README and spec. Node 24, the BSD 3-Clause license and the first-commit date also agree.
- **PatchMaster cautions** (zero offset, leak subtraction, bridge balance) against docs/status.md and docs/validation.md.
- **Limits:** the 2 GB limit, Next 1.1 to 1.4, Next 1.6 and later, and interleaved files agree across the page, README, status and validation. The one-recording-at-a-time rule for cell IDs agrees with src/cli.ts.
- **Navigation and figure:** every in-page link target exists. The figure's axis values, line labels and hidden title agree with the text, apart from the 50 ms wording.

## Could not check
- I found no project glossary in the artifact, so I checked terms only against the page and its companion documents.
- I had no shell, so I ran none of the tools. Numbers were compared between documents, not recomputed.
- I did not open outside sources: the other tools' sites, HEKA's documents, DANDI's rules.
