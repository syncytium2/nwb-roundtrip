// The converter in the page: a Web Worker, built by scripts/build-page.mjs into site/convert.js.
//
// The page hands it one recording (the demonstration's simulated file, or files the person chose on their own
// computer; nothing is uploaded) and the person's answers. It runs the same scan the command runs (src/batch.ts):
// until every flag has an answer it converts nothing and sends back the questions. Then it writes the NWB file with
// the same converter, in memory, rebuilds the original from that NWB file alone, and compares. What it sends back
// for the three panels is read from the three files themselves: the original, the NWB file, the rebuilt file.

import { gatherSegment, rangesOf, swapped, type Segment } from "./byteMap.ts";
import { acceptedAsIs, cutShort, resolve, scan, thisComputersZone, undrawn, type FileFacts, type Flag } from "./batch.ts";
import { canPair, layoutOf, possiblePairs, type Pair } from "./pairing.ts";
import { limitWarning, type LimitWarning } from "./limits.ts";
import { partsAmong } from "./parts.ts";
import type { Plan } from "./plan.ts";
import { h5wasm, readFile, removeFile, uuid, workPath } from "./platform.ts";
import { asTyped, nwbToOriginal, planOf, sha256, toNwb, VERSION } from "./nwb.ts";

export interface Request {
  id: number;
  files: { name: string; bytes: ArrayBuffer }[];
  answers: { utcOffset?: string; timeZone?: string; start?: string; pair?: Pair | "unpaired" };
}

/** Something a person must answer before the file is converted: a flag of the scan, with what the page needs to ask it. */
export interface Question {
  flag: Flag["flag"];
  says: string;
  /** no-time-zone: this computer's zone, offered and never used unless chosen. */
  computerZone?: string | null;
  /** unpaired: each pair the file allows. */
  pairs?: Pair[];
  layout?: string;
}

/**
 * The sweeps of one channel, drawn over each other: each as the envelope of its samples (for each column the least and the
 * greatest value, in `unit`).
 */
export interface Trace { label: string; unit: string; seconds: number; sweeps: { lo: number[]; hi: number[] }[] }

export interface Panels {
  version: string;
  original: {
    name: string; size: number; sha256: string; summary: string; start: string | null; device: string;
    kinds: string[]; series: number; electrodes: string[]; sampleBytes: number; otherBytes: number; residualNote: string;
    notes: string[]; stimulus: number; annotations: number; amplifierSettings: number; acceptedAsIs: string[];
    /** ABF outputs that had a waveform and were not drawn. */
    undrawn: number; cutShort: { held: number; counted: number } | null; patchMaster: boolean;
    /** PatchMaster: how many traces were compared with the limits stored for them, and what to say when some differ. */
    limits: { compared: number; none: number } | null; warning: LimitWarning | null;
    companions: { name: string; size: number }[]; notTaken: string[];
    /** For each of `bins` equal stretches of the file, the share of its bytes that are samples. */
    strip: number[]; trace: Trace | null;
  };
  nwb: {
    size: number; tree: { path: string; what: string }[]; trace: Trace | null; start: string; timeChosen: string;
    paired: string;
  };
  rebuilt: {
    name: string; size: number; sha256: string; same: boolean; differing: number; strip: number[]; trace: Trace | null;
    companions: { name: string; size: number; same: boolean }[];
  };
}

export type Reply =
  | { id: number; kind: "progress"; say: string }
  | { id: number; kind: "questions"; name: string; questions: Question[] }
  | { id: number; kind: "done"; panels: Panels; nwb: ArrayBuffer; nwbName: string; rebuilt: { name: string; bytes: ArrayBuffer }[] }
  | { id: number; kind: "error"; message: string };

const COLUMNS = 320;
const BINS = 240;

/** NWB's unit as a person reads a patch-clamp trace. */
function display(unit: string): { unit: string; factor: number } {
  if (unit === "volts") return { unit: "mV", factor: 1e3 };
  if (unit === "amperes") return { unit: "pA", factor: 1e12 };
  return { unit, factor: 1 };
}

/** At most this many sweeps are drawn. */
const SWEEPS = 40;

/**
 * The first series and the others of its channel: the same type, unit, rate, length and electrode, in the file's order.
 * For a step family, the family.
 */
function familyOf(series: Plan["series"]): Plan["series"] {
  const key = (s: Plan["series"][number]) => [s.type, s.unit, s.rate, s.segment.count, s.electrode ?? ""].join("|");
  return series.length ? series.filter((s) => key(s) === key(series[0])).slice(0, SWEEPS) : [];
}

const labelOf = (names: string[]) => names.length > 1 ? `${names[0]} to ${names[names.length - 1]} (${names.length} sweeps)` : names[0] ?? "";

