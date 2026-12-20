GRANT 3 ok — Read, Grep, Glob

(The harness also gave me SubagentHandback, used only to deliver this report. I hold no editing tool and no shell, so nothing was executed. All evidence is from reading the snapshot at commit 3060bf8. Paths below are relative to /Users/tonydefazio/Developer/nwb-roundtrip-worktrees/murderboard-snapshot.)

No finding is blocking. There are 5 major and 11 minor.

## Major

**1. The page overstates the third outsider test; the validation record says otherwise.**
- Location: `site/index.html:189`. "...was given one NWB file and nothing else ... The third ... rebuilt the file from the words alone."
- Evidence: `docs/validation.md:98-99`: "It had glimpsed the top of the stored script before writing its own, so the words were not tested entirely alone."
- The page also leaves out the fault this reader found: the short steps omitted channels taking turns, and "The corrected wording has not been through a further test" (`validation.md:101-104`).
- Fix: "...rebuilt it with its own code, written from the words, after glimpsing the top of the stored script."
- Verified against source: yes.

**2. "Lossless even for file versions it has not seen" contradicts the refusal rule.**
- Location: `README.md:71-72`, "the conversion is lossless even for header fields this tool does not understand, and for file versions it has not seen". `site/index.html:161` says the same.
- Evidence:
  - `docs/review.md:45` refuses PatchMaster Next 1.6 and later and "anything that is not one of these".
  - `docs/adr/2026-12-18-8f88-...md` refuses an unseen layout because what the program would do with it "is not known".
  - `src/heka.ts:144-151` implements the refusal.
  - The owner's rule allows "lossless" only for kinds of file shown on a real file.
- Fix: drop the clause about file versions. For example: "...even for header fields this tool does not understand. A layout it does not know is refused."
- Verified: yes.

**3. The size of the lab's PatchMaster set differs between documents.**
- Location: `README.md:239`, "every bundled PatchMaster recording found on one lab computer: 166 of 166 rebuilt". 166 is also in `validation.md:43`, `review.md:50` and `site/index.html:180`.
- Evidence: `docs/adr/2026-12-17-2b7b-...md:21-25` describes "every PatchMaster bundle on one lab computer (2026-12-17)", same versions (v2x73 of 2013 to v2x91 of 2021), as "Bundles read (duplicates removed) ... 167".
- A reviewer sent to both will ask what happened to the other file. No document says, and "every" depends on the answer.
- Fix: the owner states why the counts differ (a failure, a late duplicate, a different scan), in the README and as an amendment to the record.
- Verified: the contradiction yes, its cause no.

**4. The README's single-file ABF example stops instead of converting most ABF files.**
- Location: `README.md:130`, `convert RECORDING.abf --time-zone America/New_York`.
- Evidence:
  - `src/batch.ts:187-195` raises the "unpaired" flag for any file with something to pair.
  - `src/cli.ts:252-258` then prints "nothing was converted" and exits with code 2.
  - `docs/adr/2026-12-18-5069-...md`, decision 5: "No file is converted with the question left open."
  - `README.md:166`, `README.md:132` and `review.md:33` all have it right.
- Fix: add `--unpaired` to the example, or a pairing.
- Verified by reading the code, not by running it.

**5. The page does not say in its first screen what a decision record requires there.**
- Location: `site/index.html:138`, "Some of what the tool adds for readers is incomplete, and this page says which parts."
- Evidence: `docs/adr/2026-12-18-595f-...md`. The owner said "State this clearly on the site. Abf works round trip but nwb lacks the bonus waveform", and the last consequence reads "A public page must say the same in its first screen." The page first says it at line 206, in the limits list.
- Fix: put it in the flagged card: "ABF files round-trip; the NWB file has a command waveform for step protocols only."
- Verified: yes for the text; I did not view the rendered page.

## Minor

**6. Number of files with an impossible unit: two or three.** `docs/adr/2026-12-19-6ba4-...md:18` says "Two state a unit their numbers cannot be in" (000008 and 001281). `README.md:221,227,228` and `docs/export-dandi-files.md:34,38,39` show three, adding 001545. Fix: amend the record.

