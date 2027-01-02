// What a file needs from a person before it can be converted, found for every file before any is converted.
//
// A flag is something the recording does not hold and NWB needs (a time zone, a date), or something that stops the
// conversion (a file that cannot be read, an output that exists). Each flag lists its options; one must be chosen for
// each, on the command line or in a fixes file, before anything is written. Nothing is chosen for the person.
// docs/adr/2026-12-18-595f-a-batch-is-scanned-first-and-nothing-is-converted-until-ever.md

import { canPair, layoutOf, pairRows, possiblePairs, type Pair, type PairingFacts } from "./pairing.ts";
import type { Plan } from "./plan.ts";

/** What is said of a file and needs no choice: what its reader remarked on, and an ABF output with no command waveform, and why. */
export function acceptedAsIs(plan: Plan): string[] {
  const said: string[] = [...(plan.remarks ?? [])];
  try {
    const outputs = JSON.parse((plan.stimulusNotes ?? "").replace(/^[^\n]*\n/, "")) as { output: string; name: string; commandSeries: string }[];
    for (const o of outputs) if (o.commandSeries.startsWith("none: ")) said.push(`${o.output} "${o.name}": the NWB file has the epoch table and no command waveform (${o.commandSeries.slice(6)})`);
  } catch { /* no table of outputs: nothing to say */ }
  return said;
}

/** How many ABF outputs had a waveform to draw and have none in the NWB file; an output that was off, or had no epoch on, had nothing to draw. */
export function undrawn(plan: Plan): number {
  return acceptedAsIs(plan).filter((t) => t.includes("no command waveform") && !/waveform is off|no epoch that is on/.test(t)).length;
}

/** What an ABF file cut short still holds of the samples its header counts; held and counted are equal when only bytes after the samples are gone. Null for a whole file. */
export function cutShort(plan: Plan): { held: number; counted: number } | null {
  const said = [plan.summary, ...(plan.remarks ?? [])].join(" ");
  const m = /header counts (\d+) samples and the file holds (\d+)/.exec(said);
  return m ? { held: Number(m[2]), counted: Number(m[1]) } : said.includes("cut short after its samples") ? { held: 1, counted: 1 } : null;
}

export type FlagKind = "no-time-zone" | "no-date" | "cannot-convert" | "output-exists" | "unpaired";

/**
 * A person's choice for one flag. "skip" leaves the file out of the batch; "unpaired" converts it with no stimulus
 * paired with any response.
 */
export type Fix = "skip" | "unpaired" | { utcOffset?: string; timeZone?: string; start?: string; out?: string; pairs?: Pair[] };

export interface Flag {
  flag: FlagKind;
  /** What is wrong, in a sentence. */
  says: string;
  /** Each thing a person can choose, as it is written in a fixes file or on the command line. */
  options: string[];
  /** The choice made; null until one is. */
  fix: Fix | null;
}

/** What is known of one file before it is converted. */
export interface FileFacts {
  file: string;
  /** Where its NWB file would go. */
  out: string;
  outExists: boolean;
  /** The start the file holds, local clock time "YYYY-MM-DDTHH:MM:SS[.mmm]"; null when it holds none. */
  start: string | null;
  /** Why it cannot be converted at all; undefined when it can. */
  error?: string;
  /** What this version leaves out of the NWB file and says so; nothing a person must settle. */
  acceptedAsIs: string[];
  /** Set when a PatchMaster file's numbers disagree with the limits it stores (src/limits.ts): said, and nothing a person must settle. */
  warning?: string;
  /** The file's channels and commands in one line, when there is something a person could pair. */
  layout?: string;
  /** What the file offers for pairing; used to check a pairing, and not written to a fixes file. */
  pairingFacts?: PairingFacts;
}

/** A choice for every file with the same channels and commands, from the fixes file. */
export interface LayoutFix {
  layout: string;
  files: string[];
  options: string[];
  fix: Fix | null;
}

/** Choices that hold for every file of the batch, from the command line. */
export interface ForAll {
  utcOffset?: string;
  timeZone?: string;
  /** Only meaningful for one file. */
  start?: string;
  /** Leave every file unpaired. */
  unpaired?: boolean;
  /** These pairs, for every file. A file that lacks one of the names keeps its flag. */
  pairs?: Pair[];
}

export interface Scanned extends FileFacts {
  flags: Flag[];
}

