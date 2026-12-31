// Series that look like recordings from a cell and are not labeled as such: plain TimeSeries with no unit, or with one of
// voltage or current. A person is shown each group of them as a graph with a proposed reading, and says what it is.
// The proposal is never used unless the person confirms it, and nothing is written until every group has an answer.

import { UNITS, exportAbf, sampleQuestion, say, type ExportChoices, type ExportQuestion, type ExportedAbf, type SampleChange } from "./exportAbf.ts";
import { electricalUnit, type NwbIcephys, type NwbSeries, type UnlabeledSeries } from "./nwbRead.ts";

export const RECORDINGS = ["current-clamp", "voltage-clamp", "not-known"] as const;
export type Recording = (typeof RECORDINGS)[number];

/** What a person says a group is. The unit is of the numbers as the file gives them, its own conversion applied. */
export interface Reading { unit: string; recording: Recording; samplesPerSecond: number }
export type Answer = Reading | "leave-out";

export interface UnlabeledGroup {
  /** The names of its series with the sweep's number as "*": one source file and channel. */
  key: string;
  /** What the file says of it: the description, the sweep's number as "*". */
  says: string;
  unit: string;
  rate: number;
  samples: number;
  series: UnlabeledSeries[];
  low: number;
  high: number;
  /** The median of the first sweep. */
  middle: number;
  /** Proposed, never assumed: null where the numbers fit nothing in particular. */
  proposal: { unit: string | null; recording: Recording | null; samplesPerSecond: number };
  /** An earlier group with the same samples but for a scale. */
  sameAs: { key: string; times: number } | null;
}

export interface AnswersFile {
  what: string;
  madeBy: string;
  nwb: { file: string; sha256: string };
  groups: { group: string; answer: Answer | null }[];
}