function envelope(values: ArrayLike<number>, conversion: number, offset: number, unit: string): { lo: number[]; hi: number[] } {
  const d = display(unit);
  const lo: number[] = [], hi: number[] = [];
  const n = values.length;
  const columns = Math.min(COLUMNS, n);
  for (let c = 0; c < columns; c++) {
    let a = Infinity, b = -Infinity;
    for (let i = Math.floor((c * n) / columns); i < Math.floor(((c + 1) * n) / columns); i++) {
      const v = (values[i] * conversion + offset) * d.factor;
      if (Number.isFinite(v)) { if (v < a) a = v; if (v > b) b = v; }
    }
    lo.push(a === Infinity ? NaN : a);
    hi.push(b === -Infinity ? NaN : b);
  }
  return { lo, hi };
}

/** The trace of a series, read from a file's bytes by the byte map (the original, or the file rebuilt). */
function traceFromBytes(file: Uint8Array, family: Plan["series"]): Trace | null {
  if (!family.length) return null;
  const sweeps = family.map((s) => {
    const seg: Segment = s.segment;
    return envelope(asTyped(swapped(gatherSegment(file, seg), seg.bytesPerSample, seg.littleEndian), s.dtype), s.conversion, s.offset, s.unit);
  });
  const first = family[0];
  return { label: labelOf(family.map((s) => s.name)), unit: display(first.unit).unit, seconds: first.segment.count / first.rate, sweeps };
}

function stripOf(size: number, segments: readonly Segment[]): number[] {
  const samples = new Float64Array(BINS);
  const per = size / BINS;
  for (const s of segments) {
    for (const [at, length] of rangesOf(s)) {
      for (let p = at, end = at + length; p < end;) {
        const bin = Math.min(BINS - 1, Math.floor(p / per));
        const stop = Math.min(end, (bin + 1) * per);
        samples[bin] += stop - p;
        p = Math.max(stop, p + 1);
      }
    }
  }
  return Array.from(samples, (x) => Math.min(1, x / per));
}

const kindOf = (s: Plan["series"][number]) =>
  `${s.type} in ${s.unit}, ${s.dtype === "<h" ? "16-bit integers" : s.dtype === "<i" ? "32-bit integers" : s.dtype === "<f" ? "32-bit floats" : "64-bit floats"}, ${+s.rate.toPrecision(7)} Hz`;

type H5Group = InstanceType<typeof h5wasm.Group>;
type H5Dataset = InstanceType<typeof h5wasm.Dataset>;

/** What the NWB file holds, read back from it: its main groups, and the first series' trace. */
function readNwb(path: string, family: string[]): { tree: Panels["nwb"]["tree"]; trace: Trace | null; start: string } {
  const f = new h5wasm.File(path, "r");
  try {
    const tree: Panels["nwb"]["tree"] = [];
    const keys = (g: H5Group) => g.keys();
    const group = (p: string) => f.get(p) as H5Group | null;
    const acq = group("acquisition");
    if (acq) {
      const names = keys(acq);
      const typeOf = (n: string) => String((f.get(`acquisition/${n}`) as H5Group).attrs.neurodata_type?.value);
      const tags = names.filter((n) => typeOf(n) === "AnnotationSeries");
      tree.push({ path: "/acquisition", what: `${names.length - tags.length} series of recorded samples, stored as the original stored them${tags.length ? ", and the tags the experimenter typed" : ""}` });
      for (const n of names.slice(0, 3)) {
        const d = f.get(`acquisition/${n}/data`) as H5Dataset | null;
        const type = (f.get(`acquisition/${n}`) as H5Group).attrs.neurodata_type?.value;
        tree.push({ path: `/acquisition/${n}`, what: `${type}${d ? `, ${d.shape?.[0] ?? 0} samples` : ""}` });
      }
      if (names.length > 3) tree.push({ path: "/acquisition/…", what: `${names.length - 3} more` });
    }
    const stim = group("stimulus/presentation");
    if (stim && keys(stim).length) tree.push({ path: "/stimulus/presentation", what: `${keys(stim).length} command series made from the protocol, marked as made` });
    const icephys = group("general/intracellular_ephys");
    const electrodes = icephys ? keys(icephys).filter((k) => (icephys.get(k) as H5Group).attrs?.neurodata_type?.value === "IntracellularElectrode").length : 0;
    if (icephys && electrodes) tree.push({ path: "/general/intracellular_ephys", what: `${electrodes} electrode(s)` });
    const o = group("general/original_file");
    if (o) {
      const residual = o.get("residual") as H5Dataset | null;
      const segments = o.get("segments/offset") as H5Dataset | null;
      tree.push({ path: "/general/original_file", what: `the original's name, size ${Number(o.attrs.size?.value).toLocaleString("en-US")} bytes and SHA-256` });
      tree.push({ path: "/general/original_file/residual", what: `${(residual?.shape?.[0] ?? 0).toLocaleString("en-US")} bytes that are not samples, verbatim` });
      tree.push({ path: "/general/original_file/segments", what: `${segments?.shape?.[0] ?? 0} rows: where each series' samples sit in the original` });
      if (o.get("how_to_rebuild")) tree.push({ path: "/general/original_file/how_to_rebuild", what: "how to rebuild the original without this program, in words and a Python script" });
      const parts = keys(o).filter((k) => (o.get(k) as H5Group).attrs?.neurodata_type?.value === "CompanionFile");
      if (parts.length) tree.push({ path: "/general/original_file/…", what: `${parts.length} other file(s) of the recording, whole` });
    }
    const spec = group("specifications");
    if (spec) tree.push({ path: "/specifications", what: `the definitions of ${keys(spec).join(" and ")}, so the file explains itself` });
    let trace: Trace | null = null;
    const sweeps: Trace["sweeps"] = [];
    let unit = "", seconds = 0;
    for (const name of family) {
      const d = f.get(`acquisition/${name}/data`) as H5Dataset | null;
      const t = f.get(`acquisition/${name}/starting_time`) as H5Dataset | null;
      if (!d || !t) continue;
      const a = d.attrs, values = d.value as ArrayLike<number>;
      unit = display(String(a.unit?.value)).unit;
      seconds = values.length / Number(t.attrs.rate.value);
      sweeps.push(envelope(values, Number(a.conversion?.value ?? 1), Number(a.offset?.value ?? 0), String(a.unit?.value)));
    }
    if (sweeps.length) trace = { label: labelOf(family), unit, seconds, sweeps };
    const start = String((f.get("session_start_time") as H5Dataset).value);
    return { tree, trace, start };
  } finally {
    f.close();
  }
}

