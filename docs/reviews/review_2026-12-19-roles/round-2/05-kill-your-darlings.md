GRANT 5 ok — Read, Grep, Glob

(I also hold SubagentHandback, used only to deliver this report.)

**About this run**
- **Off-limits read.** My first two reads were the wrong copies: `/Users/tonydefazio/Developer/nwb-roundtrip/docs/review.md` and `site/index.html`, which the brief forbids. I noticed before reviewing, discarded them, and read everything again from the artifact folder. Every quote and line number below is from the artifact. The repository's `AGENTS.md` was also placed in my context automatically.
- **An untargeted file listing** also covered the top of `round2/`. It showed only sources and `node_modules`, and no other role's report.
- **`murderboard_prose.sh`: NOT RUN.** I have no shell, and the script is not in the artifact folder. I searched with Grep instead, so there are no exact word counts per block. Word counts below are estimates by eye.

## Search results

Grep over `README.md`, `docs/*.md` and `site/index.html`, case-insensitive:

| Searched for | Hits |
|---|---|
| not just, it's about, worth noting, delve, leverage, robust, seamless, crucial, landscape, tapestry, in today's | 1, false: "delvendahl" in a URL (`demonstration-public-patchmaster.md:15`) |
| singular "data" (is, was, has, shows, itself) and "this data" | 0 |
| British spellings | 0 (only "otherwise", "raises", "Promise") |
| bare labels ("step 4", "option 2") | 0 |
| em dash, en dash or spaced hyphen | 6 lines, of which I saw one: a dataset title in `export-dandi-files.md`. I did not open the five in the page's file individually, and I noticed none in its prose |

By reading, I found one near-form of "it's not about A, it's about B": "The claim is about the NWB file, not about this program" (page 144, `validation.md:10`). Keep it: the contrast carries the meaning.

## Findings

No blocking findings. "Verified" means I checked it against a source, which here is other text in the artifact or its code.

### Major

1. **`README.md:26`, page line 148: the count leaves out a partial case.**
   - Quote: "in six the sweeps' start times are missing, all the same, or closer together than the sweeps are long".
   - Evidence: the README's own table (lines 240-250) has six such files (000008, 000292, 001281, 001545, 001750, 001789). It also has a seventh, 000043: "44 agree; 2 sweeps overlap". As worded, 000043 qualifies.
   - Fix: "in six, the start times of the sweeps are missing, all the same, or closer together than the sweeps are long; in a seventh, two sweeps overlap".
   - Verified: yes, against the table. I did not open the NWB files.

2. **`README.md:233-234`: says two things the table contradicts.**
   - Quote: "pyABF 2.3.8 and Neo 0.14.6 both gave every sample ... as the NWB file has them."
   - Evidence: the subject is "one file from each of eleven DANDI dandisets", but 002134 was refused. Also, 000008 and 001750 changed by up to 0.0011 mV and 0.0013 pA as integers. `validation.md:161-165` gets both right.
   - Fix: "Ten of the eleven were exported; 002134 holds no patch-clamp series and was refused. pyABF 2.3.8 and Neo 0.14.6 both read every sample as the NWB file has it, to the rounding in the table, with the rate, the units and the number of sweeps."
   - Verified: yes.

3. **Page line 169: the rebuild step leaves out how much to write per turn.**
   - Quote: "Where channels take turns in the original, the row says how: turn number k, counted from 0, starts at `offset + k * block_skip`."
   - Evidence: `validation.md:26-27` adds "write `block_bytes` bytes at a time" and "The last turn may be shorter". `block_bytes` appears nowhere on the page. `validation.md:110-112` records that an earlier short form failed over this same turn-taking case.
   - Fix: "Where channels take turns in the original (`block_bytes` is not 0), write `block_bytes` bytes at a time: turn number k, counted from 0, starts at `offset + k * block_skip`, and the last may be shorter."
   - Verified: yes.

