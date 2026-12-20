# Follow-up pass: line editor (05), naive reader (08), argument order (11), all three rounds

**Result:** of 140 findings, 126 are fixed, 9 partly fixed, 1 not fixed, 3 superseded, and 1 is the date format you told us not to count. No finding in these nine reports was blocking. I found 4 new faults, all minor.

**How I checked:** I read the fixed state and ran commands in a copy, `/private/tmp/claude-501/s/350085445281/scratchpad/follow/work/c/copy`. A `diff` (leaving out node_modules) shows the fixed state unchanged. No command was refused.

Line numbers are in the fixed state. "review", "status", "validation", "export-dandi" and "demonstration-*" are files in `docs/`; "page" is `site/index.html`.

## What I ran

- **Tests:** `npm test` gives 105 passed, as review:106 says.
- **DANDI files:** `pynwb-validate` finds no errors in any of the eleven. This supports the new sentence at README:24-25 and page:158.
- **Round trips:** the six public non-Zenodo PatchMaster files, `Nov2317A.dat` and `14o08011_ic_pair.abf` all came back identical.
- **`tools/scale_check.py`:**
  - `Evoked_APs` has 38 of 38 differ and `Nov2317A` has 3 of 514 differ. The other five files have 0 differ. This matches the text.
  - I did not rerun the other 23 Zenodo files, so the total of 6,707 of 6,796 is only partly checked.
- **`tools/show_steps.py`** prints the steps without the script. `tools/restore_check.py` on the two-channel ABF gives `all comparisons hold`.
- **Exports:**
  - 002134 is refused.
  - 000008 without answers prints its questions and writes nothing.
  - 000934 (`keep`) and 001750 (`floats`) pass `export_check.py`, with the largest change under one part in a million.
- **Sweep overlaps:**
  - 000025 has 29 pairs and 37 sweeps; 000043 has 1 pair and 2 sweeps. Both match the README.
  - 000934 has none once its NaN tails are trimmed, so "agree" is right.
- **Offsets in the six files:** 94 traces have a half-sample time offset and 977 a zero offset. Both match status:41 and status:58.
- **Links:** every internal file link and anchor in the documents and the page resolves.
- **Wording:** there are no banned constructions, singular "data", or table rows of 120 words or more.

## Round 1, line editor (05)

| Finding | Severity | Verdict | Evidence |
|---|---|---|---|
| Reviewer sent to the short rebuild steps | major | fixed | review:118 names `how_to_rebuild` and `show_steps.py`; run |
| Page says "from the words alone" | major | fixed | page:230, "having glimpsed the top of the stored script" |
| Untried formats called lossless | major | fixed | README:78-79, page:199: an unknown layout is refused |
| validation contradicts its own table on hashes | major | fixed | validation:61-63 |
| Four README cells over 120 words | major | fixed | None left; detail moved to status |
| Turn counting start not given | minor | fixed | validation:26-27 |
| Which check needs pyABF or Neo | minor | fixed | review:109-113 |
| "166 of those files" has no antecedent | minor | fixed | review:55-59 |
| Dropped word, "agents of the family" | minor | fixed | review:72-73 |
| Stiff "never to be called so" | minor | fixed | review:30 |
| "Refused, by name" covers too much | minor | fixed | review:45 |
| README contradicts itself on pairing | minor | superseded | Sentence gone; README:194-209 is the only account |
| "h5py alone" | minor | fixed | README:104-105; demonstration:11; demonstration-public:28 |
| `nwb-roundtrip verify` command not available | minor | fixed | demonstration:10 and the other three demonstration files |
| Bare "point 4" | minor | fixed | None left in README or docs outside the decision records, which I did not search |
| "January 25, 2023" date style | minor | known, not counted | Still at README:41 and page:162 |
| ABF waveform paragraph buries its point | minor | fixed | README:129-130 |
| Same argument in "Why" and NIH | minor | fixed | README:21-36 and 38-53 now differ |

## Round 1, naive reader (08)