export async function handle(req: Request, say: (s: string) => void): Promise<Reply> {
  const { id } = req;
  const recordings = req.files.filter((f) => /\.(dat|abf)$/i.test(f.name));
  if (recordings.length !== 1) {
    return { id, kind: "error", message: recordings.length === 0
      ? "Choose a PatchMaster .dat or a Clampex .abf file. If PatchMaster saved separate files, choose the .dat and the others together."
      : "This page converts one recording at a time." };
  }
  const main = recordings[0];
  const bytes = new Uint8Array(main.bytes);
  say(`Reading ${main.name}`);
  const beside = partsAmong(main.name, bytes, req.files.filter((f) => f !== main).map((f) => ({ name: f.name, bytes: () => new Uint8Array(f.bytes) })));
  const fact: FileFacts = { file: main.name, out: main.name.replace(/\.(dat|abf)$/i, "") + ".nwb", outExists: false, start: null, acceptedAsIs: [] };
  let plan: Plan | null = null;
  try {
    plan = await planOf(bytes, beside.companions);
    fact.start = plan.start;
    fact.acceptedAsIs = acceptedAsIs(plan);
    if (canPair(plan.pairing)) [fact.pairingFacts, fact.layout] = [plan.pairing, layoutOf(plan.pairing)];
  } catch (e) {
    fact.error = (e as Error).message;
  }
  if (fact.error !== undefined || plan === null) return { id, kind: "error", message: `${main.name} cannot be converted: ${fact.error}` };

  const a = req.answers;
  const zone = thisComputersZone();
  const [scanned] = scan([fact], {
    utcOffset: a.utcOffset, timeZone: a.timeZone, start: a.start,
    unpaired: a.pair === "unpaired", pairs: a.pair && a.pair !== "unpaired" ? [a.pair] : undefined,
  }, undefined, zone);
  const settled = resolve(scanned);
  if ("unsettled" in settled) {
    // the flags with no answer, and those whose answer does not work (a clock time a zone showed twice)
    const open = scanned.flags.filter((g) => g.fix === null || settled.unsettled.some((u) => u.startsWith(`${g.flag}:`)));
    return {
      id, kind: "questions", name: main.name,
      questions: open.map((g) => ({
        flag: g.flag, says: settled.unsettled.find((u) => u.startsWith(`${g.flag}:`))?.slice(g.flag.length + 2) ?? g.says,
        ...(g.flag === "no-time-zone" ? { computerZone: zone } : {}),
        ...(g.flag === "unpaired" && fact.pairingFacts ? { pairs: possiblePairs(fact.pairingFacts), layout: fact.layout } : {}),
      })),
    };
  }
  if (settled.skip) return { id, kind: "error", message: settled.why };

  const out = workPath(`${uuid()}.nwb`);
  try {
    say("Writing the NWB file, then rebuilding the original from it and comparing");
    const conv = await toNwb(bytes, out, {
      name: main.name, utcOffset: settled.utcOffset, timeZone: settled.timeZone, start: settled.start, gzip: 4,
      pairs: settled.pairs, companions: beside.companions,
    });
    say("Reading the NWB file back");
    const family = familyOf(plan.series);
    const read = readNwb(out, family.map((s) => s.name));
    const nwbBytes = readFile(out);
    say("Rebuilding the original from the NWB file alone");
    const back = await nwbToOriginal(out);
    let differing = Math.abs(back.bytes.byteLength - bytes.byteLength);
    for (let i = 0, n = Math.min(back.bytes.byteLength, bytes.byteLength); i < n; i++) if (back.bytes[i] !== bytes[i]) differing++;
    const segments = plan.series.map((s) => s.segment);
    const sampleBytes = conv.sampleBytes;
    const panels: Panels = {
      version: VERSION,
      original: {
        name: main.name, size: bytes.byteLength, sha256: conv.map.original.sha256, summary: plan.summary, start: plan.start,
        device: plan.deviceDescription, kinds: [...new Map(plan.series.map((s) => [kindOf(s), 0])).keys()].map((k) => `${plan!.series.filter((s) => kindOf(s) === k).length} × ${k}`),
        series: plan.series.length, electrodes: plan.electrodes.map((e) => e.name), sampleBytes, otherBytes: bytes.byteLength - sampleBytes,
        residualNote: plan.residualNote, notes: plan.notes ?? [], stimulus: plan.stimulus?.length ?? 0,
        annotations: (plan.annotations ?? []).reduce((n, x) => n + x.times.length, 0),
        amplifierSettings: plan.series.filter((s) => (s.settings?.length ?? 0) > 0 || s.extra).length,
        acceptedAsIs: fact.acceptedAsIs, undrawn: undrawn(plan), cutShort: cutShort(plan), patchMaster: plan.format.startsWith("patchmaster"),
        limits: plan.limits ? { compared: plan.limits.compared, none: plan.limits.none } : null, warning: limitWarning(plan.limits), companions: beside.companions.map((c) => ({ name: c.name, size: c.bytes.byteLength })),
        notTaken: req.files.filter((f) => f !== main && !beside.companions.some((c) => c.name === f.name)).map((f) => f.name), strip: stripOf(bytes.byteLength, segments), trace: traceFromBytes(bytes, family),
      },
      nwb: {
        size: nwbBytes.byteLength, tree: read.tree, trace: read.trace, start: read.start,
        timeChosen: settled.timeZone ? `${settled.timeZone} on that date (UTC${settled.utcOffset})` : `UTC${settled.utcOffset}`,
        paired: settled.pairs ? settled.pairs.map((p) => `${p.response_channel_name} with ${p.stimulus_command ?? p.stimulus_channel_name}`).join("; ")
          : scanned.flags.some((g) => g.flag === "unpaired") ? "no stimulus paired with a response, as chosen" : "",
      },
      rebuilt: {
        name: back.name, size: back.bytes.byteLength, sha256: sha256(back.bytes), same: differing === 0, differing,
        strip: stripOf(back.bytes.byteLength, back.map.segments), trace: traceFromBytes(back.bytes, family),
        companions: back.companions.map((c) => {
          const given = beside.companions.find((g) => g.name === c.name);
          return { name: c.name, size: c.bytes.byteLength, same: !!given && sha256(given.bytes) === sha256(c.bytes) };
        }),
      },
    };
    const copy = (b: Uint8Array) => b.slice().buffer as ArrayBuffer;
    return {
      id, kind: "done", panels, nwb: copy(nwbBytes), nwbName: fact.out,
      rebuilt: [{ name: back.name, bytes: copy(back.bytes) }, ...back.companions.map((c) => ({ name: c.name, bytes: copy(c.bytes) }))],
    };
  } finally {
    removeFile(out);
  }
}

// in a Web Worker: answer the page
const scope = globalThis as unknown as { WorkerGlobalScope?: unknown; onmessage: ((e: { data: Request }) => void) | null; postMessage(m: Reply, transfer?: ArrayBuffer[]): void };
if (scope.WorkerGlobalScope !== undefined) scope.onmessage = async (e) => {
  const req = e.data;
  try {
    const reply = await handle(req, (say) => scope.postMessage({ id: req.id, kind: "progress", say }));
    scope.postMessage(reply, reply.kind === "done" ? [reply.nwb, ...reply.rebuilt.map((r) => r.bytes)] : []);
  } catch (err) {
    scope.postMessage({ id: req.id, kind: "error", message: (err as Error).message });
  }
};
