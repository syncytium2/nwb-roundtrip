GRANT 4 MISMATCH — missing Grep, Glob; holds no forbidden tools (held: Read, Bash, and the hand-back tool)

I searched with grep inside Bash instead. Nothing in the artifact or sources was changed. All my files are in /private/tmp/claude-501/s/350085445281/scratchpad/round2/work/04 (called WORK below). I came across no earlier review or other role's report.

**Verdict:** I could not break the byte-for-byte claim. Four statements around it do not hold as written: what the PatchMaster tests would catch, what happens to a cut ABF, whose NWB files `export` accepts, and the count of datasets with bad start times.

# Findings

**1. MAJOR. The check said to catch a wrong PatchMaster scale cannot catch most of them.**
- **Where:** docs/review.md:39-40, "A wrong scale would pass the round trip, the rebuild and the validator. Only our own tests, on the simulated file, would catch it." Also docs/validation.md:139-140, "would pass every other check on this page but the tests on the simulated recording."
- **Evidence:** I put wrong scales in a private copy (WORK/scale, the `conversion:` line of src/dat.ts) and ran the tests on each.

| Fault | Result |
|---|---|
| Every current-clamp trace ×10, page rebuilt | **95 of 95 pass** |
| Every sample type except int16 ×10 | **88 of 88 pass** (page tests not run) |
| Voltage-clamp traces ×10 | 1 test fails, as it should |

- **Why:** `describe` shows the fixture is two voltage-clamp int16 traces in amperes with one scale. It holds no volts, current clamp or float32. The public files hold all of those: HEKA_Example_File.dat is 187 current-clamp series, and FMN_DemoData.dat has 16 float32 ones. The fixture was also made by cerebro, the source of the reader code, so it is not an independent reference.
- **Fix:** Say "Our own tests would catch it only for voltage-clamp, 16-bit traces; nothing would catch it for current clamp or for other sample types." Better, also add tests with hand-computed values for a current-clamp trace and a float32 trace. Comparing one public file with HEKA's own export would be stronger still.
- **Verified against a source:** yes.

**2. MAJOR. A cut ABF has its sweeps merged into one, with one made-up command across all of them, and the tool does not say so.**
- **Where:** docs/review.md:75, "An ABF file cut short converts and comes back as it was, and the tool says that it is cut short. Nothing is repaired." README.md:266 is similar.
- **Evidence:** I cut copies of pyABF's 17o05028_ic_steps.abf (16 sweeps of 60,000 samples). All came back byte-identical, but:
  - **Cut inside sweep 11 (WORK/mut/cut10.abf).** The NWB file has one series of 624,744 samples, described as "The whole recording". It also has one command series, "during sweep 1 of 1", over all 624,744 samples. Ten whole sweeps and their steps are gone as sweeps.
  - **Only 513 bytes lost (cut513.abf).** The same happens: 16 sweeps become 1.
  - In both, the only message is that the header counts more samples than the file holds. Nothing says sweeps were merged, though the header states 16.
  - **`verify` never says a file is cut short.** It printed "ok ... identical" for every cut ABF it accepted. docs/review.md:99 tells the reviewer to run `verify` on their own recording.
  - **1 byte lost from the end (cut1.abf):** `convert` says nothing.
  - **385 or 400 bytes lost:** `convert` says "The file has no synch array", which is wrong. The array is there but cut.
- **Cause:** the last return of `sweepsOf` in src/abf.ts. It is reached when the remaining samples are not a whole number of sweeps, and it raises no flag about the header's sweep count.
- **Why the suite misses it:** test/abf.test.ts:132-135 asserts only that the "cut short" message appears. That assertion should be extended to the sweeps and the command.
- **Fix:** Keep the whole sweeps, put the partial one in its own series or the residual, and make no command for a merged stretch. At minimum, flag the merge, have `verify` print the same remarks as `convert`, and correct review.md:75.
- **Verified:** yes.

**3. MAJOR. `export` refuses most NWB files this tool writes, and the reason it gives is false.**
- **Where:** docs/review.md:22, "`export` makes ABF files from anyone's NWB file". README.md:211, "from an NWB file, whoever wrote it".
- **Evidence:** I converted five real recordings with 0.7.1 and exported each NWB file: 17o05028_ic_steps.abf, 05210017_vc_abf1.abf, Evoked_APs.dat, 2026-05-19_001.dat and DemoData.dat.
  - All five were refused.
  - Four said, for example: "no patch-clamp recording in it that an ABF can hold. /acquisition: RoundtripCurrentClampSeries, 16 of them: not a patch-clamp series". The README (line 119) defines that type as "A `CurrentClampSeries` with ...".
  - DemoData.dat holds only `TimeSeries`, so its refusal is fair.
  - The simulated fixture exports, because it gets NWB's plain type.