**7. Agreement with pyABF's commands is stated without its exceptions.** `validation.md:121` ("agree with pyABF's") and `README.md:246` (1,341 series agree) omit two:
- For ABF 1 only the epochs are compared, because the holding levels differ (`docs/adr/2026-12-17-9a90-...md`, `tools/abf_check.py:11-12`).
- An output whose number is not also a channel's position is skipped (`abf_check.py:95-96`).

Fix: add one sentence with both.

**8. The README says both that commands are not paired and that they can be.** `README.md:246` ends "A command is not paired with a response". `README.md:258` and `165-174` describe pairing on the user's word. Fix: "not paired unless you say which goes with which."

**9. The README's list of flags is one short.** `README.md:149-151` introduces "Whatever a file needs from you is a flag" and names four. `src/batch.ts:21` has five; "unpaired" is missing and appears only at line 166. Fix: add it.

**10. The review guide's third claim is wider than its own caveat.** `review.md:19`: "its samples in SI units are right". `review.md:57`: "The PatchMaster samples have not been compared with another reader here". Fix: "...are right (checked against pyABF for ABF; not yet checked for PatchMaster)."

**11. The review guide's count of evidence that cannot be checked is incomplete.** `review.md:50-52` names 166 and 12 private PatchMaster files. It omits the crashed recording, also private and the only evidence for that kind (`README.md:240`, `validation.md:46`). The two private ABF files are unmentioned too. Fix: add "and the one crashed recording".

**12. The validation page says the labs' recordings are "counts only" just below a row that names twelve.** `validation.md:50` against `validation.md:44`. Fix: "The other labs' recordings..." or "except the twelve named above".

**13. The "not done" lists differ between documents.**
- `validation.md:164-175` omits three items the README or page gives: a real recording in a browser, PatchMaster stimulus as NWB series, and opening an export in Clampfit (stated only at line 141).
- `site/index.html:210-217` omits big-endian and interleaved PatchMaster files, and the NeuroConv comparison.

Fix: use one list in both.

**14. The README's extension table omits the field that version 0.3.0 added.** `README.md:113` lists the contents of `OriginalFile` without `how_to_rebuild` (`spec/ndx-roundtrip.extensions.yaml:63`; `docs/adr/2026-12-18-d602-...md`). Fix: add it, "since 0.3.0".

**15. The dandisets are in different orders in the two tables a reader compares.** `README.md:219-231` is numeric. `export-dandi-files.md:7-19` and its commands start 000292, 000148, 000025. Fix: use numeric order in both.

**16. An accepted record still says it is not accepted.** `docs/adr/2026-12-18-ded9-...md:3` is "Status: Accepted, 2026-12-19"; lines 7-8 say "Proposed and not accepted". Fix: a dated amendment line.

## Checked and consistent

- **Export totals:** the README table sums to 520 sweeps and 113 ABF files, matching `validation.md:139`. "Eleven" dandisets tried and "ten" exported reconcile, since 002134 is refused. Commands match the "What it asked" column for all eleven.
- **Demonstration:** 84 rows: 1 simulated, 15 ABF 1, 68 ABF 2. This matches every place those counts appear.
- **Other demonstrations:** the twelve PNA files sum to 263.0 MB and the six public PatchMaster files to 23.1 MB, as stated.
- **Tests:** 88 `it`/`test` calls in 12 files, matching "88" in `review.md` and `validation.md`.
- **Versions:** tool 0.7.0 in `package.json`, README, validation, demonstration, `DEPLOYED.md` and twice on the page; extension 0.3.0; Python wrapper 0.3.0; Node 24 or later.
- **Expected output:** the `verify` summary, "all comparisons hold" and the pyABF "83 of 83 agree" line match the strings in the code.
- **Bridge balance:** 890 series, 4.0 to 13.9 megohms and 95 percent agree across README, validation and the record.
- **Other facts:** browser versions, pyABF 2.3.8, Neo 0.14.6, the crashed recording's seven files, and the PatchMaster Next 1.0 to 1.5 and 1.6 boundary agree.
- **"Lossless" and `export`:** no document applies the word to `export`.

## Could not check

- I ran no command, test or browser.
- Whether the 166 lab files include any of the twelve PNA recordings. The page and `validation.md` list them as separate rows; if they overlap, the same files are counted twice. The owner should confirm.
- I found no project glossary, so terms were compared only between documents.
- I did not check DANDI, GitHub or the live page.