const SWEEP = /((?:segment|sweep|episode|trial|trace|epoch)s?[\s_:#-]*)\d+/gi;
/** A name or a description with the sweep's own number taken out, and no other number: file 0 and file 1 stay apart. */
function withoutSweep(text: string, name: boolean): string {
  const s = text.replace(SWEEP, "$1*");
  return s !== text || !name || /(?:channel|chan|ch|file|electrode|elec|cell|adc|unit)[\s_:#-]*\d+$/i.test(text) ? s : text.replace(/\d+$/, "*");
}

const value = (s: UnlabeledSeries, i: number) => s.data[i] * s.conversion + s.offset;

function range(s: UnlabeledSeries): [number, number] {
  let low = Infinity, high = -Infinity;
  for (let i = 0; i < s.data.length; i++) { const v = value(s, i); if (v < low) low = v; if (v > high) high = v; }
  return [low, high];
}

/** What the numbers look like. A wrong proposal is seen on the graph: its axes are in the proposed units. */
export function propose(unit: string, rate: number, samples: number, low: number, high: number, middle: number): UnlabeledGroup["proposal"] {
  const most = Math.max(Math.abs(low), Math.abs(high)), stated = electricalUnit(unit);
  const u = stated ? stated
    : middle > -0.12 && middle < -0.03 && most < 0.25 ? "V"
    : middle > -120 && middle < -30 && most < 250 && high - low < 300 ? "mV"
    : most > 1e-13 && most < 1e-6 ? "A"
    : most >= 5 && most < 1e5 && Math.abs(middle) < most / 4 ? "pA"
    : null;
  // an amplifier's samples come thousands to the second; a rate far below that is often per millisecond
  const perMs = rate < 500 && rate * 1000 >= 1000 && samples / rate > 5;
  return { unit: u, recording: u === null ? null : u.endsWith("V") ? "current-clamp" : "voltage-clamp", samplesPerSecond: Number((perMs ? rate * 1000 : rate).toPrecision(9)) };
}

/** k when b is a times k in every sample, to one part in ten thousand of its largest; else null. */
function timesOf(a: UnlabeledGroup, b: UnlabeledGroup): number | null {
  if (a.series.length !== b.series.length || a.samples !== b.samples || a.rate !== b.rate) return null;
  const most = Math.max(Math.abs(a.low), Math.abs(a.high)), mostB = Math.max(Math.abs(b.low), Math.abs(b.high));
  if (!(most > 0) || !(mostB > 0)) return null;
  const k = mostB / most, slack = mostB * 1e-4;
  for (let s = 0; s < a.series.length; s++) for (let i = 0; i < a.samples; i++) if (!(Math.abs(value(b.series[s], i) - value(a.series[s], i) * k) <= slack)) return null;
  return k;
}

export function groupUnlabeled(all: UnlabeledSeries[]): UnlabeledGroup[] {
  const byKey = new Map<string, UnlabeledSeries[]>();
  for (const s of all) {
    const k = JSON.stringify([withoutSweep(s.name, true), withoutSweep(s.description, false), s.unit, s.rate, s.data.length, s.conversion, s.offset]);
    const have = byKey.get(k);
    if (have) have.push(s); else byKey.set(k, [s]);
  }
  const groups: UnlabeledGroup[] = [], names = new Map<string, number>();
  for (const series of byKey.values()) {
    series.sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
    const [s] = series, name = withoutSweep(s.name, true), n = (names.get(name) ?? 0) + 1;
    names.set(name, n);
    let low = Infinity, high = -Infinity;
    for (const x of series) { const [a, b] = range(x); low = Math.min(low, a); high = Math.max(high, b); }
    const sorted = Float64Array.from({ length: s.data.length }, (_, i) => value(s, i)).filter(Number.isFinite).sort(), middle = sorted[sorted.length >> 1] ?? NaN;
    const g: UnlabeledGroup = {
      key: n > 1 ? `${name} (${n})` : name, says: withoutSweep(s.description, false), unit: s.unit, rate: s.rate, samples: s.data.length, series, low, high, middle,
      proposal: propose(s.unit, s.rate, s.data.length, low, high, middle), sameAs: null,
    };
    for (const e of groups) { const k = timesOf(e, g); if (k !== null) { g.sameAs = { key: e.key, times: Number(k.toPrecision(4)) }; break; } }
    groups.push(g);
  }
  return groups;
}

const isObject = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);

/** The answers in a file the review page saved, or a person wrote; an answer that says nothing usable is an error. */
export function readAnswers(text: string): { sha256: string; answers: Map<string, Answer> } {
  const f = JSON.parse(text) as unknown;
  if (!isObject(f) || !isObject(f.nwb) || typeof f.nwb.sha256 !== "string" || !Array.isArray(f.groups)) throw new Error("not a file of answers: it wants nwb.sha256 and groups");
  const answers = new Map<string, Answer>();
  for (const g of f.groups as unknown[]) {
    if (!isObject(g) || typeof g.group !== "string") throw new Error("an answer names no group");
    if (answers.has(g.group)) throw new Error(`"${g.group}" is answered twice`);
    const a = g.answer;
    if (a === null || a === undefined) continue;
    if (a === "leave-out") { answers.set(g.group, a); continue; }
    if (!isObject(a)) throw new Error(`the answer for "${g.group}" is neither a reading nor "leave-out"`);
    const { unit, recording, samplesPerSecond } = a;
    if (typeof unit !== "string" || !Object.hasOwn(UNITS, unit)) throw new Error(`the unit for "${g.group}" is one of ${Object.keys(UNITS).join(", ")}`);
    if (!RECORDINGS.includes(recording as Recording)) throw new Error(`the recording for "${g.group}" is one of ${RECORDINGS.join(", ")}`);
    if (typeof samplesPerSecond !== "number" || !Number.isFinite(samplesPerSecond) || samplesPerSecond <= 0) throw new Error(`samplesPerSecond for "${g.group}" is not a rate`);
    answers.set(g.group, { unit, recording: recording as Recording, samplesPerSecond });
  }
  return { sha256: f.nwb.sha256, answers };
}

/** The series as the person says they are. A start is dropped where the rate was corrected: its seconds are in doubt too. */
function labeled(g: UnlabeledGroup, a: Reading): NwbSeries[] {
  const si = UNITS[a.unit], sameRate = Math.abs(a.samplesPerSecond / g.rate - 1) < 1e-6;
  return g.series.map((s) => ({
    path: s.path, name: s.name, role: "response", unit: a.unit.endsWith("V") ? "volts" : "amperes",
    type: a.recording === "current-clamp" ? "CurrentClampSeries" : a.recording === "voltage-clamp" ? "VoltageClampSeries" : "PatchClampSeries",
    conversion: s.conversion * si, offset: s.offset * si, rate: a.samplesPerSecond, start: sameRate ? s.start : null, sweep: null, electrode: null, protocol: "", data: s.data,
  }));
}

export type Exported = { questions: ExportQuestion[]; groups: UnlabeledGroup[] } | { files: ExportedAbf[]; leftOut: string[] };

/** The labeled series as before, and each unlabeled group on its own as the person says it is. */
export function exportAll(nwb: NwbIcephys, from: { name: string; sha256: string }, choices: ExportChoices, answers: Map<string, Answer>, leaveUnlabeled: boolean, tool: { name: string; version: string }): Exported {
  const groups = groupUnlabeled(nwb.unlabeled);
  for (const k of answers.keys()) if (!groups.some((g) => g.key === k)) throw new Error(`the answers name "${k}", and the file has no such group; they are ${groups.map((g) => `"${g.key}"`).join(", ") || "none"}`);
  const answerOf = (g: UnlabeledGroup): Answer | undefined => answers.get(g.key) ?? (leaveUnlabeled ? "leave-out" : undefined);
  const open = groups.filter((g) => answerOf(g) === undefined);
  const leftOut = groups.filter((g) => answerOf(g) === "leave-out").flatMap((g) => g.series.map((s) => `${s.path}: not labeled as a patch-clamp recording; left out by choice`));
  const responses = nwb.series.some((s) => s.role === "response"), taken = groups.filter((g) => typeof answerOf(g) === "object");
  if (!responses && groups.length) leftOut.push(...nwb.series.map((s) => `${s.path}: a stimulus, and nothing says which unlabeled recording it goes with`));
  if (!responses && groups.length && !open.length && !taken.length) throw new Error("it holds no labeled patch-clamp recording, and its unlabeled series are left out by choice");

  const results: ReturnType<typeof exportAbf>[] = [];
  if (responses || !groups.length) results.push(exportAbf({ ...nwb, leftOut: [...nwb.leftOut, ...leftOut] }, from, choices, tool));
  taken.forEach((g, i) => {
    const a = answerOf(g) as Reading;
    const changed = Math.abs(a.samplesPerSecond / g.rate - 1) >= 1e-6;
    const r = exportAbf(
      { ...nwb, series: labeled(g, a), leftOut: i === 0 && !responses ? [...nwb.leftOut, ...leftOut] : [] }, from,
      // the unit is the person's, seen on the graph, so it is not asked about again
      { ...choices, units: "as-stated" }, tool,
      {
        name: g.key.replace(/\*/g, "").replace(/[^A-Za-z0-9.-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 60) + (sameName(g, taken) ? `_g${groups.indexOf(g) + 1}` : ""),
        clampKnown: a.recording !== "not-known",
        about: {
          choices: { ...(choices.samples ? { samples: choices.samples } : {}), ...(choices.shortSweeps ? { shortSweeps: choices.shortSweeps } : {}) },
          saidByAPerson: {
            what: "The NWB file does not say what these series are. A person said so, having been offered graphs of them.",
            group: g.key, descriptionInTheNwbFile: g.says, answer: a,
            inTheNwbFile: { type: "TimeSeries", unit: g.unit, samplesPerSecond: g.rate },
          },
          ...(changed ? { sweepStarts: "not known: a person corrected the sampling rate, so the NWB file's start times were not relied on; the sweeps are placed end to end" } : {}),
        },
      });
    results.push(r);
  });

  const questions: ExportQuestion[] = [];
  if (open.length) {
    const n = open.reduce((k, g) => k + g.series.length, 0);
    questions.push({
      flag: "unlabeled-series",
      says: `${n} series in ${open.length} group(s) may be recordings from a cell, and the file does not say what they are.\n${open.map((g) => `      "${g.key}": ${describe(g)}`).join("\n")}`,
      options: ["--answers FILE.json: what each group is, as you confirm it on the graphs (see the review page)", "--unlabeled leave-out: export none of them"],
    });
  }
  const change: SampleChange = {};
  let format = false, unitOpen = false;
  for (const r of results) if ("questions" in r) for (const q of r.questions) {
    if (q.flag === "sample-format") {
      format = true;
      if (!q.change) unitOpen = true;
      for (const [u, c] of Object.entries(q.change ?? {})) change[u] = { integers: Math.max(change[u]?.integers ?? 0, c.integers), floats: Math.max(change[u]?.floats ?? 0, c.floats) };
    } else {
      const have = questions.find((x) => x.flag === q.flag);
      if (have) have.says += ` ${q.says}`; else questions.push(q);
    }
  }
  if (format) questions.push(sampleQuestion(unitOpen ? null : change));
  if (questions.length) return { questions, groups: open };
  const done = results as Extract<ReturnType<typeof exportAbf>, { files: unknown }>[];
  return { files: done.flatMap((r) => r.files), leftOut: done.flatMap((r) => r.leftOut) };
}

const plainName = (g: UnlabeledGroup) => g.key.replace(/[^A-Za-z0-9]+/g, "").toLowerCase();
const sameName = (g: UnlabeledGroup, all: UnlabeledGroup[]) => g.key.length > 60 || all.some((x) => x !== g && plainName(x) === plainName(g));

function describe(g: UnlabeledGroup): string {
  const p = g.proposal;
  return `${g.series.length} sweep(s) of ${say(g.samples / g.rate)} s as stated, values ${say(g.low)} to ${say(g.high)}, unit "${g.unit}"; `
    + (p.unit === null ? "the numbers fit no unit in particular" : `may be ${p.recording!.replace("-", " ")} in ${p.unit}${p.samplesPerSecond / g.rate > 2 ? ` at ${p.samplesPerSecond} samples per second` : ""}`);
}
