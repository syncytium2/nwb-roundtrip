GRANT 1 MISMATCH — missing Grep, Glob; holds no forbidden tools (holds Read, Bash, SubagentHandback)

The missing tools cost nothing: searches were done with grep in Bash.

**Setup.** I made a fresh `git clone` from GitHub (HEAD 3060bf8, same as the snapshot), ran `npm ci`, and made a fresh shallow clone of pyABF (3ad9cd6f, 2.3.8). I then ran the docs/review.md commands. Python was `~/.venvs/nwb/bin/python`; Node was v25.9.0. The snapshot was not changed.

**Summary.** Every headline number I could recompute matches. No blocking findings. Two major findings are sentences that claim more than the evidence shows; six are minor.

## Findings

**1. MAJOR — a cut-short PatchMaster bundle is not converted, though the guide says it is.** Verifiable: yes.
- Location: `docs/review.md:60`: "A file cut short converts and comes back as it was; the tool says it is cut short where the header shows it".
- Evidence for ABF: true. I cut all 83 public ABF files to half length. All 83 were identical after the round trip, and `scan` gave 83 "cut short" notices.
- Evidence for `.dat`: false. Both bundles I cut fail:
  - `HEKA_Example_File.dat` at half length: `FAIL ... read 6732256+193476 past end of 3509652-byte buffer`.
  - `simulated-lp.dat` cut to 200,000 bytes: `read 240256+6028 past end of 200000-byte buffer`. `convert` flags it `cannot-convert`, with "skip" as the only choice.
- The message never says the file is cut short. This is the format the guide most wants outsiders to test.
- Fix: "An ABF file cut short converts and comes back as it was, and the tool says so. A PatchMaster bundle cut short is refused, because its trees are at the end." Also add it to the "Refused" row. A clearer error message would help.

**2. MAJOR — the public page overstates the third AI rebuild.** Verifiable: yes, the two documents contradict each other.
- Location: `site/index.html:189`: the third agent "found them at the second thing it opened and rebuilt the file from the words alone".
- `docs/validation.md`, section 3, says: "It had glimpsed the top of the stored script before writing its own, so the words were not tested entirely alone."
- The page therefore repeats a claim the project's own record withdrew.
- Fix: "...and wrote its own rebuild from the written steps, having glimpsed the top of the stored script".

**3. MINOR — "lossless even for file versions it has not seen" conflicts with what the tool refuses.** Verifiable: yes.
- Location: `README.md:71-72` and `site/index.html:161`.
- PatchMaster Next 1.6 and later is refused by name (`src/heka.ts`, `newerLayout`), and finding 1 shows a file whose trees cannot be read is also refused.
- Fix: "...even for header fields this tool does not understand. A file whose layout it cannot read is refused, not converted."

**4. MINOR — "Clampex 9.2 to 11.1" is wrong for 9 of the 83 ABF files.** Verifiable: yes.
- Location: `README.md:241` ("written by Clampex 9.2 to 11.1"), `docs/validation.md:41`, `site/index.html:177`.
- The tool's own `describe` gives:

| Creator | Files |
|---|---|
| Clampex 9.2 to 11.1 | 74 |
| AXENGN | 3 |
| AxoScope (9.2, 10.3) | 2 |
| FETCHEX 6.0.3 | 1 |
| None recorded (ABF 1.30) | 3 |

- Fix: "74 written by Clampex 9.2 to 11.1; the rest by AxoScope, AXENGN and Fetchex, or with no program named".

**5. MINOR — the disk space stated is about half of what is needed.** Verifiable: yes.
- Location: `docs/review.md:18`: "about 300 MB for the public recordings".
- The ABF files alone are 269 MB, but the shallow clone the guide prescribes is 589 MB (176 MB of it `.git`). `node_modules` adds 103 MB.
- Fix: "about 700 MB of disk (the pyABF clone is about 590 MB)".

**6. MINOR — the rebuild row points at instructions that are incomplete for multi-channel ABF files.** Verifiable: yes.
- Location: `docs/review.md`, test table, "rebuild it with your own code from `/general/notes`"; expected result "The SHA-256 of your original".
- For channels that take turns, the notes themselves say "following this short form alone gives a wrong file then" and send the reader to `how_to_rebuild`.
- Fix: name `/general/original_file/how_to_rebuild` in that row, saying the notes lead there.

**7. MINOR — "with h5py alone" is not what `restore_check.py` needs.** Verifiable: yes.
- Location: `README.md:93-94`, `docs/demonstration.md:11`, `docs/demonstration-public-patchmaster.md:28`, `docs/demonstration-pna-2020.md:19`.
- The rebuild uses h5py and numpy, but `main()` then imports pynwb unconditionally, so the script fails before "all comparisons hold" when pynwb is absent. I read this in the code; I did not run it without pynwb. README "Use" and review.md list pynwb correctly.
- Fix: "rebuilds with h5py and numpy, then opens the file with pynwb". The sentence in the demonstration files is generated, so fix it in the generator.

