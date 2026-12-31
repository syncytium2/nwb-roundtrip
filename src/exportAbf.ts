// An NWB file as ABF files, for programs that read ABF. Not a round trip: the ABF files are new, and say so.
// docs/adr/2026-12-19-6ba4-an-nwb-file-is-exported-to-abf-for-programs-that-read-abf-as.md

import { readAbf } from "./abf.ts";
import { commandOf } from "./abfStimulus.ts";
import { factorOf, scaleFactorFor, writeAbf, type OutAbf, type OutChannel, type OutDac } from "./abfWrite.ts";
import { gridOf } from "./grid.ts";
import type { NwbIcephys, NwbSeries } from "./nwbRead.ts";
import { sha256 } from "./platform.ts";

/** The person's answers. Each is asked for only when the file raises it; none has a default. */
export interface ExportChoices {
  samples?: "integers" | "floats";
  shortSweeps?: "keep" | "leave-out";
  /** What the stored numbers are in, by the key the question gives ("response volts x1"), or "as-stated" for all. */
  units?: "as-stated" | Record<string, string>;
  links?: "by-name" | "none";
}

export type SampleChange = Record<string, { integers: number; floats: number }>;

export interface ExportQuestion {
  flag: "sample-format" | "short-sweeps" | "implausible-unit" | "linked-by-name-only" | "unlabeled-series";
  says: string;
  options: string[];
  /** For the sample format: the largest change each choice makes, by unit; null while a unit is open. */
  change?: SampleChange | null;
}

export interface ExportedAbf {
  name: string;
  bytes: Uint8Array;
  /** What the JSON file beside it says. */
  about: Record<string, unknown>;
}

export const UNITS: Record<string, number> = { V: 1, mV: 1e-3, uV: 1e-6, A: 1, mA: 1e-3, uA: 1e-6, nA: 1e-9, pA: 1e-12 };
const abfUnit = (s: NwbSeries) => (s.unit === "volts" ? "mV" : "pA");
const unitKey = (s: NwbSeries) => `${s.role} ${s.unit} x${s.conversion}`;
/** An example for the question, never used unless the person gives it: the unit that makes the largest number an ordinary one. */
const likely = (s: NwbSeries, most: number) => (s.unit === "volts" ? (most >= 1 ? "mV" : "V") : most >= 1 ? "pA" : most >= 1e-3 ? "nA" : "A");
export const say = (x: number) => String(+x.toPrecision(2));

export function sampleQuestion(change: SampleChange | null): ExportQuestion {
  const of = (k: "integers" | "floats") => change === null ? "given once the unit is settled" : Object.entries(change).map(([u, c]) => `${say(c[k])} ${u}`).join(" and ");
  return {
    flag: "sample-format", change,
    says: "The samples are not on a 16-bit grid, so 16-bit integers would round them.",
    options: [
      `--samples integers: every program that reads ABF opens them; the largest change is ${of("integers")}`,
      `--samples floats: 32-bit floats; the largest change is ${of("floats")}. They go in an ABF 2 file; pyABF and Neo read it, and a program written for integers or for ABF 1 may not`,
    ],
  };
}

/** A part of the NWB file exported on its own: the series of one unlabeled group, which a person has said what they are. */
export interface ExportPart {
  /** Goes in the ABF's file name. */
  name: string;
  /** False when the person did not say which clamp: the channel is then "V 0", not "Vm 0". */
  clampKnown: boolean;
  /** Added to the JSON file beside each ABF. */
  about: Record<string, unknown>;
}

/** The same samples with a change of scale, worked out one at a time: a recording is not held twice. */
interface Part { series: NwbSeries; length: number; factor: number; offset: number }

interface Sweep {
  key: string;
  start: number | null;
  sweep: number | null;
  length: number;
  rate: number;
  protocol: string;
  responses: NwbSeries[];
  stimuli: (NwbSeries | null)[];
}