4. **`docs/status.md:7, 8, 14, 18, 19`: table cells far longer than their point.**
   - Evidence: each cell is roughly 150 to 250 words in one unbroken paragraph. Payloads and what the rest buys:
     - Line 7: "Round trip works; 166 private, 12 private with hashes and 6 public files". The rest is evidence, but the limits (cut short, big-endian, over 2 GB) are buried at the end.
     - Line 18: "Amplifier settings are decoded from HEKA's notes; checked on two recordings; compensation switched on is tested on made-up bytes only". That last limit is the final sentence, after a long field list.
     - Line 19: "The bridge balance is an assumption, consistent on one rig". This is well placed, but HEKA's manual is cited twice for the same point ("as HEKA's manual says" and "HEKA's PatchMaster Next manual also says").
   - Fix: give each of these five rows its own short section: state, evidence, limits. Make line 18's field list a table. Cut the second manual citation.
   - Verified: yes, by reading.

5. **`docs/status.md:9`: an unsupported and ambiguous sentence.**
   - Quote: "None of these is a lab's own recording".
   - Evidence: nothing in the documents supports it. The file names (`171116sh_0011.abf`, `14o08011_ic_pair.abf`) look like real rig recordings. If it means "none is from our lab", it does not say so.
   - Fix: cut it, or write "None of these was recorded in the DeFazio lab" if that is true.
   - Verified: no. I could not establish where pyABF's files came from.

### Minor

6. **`docs/review.md:4-5`: the promise is wider than the claim.**
   - Quote: "so that nothing can be lost without a test showing it."
   - Evidence: the sentence before lists "the scale of the numbers" as a thing lost. Line 39 then says "A wrong scale would pass the round trip, the rebuild and the validator."
   - Fix: "This tool puts the whole original recording inside the NWB file, so anyone can rebuild it and check that every byte came back."
   - Verified: yes.

7. **`docs/validation.md:88`: a fragment that misreads on first pass.**
   - Quote: "What they said was unclear in the file as it then was. All of it was answered in version 0.6.0..."
   - Fix: "The two agents listed what was unclear in the file. Version 0.6.0, which puts the steps and a script in the file itself, answered all of it".

8. **Page lines 342-343: two labels a visitor cannot tell apart.**
   - Quote: `row(dl, "Not taken", ...)` then `row(dl, "Left out", ...)`.
   - Evidence: in `src/parts.ts` and `src/cli.ts:192`, "not taken" means chosen files that are not part of the recording. "Left out" shows `acceptedAsIs`, which the command line prints as "as it is" (`src/batch.ts:307`). `README.md:168-169` also says "as it is", so one thing has two names.
   - Fix: "Files ignored" and "Not written as NWB fields". Use the second name in the command and README too.
   - Verified: yes.

9. **"Telegraphed" is never explained** (`README.md:261`; `status.md:12, 13, 16`).
   - Quote: "the gain, where telegraphed".
   - Fix: at first use, "the gain, where the amplifier reported it to Clampex (telegraphed it)".

10. **"Fixture" is programmer's jargon** (`README.md:80`; `status.md:7, 8, 21, 23-25, 27`).
    - Evidence: `review.md`, `validation.md` and the page say "simulated recording" for the same file.
    - Fix: use "the simulated recording" throughout.

11. **`docs/status.md:21-23`: missing antecedent and dangling possessives.**
    - Quotes: "the real PatchMaster recording's"; "The same on one ABF 1 file's."; "None of these is in a PatchMaster file."
    - Evidence: the first row of the table counts many real recordings, so "the real" one is undefined.
    - Fix: name the recording or say "one real PatchMaster recording". Then: "One ABF 1 file gave the same findings." and "A PatchMaster file holds none of these."

12. **Page lines 140 and 203: the link text does not match its target.**
    - Quote: "Read what it does not do" links to the heading "What the round trip does not cover". A different paragraph, at line 154, begins "What it does not do:".
    - Fix: link text "what the round trip does not cover". Start line 154 with "The tool does not make a plan compliant".

13. **Page line 140: the colon promises an explanation and gets one example.**
    - Quote: "What the tool adds for readers is incomplete: an ABF file comes back byte for byte, but its NWB file has a command waveform for step protocols only."
    - Fix: "What the tool adds for readers is incomplete. For example, an ABF file's command waveform is made for step protocols only."

14. **Page line 377: hard to parse at the moment the visitor must act.**
    - Quote: "Before it is converted, the file needs from you what it does not hold. Nothing is guessed."
    - Fix: "The file does not say the following, and the converter does not guess. Please answer, then convert."