**8. MINOR — `docs/validation.md:49-50` misstates where hashes are and which lab files are named.** Verifiable: yes.
- "The public and simulated files are listed with their hashes in demonstration.md": the six public PatchMaster files are not there; they are in `demonstration-public-patchmaster.md`.
- "The labs' recordings ... are given here as counts only": twelve are named with hashes in `demonstration-pna-2020.md`, as the table just above says.
- Fix: name all three files, and limit "counts only" to the 166, the crashed recording and the two ABF 1.84 files.

## Claim ledger

| Quoted | Recomputed | Result |
|---|---|---|
| `npm test`: 88 passed | 88 passed, 12 files | match |
| `verify`: 84 of 84 | 84 of 84. The regenerated report differs from `demonstration.md` only in its date, so every size, series count and hash is the same | match |
| 273.9 MB; 15 ABF 1, 68 ABF 2; 1 to 16 channels | 273,907,408 bytes; 15 and 68; 1 to 16 | match |
| ABF versions 1.3 to 1.84, 2.0 to 2.9; 4 short-header files | same (pyABF shows 1.3 as 1.2.9.9) | match |
| 83 of 83 agree with pyABF | 83 of 83; worst difference 7.0e-08 of full scale | match |
| 1,341 command series; 31 tags in 10 files; 4 files with no synch array | 1341; 31 in 10; 4 | match |
| PNA 12 files, 263.0 MB; public PatchMaster 6 files, 23.1 MB | table rows sum to 263,029,218 and 23,142,580 bytes | match (sums only) |
| Export: sweeps, ABF files and "what it asked" for 11 dandisets | all rows reproduced with the documented commands, integers and floats. 520 sweeps, 113 ABF files; every check exit 0; 002134 refused | match |
| DANDI hashes, sizes, paths | 11 of 11 equal both the local files and DANDI's API record | match |
| Files chosen a quarter of the way up by size | rank confirmed for all 11 | match |
| `pynwb-validate` no errors; NWB 2.11.0 | no errors on 4 files (simulated, ABF 1, two ABF 2) | match |
| NWB Inspector 0.7.2: no Subject, no cell_id, rest suggestions | same on those 4 | match |
| `restore_check.py`, `recipe_check.py` | identical on those 4 | match |
| Kept script `rebuild-from-the-words.py` | run on the two-channel ABF (only its paths changed): SHA-256 matches, each byte written once | match |
| `restore` refuses a file with one sample changed | refused, nothing written | match |
| NIH quotations and date | all three found in NOT-OD-21-013 | match |
| Live page is this version | page, `convert.js`, icon and demo file equal the snapshot by SHA-256 | match |
| Extension 0.3.0, Python wrapper 0.3.0 | same; 5 wrapper tests pass; `tsc` clean | match |

- **Public PatchMaster files:** I downloaded three of the six (`HEKA_Example_File.dat`, `2026-05-19_001.dat`, `DemoV9Bundle.dat`). Hashes and series counts match, and all three are identical after the round trip with 0.7.0. The document's own run was with 0.6.2.
- **"Agrees, either way" with integers:** this means within the stated rounding. The largest change is 1.43 pA in 000934, 0.0013 pA in 001750 and 0.0011 mV in 000008. The README says the `.json` states the change but gives no figure; adding "up to 1.4 pA in 000934" would be fairer.

## Could not verify

- The 166 lab recordings (4.0 GB, 151,529 series, v2x73 to v2x91), the crashed recording, the two ABF 1.84 files, and the round trips of the twelve PNA files. They are not public. The guide says so for most of the PatchMaster files, but does not mention the two ABF 1.84 files.
- The bridge values (890 series, 95 percent). `docs/validation.md` agrees with the decision record, but both rest on those private files.
- The three FMN, DemoData and Evoked_APs files: they are inside HEKA's Mac installer, which I did not fetch.
- HEKA's quoted sentence "can NOT be opened with PATCHMASTER software": not on the one HEKA downloads page I fetched. No source link is given in `demonstration-public-patchmaster.md`; add one.
- That the pairing names are NeuroConv's: the one current NeuroConv file I opened did not contain them. I did not search further.
- DANDI's validator (dandi is not installed in the environment), the Firefox and Safari runs, what the AI agents saw, and the unkept script behind the fourth AI rebuild.
- The page in a browser: left to role 10.

**Source of record for unit membership.** The documents make no group or statistical claims, so there is no grouping to check. For the private lab recordings, nothing in the repository says which files the 166 are or whether any were withdrawn. The count cannot be reconciled from here.

Logs and outputs are in `/private/tmp/claude-501/s/350085445281/scratchpad/mb1/01`.
