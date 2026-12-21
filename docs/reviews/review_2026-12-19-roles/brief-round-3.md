# Brief for every reviewer: nwb-roundtrip 0.7.1

Read this whole brief before you run anything. Your shell starts in a folder you must NOT read (see the rules): go straight to
the artifact folder named here, and do not run `git`, `ls` or anything else where you start.

ARTIFACT (what is reviewed), under /private/tmp/claude-501/s/350085445281/scratchpad/round3/artifact :
- docs/review.md: the main deliverable, the guide handed to an external reviewer.
- README.md, docs/status.md, docs/validation.md, docs/export-dandi-files.md, docs/demonstration.md,
  docs/demonstration-public-patchmaster.md, docs/demonstration-zenodo-patchmaster.md: what it sends that reviewer to read.
- site/index.html: the public page. site/convert.js is a build product of src/page.ts (npm run build:page).
The code is in scope only as evidence for what those documents say. This is version 0.7.1, not published yet: the page at
https://nwb-roundtrip.tonydefazio.com and the public repository https://github.com/syncytium2/nwb-roundtrip still hold
0.7.0. That difference alone is not a finding.

READER. An external reviewer, outside the project, who has not seen it before. The owner has said no more than
"external review", so do not assume a particular person or field beyond that. The subject is patch-clamp recordings.

CONVENTIONS, from the owner's own written rules:
- American spelling in text. Proper names and quotations keep their own.
- "Data" is plural. "Metadata" and "dataset" keep their own grammar.
- Never refer to a thing by a bare enumerated label ("step 4", "option 2"); name it. Numbering a list is fine.
- "Lossless" only for byte-for-byte round trips shown on a real file of that kind; never for `export`.

SOURCES
- The code, tests, tools, spec, schema, fixtures and docs/adr in the artifact folder. Its node_modules is installed.
- Python with pynwb, h5py, nwbinspector, neo: ~/.venvs/nwb/bin/python
- The pyABF project, with its 83 ABF files: ~/data/abf-samples/pyABF (source in src/, files in data/abfs/)
- /private/tmp/claude-501/s/350085445281/scratchpad/round3/sources/dandi : eleven NWB files from DANDI. sources/abf-from-dandi : the 113 ABF files 0.7.1 made of ten of them.
- /private/tmp/claude-501/s/350085445281/scratchpad/round3/sources/patchmaster : the six public PatchMaster files of
  docs/demonstration-public-patchmaster.md; its folder zenodo holds the 26 of docs/demonstration-zenodo-patchmaster.md.

RULES OF THE ROUND
- Change nothing in the artifact folder or the sources. Write only in /private/tmp/claude-501/s/350085445281/scratchpad/round3/work/<your two-digit role number>
- Read nothing else under /private/tmp/claude-501/s/350085445281/scratchpad/ , nothing in
  /Users/tonydefazio/Developer/nwb-roundtrip* , and no earlier review, session transcript or other role's report. If you
  come across one, stop reading it and say so in your report.
- Nothing is sent to any outside service except plain lookups: no posts, issues or uploads, and no personal details. If a
  command is refused, do not work around it; say what you could not check.
- Several reviewers share this machine. Only role 1 runs the whole `verify` or `abf_check.py` set; only role 10 starts a
  browser or scripts/site-check.mjs. Others may run single, targeted commands. Stop only what you started.

REPORT. First line: your GRANT line, as your own instructions say. Then your findings, each with a severity
(blocking / major / minor), the file and line, the quoted text, the evidence (what you ran or read and what came back), and a
suggested fix. Then what you checked and found right. Say what you could not check. If there is nothing to find, say so and
list what you checked. Do not pad. The whole report must be in your final message.
