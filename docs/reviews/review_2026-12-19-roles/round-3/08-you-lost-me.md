GRANT 8 ok — Read, Grep, Glob (plus SubagentHandback, used only to deliver this report; no editing tool held)

# Role 08, naive-reader accessibility: nwb-roundtrip 0.7.1

I read all nine documents cold, docs/review.md first, then searched the source only to check what a sentence would be taken to mean. I ran no command and saw no rendered page: figure findings come from the SVG and script in site/index.html.

No finding makes docs/review.md unusable. Its claims, limits and requests can be followed. The main problem is lines a reader follows easily to a wrong conclusion.

## Findings

### Major

**"Series" is a false friend for PatchMaster users**
- **Where:** docs/status.md:34 and 36-38, docs/validation.md:182-183, README.md:273-288, the "Series" columns of the three demonstration files, the "Series" and "Amplifier" rows of the page's first panel (site/index.html:365-367), and "Start times" (site/index.html:230).
- **Text:** "A series' start is its sweep's time", and two lines later "They are given the time of the series they are in, so the sweeps of such a series share one start."
- **Evidence:** In PatchMaster a series is a group of sweeps. src/dat.ts:172 uses it that way: `PatchMaster group …, series …, sweep …, trace …`. These documents also use "series" for an NWB series, which here is one trace of one sweep. In status.md the two meanings are two lines apart and unmarked.
- **Effect:** A PatchMaster user reads "448 series" for DemoData.dat as 448 PatchMaster series. This is the audience whose recordings are most wanted.
- **Fix:** Write "NWB series" and "PatchMaster series" wherever both could be meant. Add once in review.md, README and the page: "An NWB series here is one trace of one sweep; a PatchMaster series is a group of sweeps." Rename the table column "NWB series".
- **Verified against a source:** yes.

**The page's copy-and-paste command carries somebody else's time zone**
- **Where:** site/index.html:258. README.md:225 has a milder case, `utc_offset="-05:00"`.
- **Text:** `convert RECORDING.dat -o RECORDING.nwb --time-zone Europe/Berlin`
- **Evidence:** The README and review.md use the placeholder `YOUR/ZONE`. The page's value is valid, so a pasted command is accepted and records Berlin as the user's choice. docs/validation.md:191-192 says a wrong answer "gives wrong absolute times and leaves the round trip untouched", so nothing will warn them.
- **Fix:** Use `--time-zone YOUR/ZONE` on the page, with "such as Europe/Berlin" in the comment. Mark the Python offset as an example in its comment.
- **Verified:** yes, by reading; not run.

**"NIH asks for this" will be read as "NIH asks for lossless originals"**
- **Where:** README.md:34-36, site/index.html:157-158.
- **Text:** "The US National Institutes of Health (NIH) asks for this, and the need is the same wherever raw recordings are shared."
- **Evidence:** "This" follows a section about losing nothing the acquisition program wrote. What the documents then quote is a requirement for a plan, compliance with it, and encouragement to use repositories. Nothing quoted asks for the original file or a byte-exact copy. The later line "The tool does not make a plan compliant" does not correct it.
- **Foreign setting:** this is also a US funder's policy put to a reader whose country is unknown. It looks deliberate; the owner should confirm.
- **Fix:** "NIH requires a plan for sharing data and encourages established repositories. It does not ask for the original file; keeping it is this tool's own position."
- **Verified:** yes, against the text quoted in the documents; I did not open the policy.

**The "Why" section implies that conversion caused the faults in the eleven DANDI files**
- **Where:** README.md:22-25, site/index.html:154; docs/review.md:3-4 sets it up ("still have lost").
- **Text:** "Validators check the form of an NWB file, not whether the recording survived the conversion. We opened one file from each of eleven DANDI dandisets… Three state a unit their numbers cannot be in."
- **Evidence:** A reader infers that those files lost information in conversion. None of the documents compares them with their originals. Start times may never have been recorded, and overlaps may be in the recording.
- **Effect:** The datasets are other people's and are named in the README table.
- **Fix:** Add: "We do not have the originals, so we cannot say whether conversion caused this. That is the point: without the original, nobody can check." Also say it is one file per dandiset, not a survey.
- **Verified:** yes, in the documents; no comparison with an original is reported.

