# Brief for every reviewer, murderboard on nwb-roundtrip 0.7.0

ARTIFACT (what is reviewed). All paths are under the snapshot
/Users/tonydefazio/Developer/nwb-roundtrip-worktrees/murderboard-snapshot (commit 3060bf8):
- docs/review.md: the main deliverable, the guide handed to an external reviewer.
- README.md, docs/validation.md, docs/export-dandi-files.md, docs/demonstration.md,
  docs/demonstration-public-patchmaster.md: what it sends that reviewer to read.
- site/index.html: the public page, live at https://nwb-roundtrip.tonydefazio.com. site/convert.js is a build product of
  src/page.ts (npm run build:page).
The code is in scope only as evidence for what those documents say.

READER. An external reviewer, outside the project, who has not seen it before. The owner has said no more than
"external review", so do not assume a particular person or field beyond that. The subject is patch-clamp recordings.

CONVENTIONS, from the owner's own written rules:
- American spelling in text. Proper names and quotations keep their own.
- "Data" is plural. "Metadata" and "dataset" keep their own grammar.
- Never refer to a thing by a bare enumerated label ("step 4", "option 2"); name it. Numbering a list is fine.
- Dates are written YYYY-MM-DD.
- "Lossless" only for byte-for-byte round trips shown on a real file of that kind; never for `export`.

SOURCES
- The code, tests, tools, spec, schema, fixtures and docs/adr in the snapshot. Its node_modules is installed. Node is `node`.
- Python environment with pynwb, h5py, nwbinspector, neo: ~/.venvs/nwb/bin/python
- The pyABF project, with its 83 ABF files: ~/data/abf-samples/pyABF (source in src/, files in data/abfs/)
- Eleven NWB files from DANDI and ABF files exported from them: /private/tmp/claude-501/s/350085445281/scratchpad/ex
- Public repository: https://github.com/syncytium2/nwb-roundtrip

RULES OF THE ROUND
- Change nothing in the snapshot, the repository or the sources. Write only in your own scratch folder:
  /private/tmp/claude-501/s/350085445281/scratchpad/mb1/<your two-digit role number>
- Do not look for, or read, earlier reviews, session transcripts, or other roles' reports.
- Nothing is sent to any outside service except plain lookups: no posts, issues or uploads, and no personal details.
- Several reviewers share this machine. Only role 1 runs the whole `verify` or `abf_check.py` set; only role 10 starts a
  browser or scripts/site-check.mjs. Others may run single, targeted commands.

REPORT. First line: your GRANT line, as your own instructions say. Then your findings, each with a severity
(blocking / major / minor), the file and line, the quoted text, the evidence (what you ran or read and what came back), and a
suggested fix. Then what you checked and found right. Say what you could not check. If there is nothing to find, say so and
list what you checked. Do not pad. The whole report must be in your final message.
