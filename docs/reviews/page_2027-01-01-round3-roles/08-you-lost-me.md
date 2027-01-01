GRANT 8 ok — Read, Grep, Glob
(I also hold SubagentHandback, which is only for this hand-off. I have no editing tools.)

No blocking findings. I followed the page cold, and its main argument landed. Below are 4 major and 9 minor findings.

Paths: the page is /private/tmp/claude-501/s/239924444695/scratchpad/mb3/artifact/site/index.html. The renders are in /private/tmp/claude-501/s/239924444695/scratchpad/mb3/render.

## Major

**An ABF reader with several channels is told their files are untested**
- Location: "Will it work on my recordings?", Untested row.
- Quoted: "files from old (PowerPC) Macs, and files with interleaved channels: we have found none to try."
- Issue: no format is named for the second and third items. ABF stores multichannel recordings interleaved, and many Clampex users know it. They will conclude that an ordinary two-channel file is untested. That is false, since 83 public ABF files were run, 149 channels in all. This is the "won't work when it will" harm the owner ruled out.
- Evidence: README.md lines 122-123 and docs/validation.md line 239 limit both gaps to PatchMaster files.
- Fix: "PatchMaster only: Next 1.1 to 1.4, files from old (PowerPC) Macs, and traces saved interleaved. We have found none to try."
- Verifiable: yes.

**"This tool draws steps" reads as true of PatchMaster too**
- Location: "3. It leaves a stimulus out rather than draw it wrong", second paragraph.
- Quoted: "This tool draws steps. It leaves ramps and trains out until they can be checked against Clampex itself".
- Issue: the first reason offered is PatchMaster support, so a PatchMaster reader takes this as a promise for their step protocols. In fact no PatchMaster stimulus is drawn. They find that out only from a "Not yet" in the side-by-side table, and again in "What you get". It feels like something held back.
- Fix: "From ABF files, this tool draws steps. It leaves ramps and trains out until they can be checked against Clampex itself, and writes the protocol's settings instead. From PatchMaster files it draws no stimulus yet; your recorded sweeps are all there."
- Verifiable: yes, against the page's own tables.

**The green check will be taken to mean "converted correctly"**
- Location: third demonstration card, and the same card after a person's own file is converted.
- Quoted: "✓ Identical to the original", and "Done: … is converted, and the original comes back out of it exactly."
- Issue: a hurried reader stops here and shares the file. The check means only that the bytes came back. The page says so much later: "Getting the original back doesn't prove that the numbers are right". `Evoked_APs.dat` is counted among the 30 whose original came back exactly, yet its current is about 33 times too small. Nothing on the results card says this. I found no check of a visitor's own file against PatchMaster's stored limits (a search of src/ for the field found nothing).
- Fix: for a person's own file only, add one line to the Done message: "Before you share it, compare a few sweeps with what PatchMaster or Clampex shows."
- Verifiable: yes for the message text. The absence of a check rests on my search only.

**A "replace the capitals" instruction that leaves someone else's animal in the file**
- Location: "For DANDI, or for many files: the command line".
- Quoted: "with your own file names and details where the capitals are", above `--time-zone America/New_York … --species "Mus musculus" --sex F --age P60D`.
- Issue: followed literally, a reader with a rat in Chicago changes RECORDING, MOUSE1 and CELL1. They keep the New York time zone and "Mus musculus", because neither is in capitals. The result is false metadata in a public archive, entered by someone who followed the instructions. New York is also a setting nobody asked the reader about.
- Fix: "Replace the file names, time zone and animal details with your own."
- Verifiable: yes.

## Minor

**The last step to DANDI is missing**
- Location: same section.
- Issue: the heading says "For DANDI", but the section ends with an NWB file on disk. The reader came to share and can't tell whether the command uploads it.
- Fix: after the code, add "Then upload the NWB file with DANDI's own tool", linked to DANDI's instructions.

**A command broken across lines under "Type these"**
- Location: the convert command.
- Issue: at 1440 px it wraps in the middle of a flag, as "--subject-" then "id MOUSE1". Someone typing it will put in a space or a line break.
- Fix: "Copy these into Terminal…", or stop the line from breaking at hyphens.

**"PatchMaster versions 2x73 to 2x91 were tested" leaves 2x92 and older users guessing**
- Location: Yes row.
- Issue: these users find themselves in none of the three rows. docs/status.md line 124 records a v2x92 recording, left as separate files, that came back whole.
- Fix: append "Have another 2x version? Try it: the page tells you."