| Finding | Severity | Verdict | Evidence |
|---|---|---|---|
| "From the words alone" | major | fixed | page:230 |
| "Confirmed on one rig" is the author's memory | major | fixed | review:83-85; status:97-98 says the experimenter is the author |
| "A lab's", "one lab's", "a second lab": whose? | major | **partly fixed** | "One lab computer" is still not tied to anyone (status:18, validation:54, page:219). Neither is "a second lab" (validation:59, page:221). The owner must say |
| "Provably" claims too much | major | fixed | README:47-49, page:163 |
| Rebuild test points to the short form | major | fixed | review:118 |
| New York time zone in the reviewer's command | major | fixed | review:118 and 127. Pasted unchanged, `YOUR/ZONE` is refused (run) |
| Export row reads as one command for every file | major | fixed | review:124 |
| "Outsider test" heading | minor | fixed | validation:79, page:229 |
| "PNA" undefined | minor | fixed | validation:55; demonstration-pna-2020 title. It remains only in the file name |
| Effort to get the six public files understated | minor | fixed | review:58; demonstration-public:13-18 has links |
| Python setup not given | minor | fixed | review:109-113 |
| bundle, v2x91, big-endian, HEKA undefined | minor | fixed | review:44-46 |
| File strip looks like a progress bar | minor | **partly fixed** | First panel now says "first byte to last" (page:380); the third panel does not (page:423) |
| Non-public rows not marked on the page | minor | fixed | page:216, 219-221 |
| Bare "point 4" | minor | fixed | as above |
| README status table too dense | minor | fixed | README:111-121 |

## Round 1, argument order (11)

| Finding | Severity | Verdict | Evidence |
|---|---|---|---|
| review never states the problem | major | fixed | review:3-6, README linked |
| What is wanted comes last | major | fixed | review:12-19 |
| README limitation before the problem | major | fixed | README:3-5, 21, 129 |
| Page opens on the fix | major | fixed | page:132; "Why" (157) precedes NIH (161) |
| Scope after the tests | minor | fixed | review:40 before 93 |
| Export answers before questions | minor | fixed | review:124; export-dandi:61-64 |
| Resolved faults read as current | minor | fixed | Moved to `docs/outsider-test/what-was-unclear.md`, outcome first |
| Public PatchMaster result after its sources | minor | fixed | demonstration-public:3 |

## Round 2, line editor (05)

| Finding | Severity | Verdict | Evidence |
|---|---|---|---|
| Start-time count leaves out a partial case | major | fixed | README:25-27, page:158. The new wording has a small fault, listed under new faults |
| "Every sample" contradicts the table | major | fixed | README:255-260 |
| Page rebuild step omits `block_bytes` | major | fixed | page:206 |
| Very long status cells | major | fixed | status is now in sections; second manual citation shortened (89-93) |
| "None of these is a lab's own recording" | major | superseded | Sentence gone |
| "Nothing can be lost without a test showing it" | minor | fixed | review:5 |
| Fragment about what was unclear | minor | fixed | validation:100-102 |
| "Not taken" and "Left out" look alike | minor | **partly fixed** | Page now says "Files ignored" and "To know" (page:392-393). The command and README:184 still say "as it is" for the second |
| "Telegraphed" unexplained | minor | fixed | README:113, status:136 |
| "Fixture" jargon | minor | fixed | Only the path `fixtures/` remains |
| Missing antecedents in the validator rows | minor | fixed | status:165-170 |
| Link text does not match its heading | minor | fixed | page:150, 164 |
| Colon promises an explanation | minor | fixed | page:150, "For example" |
| Question text hard to parse | minor | fixed | page:431 |
| Same argument twice on the page | minor | fixed | page:158 opens on validators |
| "Nothing is uploaded" three times | minor | fixed | Two left, page:138 and 425 |
| "Some stop and ask" not seen by the reader | minor | fixed | review:124 |
| Selection rule ambiguous | minor | fixed | export-dandi:5-6. Whether that is what was done, I cannot check |
| Float rerun without a result | minor | fixed | export-dandi:75; the 001750 result reproduced |
| "The tool's authors" | minor | fixed | validation:76 |
| Half-sample parenthesis | minor | fixed | status:58; 94 traces confirmed |
| Dense block on flags | minor | fixed | README:172-184 |
| SHA-256 unexplained | minor | fixed | README:13, review:58, page:154 |

## Round 2, naive reader (08)