/** How one file is to be converted once every flag has a fix. */
export type Resolved =
  | { skip: true; why: string }
  | { skip: false; out: string; utcOffset: string; timeZone?: string; start?: string; pairs?: Pair[] };

export const OFFSET = /^[+-]\d\d:\d\d$/;
export const START = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?$/;

/** Whether the name is a time zone this computer's database knows, e.g. "America/New_York". */
export function isTimeZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/** The zone's offset from UTC at an instant, in minutes east. */
function offsetMinutesAt(zone: string, instantMs: number): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(new Date(instantMs));
  const n = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  const wall = Date.UTC(n("year"), n("month") - 1, n("day"), n("hour"), n("minute"), n("second"));
  return Math.round((wall - Math.floor(instantMs / 1000) * 1000) / 60000);
}

const asOffset = (minutes: number) => `${minutes < 0 ? "-" : "+"}${String(Math.floor(Math.abs(minutes) / 60)).padStart(2, "0")}:${String(Math.abs(minutes) % 60).padStart(2, "0")}`;

/**
 * The UTC offset of a clock time in a zone: the offset for which that instant, in that zone, reads as that clock time.
 * A clock time the zone never showed (the hour skipped when clocks go forward) or showed twice (the hour repeated when
 * they go back) has no single answer, and none is picked.
 */
export function offsetIn(zone: string, localStart: string): { offset: string } | { why: string } {
  if (!isTimeZone(zone)) return { why: `"${zone}" is not a time zone name this computer knows (the form is America/New_York)` };
  const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)/.exec(localStart);
  if (!m) return { why: `"${localStart}" is not a clock time` };
  const wall = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
  const day = 24 * 3600 * 1000;
  const candidates = [...new Set([-day, 0, day].map((d) => offsetMinutesAt(zone, wall + d)))];
  const fit = candidates.filter((o) => offsetMinutesAt(zone, wall - o * 60000) === o);
  if (fit.length === 1) return { offset: asOffset(fit[0]) };
  if (fit.length === 0) return { why: `${localStart} did not happen in ${zone}: clocks went forward past it. Give the offset itself` };
  return { why: `${localStart} happened twice in ${zone}, when clocks went back (${fit.map(asOffset).join(" and ")}). Give the offset itself` };
}

