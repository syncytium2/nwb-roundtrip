# Follow-up pass: are the findings fixed?

Read this whole brief before running anything. Your shell starts in a folder you must not read; go straight to the paths here.

This is not a new review. Three rounds of eleven reviewers read earlier states of nwb-roundtrip's documents and page. You are
given their reports and the state after the last fixes, and you say what became of each finding.

- THE FIXED STATE: /private/tmp/claude-501/s/350085445281/scratchpad/follow/artifact (docs/review.md first; also README.md, docs/status.md, docs/validation.md,
  docs/export-dandi-files.md, docs/demonstration*.md, site/index.html, and the code, tools and tests behind them).
- THE REPORTS: /private/tmp/claude-501/s/350085445281/scratchpad/follow/reports : 01 to 11 at the top are the first round, round-2/ and round-3/ the others. Your message
  says which are yours.
- Sources: the original recordings and exports are under /private/tmp/claude-501/s/350085445281/scratchpad/round3/sources ; pyABF at ~/data/abf-samples/pyABF ; Python at
  ~/.venvs/nwb/bin/python.

For EVERY finding in your reports, give one row: report and finding (named in a few words, not by number alone) | severity as
reported | verdict | evidence in the fixed state (file and line, or the command and what came back).
The verdicts: fixed; partly fixed (say what is left); not fixed; moved (the same fault is now somewhere else); superseded (the
text it was about is gone). Check each against the fixed state itself: do not take a commit message or a comment as evidence.
Where a fix states a new number or fact, check that too. If a fix made something worse or wrong, list it apart as NEW, with a
severity.

Known, and not to be counted as unfixed: the owner has no written rule on date formats; whether the 12 recordings are among the
166 is for the owner to say; running pyHEKA needs the owner's permission.

Rules: change nothing in the fixed state or the sources; write only in your work folder. Do not read
/Users/tonydefazio/Developer/nwb-roundtrip* . Send nothing to any outside service except plain lookups. Do not start a browser.
Run targeted commands, not the whole 83-file sets. If a command is refused, do not work around it; say so.

Your final message: the table, then NEW faults, then the counts of each verdict by severity.