15. **The same argument is made twice on the page** (lines 122 and 148).
    - Evidence: both say a file can be valid NWB and still have lost what is needed. Only line 148 brings evidence, the eleven datasets.
    - Fix: keep line 122 and start "Why" at "Validators check the form of the file, not whether the recording survived the conversion."

16. **"Nothing is uploaded" appears three times in the page's visible text** (lines 110, 128, 371).
    - Fix: keep the one beside the file button and the one after a conversion. Cut the top bar's.

17. **`docs/review.md:104`: "Some stop and ask a question first".**
    - Evidence: the linked page supplies commands with the answers already in them, so a reviewer who follows it sees no question.
    - Fix: "The commands there include our answers to the questions the export asks; leave one out to see the question. 002134 is refused, as it should be."
    - Verified: yes, against `export-dandi-files.md:44-62`.

18. **`docs/export-dandi-files.md:4-5`: the selection rule is ambiguous.**
    - Quote: "of the first 400 files the dandiset listed, in order of size, the one a quarter of the way up."
    - Evidence: it can mean DANDI listed them by size, or that you sorted them.
    - Fix: "We took the first 400 files the dandiset lists, sorted them by size, and chose the one a quarter of the way up from the smallest." Confirm that is what was done.
    - Verified: no.

19. **`docs/export-dandi-files.md:64`: a run with no result.**
    - Quote: "000008, 000934 and 001750 were run again with `--samples floats`."
    - Fix: add what came back, or cut it.

20. **`docs/validation.md:63`: "the tool's authors"** against "the tool's author" at line 187 and `status.md:19`.
    - Fix: "but it was written by the same author and AI, so it is separate code and not a separate reader."

21. **`README.md:72-73`: parenthesis hard to read.**
    - Quote: "(half a sample, in the 70 traces of two public files that have one)".
    - Fix: "In the public files, 70 traces in two files have such an offset, each of half a sample. It is given in the series' `comments` and is not added to the start."

22. **`README.md:163-169`: one dense block.**
    - Payload: "Nothing is converted until each flag of each file has your choice", which sits mid-paragraph.
    - Fix: open with that sentence and make the five kinds of flag a list.

23. **SHA-256 is never explained** (`review.md:100`, page line 144). The brief does not let us assume the reader's field.
    - Fix: at first use, "SHA-256 (a fingerprint of the file's bytes: equal fingerprints mean equal files)".

## Passage test: `docs/review.md`

| Block | Payload | Where it sits | Verdict |
|---|---|---|---|
| Opening, 3-6 | The page says what is claimed, where it is weak, how to test it | Last | Keep; fix the overclaim (finding 6) |
| "If your time is short", 11-12 | Run your own recording; rebuild one original | First | Best paragraph on the page; leave it |
| Claims, 16-23 | Byte-for-byte return, and what that does not show | First | Earns its length |
| File counts, 25-33 | Every one came back identical | Last | Move "Every one came back identical" above the table |
| Weakest points, 37-50 | Each bold lead is its own payload | First | Keep; the detail is what a skeptic would ask for |
| What would help, 56-62 | Six requests | First | The first two repeat lines 11-12 but add the specifics; acceptable |
| Test it, 79-108 | Commands and expected output | First | Keep |

## Checked and found right
- **House voice:** no recap endings and no preview paragraphs. American spelling and plural "data" hold throughout.
- **"Lossless"** is never applied to `export`. Where the two meet, the text denies it.
- **Arithmetic in the prose:**
  - 178 = 12 + 166
  - 84 = 83 + 1
  - 74 + 3 + 2 + 1 + 3 = 83
  - the README table sums to 520 sweeps and 113 ABF files
  - 159 sweeps have missing or overlapping starts, leaving 361
  - three files state a wrong unit (000008, 001281, 001545)
- **Quoted tool output:** "all comparisons hold" and "agrees" in `review.md` match the print statements in `tools/restore_check.py:156` and `tools/export_check.py:195`.

## Not checked
- Exact word and sentence counts, because the script was not run.
- `docs/demonstration.md` beyond line 40. The part I did not read should be more rows of the same table.
- The page as rendered; I read its source only.
- Any external link or quotation, including the NIH and HEKA quotes.