| Finding | Severity | Verdict | Evidence |
|---|---|---|---|
| README hides that the readers were AI | major | fixed | README:83-84 |
| Who wrote the code | major | fixed | README:337, page:287 |
| 178 may double count; owner of the 166 unclear | major | **partly fixed** | Possible overlap now stated (review:58, status:18, page:219) and not summed. Whose computer is still not said |
| Reviewer not told to check out the commit | major | fixed | review:99 |
| "002134" undefined | minor | fixed | review:124 |
| pyABF and Neo read as two confirmations | minor | fixed | review:28 |
| "None of these is a lab's own" reads false | minor | superseded | Gone |
| One region's time zone in README commands | minor | fixed | README:140-163, 215 |
| NIH without a country | minor | fixed | README:41, page:162 |
| "Where the readers come from" | minor | fixed | README:323 |
| "Begins `ABF `" test cannot be done | minor | fixed | review:136-137 |
| SHA-256 check left to the reader | minor | fixed | review:118, `shasum` and output place given |
| Field names before concepts | minor | **partly fixed** | Trees glossed, "pulsed" gone. "Epochs, telegraphs" still unglossed at README:69, before README:113 |
| "Born"; project's age not in the weaknesses | minor | fixed | page:121, 287; review:74 |

## Round 2, argument order (11)

| Finding | Severity | Verdict | Evidence |
|---|---|---|---|
| Evidence for the problem does not match the table | major | fixed | README:25-27 against 268-280 |
| README opens on the fix | major | fixed | README:3-5 |
| First request has no command or link | major | fixed | review:12-19 |
| Asks before scope and tests | major | fixed | Order is now claims, scope, counts, weakest, test, help; review:6-7 says so |
| First claim without its scope | minor | fixed | review:25 |
| README's main limits come last | major | fixed | README:109, linked at 18, PatchMaster caveat at 19 |
| Narrow ABF limit placed early | minor | fixed | README:129 |
| Half-sample note out of place | minor | fixed | status:58 |
| Weakness list not led by the weightiest | minor | fixed | review:67-73 |
| Past failure of the export check not shown | minor | fixed | review:74-75 |

## Round 3, line editor (05)

| Finding | Severity | Verdict | Evidence |
|---|---|---|---|
| "Neo is the independent one" | major | fixed | review:28, page:236, validation:131 |
| Age of the 166-file run lacks its consequence | major | fixed | review:61-63, versions for all four groups |
| "NIH asks for this" | major | fixed | README:40-45, page:162 |
| "Can pass every validator" unsupported | major | fixed | review:4; the validator claim now made is true (run) |
| Overlap sentence contradicts the table | major | fixed | README:284, validation:177 |
| 95 percent stated too strongly | major | fixed | status:96-97, "whose number was not recorded" |
| 1.53 GB given for 26 files | major | fixed | status:16, validation:57, page:218. Summed: 24 files are 1.530 GB, 26 are 1.646 GB |
| Bridge bullet repeats another section | major | fixed | validation:206-208 |
| Key to "none" cannot be parsed | major | fixed | README:282-283; still placed after the table |
| "The second row of the tests" | minor | fixed | review:16-17 |
| "Second record", "next row" | minor | fixed | demonstration-zenodo:16-17, validation:54 |
| Zero-offset advice fits one case | minor | fixed | review:122 |
| Public-file weakness not named | minor | fixed | review:76-77, all 30 accounted for |
| Least readable "Expect" cell | minor | fixed | review:124 |
| DANDI used before explained | minor | fixed | README:24 |
| Previews of the page | minor | **partly fixed** | Cut from validation. Kept at review:6-7, which the round 2 argument-order reviewer asked for; I would leave it |
| "Or any other program" | minor | fixed | validation:192 |
| Refusal of the fifth file left out | minor | fixed | validation:184-185, README:287-289 |
| "The values behind each of these" | minor | fixed | validation:216, page:254 |
| Finished work under "Not done yet" | minor | fixed | page:227, 260 |
| Browser runs under the wrong heading | minor | fixed | validation:160 |
| "Any reader" claims | minor | fixed | README:67, page:196, demonstration:8, demonstration-public:25. One uncited copy remains, listed under new faults |
| "The second place takes whatever the first does not" | minor | fixed | README:78, page:199 |
| "The change in the table" before the table | minor | **partly fixed** | README:259 still says "the rounding given in the table", nine lines before it and without naming the column |
| No verdict on the tag-time disagreement | minor | fixed | status:138; `src/abf.ts`:268-273 does use the header's unit |
| "Version 0.6.2 or later" hedge | minor | fixed | status:180, though clumsily; see new faults |
| "The files … read with" | minor | fixed | demonstration-public:42 |

