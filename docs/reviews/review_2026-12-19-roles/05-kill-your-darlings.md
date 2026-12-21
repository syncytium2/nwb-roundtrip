GRANT 5 ok — Read, Grep, Glob

(I also hold SubagentHandback, the delivery channel. I have no editing tool.)

**Prose tool: NOT RUN.** `murderboard_prose.sh` needs a shell and my grant has none. Under the checklist that counts as a failure of the run, not a clean result. As a substitute I read `/Users/tonydefazio/Developer/murderboard/murderboard_prose.sh` and ran its word list and five form patterns through Grep, over README.md, docs/*.md and site/index.html. I have no exact word or sentence counts per block, only which blocks pass the tool's 120-word limit. To close the gap, run from the main thread:
`bash /Users/tonydefazio/Developer/murderboard/murderboard_prose.sh README.md docs/review.md docs/validation.md docs/export-dandi-files.md docs/demonstration.md docs/demonstration-public-patchmaster.md site/index.html`

Substitute output:

| line | construction | kind |
|---|---|---|
| none | delve, leverage, robust, seamless, crucial, landscape, tapestry | word, "No matches found" |
| none | not just/only X, but Y; it's not about A; worth noting; in today's; singular "data" | form, "No matches found" |
| none | em dash (separate search) | "No matches found" |

## Findings

No blocking findings. Paths are relative to the snapshot. "Verified" means I checked the text against a source in the snapshot.

### Major

**1. docs/review.md:33 sends the reviewer to the short instructions, which give a wrong file for some recordings.** Verified.
- Quote: "then rebuild it with your own code from `/general/notes` in the NWB file".
- Evidence: src/nwb.ts:275 writes into those notes, for channels that take turns, "as how_to_rebuild says (following this short form alone gives a wrong file then)".
- Effect: this is the test the project most wants from a person, and a multi-channel ABF would fail it.
- Fix: "rebuild it with your own code from the steps in `/general/original_file/how_to_rebuild` (`/general/notes` points there)".

**2. site/index.html:189 claims more than the record shows.** Verified.
- Quote: "The third ... rebuilt the file from the words alone."
- Evidence: docs/validation.md:98-99 says "It had glimpsed the top of the stored script before writing its own, so the words were not tested entirely alone."
- Fix: "and wrote its own rebuild from the written steps, having glimpsed the top of the stored script."

**3. README.md:71-72 and site/index.html:161 call untried formats lossless.** Verified.
- Quotes: "the conversion is lossless even for header fields this tool does not understand, and for file versions it has not seen"; the page says "and file versions it has not seen".
- Evidence: PatchMaster Next 1.6 and later is refused by name (README.md:239, src/heka.ts:144-151). It also breaks the owner's rule that "lossless" needs a round trip on a real file of that kind.
- Fix: "so header fields this tool does not understand come back too. A file whose layout it cannot read is refused."

**4. docs/validation.md:49-50 contradicts the table just above it.** Verified.
- Quote: "The public and simulated files are listed with their hashes in demonstration.md ... The labs' recordings are not public and are given here as counts only."
- Evidence: line 44 says the twelve PNA recordings are "Named, with hashes". The six public PatchMaster files are in demonstration-public-patchmaster.md, not demonstration.md.
- Fix: "The public ABF files and the simulated one are listed in demonstration.md, which anyone can remake; the six public PatchMaster files and the twelve PNA recordings are in the files linked above. The other lab recordings are not public and are counts only."

**5. README.md:239, 240, 246 and 250 are table cells of more than 120 words each.** Length verified; the rest is judgment.
- Evidence: a search for lines of 120 or more words returned exactly these four. Each packs results, method, exceptions and untried cases into one cell.
- Fix: keep one result and one limit per cell, and move the rest to docs/validation.md, which already holds much of it. See the passage table below.

### Minor

**6. docs/validation.md:26-27 does not say where counting starts.** Verified.
- Quote: "turn number k starts at `offset + k * block_skip`". The in-file recipe says "piece number k, counted from 0" (src/nwb.ts:81). Counting from 1 misplaces every block.
- Fix: add "counted from 0".

**7. docs/review.md:18-19 has an ambiguous requirement.** Verified.
- Quote: "and for the last `neo` and pyABF". The last row of the table is the web page. pyABF is also needed for the samples check (tools/abf_check.py:147), not only the export check.
- Fix: "pyABF for the samples and export checks, and `neo` for the export check".

**8. docs/review.md:50 has no antecedent.** Judgment.
- Quote: "166 of those files are a lab's". No files have been mentioned yet.
- Fix: "Of the 185 PatchMaster recordings converted, 166 are a lab's and are given only as a count." Role 4 or the main thread should confirm 185. I get it from validation.md: 166 + 12 + 6 + 1 crashed; the simulated file is extra.

**9. docs/review.md:53-54 drops a word.** Verified.
- Quote: "AI agents of the family that helped write the tool". validation.md:76 and the page both say "the same family".
- Fix: "were AI agents (Claude), the same family that helped write the tool".

**10. docs/review.md:13-14 is stiff.** Judgment.
- Quote: "This one is **not** lossless, and is never to be called so."
- Fix: "This one is **not** lossless." The rest is an instruction to the authors, not a claim to test.

**11. docs/review.md:45 is ambiguous.** Partly verified.
- Quote: "Refused, by name | PatchMaster Next 1.6 and later ...; anything that is not one of these". Only PatchMaster Next is refused by name; another `.dat` gets a generic signature error (src/heka.ts:156-159).
- Fix: label the row "Refused"; write "PatchMaster Next 1.6 and later, by name ...; any other format".

**12. README.md:246 contradicts README.md:258.** Verified.
- Quote: "A command is not paired with a response". Line 258 says it is paired when the person converting states it.
- Fix: cut the sentence from line 246; line 258 covers it.

**13. README.md:93 disagrees with README.md:184 on what the check needs.** Verified.
- Quotes: "rebuilds the original from an NWB file with h5py alone" against "needs `h5py` and `pynwb`". tools/restore_check.py imports h5py, numpy and pynwb.
- The "h5py alone" wording is also at demonstration.md:11 and demonstration-public-patchmaster.md:28.
- Fix: "rebuilds with h5py and numpy, then opens the file with pynwb".

**14. docs/demonstration.md:10 and demonstration-public-patchmaster.md:27 give a command the reader will not have.** Verified.
- Quote: "`nwb-roundtrip verify FILE...`". Every other document uses `node src/cli.ts verify`. package.json declares the `nwb-roundtrip` bin but is `private`, and no document says to link it.
- Fix: use `node src/cli.ts verify FILE... --report REPORT.md`. The text looks generated, so fix the generator.

**15. README.md:240 uses a bare label.** Verified.
- Quote: "([the decision](...), point 4)".
- Fix: name the point, for example "the part on recordings left as separate files".

**16. Date style.** Verified.
- "January 25, 2023" at README.md:27 and site/index.html:146 is not YYYY-MM-DD. Fix: "2023-01-25".
- "March 2020" (README.md:239, 251; validation.md:44; site:178) is month precision, so I would leave it.

**17. README.md:17-22 buries its payload.** Judgment.
- It opens with a bold heading about what is missing, then says the round trip works, then calls the waveform "a bonus".
- Fix: "**ABF command waveforms are made for step protocols only.** For a ramp, a pulse train or any other epoch, the NWB file holds Clampex's epoch table and no waveform, and `scan` and `convert` say why. The round trip is unaffected." The pairing sentence repeats lines 165-174; cut it.

**18. README.md:32-34 and 45-49 make the same argument twice; so do site/index.html:147 and 152.** Judgment.
- Both passages say valid NWB can lose scale, sweep times and amplifier settings.
- Fix: merge "Why" into the NIH section. Keep the concrete list (contradictory scale factors, start times of 0 or NaN, joined sweeps) and the line "nothing the acquisition program wrote may be lost".

## Passage test

"Over 120" is from the Grep pattern. Blocks without it are judged by reading.

| Block | Payload sentence | Where it sits | What the rest buys |
|---|---|---|---|
| README:239, bundles (over 120) | "166 of 166 rebuilt byte for byte" | middle | Evidence, plus three other file sets already in validation.md. Cut to counts and links |
| README:240, crash files (over 120) | "One real recording is the whole of the evidence" | second-last sentence | Mechanism a user needs once. Promote the payload |
| README:246, ABF command (over 120) | "made ... only for step protocols" | middle | Useful check results, plus the stale pairing sentence |
| README:250, amplifier state (over 120) | "Decoded from the `.amp` tree or the series record" | first | A field list. Make it a separate table or document |
| validation:149-154, amplifier bullet (within a list over 120) | "That confirms the reading on one rig" | last sentence | Evidence a skeptic would want. Keep it, but lead with the payload |
| validation:80-90, what the first two agents found unclear | "All are answered in version 0.6.0" | last sentence | Five faults already fixed. Lead with the payload and shorten |
| validation:92-104, third agent (list over 120) | It rebuilt from the words, with the script glimpsed | middle | Honest caveats. Keep |
| review:30-38 and 50-61 (over 120) | one per row or bullet | first | Each row earns its place. No cut |

## Checked and found right

- **Spelling:** a search for common British endings and words found none in the artifact's prose.
- **"Data":** no singular verb found, by pattern and by reading every line Grep displayed. README.md:239 and site:146 were omitted from that output; I read them in the full files.
- **Bare labels:** only "point 4" (README.md:240). "The four steps above" in validation.md refers to a list on the same page and reads clearly.
- **`export`:** never called lossless in any document reviewed.
- **Arithmetic:** the README's export table sums to 520 sweeps and 113 ABF files over ten dandisets, as validation.md:139-140 says.
- **docs/review.md overall:** direct, short sentences, limits stated plainly, no throat-clearing or recap.
- **docs/export-dandi-files.md:** no findings.

## Could not check

- Exact word and sentence counts, and the prose tool's own output (no shell).
- Any command's real output, including "88 passed" and "84 of 84".
- The page as rendered. I read its HTML and script strings only.
- The wording of the linked decision records.
