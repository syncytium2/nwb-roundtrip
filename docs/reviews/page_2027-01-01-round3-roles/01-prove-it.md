GRANT 1 MISMATCH — missing Grep, Glob; holds no forbidden editing tools (held: Read, Bash, SubagentHandback). I searched with grep inside Bash.

**I broke the "change nothing" rule, by accident.** I ran `node scripts/build-page.mjs --help` in the artifact. That script ignores `--help` and writes its output, so at 17:47:13 it rewrote `/private/tmp/claude-501/s/239924444695/scratchpad/mb3/artifact/site/convert.js`.
- The file is now exactly what the artifact's `src/` builds: 5,216,145 bytes, SHA-256 `d45cb57c2588c4f839e2d5fa152b4f49e556da6b2a0624ff5159f823e17d9c21`.
- I had no hash from before. If the copy was stale, I have hidden that.
- **Please run `node scripts/build-page.mjs --check` in the real repository, or compare its `site/convert.js` with that hash.** Any other role's "convert.js is up to date" result after 17:47 proves nothing.
- Running the Python tools also left `artifact/tools/__pycache__`. I have not removed it.

## Findings

No blocking findings.

**1. Major. "Will it work on my recordings?", the Yes row. Verified: yes.**
- Quoted: "PatchMaster files: versions 2x73 (2013) to 2x91 (2021) were tested".
- This understates what was tested, and would tell someone with older files that theirs are untested. 2x73 to 2x91 is only the range of the 166 private files.
- The public files that came back identical include v1.20 of July 2004 (`DemoV9Bundle.dat`), v2x65 of December 2011 (12 files) and v2x67 of May 2012 (4 files). Sources: `docs/demonstration-public-patchmaster.md` and `docs/demonstration-zenodo-patchmaster.md`. `docs/review.md` itself says "versions 1.20 to 2x91".
- Fix: "PatchMaster files: tested on versions from 1.20 (2004) to 2x91 (2021), and PatchMaster Next 1.0 and 1.5."

**2. Major. "What was checked", the `Evoked_APs.dat` item. Verified: yes, recomputed.**
- Quoted: "Its current comes out about 33 times smaller than the file's own protocol and stored limits say, because the scale factor in the file doesn't agree with them."
- The factor of 33 is right only for the swing between lowest and highest. In the 19 current traces, stored range divided by converted range is 32.5 to 33.0.
- The stated cause does not account for the rest. After multiplying by 33, the current is still 76 to 95 pA away from the stored limits.
- First sweep: converted -1.9 to 5.4 pA, stored -138.2 to 99.0 pA. That is about 73 times at the bottom and 18 times at the top. A wrong scale factor alone cannot do this.
- Fix: "Its current swings about 33 times less than the file's own protocol and stored limits say, and is offset too; its voltage differs by up to 64 mV. We don't know why."
- The same "some 33 times smaller" is in `docs/validation.md` and `docs/status.md`.

**3. Minor. Side-by-side table, "Stimulus trace, PatchMaster", x-to-nwb column. Verified: yes, from its source; not run.**
- Quoted: "Steps; ramps start at 0".
- This leaves out things the other tool does. Its `hr_segments.py` also has `SquareSegment` and `ChirpSegment`. A skeptical reader who knows the tool would notice.
- Fix: "Steps, some square-wave trains and chirps; ramps start at 0". The section "When another tool is the better choice" could say "or PatchMaster steps, square waves or chirps". `docs/neuroconv-comparison.md` has the same omission.

**4. Minor. "What you get", the "ABF, steps" row. Verified: yes, `src/abfStimulus.ts`.**
- Quoted: "Yes, unless the protocol used a user list or alternating outputs".
- The code also refuses sweeps of unequal length, sweeps whose length differs from the protocol's, and recordings that are not episodic. None of the 83 files' step outputs was left out for these reasons, so they are rare.
- Fix: "Yes, with a few exceptions, such as a user list or alternating outputs".

**5. Minor. Ramp figure caption. Verified: yes.**
- Quoted: "The current slopes for the whole 50 ms".
- The figure's axis runs 0 to 120 ms and shows two 50 ms ramps (1.85 to 51.85 ms, then to 101.85 ms). "The whole 50 ms" points at nothing on the axis.
- Fix: "The current slopes through both 50 ms ramps, so the voltage was ramping; after a step it would settle and stay flat."

## Claim ledger

**Comparison with NeuroConv.** I reran `tools/neuroconv_compare.py` in full.