const byName = (a: string, b: string) => a.localeCompare(b, "en", { numeric: true });
/** A name with the words for "response" and "stimulus" taken out: what is left should be the same for a pair. */
const bare = (name: string) => name.toLowerCase().replace(/responses?|stimulus|stimuli|stim|acquisition|injection|series/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");

/** Samples up to the last that is a number; and whether one before it is not. */
function recorded(d: ArrayLike<number>): { length: number; holes: boolean } {
  let length = d.length;
  while (length > 0 && !Number.isFinite(d[length - 1])) length--;
  for (let i = 0; i < length; i++) if (!Number.isFinite(d[i])) return { length, holes: true };
  return { length, holes: false };
}

function largest(d: ArrayLike<number>): number {
  let m = 0;
  for (let i = 0; i < d.length; i++) { const x = Math.abs(d[i]); if (x > m) m = x; }
  return m;
}

export function exportAbf(nwb: NwbIcephys, from: { name: string; sha256: string }, choices: ExportChoices, tool: { name: string; version: string }, only?: ExportPart): { questions: ExportQuestion[] } | { files: ExportedAbf[]; leftOut: string[] } {
  const questions: ExportQuestion[] = [];
  const leftOut = [...nwb.leftOut];
  const ok = nwb.series.filter((s) => {
    const r = recorded(s.data);
    if (r.length === 0 || r.holes) leftOut.push(`${s.path}: ${r.length === 0 ? "every sample is NaN" : "it has NaN between samples, which is not time after the end of a sweep"}`);
    return r.length > 0 && !r.holes;
  });
  const responses = ok.filter((s) => s.role === "response"), stimuli = ok.filter((s) => s.role === "stimulus");
  if (!responses.length) throw new Error(`no patch-clamp recording in it that an ABF can hold.${leftOut.length ? " " + leftOut.slice(0, 3).join("; ") : ""}`);

  // units the numbers cannot be in: no cell sits at 75 V, and no amplifier resolves 10^-13 V
  const odd = new Map<string, { s: NwbSeries; most: number }>();
  for (const s of ok) {
    const most = largest(s.data.subarray(0, recorded(s.data).length)), si = most * Math.abs(s.conversion) + Math.abs(s.offset);
    const [low, high] = s.unit === "volts" ? [1e-5, 2] : [1e-14, 1e-6];
    if (si !== 0 && (si < low || si > high) && !(odd.get(unitKey(s))?.most! >= most)) odd.set(unitKey(s), { s, most });
  }
  const given = choices.units;
  const unitsOpen = [...odd].filter(([k]) => given !== "as-stated" && given?.[k] === undefined);
  for (const [k, u] of Object.entries(given === "as-stated" ? {} : given ?? {})) {
    const s = ok.find((x) => unitKey(x) === k);
    if (!s) throw new Error(`no series in this file is "${k}"; they are ${[...new Set(ok.map(unitKey))].map((x) => `"${x}"`).join(", ")}`);
    if (!(u in UNITS) || u.endsWith("V") !== (s.unit === "volts")) throw new Error(`"${u}" is not a unit for "${k}": give ${s.unit === "volts" ? "V, mV or uV" : "A, mA, uA, nA or pA"}`);
  }
  if (unitsOpen.length) questions.push({
    flag: "implausible-unit",
    says: `The file states a unit its numbers cannot be in. ${unitsOpen.map(([k, { s, most }]) => `"${k}": the largest stored number is ${say(most)}, which as stated is ${say(most * s.conversion + s.offset)} ${s.unit}`).join("; ")}.`,
    options: [...unitsOpen.map(([k, { s, most }]) => `--stored-unit "${k}=${likely(s, most)}" (or another unit): what the stored numbers are in`), "--units-as-stated: write what the file says"],
  });
  const scaleOf = (s: NwbSeries): { factor: number; offset: number } => {
    const u = given !== undefined && given !== "as-stated" ? given[unitKey(s)] : undefined, to = UNITS[abfUnit(s)];
    // written as a division so that a stored millivolt stays the same number
    if (u !== undefined) return { factor: UNITS[u] === to ? 1 : UNITS[u] / to, offset: 0 };
    // a scale kept as a 32-bit float (9.99999996e-13) is the short decimal it was rounded from (1e-12)
    const short = Number(s.conversion.toPrecision(3)), conversion = Math.fround(short) === s.conversion ? short : s.conversion;
    return { factor: Math.abs(conversion / to - 1) < 1e-12 ? 1 : conversion / to, offset: s.offset / to };
  };

  // start times say something only when they differ
  const starts = new Set(responses.map((s) => s.start));
  const timed = responses.every((s) => s.start !== null) && (starts.size > 1 || responses.length === 1);
  const numbered = responses.every((s) => s.sweep !== null);

  // series recorded at once on different electrodes, or the current and the voltage of one, are one sweep
  const sweeps: Sweep[] = [];
  const bySweep = new Map<string, Sweep>();
  for (const r of responses) {
    const length = recorded(r.data).length;
    const at = numbered ? `n${r.sweep}` : timed ? `t${r.start}` : `p${r.path}`;
    const id = `${at}|${r.rate}|${length}|${timed ? r.start : ""}`;
    const have = bySweep.get(id);
    if (have && r.electrode !== null && have.responses.every((x) => x.electrode !== null && (x.electrode !== r.electrode || x.unit !== r.unit))) { have.responses.push(r); continue; }
    const s: Sweep = { key: "", start: timed ? r.start : null, sweep: r.sweep, length, rate: r.rate, protocol: r.protocol.replace(/[\s_-]*\d+$/, "") || r.protocol, responses: [r], stimuli: [] };
    sweeps.push(s);
    if (!have) bySweep.set(id, s);
  }

  // which stimulus goes with which response: sweep number and electrode, or start time and electrode; else names
  const linked = new Map<NwbSeries, NwbSeries>(), used = new Set<NwbSeries>();
  const same = (a: NwbSeries, b: NwbSeries) => a.rate === b.rate && a.data.length === b.data.length && (a.electrode === null || b.electrode === null || a.electrode === b.electrode);
  // a recording that says its clamp comes before one that does not: the second is often the command, recorded
  const link = (test: (r: NwbSeries, s: NwbSeries) => boolean) => { const first = linkAmong(test, (r) => r.type !== "PatchClampSeries"); return first.length ? first : linkAmong(test, () => true); };
  const linkAmong = (test: (r: NwbSeries, s: NwbSeries) => boolean, among: (r: NwbSeries) => boolean) => {
    const open = responses.filter((r) => !linked.has(r) && among(r)), free = stimuli.filter((s) => !used.has(s));
    const pairs: [NwbSeries, NwbSeries][] = [];
    for (const r of open) { const m = free.filter((s) => same(r, s) && test(r, s)); if (m.length === 1 && open.filter((x) => same(x, m[0]) && test(x, m[0])).length === 1) pairs.push([r, m[0]]); }
    return pairs;
  };
  const take = (pairs: [NwbSeries, NwbSeries][]) => { for (const [r, s] of pairs) { linked.set(r, s); used.add(s); } };
  take(link((r, s) => r.sweep !== null && r.sweep === s.sweep));
  if (timed) take(link((r, s) => s.start !== null && Math.abs(r.start! - s.start) < 1e-6 && (r.sweep === null || s.sweep === null)));
  const named = link((r, s) => bare(r.name) !== "" && bare(r.name) === bare(s.name));
  if (named.length && choices.links === undefined) questions.push({
    flag: "linked-by-name-only",
    says: `Nothing but their names says which stimulus goes with ${named.length} of the recordings: "${named[0][0].name}" with "${named[0][1].name}", and so on.`,
    options: ["--link-by-name: the names are right", "--no-link: leave those stimuli out"],
  });
  if (choices.links === "by-name") take(named);
  for (const s of stimuli) if (!used.has(s) && !(choices.links === undefined && named.some(([, x]) => x === s))) leftOut.push(`${s.path}: a stimulus the file links to no recording of its rate and length`);

  // sweeps that were stopped before their planned end
  const short = sweeps.filter((s) => s.responses.some((r) => r.data.length > s.length));
  if (short.length && choices.shortSweeps === undefined) questions.push({
    flag: "short-sweeps",
    says: `${short.length} of ${sweeps.length} sweeps stopped before their planned end; the NWB file fills the rest with NaN, which is not a recording.`,
    options: ["--short-sweeps keep: each with the samples it has, in an ABF with sweeps of that length", "--short-sweeps leave-out"],
  });
  let kept = sweeps;
  if (choices.shortSweeps === "leave-out") {
    kept = sweeps.filter((s) => !short.includes(s));
    for (const s of short) leftOut.push(...s.responses.map((r) => `${r.path}: stopped early; left out by choice`));
    if (!kept.length) throw new Error("every sweep stopped early, and those are left out by choice");
  }
  for (const s of kept) {
    s.responses.sort((a, b) => byName(a.electrode ?? a.path, b.electrode ?? b.path));
    s.stimuli = s.responses.map((r) => {
      const x = linked.get(r);
      if (x && recorded(x.data).length < s.length) { leftOut.push(`${x.path}: it ends before its recording does`); return null; }
      return x ?? null;
    });
    s.key = JSON.stringify([s.rate, s.length, s.protocol, s.responses.map((r, i) => [r.electrode, r.type, s.stimuli[i] !== null])]);
  }
  kept.sort((a, b) => (numbered ? a.sweep! - b.sweep! : timed ? a.start! - b.start! : 0) || byName(a.responses[0].name, b.responses[0].name));
  const runs: Sweep[][] = [];
  for (const s of kept) { const last = runs[runs.length - 1]; if (last && last[0].key === s.key) last.push(s); else runs.push([s]); }

  // the samples: on a 16-bit grid, or the person's choice; and the largest change each choice makes
  const change: SampleChange = {};
  let rounds = false;
  const made = runs.map((run) => {
    const dacs: OutDac[] = [], commands: number[] = [], recordedCommands: number[] = [];
    run[0].stimuli.forEach((s, i) => {
      if (!s) return;
      const dac = dacs.length < 2 ? epochsOf(run.map((x) => part(x.stimuli[i]!, x.length)), abfUnit(s), dacs.length, run[0].rate) : null;
      // in an ABF 1 file pyABF takes the second output's holding level from the first output's second epoch
      if (dac && dacs.length === 1) {
        const [d] = dacs;
        if (d.holding === dac.holding && d.epochs[1]?.level !== d.holding && d.epochs.length < 10) d.epochs.unshift({ level: d.holding, levelInc: 0, duration: 0 });
        if (d.epochs[1]?.level !== dac.holding) { recordedCommands.push(i); return; }
      }
      if (dac) { dacs.push(dac); commands.push(i); } else recordedCommands.push(i);
    });
    const columns = [
      ...run[0].responses.map((r, i) => ({ name: `${r.unit === "volts" ? "V" : "I"}${only?.clampKnown === false ? "" : "m"} ${i}`, unit: abfUnit(r), parts: run.map((x) => part(x.responses[i], x.length)) })),
      ...recordedCommands.map((i) => ({ name: `Cmd ${i}`, unit: abfUnit(run[0].stimuli[i]!), parts: run.map((x) => part(x.stimuli[i]!, x.length)) })),
    ];
    const channels = columns.map((c) => {
      const one = c.parts.every((p) => p.factor === c.parts[0].factor && p.offset === c.parts[0].offset);
      // the grid is sought in the numbers as stored, where a digitizer's steps are whole; failing one scale, in the unit
      const g = gridOf(c.parts.map((p) => (one ? p.series.data.subarray(0, p.length) : valuesOf(p))));
      const f = one ? c.parts[0].factor : 1, o = one ? c.parts[0].offset : 0;
      const scaleFactor = scaleFactorFor(g.step * f), channel: OutChannel = { name: c.name, unit: c.unit, factor: g.step * f, offset: g.base * f + o };
      const read = { factor: factorOf(scaleFactor), offset: Math.fround(channel.offset) };
      const most = (change[c.unit] ??= { integers: 0, floats: 0 });
      let here = 0, hereFloat = 0;
      for (const p of c.parts) for (let i = 0; i < p.length; i++) {
        const x = p.series.data[i], value = x * p.factor + p.offset, count = Math.round(((one ? x : value) - g.base) / g.step);
        here = Math.max(here, Math.abs(count * read.factor + read.offset - value));
        hereFloat = Math.max(hereFloat, Math.abs(Math.fround(value) - value));
      }
      most.integers = Math.max(most.integers, here); most.floats = Math.max(most.floats, hereFloat);
      if (!g.exact) rounds = true;
      return { ...c, channel, one, grid: g, here, hereFloat };
    });
    return { run, channels, dacs, commands };
  });
  if (rounds && choices.samples === undefined) questions.push(sampleQuestion(unitsOpen.length ? null : change));
  if (questions.length) return { questions };

  // asked for only when integers would round, and done whenever the person says it
  const float = choices.samples === "floats";
  const clock = clockOf(nwb.reference);
  const stem = from.name.replace(/\.nwb$/i, ""), digits = Math.max(3, String(made.length).length);
  const files = made.map(({ run, channels, dacs, commands }, k): ExportedAbf => {
    // starts are the file's when it gives them and they leave room for each sweep; else the sweeps are put end to end
    const seconds = run[0].length / run[0].rate, t0 = run[0].start;
    const given = run.every((s) => s.start !== null);
    const real = given && run.every((s, i) => i === 0 || s.start! - run[i - 1].start! >= seconds - 1e-3);
    const when = new Date(clock.wall + (t0 ?? 0) * 1000);
    const p2 = (n: number) => String(n).padStart(2, "0");
    const protocol = run[0].protocol;
    const name = `${stem}_${only ? only.name + "_" : ""}${String(k + 1).padStart(digits, "0")}${protocol ? "_" + protocol.replace(/[^A-Za-z0-9.-]+/g, "_").slice(0, 40) : ""}.abf`;
    const out: OutAbf = {
      float, rate: run[0].rate, channels: channels.map((c) => c.channel), dacs,
      experiment: run[0].responses.every((r) => r.type === "VoltageClampSeries") ? 0 : run[0].responses.every((r) => r.type === "CurrentClampSeries" || r.type === "IZeroClampSeries") ? 1 : 2,
      date: Number(`${when.getUTCFullYear()}${p2(when.getUTCMonth() + 1)}${p2(when.getUTCDate())}`),
      ms: ((when.getUTCHours() * 60 + when.getUTCMinutes()) * 60 + when.getUTCSeconds()) * 1000 + when.getUTCMilliseconds(),
      creator: tool.name, creatorVersion: tool.version, protocol,
      comment: `Made from NWB by ${tool.name}; NOT an original. From ${from.name}`,
      guid: Uint8Array.from(sha256(new TextEncoder().encode(`${from.sha256} ${k} ${float}${only ? ` ${only.name}` : ""}`)).slice(0, 32).match(/../g)!, (h) => parseInt(h, 16)),
      sweeps: run.map((s, i) => ({
        start: real ? s.start! - t0! : i * seconds,
        data: channels.map((c) => {
          const p = c.parts[i];
          if (float) return Float32Array.from({ length: p.length }, (_, j) => p.series.data[j] * p.factor + p.offset);
          return Int16Array.from({ length: p.length }, (_, j) => Math.round(((c.one ? p.series.data[j] : p.series.data[j] * p.factor + p.offset) - c.grid.base) / c.grid.step));
        }),
      })),
    };
    return {
      name, bytes: writeAbf(out),
      about: {
        what: "An ABF file made from an NWB file so that programs that read ABF can open it. It is not an original recording.",
        madeBy: `${tool.name} ${tool.version}`, abf: name,
        nwb: { file: from.name, sha256: from.sha256, identifier: nwb.identifier },
        choices,
        samples: float ? "32-bit floats" : channels.every((c) => c.grid.exact) ? "16-bit integers, on the samples' own grid" : "16-bit integers, rounded",
        startOfFile: `${nwb.reference}${t0 === null ? ", the NWB file's start: it gives no time for each sweep" : ` + ${t0} s`}`,
        sweepStarts: real ? "as the NWB file gives them"
          : given ? "the NWB file's starts are closer together than the sweeps are long, which an ABF cannot hold; the sweeps are placed end to end"
          : "not known: the NWB file gives no start for each sweep, or the same one for all; the sweeps are placed end to end",
        ...(given && !real ? { startsInTheNwbFile: run.map((s) => s.start) } : {}),
        channels: channels.map((c) => ({ name: c.name, unit: c.unit, largestChange: float ? c.hereFloat : c.here, series: c.parts.map((p) => p.series.path) })),
        commandsInEpochTable: dacs.map((d, i) => ({ output: d.name, unit: d.unit, drives: channels[commands[i]].name, series: run.map((s) => s.stimuli[commands[i]]!.path) })),
        notInTheAbf: ["the subject", "electrode and amplifier details", "NWB's tables of sweeps and conditions", "the time zone (see startOfFile)"],
        seriesLeftOut: leftOut,
        ...only?.about,
      },
    };
  });
  return { files, leftOut };

  function part(series: NwbSeries, length: number): Part { return { series, length, ...scaleOf(series) }; }
}

const valuesOf = (p: Part): Float64Array => Float64Array.from({ length: p.length }, (_, i) => p.series.data[i] * p.factor + p.offset);

/** The clock time of an ISO 8601 text, as if it were UTC: an ABF holds the clock and no zone. */
function clockOf(iso: string): { wall: number } {
  const m = /^(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)(?::(\d\d)(?:\.(\d+))?)?/.exec(iso);
  if (!m) throw new Error(`the NWB file's start time "${iso}" is not a date and time`);
  return { wall: Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] ?? 0)) + Math.round(Number(`0.${m[7] ?? 0}`) * 1000) };
}