**The rebuild request does not say how to open the instructions**
- **Where:** docs/review.md:15-17 and 100.
- **Text:** "follow the written steps in `/general/original_file/how_to_rebuild` in the NWB file"
- **Evidence:** review.md never says that an NWB file is an HDF5 file, so the path looks like a folder path. This is one of the two things asked of a reader with little time. The other documents do say an HDF5 reader is needed (validation.md:15, site/index.html:186).
- **Fix:** Add "An NWB file is an HDF5 file" and a command that prints only the words:
  `python -c "import h5py,sys; t=h5py.File(sys.argv[1])['/general/original_file/how_to_rebuild'][()]; print(t.decode().split('# ---- rebuild.py ----')[0])" FILE.nwb`
  The marker is `SCRIPT_MARK` in src/nwb.ts:51. I have not run this command; test it before publishing.
- **Verified:** yes for the omission.

### Minor

**"Refused by name" reads as "refused by file name"**
- **Where:** docs/review.md:34, README.md:106, docs/status.md:18, docs/validation.md:203-204, docs/demonstration-public-patchmaster.md:32, site/index.html:239.
- **Evidence:** src/heka.ts:149-155 decides from the version text and format number inside the file. A reader may think renaming a file matters.
- **Fix:** "Recognized from the version inside the file, and refused with a message that says so."
- **Verified:** yes.

**The version notation "2x91" is never explained**
- **Where:** docs/review.md:33, then status.md, validation.md and the demonstration files.
- **Evidence:** "versions 1.20 to 2x91" looks like a typing error or a multiplication. The "x" is PatchMaster's own (src/heka.ts:147).
- **Fix:** At first use: "2x91 (PatchMaster writes its versions this way)".
- **Verified:** yes.

**review.md presents Neo as more independent than validation.md does**
- **Where:** docs/review.md:26 and 63-65.
- **Text:** "so Neo is the independent one"
- **Evidence:** docs/validation.md:124-125 says Neo takes part of its way of finding ABF 2 names and units from pyABF, and that no file tests a signal-conditioner gain other than 1.
- **Fix:** "Neo is the more independent one (it takes some ABF 2 names and units from pyABF)", linked to validation.md.
- **Verified:** yes, between the two documents.

**"The DeFazio lab" may credit a standing nobody has confirmed**
- **Where:** README.md:299.
- **Evidence:** To an academic reader, "the X lab" means X heads it. Nothing in the files I searched says whether that is so.
- **Fix:** The owner confirms it, or the line says "Tony DeFazio's analysis tools, tested against Igor Pro's reading of recordings from the lab he works in", if that is the fact.
- **Verified:** no.

**The sample strip resembles a progress bar**
- **Where:** site/index.html:320-340, used at 360 and 403.
- **Evidence:** Each strip is a thin, mostly blue bar with a gray remainder and, for the demonstration file, about "samples 96.6%". Under "Converted back", beside the verdict, it can be read as 96.6 percent recovered. That panel's caption is "The rebuilt file, by the NWB file's own map", which does not say what the bar shows.
- **Fix:** Use the first panel's wording: "Where the samples sit in the rebuilt file, first byte to last". Put "100% of bytes returned" next to the verdict.
- **Verified:** in the code only; not seen rendered.

**The left gray block in the "How it works" figure has no arrow**
- **Where:** site/index.html:169-173.
- **Evidence:** Gray blocks sit at both ends of the file, but only the right one has an arrow to `residual`. A stranger may ask where the header went.
- **Fix:** Draw an arrow from the left block too, or add to the caption "both gray ends go to residual".
- **Verified:** in the SVG source.

**NWB is never spelled out**
- **Where:** docs/review.md:3, README.md:3, site/index.html:128.
- **Evidence:** A search for "Neurodata" in the Markdown, HTML, TypeScript and Python files found nothing. review.md does not link NWB either.
- **Fix:** "NWB (Neurodata Without Borders, the shared file format for neurophysiology)" at first use in each.
- **Verified:** yes.

**Clampfit and Clampex are not introduced**
- **Where:** docs/review.md:27, 71 and 117; README.md:103; site/index.html:199.
- **Fix:** "Clampfit, Axon's own analysis program" and "Clampex, the program that records ABF files".
- **Verified:** yes.

