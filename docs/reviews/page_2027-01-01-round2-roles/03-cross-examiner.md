GRANT 3 MISMATCH: missing nothing (Read, Grep, Glob held); also holds SubagentHandback, which only delivers this report. No editing tools held.

Role 03, consistency auditor. "text.txt" is the rendered visible text. Paths are under /private/tmp/claude-501/s/239924444695/scratchpad/mb2/artifact.

No blocking findings. The headline numbers reconcile with the companion documents. There are 2 major and 9 minor findings.

## Major

**1. Files over about 2 GB are called "Untested", but the page refuses them.**
- Location: site/index.html line 228 against line 517.
- Quoted: table, "Untested … Files over about 2 GB." Script, "Files over about 2 GB are not converted yet."
- Evidence: the script stops when the chosen files total more than 2e9 bytes, before any attempt. ADR ded9 says "The page refuses more than 2 GB". Just below the table the page says "Not sure? Choose the file, and the page tells you", so a reader with a 3 GB file is invited to try and is then refused. src/platform.ts reads the whole file with one `readFileSync`, so the command line probably fails there too; I did not run it.
- Fix: delete the sentence from the "Untested" row and add to the "Not yet" row: "Files over about 2 GB."
- Verified against source: yes for the page, no for the command line.

**2. The stimulus score table does not say what it counts, and the nearest number is a different count.**
- Location: index.html lines 170 and 189-193, "83 public ABF files" followed by "45 with only steps / 20 with ramps / 6 with pulse or other trains".
- Evidence: docs/neuroconv-comparison.md says "The counts are of command outputs, not of files". The 45 step outputs are in 33 + 3 listed files, the 20 ramps in 19. The rows add to 71, so a skeptical reader compares 71 with 83 and finds 12 missing.
- The table also omits rows without saying so:

| Omitted outputs | NeuroConv agrees | This tool |
|---|---|---|
| 4 from a stimulus file | 0 | left out |
| 2 switched on with no epoch | 2 | left out |
| 17 switched off | 16 | none drawn |

  The two with no epoch are the one place NeuroConv did better, and the page is silent on it.
- Fix: begin the note under the table with "Counted by command output; a file can have several, and outputs with no steps, ramps or trains are in the full comparison."
- Verified: yes, against the comparison document.

## Minor

**3. "Right means it matches pyABF" does not fit the row above it, and two of the five wrong ones are never explained.**
- Location: line 196. By that definition the three user-list outputs would be "right", since pyABF ignores the list too. They are scored against the recorded command. The other two wrong ones (`DM1_0000.abf`, `DM1_0001.abf`, outputs set to stay at their last level) are not mentioned.
- Fix: "Right means it matches pyABF, whose rules for steps this tool follows. Of NeuroConv's five wrong, two miss a setting that holds the last level. In three a Clampex user list set the levels; pyABF ignores it too, so we compared with the command the file recorded: +179 mV in one sweep, where NeuroConv drew −80 mV."
- Verified: yes.

**4. "or more than 100 pA" is in no companion document.**
- Location: line 274. docs/validation.md and docs/status.md give only "up to 64 mV"; docs/review.md gives no size. A search for "100 pA" finds only the page. The page calls validation.md "the full record".
- Fix: add the current figure to validation.md and status.md, or cut it from the page.
- Verified: absence, yes. I did not recompute the value.

**5. The validator claims on the page are wider than the "full record" it links to.**
- Location: line 275, "the files made from the 83 ABF and 30 PatchMaster recordings pass NWB's validator" and "the four files we tried".
- Evidence: docs/status.md supports both (all 83; Inspector on four files, 2027-01-01). validation.md section 5 says only "ABF 1 and ABF 2 files" and does not have the four-file run.
- Fix: update validation.md section 5 from status.md. The page needs no change for this.
- Verified: yes.

**6. One of "the four files we tried" is the simulated recording.**
- Location: line 275. It follows a sentence about 83 and 30 real recordings. status.md lists "the simulated recording, two public ABF files, HEKA's `Evoked_APs.dat`".
- Fix: "the four files we tried (one simulated) had nothing…"
- Verified: yes.