| Quoted | Recomputed | Result |
|---|---|---|
| 83 files, NeuroConv 0.11.0, Neo 0.14.6, pyABF 2.3.8 | the same; 149 of 149 channels converted | match |
| Every current and voltage recording correct in both | NeuroConv 140 of 140 channels; this tool 83 of 83 files against pyABF and Neo (`abf_check.py`) | match |
| 45 with only steps: NeuroConv 40 right, 5 wrong; this tool 42 right, 3 left out | 40 of 42 plus 0 of 3; 42 drawn, 42 agree, 3 left out | match |
| 20 with ramps: 20 wrong; 20 left out | 0 of 20 agree; 20 left out | match |
| 6 trains: 6 wrong; 6 left out | 3 pulse, 1 biphasic, 1 cosine, 1 triangle; 0 agree; 6 left out | match |
| 19 with nothing to draw, NeuroConv right on 18; 4 from a stimulus file | 17 + 2 = 19; 16 + 2 = 18; 4. Total 94 outputs, all ABF 2 | match |
| Every ramp came out as flat steps | counted level changes in all 20 drawn outputs: a few jumps per sweep, no slopes | match |
| Two miss the held-level setting | `DM1_0000`, `DM1_0001`, 80 mV apart | match |
| +179 mV recorded, NeuroConv drew −80 mV | 179.3 and −80.0, second sweep of `171117_HFMixFRET.abf` | match |
| `model_vc_ramp.abf`, 50 sweeps, −70 to −80 mV and back | 50 sweeps, 120 ms; NeuroConv flat at −80 from 1.8 ms and −70 from 51.8 ms; recorded current slopes as drawn | match |
| NeuroConv adds a stimulus only if asked; can use a recorded command; groups by repeat and condition | in its source (`stimulus_command`, `stimulus_channel_name`, `repetition`, `condition`) | match |

**Other tools**

| Quoted | Found | Result |
|---|---|---|
| Latest releases: NeuroConv December 2026, NWB GUIDE March 2026, x-to-nwb December 2020 | 2026-12-17; v1.1.0, 2026-03-10; 0.2.2, 2020-12-07 | match |
| NWB GUIDE lists no PatchMaster or ABF | none in `supported_interfaces.json` | match |
| A NeuroConv developer is working on PatchMaster | issue 2289: "I have been working on HEKA PatchMaster" | match |
| A fix to Neo has been proposed | pull request 1963, open | match |
| x-to-nwb: 2x90; stops on leak or averaged traces; ramps start at 0; recorded command for ABF 1 only | README, `DatConverter.py`, `hr_segments.py`, `conversion.py` | match |
| x-to-nwb's packages point to Python 3.8 or older | needs h5py below 3; 2.10.0 has wheels only up to cp38 | match (inferred, as the page says) |
| DANDI's upload skips `.dat` and `.abf` unless told otherwise | `find_dandi_files` drops unrecognized files unless `--allow-any-path` is given | match |
| DANDI requires ID, species, sex, age | critical in NWB Inspector's DANDI settings; cell ID is not on that list | match |
| PatchView exports current-clamp sweeps with stimulus | `PVdat2NWB.py` writes `CurrentClampSeries` and `CurrentClampStimulusSeries`; license BSD 3-Clause | match |

**This tool**

| Quoted | Found | Result |
|---|---|---|
| 30 of 32 public PatchMaster files; 28 of 30 match the limits; 166 of 166 private | the project's records agree with each other; I reran only `Evoked_APs.dat` | consistent, not recomputed |
| All 38 traces of `Evoked_APs.dat` differ; up to 64 mV | 0 of 38 agree; 63.7 mV | match |
| 83 ABF files pass NWB's validator | reran on the 83 existing NWB files: no errors; `Evoked_APs` also passes | match |
| The command-line steps work | ran scan, convert with every option shown, and restore on the simulated fixture: byte-identical; an ABF file is refused without `--unpaired` and converts with it | match |
| First commit December 17, 2026 | GitHub: 2026-12-17T11:41Z | match |

## Not reached or not checkable
- The other 29 public PatchMaster files were not rerun: round trip, limits or validator. The 3 differing traces in `Nov2317A.dat` rest on the project's record.
- The 166 private files cannot be checked by a reader. The page says they are not public.
- I ran NWB Inspector only on the simulated recording with a subject and cell ID (suggestions only), not on all four files the page mentions.
- I did not confirm "NWB and DANDI point people to NeuroConv and NWB GUIDE". My lookups of the NWB and DANDI pages returned nothing usable.
- I did not check HEKA's manual (ramp start, bridge balance) or the claim that PatchMaster Next makes a backup copy when it converts a recording.
- x-to-nwb, NWB GUIDE and PatchView were read, not run.
- I did not test the 2 GB limit, or the page's behavior in a browser.