**"Listed by hash" comes before the hash is explained**
- **Where:** docs/review.md:47; the explanation is at line 100.
- **Fix:** "12 listed with their SHA-256 (a fingerprint of the bytes)".
- **Verified:** yes.

**A row is cited by its number**
- **Where:** docs/review.md:16-17, "the second row of the tests".
- **Evidence:** This breaks the owner's rule against bare enumerated labels, and it goes wrong if a row is added.
- **Fix:** "the row 'The rebuild with your own code'".
- **Verified:** yes.

**An internal identifier is shown to readers**
- **Where:** the "Format" column of the three demonstration files: `patchmaster-bundle`, `abf1`, `abf2`.
- **Fix:** "PatchMaster, one .dat", "ABF 1", "ABF 2". The report is generated, so change the generator.
- **Verified:** yes.

## Verdict by section

"Blocking" in this table is my role's fixed rule for three or more undefined terms in one section. It marks where definitions are needed. It is not a claim that the release must stop.

| Section | Undefined where first used | Cold reader follows it? |
|---|---|---|
| review.md, opening and short version | NWB; that the file is HDF5 | yes, but stalls at the rebuild |
| review.md, what is claimed | Clampfit, field offsets | yes |
| review.md, what is read | 2x91 | yes |
| review.md, how many files | hash | yes |
| review.md, weakest | Clampfit, bridge balance (partly explained) | yes |
| review.md, test it | HDF5 | yes, except opening the instructions |
| review.md, what would help; how it was written | none new | yes |
| README, opening to NIH | NWB | yes, with the two wrong inferences above |
| README, how it stays lossless | trees, epochs, telegraphs, "the map" | **blocking**: four terms in one list. Add "PatchMaster's trees (its tables of settings)", and gloss the ABF ones |
| README, what is and is not done | Clampex, the bridge, big-endian, interleaved | **blocking**: review.md glosses the last two; copy that wording |
| README, the extension | Auto V0 | yes |
| README, use; NWB to ABF | none that stops a reader | yes; long |
| status.md, PatchMaster round trip and sweep starts | `.pul`, trees, both senses of "series" | no, until "series" is split |
| status.md, amplifier settings | C-slow, C-fast, LJ, Auto V0, "v1000 notes" | **blocking** for anyone but a HEKA user. Say at the top that it is written for one, or add a short glossary |
| status.md, Axon | synch array, user list, alternating outputs, epochs | **blocking**, same remedy |
| status.md, validators, browser, Python | none | yes |
| validation.md | `.pul`, epoch table | yes; the clearest of the long documents |
| export-dandi-files.md | none | yes |
| demonstration.md | format codes | yes |
| demonstration-public-patchmaster.md | format codes | yes |
| demonstration-zenodo-patchmaster.md | format codes | yes |
| Page, three panels | both senses of "series" | yes, apart from the strip |
| Page, the rest | NWB, Clampex | yes |

What a stranger should see in each figure, from the source:
- **Each of the three panels:** a filled trace of one voltage or current against time, with a thin blue and gray bar; the NWB panel has a list of paths in place of the bar.
- **The map:** a long bar splitting into two boxes and joining again as the same bar.

## Checked and found right

- "Lossless" is defined at once in review.md, README, validation.md and the page, and review.md and the README deny it for `export`.
- The AI-agent rebuilds are not passed off as people. Each account says they were AI agents of the same family and that no person outside has done it.
- The bridge balance is called an assumption wherever it matters, and status.md and validation.md say the experimenter who remembers the setting is the tool's author.
- `identical after the round trip`, `all comparisons hold` and `agrees`, which review.md tells the reader to expect, are the strings in src/cli.ts and the tools.
- The README's counts of three files with impossible units, six with unusable starts and two with some overlap match its own table.
- In src/batch.ts and src/cli.ts I found nothing that rejects `--unpaired` for a `.dat`, so review.md's one command should serve both formats. Not run.

## Could not check

- The rendered page, in either theme or at phone width.
- Any command's live output.
- Whether "the DeFazio lab" is accurate.
- The NIH policy and HEKA's documents themselves.

I opened no earlier review and no other role's report. A copy of the project's AGENTS.md and a git status summary were in my starting context; I did not read the repository they came from.