**"The limits" is undefined on first use**
- Location: reason 1, "every trace we could check matches the limits PatchMaster stored for it".
- Issue: to this reader "limits" suggests amplifier range or clipping. The meaning comes only under "What was checked".
- Fix: "matches the smallest and largest values PatchMaster stored for it". Use the same words in the checked table.

**The notes under the stimulus table are the hardest text on the page**
- Location: the two gray paragraphs beside the figure.
- Issue, wording: "Stimuli" becomes "outputs" without saying they are the same thing. "Stimulus file" is not explained.
- Issue, balance: NeuroConv's score on the unshown 19 is given ("right on 18"), but this tool's result on them is not. A skeptic will notice. docs/neuroconv-comparison.md says it drew none of the others.
- Fix for the first note: "Counts are of stimuli, not files. Not shown: 19 outputs with nothing to draw (NeuroConv right on 18; this tool draws nothing) and 4 whose stimulus is in a separate file."
- The user-list detail could move to the linked comparison.

**"The whole 50 ms" can't be found on the figure**
- Location: figure caption.
- Issue: the time axis is labeled only 0 and 120, and there are two ramps, so the reader can't tell which 50 ms is meant.
- Fix: "The current slopes throughout both 50 ms ramps, so the voltage was ramping".

**A smaller file that contains the larger one**
- Location: demonstration cards, 629,494 bytes against 606,325 bytes.
- Issue: a skeptic asks how the whole original fits inside a smaller file that also holds the NWB data. Nothing visible answers that.
- Fix: a few words by the NWB size, such as "compressed", if the builder confirms compression is the reason. I did not check.

**Evoked_APs is alarming, with no next step for the reader**
- Location: "The two PatchMaster files that don't match".
- Quoted: "Its voltage differs by up to 64 mV, and we don't know why."
- Issue: this is honest and should stay. But the reader's next thought is "is mine one of these?", and the answer sits unconnected in the next section.
- Fix: end the bullet with "Comparing a few sweeps with PatchMaster's display would show an error like this."

**"Latest release: December 2026" reads as established and maintained**
- Location: side-by-side table.
- Issue: it puts a tool two weeks old level with NeuroConv. The first commit date is only in the footer.
- Fix: "December 2026 (first: December 2026)".

## Verdict by section

| Section | Terms first used here and not explained | Can a cold reader follow it? |
|---|---|---|
| Opening and button | none (NWB and DANDI are linked and placed) | yes |
| Demonstration cards | none that matter | yes, but the check mark over-promises |
| Reason 1, PatchMaster | "limits" | yes |
| Reason 2, original kept | none | yes |
| Reason 3, text | none | yes, but misleads PatchMaster users |
| Figure | "the whole 50 ms" | yes |
| Stimulus table and notes | "outputs", "stimulus file" | table yes, notes barely |
| Better choice, side by side | none that matter | yes |
| Will it work, what you get, what it asks | "interleaved", with no format named | yes, but misleads ABF users |
| What was checked | none | yes |
| Before you share | none | yes |
| Command line | none | followable, with the false-metadata trap |

No section reaches three undefined terms.

## What a cold reader sees in each panel
- **Three cards:** the same overlaid family of current-clamp sweeps three times, ending in a green check. It reads as what it is.
- **Current recorded:** a current that jumps, slopes down, jumps, then slopes up.
- **Command voltage:** a V-shaped blue ramp, with a dashed orange square step that plainly misses it. This is the page's strongest evidence.
- I found no false-friend chart and no phantom structure.

## Checked and found right
- The "why use this instead" challenge is answered directly, with three reasons. "When another tool is the better choice" earned my trust.
- "Every current and voltage recording came through correctly in both", in bold, and "Your recorded sweeps convert whatever protocol you ran" stop a ramp user from thinking their recording fails.
- The time-zone question after loading a file is clear. The advice to leave stimuli unpaired tells an unsure reader what to do.
- The need for the command line for DANDI is admitted at the top.
- "No one outside the project has reviewed it" and the credit to Claude claim no standing the work lacks.
- Sentence case, American spelling and plural "data" hold in the text I read.

## Could not check
- I can't run a browser, so I read the ABF pairing question and the refusal messages in the page's script only. Their wording was clear.
- I did not open any outside link.
- I did not view light-0, light-2, light-3, phone-4 or stacked.png. I did see the dark versions of the same sections.
