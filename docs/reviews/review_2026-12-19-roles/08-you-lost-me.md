GRANT 8 ok — Read, Grep, Glob

(I also hold SubagentHandback, which only delivers this report. I have no editing tool.)

Role 8, naive-reader accessibility. I read docs/review.md cold and in order, then the documents it links, then site/index.html as source. I ran nothing. Where a finding rests on code, I read that code in the snapshot.

**No row is blocking for docs/review.md.** A patch-clamp reader can follow it. The main problems are sentences that read easily and leave a false impression.

## Findings

Format: severity · location · quote · issue and evidence · fix · verified against a source?

### Major

**1. The page says a rebuild was "from the words alone"; the record says it was not.**
- Location: site/index.html:189.
- Quote: "found them at the second thing it opened and rebuilt the file from the words alone."
- Evidence: docs/validation.md:97-99 says the agent "had glimpsed the top of the stored script before writing its own, so the words were not tested entirely alone." Lines 101-104 add that it found a fault in the short form, and that the corrected wording has not been tested again.
- Fix: "...and wrote its own rebuild from the written steps, after glimpsing the top of the stored script."
- Verified: yes.

**2. "Confirmed on one rig" reads as a measurement or an outside confirmation. It is the author's memory.**
- Location: docs/review.md:55-56. README.md:251 has the same problem in milder form ("the bridge setting their experimenter says he used").
- Quote: "The bridge balance is an assumption confirmed on one rig."
- Evidence: the linked decision's last amendment says Tony DeFazio, asked whether 95 percent matched, said "yes", and "This is his memory of the setting, not a note written at the time." docs/validation.md:152-153 says "from memory, not a written note" but does not say the experimenter is the tool's author. This sits in the section on weaknesses, where the reader expects the full weakness.
- Fix: "The bridge balance is an assumption. Its only support is Tony DeFazio's memory of the setting he used on one rig in 2020."
- Verified: yes.

**3. "A lab's" and "one lab's" read as an unrelated lab.**
- Location: docs/review.md:50; docs/validation.md:43 and :50; site/index.html:180.
- Quotes: "166 of those files are a lab's"; "One lab's PatchMaster recordings"; then "a second lab".
- Issue: a stranger will count these as independent users' files. The documents never say whose lab it is or how it relates to the author. README.md:239 says "found on one lab computer ... the lab's", and README.md:265 names "the DeFazio lab", which suggests it is the author's own, but nothing states it.
- Fix: the owner should state the relationship, for example "from the lab where the author works", if that is true. Say the same for the "second lab".
- Verified: the ambiguity, yes. Whose lab it is, no.

**4. "Provably, the recorded factual material" claims more than a hash can show.**
- Location: README.md:38-39; site/index.html:148.
- Quote: "What you share is then, provably, the recorded factual material and not a reading of it."
- Issue: a data-sharing officer or reviewer will read this as proof of authenticity. The SHA-256 is written by the converter into the same NWB file. It shows that the rebuild equals the file that was converted. It does not show that this file is what the rig wrote, or that it was unedited beforehand. "Rebuild the file the rig wrote" has the same problem.
- Fix: "What you share then includes the file you converted, byte for byte, and anyone can check the rebuild against its recorded SHA-256. This does not show that the file was unaltered before conversion."
- Verified: yes, from README.md:9-10 and src/nwb.ts:258-266.

**5. The test of "the rebuild without our program" points to text that warns against being used alone.**
- Location: docs/review.md:33.
- Quote: "rebuild it with your own code from `/general/notes` in the NWB file."
- Evidence: src/nwb.ts:275 writes into those notes, for channels that take turns, "following this short form alone gives a wrong file then", and refers to `how_to_rebuild`. Any multi-channel ABF is such a file. A reviewer who does as told can get a wrong SHA-256 and report a failure.
- Fix: "...from the steps in `/general/original_file/how_to_rebuild` (`/general/notes` has a short form). A Python script follows the steps there; stop before it if you want to test the words."
- Verified: yes.

**6. The same row gives the reviewer's own recording a New York time zone.**
- Location: docs/review.md:33. It is a setting nobody asked for.
- Quote: "`convert YOURS --time-zone America/New_York --unpaired`"
- Issue: pasted as written, it records a wrong absolute start time for any rig elsewhere, with a note saying the person converting gave that place. The tool's own principle is "The time zone is yours to give" (README.md:142). Nothing in the row says to change it. The command also lacks `node src/cli.ts`, which the other rows include.
- Fix: "`node src/cli.ts convert YOURS --time-zone YOUR/ZONE --unpaired` (for example `Europe/Berlin`; the place where the rig was)." Add that `--unpaired` means "I am not saying which stimulus drove which response".
- Verified: yes.

**7. The export row reads as if one command works on every file.**
- Location: docs/review.md:37.
- Quote: "`node src/cli.ts export FROM_DANDI.nwb --out-dir OUT`" with "every ABF agrees".
- Evidence: in README.md:219-231, five of the eleven files stop and ask a question, 001789 needs `--link-by-name`, and 002134 is refused. docs/export-dandi-files.md:29-39 gives the needed flags. A cold reviewer will take the stop for a failure.
- Fix: add "Some files stop and ask a question; the answers we used are in the linked page. 002134 is refused, as it should be."
- Verified: from the documents, yes; not run.