## Round 3, naive reader (08)

| Finding | Severity | Verdict | Evidence |
|---|---|---|---|
| "Series" has two meanings | major | **partly fixed** | Defined at README:123 and status:6; table columns renamed. Left: no definition in review or on the page, and page:387 still says "settings for N of M series" |
| Berlin in the page's copied command | major | fixed | page:276-277, README:215 |
| "NIH asks for this" | major | fixed | README:44-45, page:162 |
| "Why" implies conversion caused the faults | major | fixed | README:28-29, page:158 |
| How to open the rebuild instructions | major | fixed | review:118; `show_steps.py` run |
| "Refused by name" | minor | fixed | review:45, README:116, status:21, validation:221-222, demonstration-public:52, page:258 |
| "2x91" unexplained | minor | fixed | review:44 |
| Neo's independence overstated | minor | fixed | review:28, 78-81 |
| "The DeFazio lab" | minor | fixed | README:326; it left a loose "that lab's", listed under new faults |
| Strip under "Converted back" reads as 96.6 percent recovered | minor | **not fixed** | page:423 caption is still "The rebuilt file, by the NWB file's own map"; the key still shows "samples N%" |
| Left gray block has no arrow | minor | fixed | page:174, 186, 193; `docs/byte-map.svg` |
| NWB never spelled out | minor | fixed | review:3, README:3, page:132 |
| Clampfit and Clampex not introduced | minor | **partly fixed** | Clampfit glossed (review:30, README:235). Clampex is not, at README:113 or page:215 |
| Hash used before explained | minor | fixed | review:58 |
| Row cited by number | minor | fixed | review:16-17 |
| Internal format codes shown | minor | fixed | The three generated reports; names at `src/cli.ts`:29 |

## Round 3, argument order (11)

| Finding | Severity | Verdict | Evidence |
|---|---|---|---|
| Short path misses the first weakness | minor | fixed | review:18-19 |
| No test row for PatchMaster samples | minor | fixed | review:121-122 |
| README reference material before use | minor | fixed | "Use" at 132; future reader 293; extension 304; junction-potential warning now its own paragraph at 316 |
| Export's main limit last, 0.7.0 fault absent | minor | fixed | README:235-236 |
| Export check split from its commands | minor | fixed | export-dandi:66-77 |
| PatchMaster Next digression | minor | fixed | demonstration-public:40, after the results |
| Evidence under "Not done yet" | minor | fixed | page:227, 260 |
| Page opens with the tool; "lossless" defined before use | minor | fixed | page:132 |

## NEW faults, all minor

1. **"In six no sweep's start time can be used as given" is slightly too strong** (README:25, page:158).
   - In 001750, 26 of the 28 sweeps start at 2.0 s. One starts at 0.0 and one at 3.0, each lasting 0.065 s, so those two overlap nothing.
   - Fix: "In six the sweeps' start times cannot be used as given".
2. **"That lab's recordings" has no antecedent** (README:327). No lab is named before it, since "the DeFazio lab" was removed. This belongs with the open question of whose lab computer held the 166.
3. **`docs/demonstration-pna-2020.md` missed the corrections made to the other three demonstration files.** It still has "any NWB reader sees" (line 16), the column "Series" (line 21) and `patchmaster-bundle` (lines 23-34).
4. **status:180 does not parse:** "once by hand, the version was not recorded; it was 0.6.2 or later". Fix: "once by hand, with a version that was not recorded (0.6.2 or later)".

## Counts

| Severity | Fixed | Partly fixed | Not fixed | Moved | Superseded | Known, not counted | Total |
|---|---|---|---|---|---|---|---|
| Blocking | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Major | 40 | 3 | 0 | 0 | 1 | 0 | 44 |
| Minor | 86 | 6 | 1 | 0 | 2 | 1 | 96 |
| All | 126 | 9 | 1 | 0 | 3 | 1 | 140 |

The same fault reported by two reviewers is counted twice. The three major findings still partly open are two faults: whose lab the recordings came from (reported twice, for the owner to answer), and the two meanings of "series" in review and on the page.

## Not checked

- The page as rendered, because the brief rules out a browser. All page evidence is from its source.
- The NIH and HEKA texts behind the quotations.
- Claims resting on recordings that are not public: the 890 of 910 series, the 95 percent, and the versions the older runs used.