**7. Refused and untested PatchMaster cases are in every companion document but not on the page.**
- Location: lines 226-228. README, status.md, validation.md and review.md all say a PatchMaster file cut short is refused. All four also say interleaved traces were run on made-up bytes only, or not tried on real files. The page's "Yes" row says "PatchMaster files" without either.
- Fix: in "Not yet", add "PatchMaster files cut short." In "Untested", add "PatchMaster files with interleaved channels."
- Verified: yes.

**8. Separate PatchMaster files are offered as routine, but rest on one recording never run in the page.**
- Location: line 145, "If PatchMaster saved separate files … choose them all together." The README table says "1 file, not public" and, under "Run in the page", "not run". The companions describe these as left by a crash or an unfinished recording.
- Fix: keep the instruction as it is. Put the limit in the "Untested" row: "Separate PatchMaster files: one recording tried, by command line."
- Verified: yes.

**9. Much of "Side by side" has no record in the linked comparison.**
- Location: lines 206-215. neuroconv-comparison.md says only that x-to-nwb "writes the stimulus of both". It does not support "Steps and ramps", "Yes, version 2x90", the rows on grouping sweeps and on combining with imaging or behavior, NWB GUIDE's "March 2026", or the PatchView sentence. It also says NeuroConv's repeat and condition tables "were not run", while the page says "We ran nwb-roundtrip and NeuroConv" directly under that row.
- Fix: add one line per row, with its source, to neuroconv-comparison.md. On the page: "We ran NeuroConv for its samples and stimuli; its other entries, and those for NWB GUIDE and x-to-nwb, come from their documentation and source."
- Verified: absence from the document, yes. I did not check the claims on the web.

**10. File types change order between tables.**
- The lead and the side-by-side table put PatchMaster first. "Will it work", "What you get" and "What was checked" put ABF first.
- Fix: use PatchMaster, then ABF, throughout, as in the lead.
- Verified: yes.

**11. Companion documents disagree on the number of automated tests.**
- validation.md says "110 automated tests"; review.md says `npm test` ends with "109 passed". I count 110 test declarations in test/.
- Fix: change review.md to 110 after running the suite. The page gives no count.
- Verified: by counting declarations only.

## Checked and consistent

- **Round trips:** 83 of 83. 26 + 6 = 32, of which 30 came back and 2 were refused for a missing `.pul`. 166 of 166, versions of 2013 to 2021, run with 0.1.1.
- **PatchMaster limits:** 6,796 traces less 48 with none stored is 6,748. Of these 6,707 match and 41 do not (38 in `Evoked_APs.dat`, 3 in `Nov2317A.dat`).
- **Stimulus scores:** 40 + 5, 42 + 3, 20 and 6 all match the comparison document. So do the +179 and −80 mV values, and "every recording came through" (140 of 140 channels).
- **Figure and text:** ramp −70 to −80 mV and back; NeuroConv flat at −80, then −70. Curves, labels, alternative text and caption agree, and the series names match the legend. "Mean of 50 sweeps" fits how the script averages; I did not open the recording to confirm 50.
- **Versions and dates:** v0.7.2 in the top bar, footer, package.json and src/nwb.ts; extension 0.3.0; first commit December 17, 2026; NeuroConv 0.11.0.
- **PatchMaster Next:** 1.0 and 1.5 yes, 1.1 to 1.4 untested, 1.6 and later refused, the same everywhere.
- **Reading the numbers:** zero offset, leak subtraction and bridge balance (including the x-to-nwb difference) match status.md.
- **Questions asked:** time zone, pairing and date match src/batch.ts and the rendered form.
- **Command line:** every option shown exists in src/cli.ts, `--cell-id` is one recording at a time as stated, and Node 24 matches the README.
- **Links within the page:** #why, #works, #checked and #many all resolve.

## Could not check

- External facts: other tools' release dates, the NeuroConv issue, the Neo pull request, and what DANDI's upload program skips.
- Nothing was run; I hold no shell. Numbers were compared between documents, not recomputed.
- There is no project glossary in the artifact, so terms were checked only against the README and status.md.
- I looked at dark-0, light-1, light-2 and chosen-asked, not at the phone renders.