### Minor

**8. "The outsider test" was not done by an outsider.** docs/validation.md:59, heading "The outsider test: rebuild from the file alone"; site/index.html:188, "By readers who had only the file". The text below each corrects it, but a skimmer takes the heading. Fix: "Rebuild from the file alone, by AI agents". Verified: yes.

**9. "PNA" is never defined.** docs/validation.md:44, :109, :151, and the title of docs/demonstration-pna-2020.md. To an electrophysiologist it may suggest peptide nucleic acid or a lectin. Fix: spell it out once, or use "GnRH-neuron recordings", as the page does at line 178. Verified: yes, no expansion found in the files I read.

**10. "What you can run is one simulated file and six public ones" understates the effort.** docs/review.md:51-52. The six are not in the repository: three come from inside a HEKA Mac installer, and the linked page gives no direct download links (docs/demonstration-public-patchmaster.md:8-13). Fix: "six public ones you download yourself, three of them from inside HEKA's installer for the Mac", and make the locations links. Verified: yes.

**11. Python setup is listed but not given.** docs/review.md:18-19. The Node commands can be pasted; the Python ones assume an environment. "For the last" is also ambiguous, because pyABF is needed for the samples row as well as the export row. Fix: add a `pip install h5py numpy pynwb neo` line and say which rows need pyABF. Verified: yes.

**12. Terms a cold reader meets undefined in docs/review.md.**
- "bundles" (line 44): README.md:239 defines it as one `.dat` holding data and trees.
- "v2x91" (line 44): say it is PatchMaster's own version text.
- "big-endian or interleaved" (line 46): say "byte order" and "traces whose samples are mixed together".
- "HEKA" (line 45): say it is PatchMaster's maker.
- Fix: one short gloss each. Verified: yes.

**13. The page's file strip looks like a progress bar.** site/index.html:289-303. It is a 14-pixel horizontal bar, blue on gray, about 97 percent blue for the demonstration file, and it appears while a conversion runs. With the caption covered, it reads as "97% done". It is really a map of byte positions from the first byte to the last. Fix: mark the ends "first byte" and "last byte", and label the gray stretches "headers and the rest". Verified: from the drawing code only; I did not see it rendered.

**14. The page's table mixes evidence the reader can check with evidence they cannot.** site/index.html:174-185. The row of twelve named recordings is not marked "not public", though the rows for 166 and 2 are. "Named with hashes" suggests they can be obtained. Fix: add "(not public)" to that row and to the crashed recording. Verified: yes for the twelve, docs/demonstration-pna-2020.md:5-6.

**15. A bare label.** README.md:240, "(the decision), point 4". House rule: name it. Fix: name the subject, "the point on recordings left as separate files". Verified: yes.

**16. The README's status table is too dense for a cold reader.** README.md:237-260. Several cells run past 100 words, with limits buried mid-cell (bundle, separate files, amplifier state). Fix: give each row a one-line state and a "not tried" column, and move the detail to docs/validation.md. Judgment call.

## Verdict by section

| Section | Terms first used and not defined there | Can a cold reader follow it? |
|---|---|---|
| review.md, What is claimed | NWB | yes |
| review.md, Test it | `--unpaired`, Neo | yes, but two rows mislead (findings 5-7) |
| review.md, What is read | bundle, v2x91, HEKA | **three terms: blocking by my checklist's count**; I rate it minor because a PatchMaster user knows two of them |
| review.md, Where it is weakest | bridge balance (a field term), Clampfit | yes, but misled (findings 2, 3) |
| review.md, What would help; How it was written | none | yes |
| README, opening to "Why" | epoch table, Clampex | yes |
| README, How it stays lossless; extension | trees, telegraphs, residual (explained) | yes, for a specialist |
| README, Use; export | none that stop the reader | yes |
| README, What is and is not done | synch array, user list, C-slow, `sRsValue`, Dandiset | **blocking row** for a reader outside PatchMaster and ABF internals (finding 16) |
| validation.md | PNA, trees | yes |
| export-dandi-files.md | the keys in `--stored-unit "response volts x1e-12=V"` | yes; add one line saying the program prints the key |
| demonstration.md, demonstration-public-patchmaster.md | `patchmaster-bundle` | yes |
| site, the three panels | residual, "As it is" (the label for what is left out) | yes from source; relabel "As it is" to "Left out of the NWB fields" |
| site, the rest | none | yes, but misled (findings 1, 4) |

## Checked and found right

- docs/review.md says plainly that no outside person has rebuilt an original and that the readers were AI agents.
- It says the export is not lossless.
- Its expected output matches the source for `verify` (src/cli.ts:387, :399), `abf_check.py` (line 163) and `restore_check.py` ("all comparisons hold", line 148).
- AI authorship is disclosed on the page and in docs/review.md.
- The page's three trace plots have a unit, a range and a duration, and read as ordinary voltage or current traces.
- I noticed no scattered capitals or lists hidden in titles.

## Could not check

- The rendered page: I have no browser, so the panel comments come from source.
- Whether the commands run as written, or whether the external links open.
- Who owns the 166 recordings and what "a second lab" is.
