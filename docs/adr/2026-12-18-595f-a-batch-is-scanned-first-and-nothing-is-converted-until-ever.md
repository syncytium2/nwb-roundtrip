# ADR 2026-12-18-595f: A batch is scanned first and nothing is converted until every flag has the person's fix

Status: Accepted, 2026-12-18

Decided by Tony DeFazio, 2026-12-18: "Require utc. Flag the first time to the user. Give them the options. For a
batch, scan the files for these flags and get the user to commit to a fix first for each. For v0 accept as is. State
this clearly on the site. Abf works round trip but nwb lacks the bonus waveform."

It carries out points 1 and 2 of
[the decision of the same day](2026-12-18-fe3f-the-questions-open-on-2026-12-18-are-settled-as-recommended.md) and
adds the scan.

## Context

A recording holds no time zone, and NWB requires one. Some old ABF files hold no date either. Until now `convert`
took one file and stopped with a one-line error when `--utc-offset` was missing. A person converting a folder would
meet the same stop file after file, and a problem in file 40 only after 39 were written.

## Decision

1. **The time zone is required and is the person's to give.** Without one, `convert` converts nothing, says why, and
   lists the choices: the offset itself (`--utc-offset -05:00`), or the place (`--time-zone America/New_York`), from
   which the offset is worked out for each recording's own date. A clock time the place showed twice or never (the
   hours around a daylight-saving change) is not decided for the person: it stays a flag and wants the offset.
   The converting computer's own zone is shown as a possibility, with the offset it would give, and is used only if
   the person chooses it.
2. **A flag is something a file needs from a person before it can be converted**: no time zone, no date, a file that
   cannot be converted, an output file that already exists. Each flag carries its options.
3. **A batch is scanned first.** `convert` given several files looks at all of them before writing anything. While
   any flag of any file has no fix, nothing is converted. A fix is given for every file on the command line, or for
   one file in a fixes file that `scan FILE... -o FIXES.json` writes for the person to fill in. Leaving a file out is
   a fix the person chooses ("skip"); the batch never drops a file on its own.
4. **A kind of flag is explained in full the first time it appears** in a scan; after that only what differs for the
   file is repeated.
5. **Version 0 takes ABF commands as they are**: steps only. That the round trip works for ABF files while the NWB
   file lacks the command waveform for other protocols is stated at the top of the README, and per output by `scan`
   and `convert` ("as it is"), with the reason. It is not a flag: there is nothing for the person to choose.

## Consequences

- A batch of a hundred files stops once, before any file is written, with every problem listed.
- A fixes file is a record of what the person chose for each file. It is theirs; the tool never writes into one that
  exists.
- A place name depends on the time-zone database of the converting computer. The NWB file's notes record the place
  given and the offset used.
- "The site": this repository is private and has no public page yet, so the README is where it is stated. A public
  page must say the same in its first screen.