/** This computer's own zone. Offered to the person as a possibility; never used unless they choose it. */
export const thisComputersZone = (): string | null => {
  try {
    return new Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
};

const fixFor = (fixes: Scanned[] | undefined, file: string, flag: FlagKind): Fix | null =>
  fixes?.find((f) => f.file === file)?.flags.find((g) => g.flag === flag)?.fix ?? null;

/**
 * The flags of each file, each with the fix already chosen for it (from the command line, which holds for every file,
 * or from a fixes file, which holds for one) or null.
 */
export function scan(facts: FileFacts[], forAll: ForAll, fixes?: Scanned[], localZone: string | null = thisComputersZone(), layoutFixes?: LayoutFix[]): Scanned[] {
  return facts.map((f) => {
    const flags: Flag[] = [];
    if (f.error !== undefined) {
      flags.push({
        flag: "cannot-convert", says: `It cannot be converted: ${f.error}`,
        options: [`"skip": leave this file out of the batch`],
        fix: fixFor(fixes, f.file, "cannot-convert"),
      });
      return { ...f, flags };
    }
    let start = f.start;
    if (start === null) {
      const fix = fixFor(fixes, f.file, "no-date") ?? (forAll.start !== undefined && facts.length === 1 ? { start: forAll.start } : null);
      flags.push({
        flag: "no-date", says: "The file does not say when it was recorded, and NWB requires a start time.",
        options: [`{"start": "YYYY-MM-DDTHH:MM:SS"}: when the recording began, by the rig's clock`, `"skip": leave this file out of the batch`],
        fix,
      });
      if (fix !== null && typeof fix !== "string" && fix.start !== undefined) start = fix.start;
    }
    const own = fixFor(fixes, f.file, "no-time-zone");
    const zoneFix = own ?? (forAll.utcOffset !== undefined ? { utcOffset: forAll.utcOffset } : forAll.timeZone !== undefined ? { timeZone: forAll.timeZone } : null);
    const hint = localZone !== null && start !== null ? offsetIn(localZone, start) : null;
    flags.push({
      flag: "no-time-zone",
      says: "The file stores the rig computer's clock time with no time zone, and NWB requires one. It is not guessed.",
      options: [
        `{"utcOffset": "-05:00"}: the rig clock's offset from UTC when this was recorded (for every file: --utc-offset -05:00)`,
        `{"timeZone": "America/New_York"}: where the rig is; the offset is worked out for this recording's date, daylight saving included (for every file: --time-zone America/New_York)`,
        ...(hint !== null && "offset" in hint ? [`this computer is in ${localZone}, which gives ${hint.offset} for this recording${f.start === null ? "" : ` (${start!.slice(0, 10)})`}; that is used only if you choose it`] : []),
        `"skip": leave this file out of the batch`,
      ],
      fix: zoneFix,
    });
    if (f.outExists) {
      flags.push({
        flag: "output-exists", says: `${f.out} exists, and no file is ever replaced.`,
        options: [`{"out": "OTHER.nwb"}: write this file's NWB somewhere else`, `"skip": leave this file out of the batch`],
        fix: fixFor(fixes, f.file, "output-exists"),
      });
    }
    if (canPair(f.pairingFacts)) {
      const layout = f.layout ?? layoutOf(f.pairingFacts);
      flags.push({
        flag: "unpaired",
        says: `The file does not say which recorded channel a stimulus drove, and it is not guessed. This file has ${layout}.`,
        options: pairingOptions(f.pairingFacts),
        fix: fixFor(fixes, f.file, "unpaired") ?? layoutFixes?.find((l) => l.layout === layout)?.fix ?? (forAll.pairs !== undefined ? { pairs: forAll.pairs } : forAll.unpaired ? "unpaired" : null),
      });
    }
    return { ...f, flags };
  });
}

/** The choices for the pairing flag of a file, with the file's own names. */
export function pairingOptions(p: PairingFacts): string[] {
  const possible = possiblePairs(p);
  return [
    `{"pairs": [${JSON.stringify(possible[0])}]}: which channel is the response and what drove it; a pair for each cell recorded. A stimulus is a command made from the protocol (stimulus_command) or a recorded channel that monitored it (stimulus_channel_name)`,
    ...(possible.length > 1 ? [`the pairs this file allows: ${possible.map((x) => `"${x.response_channel_name}" with ${x.stimulus_command !== undefined ? `command "${x.stimulus_command}"` : `channel "${x.stimulus_channel_name}"`}`).join("; ")}`] : []),
    `"unpaired": convert it with no stimulus paired with any response (for every file: --unpaired)`,
    `"skip": leave this file out of the batch`,
  ];
}

/** The files that share channels and commands, so that one choice can cover them: the "layouts" of a fixes file. */
export function layouts(scanned: Scanned[]): LayoutFix[] {
  const out: LayoutFix[] = [];
  for (const s of scanned) {
    const g = s.flags.find((x) => x.flag === "unpaired");
    if (!g || !s.pairingFacts) continue;
    const layout = s.layout ?? layoutOf(s.pairingFacts);
    const have = out.find((l) => l.layout === layout);
    if (have) have.files.push(s.file);
    else out.push({ layout, files: [s.file], options: g.options, fix: null });
  }
  return out;
}

/**
 * What to do with one scanned file, or what still stands in the way: a flag with no fix, or a fix that does not work
 * (a zone name nobody knows, a clock time that zone showed twice).
 */
export function resolve(s: Scanned): Resolved | { unsettled: string[] } {
  const unsettled: string[] = [];
  const skipped = s.flags.find((g) => g.fix === "skip");
  if (skipped) return { skip: true, why: `left out by choice (${skipped.flag})` };
  let start: string | undefined;
  let out = s.out;
  let utcOffset: string | undefined;
  let timeZone: string | undefined;
  let pairs: Pair[] | undefined;
  for (const g of s.flags) {
    if (g.fix === null || g.fix === "skip") {
      unsettled.push(`${g.flag}: ${g.says}`);
      continue;
    }
    if (g.fix === "unpaired") {
      if (g.flag !== "unpaired") unsettled.push(`${g.flag}: "unpaired" is a choice for the pairing only`);
      continue;
    }
    if (g.flag === "unpaired") {
      const rows = Array.isArray(g.fix.pairs) ? pairRows(s.pairingFacts, g.fix.pairs) : { why: `the fix wants {"pairs": [...]} or "unpaired"` };
      if ("why" in rows) unsettled.push(`unpaired: ${rows.why}`);
      else pairs = g.fix.pairs;
    }
    if (g.flag === "cannot-convert") unsettled.push(`${g.flag}: the only choice is "skip"`);
    if (g.flag === "no-date") {
      if (g.fix.start === undefined || !START.test(g.fix.start)) unsettled.push(`no-date: the fix wants {"start": "YYYY-MM-DDTHH:MM:SS"}`);
      else start = g.fix.start;
    }
    if (g.flag === "output-exists") {
      if (g.fix.out === undefined || g.fix.out === s.out) unsettled.push(`output-exists: the fix wants {"out": "OTHER.nwb"}, a file that does not exist`);
      else out = g.fix.out;
    }
    if (g.flag === "no-time-zone") {
      if (g.fix.utcOffset !== undefined) {
        if (!OFFSET.test(g.fix.utcOffset)) unsettled.push(`no-time-zone: an offset has the form -05:00, not "${g.fix.utcOffset}"`);
        else utcOffset = g.fix.utcOffset;
      } else if (g.fix.timeZone !== undefined) {
        const when = s.start ?? start;
        if (when === undefined) unsettled.push(`no-time-zone: the offset of ${g.fix.timeZone} cannot be worked out until the file's date is given`);
        else {
          const got = offsetIn(g.fix.timeZone, when);
          if ("why" in got) unsettled.push(`no-time-zone: ${got.why}`);
          else [utcOffset, timeZone] = [got.offset, g.fix.timeZone];
        }
      } else unsettled.push(`no-time-zone: the fix wants {"utcOffset": "-05:00"} or {"timeZone": "America/New_York"}`);
    }
  }
  if (unsettled.length || utcOffset === undefined) return { unsettled: unsettled.length ? unsettled : ["no-time-zone: no fix"] };
  return { skip: false, out, utcOffset, timeZone, start, ...(pairs ? { pairs } : {}) };
}

export const describePairs = (pairs: Pair[]): string =>
  pairs.map((x) => `"${x.response_channel_name}" driven by ${x.stimulus_command !== undefined ? `command "${x.stimulus_command}"` : `channel "${x.stimulus_channel_name}"`}`).join("; ");

/**
 * The scan as a person reads it: each file, what is flagged, the choices, and what is accepted as it is. A kind of
 * flag is explained in full the first time it appears; after that only what differs for the file is repeated.
 */
export function report(scanned: Scanned[]): string {
  const lines: string[] = [];
  const explained = new Set<FlagKind>();
  for (const s of scanned) {
    const r = resolve(s);
    lines.push(`${s.file}`);
    if ("unsettled" in r) {
      for (const g of s.flags) {
        const settled = g.fix !== null && !r.unsettled.some((u) => u.startsWith(g.flag + ":"));
        lines.push(`  ${settled ? "settled" : "FLAG   "} ${g.flag}: ${settled || !explained.has(g.flag) || g.flag === "output-exists" || g.flag === "cannot-convert" || g.flag === "unpaired" ? g.says : ""}${settled ? ` Chosen: ${JSON.stringify(g.fix)}` : ""}`);
        if (!settled) {
          for (const u of r.unsettled.filter((u) => u.startsWith(g.flag + ":") && !u.endsWith(g.says))) lines.push(`      ${u.slice(g.flag.length + 2)}`);
          const first = !explained.has(g.flag);
          explained.add(g.flag);
          if (!first) lines.push(`      the choices are as for the first file with this flag`);
          for (const o of g.options) if (first || o.startsWith("this computer") || o.startsWith("the pairs this file allows") || o.startsWith(`{"pairs"`)) lines.push(`      - ${o}`);
        }
      }
    } else if (r.skip) lines.push(`  left out: ${r.why}`);
    else lines.push(`  ready: -> ${r.out}, times as UTC${r.utcOffset}${r.timeZone ? ` (${r.timeZone} on that date)` : ""}${r.start ? `, start ${r.start} as given` : ""}${r.pairs ? `, paired: ${describePairs(r.pairs)}` : s.flags.some((g) => g.flag === "unpaired") ? ", left unpaired" : ""}`);
    for (const a of s.acceptedAsIs) lines.push(`  to know: ${a}`);
    if (s.warning) lines.push(`  WARNING: ${s.warning}`);
  }
  const shared = layouts(scanned.filter((s) => "unsettled" in resolve(s))).filter((l) => l.files.length > 1);
  for (const l of shared) lines.push(`${l.files.length} files have the same channels and commands (${l.layout}): one choice under "layouts" in the fixes file covers them all.`);
  return lines.join("\n");
}