/**
 * The epoch table that gives these commands, or null when no table of steps does. The table is proved, not trusted: an
 * ABF is made with it, read back with src/abf.ts, and every sample of every sweep compared.
 */
function epochsOf(parts: Part[], unit: string, dac: number, rate: number): OutDac | null {
  const n = parts[0].length, before = Math.floor(n / 64);
  const at = (p: Part, i: number) => p.series.data[i] * p.factor + p.offset;
  const holding = at(parts[0], 0);
  const edges = new Set<number>();
  for (const p of parts) for (let i = 1; i < n; i++) if (p.series.data[i] !== p.series.data[i - 1]) { edges.add(i); if (edges.size > 11) return null; }
  const starts = [before, ...[...edges].sort((a, b) => a - b)];
  if (starts[1] !== undefined && starts[1] < before) return null;
  if (starts[1] === before) starts.shift();
  const epochs = starts.map((s, k) => {
    const first = at(parts[0], s), last = at(parts[parts.length - 1], s);
    return { level: first, levelInc: parts.length > 1 ? (last - first) / (parts.length - 1) : 0, duration: (starts[k + 1] ?? n) - s };
  });
  // pyABF takes an ABF 1 output's holding level from its first epoch; an epoch of no length states it without changing the command
  if (epochs[0].level !== holding) epochs.unshift({ level: holding, levelInc: 0, duration: 0 });
  if (epochs.length > 10) return null;
  const out: OutDac = { name: `Cmd ${dac}`, unit, holding, epochs };
  const trial = readAbf(writeAbf({
    float: false, rate, channels: [{ name: "x", unit: "mV", factor: 1, offset: 0 }], dacs: [out], experiment: 2, date: 20000101, ms: 0,
    creator: "", creatorVersion: "", comment: "", protocol: "", guid: new Uint8Array(16),
    sweeps: parts.map((_, i) => ({ start: (i * n) / rate, data: [new Int16Array(n)] })),
  }));
  const command = commandOf(trial, trial.dacs![0]);
  if ("why" in command) return null;
  const size = Math.max(...parts.map((p) => largest(p.series.data.subarray(0, n)) * Math.abs(p.factor) + Math.abs(p.offset)));
  for (let k = 0; k < parts.length; k++) {
    const c = command.sweep(k);
    for (let i = 0; i < n; i++) if (Math.abs(c[i] - at(parts[k], i)) > size * 1e-6) return null;
  }
  return out;
}