- **Cause:** src/nwbRead.ts compares exact type names, so any lab's extension of these types is refused too. Plain `PatchClampSeries` is also refused.
- **The check shares the blind spot:** `KINDS` in tools/export_check.py:31 is the same list. "Every patch-clamp series ... is in an ABF" therefore means "of the five exact type names". If an extension type sat beside plain ones, the check would not count it as missing.
- **Who it affects:** a PatchMaster user who wants ABF files. `restore` gives them back a `.dat`.
- **Fix:** Resolve types through the inheritance stored in `/specifications`, in both the exporter and the check. Otherwise state the limit in review.md, README.md and the message.
- **Verified:** yes.

**4. MAJOR. "In six the sweeps' start times are missing, all the same, or closer together than the sweeps are long" is an undercount.**
- **Where:** README.md:26, and the same sentence under "Why" on site/index.html:148.
- **Evidence:** I read the starts and lengths with h5py, counting only recorded samples. By the stated criterion it is eight of eleven:
  - missing: 000008 (NaN)
  - all the same: 000292, 001281, 001545, 001789
  - closer together than the sweeps are long:
    - 001750
    - 000043: one pair, 17.2 s apart with sweeps of 20.55 s
    - 000025: 12 pairs, e.g. a 30 s sweep at 152 s and the next at 172 s, in a file with one electrode
- The README's own table contradicts "six": its 000043 row says "2 sweeps overlap", which makes seven.
- The table's "agree" for 000025 hides its 12 overlaps, because the overlapping sweeps went into different ABF files.
- **Fix:** Say "eight" and name them, or define the criterion that gives six. Note the overlap in the 000025 row. This sentence criticizes other people's public data, so it has to be exact.
- **Verified:** yes.

**5. MINOR. The evidence table does not say that most of the PatchMaster files were run on an older version.**
- **Where:** docs/review.md:25-33, "Every one came back identical."
- **Evidence:** docs/validation.md:46-47 says the 166 were run with 0.1.1 and the twelve of March 2020 with 0.6.0. The page also gives 0.1.1 for the 166. review.md gives no version, so its reader will assume 0.7.1.
- **Fix:** Add "166 of these were run with version 0.1.1 and 12 with 0.6.0; they have not been run again", or run them again.
- **Verified:** yes, against the documents. The recordings are not public.

**6. MINOR. "None" in the README's "Largest change" column is defined slightly too tightly.**
- **Where:** README.md:252, "'None' is under one part in a million of the largest sample."
- **Evidence:** tools/export_check.py allows one part in a million plus two float32 roundings (about 1.24 parts) before it prints "under one part in a million". The export's own tolerance for a command in the epoch table is also one part in a million, while the check compares commands at ten parts in a million (`1e-5`). "pyABF reads each command ... as the NWB file has it" (validation.md:166) gives no tolerance.
- **Fix:** State both tolerances where the agreement is claimed. This matters because validation.md:172-174 reports that a loose tolerance hid the 0.7.0 fault.
- **Verified:** yes, by reading the code. I found no file that exceeds the stated limit.

**7. MINOR. An empty file gets an internal error.**
- **Evidence:** `verify` on a 0-byte `.dat` prints "read 0+256 past end of 0-byte buffer". Every other refusal I triggered was clear.
- **Fix:** Say that the file is empty.

# Checked and found right

- **Public PatchMaster files:** 6 of 6 identical on 0.7.1. Series counts match the table, and so do the SHA-256 prefixes `verify` prints.
- **Altered PatchMaster files:** four cut copies and a header-only file are refused, with a message naming the cut. A copy with 400 bytes appended comes back identical. A text file is refused.
- **Tampering:** with one sample changed in an NWB file, `restore` exits 1 and writes nothing, and `restore_check.py` prints FAILED.
- **Fixture:** `restore_check.py` prints "all comparisons hold", `recipe_check.py` reports identical, and `pynwb-validate` finds no errors. The `convert --time-zone ... --unpaired` form in review.md also works on a `.dat`.
- **Stored instructions:** the written steps come before the script and cover channels that take turns.
- **The export check can fail.** On copies of the 000148 ABF files it passed the untouched set. It failed each single fault: one sample off by one count, one sweep start moved, and one command level changed by about 0.01.
- **000934 exported again:** 48 files, 83 sweeps, all starts compared, "agrees".
- **The 159 sweeps without usable starts:** the total follows from the `.json` files (80+2+14+13+16+28+6).
- **Test count:** 95 pass in my copy. That run also carried the current-clamp scale fault described in the first finding.
- **Candor that holds up:** pyABF not being independent, the bridge balance assumption, the AI readers, and Clampfit not tried are all stated plainly.

# Not checked

- The whole `verify` and `abf_check.py` sets (reserved for role 1), so the 83-file and 1,341-command figures are not confirmed here.
- The page in a browser (reserved for role 10).
- The recordings that are not public: the 166, the twelve, the crashed one and the two ABF 1.84.
- Whether the PatchMaster scales are actually right. I showed only that a wrong one would go unnoticed.
- Big-endian, interleaved and over-2 GB files.
