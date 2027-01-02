// A recording to NWB and back.
//
// The NWB file holds three things:
//   1. Standard NWB: one series per trace (PatchMaster) or per channel of a sweep (ABF) under /acquisition, its data
//      the samples exactly as stored (same integer or float type), with the scale to SI units, the unit, the sampling
//      rate and the start time beside them.
//   2. /general/original_file/residual: every byte of the original that is not a sample of one of those series.
//   3. /general/original_file: the original's name, size and SHA-256, where each run of the residual sits in the
//      original (residual_runs), and where each series' samples sit (the segments table).
// 2 and 3 are types of the ndx-roundtrip extension (spec/), whose definition is stored in the file with NWB's own
// (/specifications), so a reader needs only the file to know what every field means.
// From 1, 2 and 3 the original file is rebuilt and its SHA-256 compared. convert does that itself before it reports.

import { asset, fileSize, h5wasm, sha256, uuid } from "./platform.ts";
import { isAbf } from "./abf.ts";
import { planAbf } from "./abfPlan.ts";
import { gather, gatherSegment, rebuild, residualRanges, swapped, type Segment } from "./byteMap.ts";
import { datSeries, planDat } from "./dat.ts";
import type { LimitCheck } from "./limits.ts";
import { pairRows, type Pair, type PairRow } from "./pairing.ts";
import type { Companion, Dtype, Plan } from "./plan.ts";

export const TOOL = "nwb-roundtrip";
export const VERSION = "0.8.0";
const NDX = "ndx-roundtrip";
const REPOSITORY = "https://github.com/syncytium2/nwb-roundtrip";
const ORIGINAL = "general/original_file";
// what the first versions wrote, still read
const OLD_MAP = "scratch/nwb_roundtrip_map";
const OLD_RESIDUAL = "scratch/nwb_roundtrip_residual";

interface Schemas { nwbVersion: string; namespaces: Record<string, Record<string, Record<string, string>>> }
let schemas: Schemas | undefined;
/** NWB's schema as pynwb caches it (schema/core-cache.json) with the ndx-roundtrip extension (spec/) added. */
function allSchemas(): Schemas {
  if (schemas) return schemas;
  const core = JSON.parse(asset("schema/core-cache.json")) as Schemas;
  const json = (name: string) => JSON.parse(asset(`spec/${name}`).replace(/^#.*\n/gm, ""));
  const ns = json(`${NDX}.namespace.yaml`);
  const version = ns.namespaces[0].version as string;
  // in a file the type definitions are a dataset named without the .yaml
  for (const s of ns.namespaces[0].schema) if (s.source) s.source = s.source.replace(/\.yaml$/, "");
  core.namespaces[NDX] = { [version]: { namespace: JSON.stringify(ns), [`${NDX}.extensions`]: JSON.stringify(json(`${NDX}.extensions.yaml`)) } };
  return (schemas = core);
}

/**
 * What a reader with this file and nothing else needs to rebuild the original: the steps in words, then the script
 * spec/rebuild.py whole. Stored in every file as /general/original_file/how_to_rebuild
 * (docs/adr/2026-12-18-d602-every-file-carries-how-to-rebuild-the-original-without-this.md).
 */
export const SCRIPT_MARK = "# ---- rebuild.py ----";
let recipe: string | undefined;
export function howToRebuild(): string {
  return (recipe ??= [
    "HOW TO REBUILD THE ORIGINAL FILE FROM THIS ONE",
    "",
    "You need a program that reads HDF5 (this file is HDF5). You do not need the program that wrote this file, and you",
    "do not need to know anything about the original file's format.",
    "",
    "Every byte of the original is in this file exactly once: either as a sample in a dataset of recorded data, or in",
    "'residual', which holds everything that is not a sample (headers, metadata, padding). All of it is described in",
    "the group /general/original_file.",
    "",
    "1. Make a buffer of 'size' bytes. 'size' is an attribute of /general/original_file.",
    "2. 'residual' is the non-sample bytes, a one-dimensional dataset of bytes: runs of bytes, one after another with",
    "   nothing between them. 'residual_runs' has one row for each run, in the same order: column 0 is the run's byte",
    "   offset in the original, column 1 is its length in bytes. Copy each run into the buffer at its offset. The",
    "   lengths add up to the length of 'residual': the runs use all of it.",
    "3. 'segments' is a table: a group holding one dataset for each column, all of the same length. Row i of the table",
    "   is element i of each of those datasets. (The group also holds 'id', a row counter that is not needed.) There",
    "   is one row for each dataset of samples. Text columns may come back from an HDF5 reader as bytes and not as",
    "   strings (b'little' in Python): decode them before comparing. For each row:",
    "   - read the dataset at 'data_path', a path from the root of this file;",
    "   - take its elements in the numeric type the dataset has (16-bit integers stay 16-bit integers, floats stay",
    "     floats), in the dataset's own order (row-major if it has more than one dimension), in the byte order",
    "     'byte_order' says ('little' or 'big'). As a check, 'bytes_per_sample' equals the dataset's item size and",
    "     'count' equals its number of elements;",
    "   - if 'block_bytes' is 0, write those bytes into the buffer as one run starting at 'offset'. 'offset' is where",
    "     this dataset's own first sample sits in the original;",
    "   - if 'block_bytes' is not 0, several channels take turns in the original. Cut this dataset's bytes into pieces",
    "     of 'block_bytes' bytes; piece number k, counted from 0, goes at offset + k * block_skip. The last piece is",
    "     short when the dataset's bytes are not a whole number of pieces.",
    "   Only the datasets listed in 'segments' are part of the original. Anything else in this file (a command",
    "   waveform under /stimulus, tables, descriptions) was added for readers and is not.",
    "4. Check: every byte of the buffer has been written exactly once, and the SHA-256 of the buffer equals the",
    "   attribute 'sha256'. The buffer is the original file; its name was 'file_name'.",
    "5. If the recording was more than one file, each other file is a group inside /general/original_file whose",
    "   neurodata_type attribute is 'CompanionFile': write its dataset 'bytes' to a file named by its 'file_name'",
    "   attribute. Its SHA-256 is its 'sha256' attribute.",
    "",
    "The Python script below does exactly this, with h5py and numpy. Save everything after the next line as rebuild.py",
    "and run:  python rebuild.py THIS_FILE.nwb OUTPUT_FOLDER   (it does not replace a file that is already there)",
    "",
    SCRIPT_MARK,
    asset("spec/rebuild.py"),
  ].join("\n"));
}

export interface ByteMap {
  tool: string;
  toolVersion: string;
  format: Plan["format"];
  original: { name: string; size: number; sha256: string };
  /** [offset, length] of each run of the residual, in the order its bytes are stored. */
  residual: [number, number][];
  segments: Segment[];
  /** The other files of a recording that is more than one file, each kept whole. */
  companions?: { name: string; size: number; sha256: string }[];
}

export { sha256 };

type Group = InstanceType<typeof h5wasm.Group>;

function typed(g: { create_attribute: Group["create_attribute"] }, type: string, namespace = "core") {
  g.create_attribute("namespace", namespace);
  g.create_attribute("neurodata_type", type);
  g.create_attribute("object_id", uuid());
}
const text = (g: Group, name: string, value: string) => g.create_dataset({ name, data: value });
const f64 = (x: number) => new Float64Array([x]);

/** Bytes as the numbers they store. */
export function asTyped(bytes: Uint8Array, dtype: Dtype) {
  const b = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return dtype === "<h" ? new Int16Array(b) : dtype === "<i" ? new Int32Array(b) : dtype === "<f" ? new Float32Array(b) : new Float64Array(b);
}

export interface Converted {
  map: ByteMap;
  format: Plan["format"];
  series: number;
  samples: number;
  sampleBytes: number;
  residualBytes: number;
  nwbBytes: number;
  /** SHA-256 of the file rebuilt from the NWB just written; equal to map.original.sha256 or convert throws. */
  rebuiltSha256: string;
  /** The recording's start as written, and whether the file gave it. */
  start: string;
  startFromFile: boolean;
  /** The other files of the recording, each read back from the NWB file and found identical. */
  companions: { name: string; size: number; sha256: string }[];
  /** What a person should hear of the file: that it is cut short, that sweeps have no time of their own. */
  remarks: string[];
  /** PatchMaster: the samples against the limits the file stores (src/limits.ts). */
  limits?: LimitCheck;
}

export interface Options {
  /** The original file's name, kept so restore can give it back. */
  name: string;
  /** The acquisition computer's offset from UTC, e.g. "-05:00". No format here holds one; without it the NWB times carry none. */
  utcOffset?: string;
  /** The place the offset was worked out from, when the person gave a place and not an offset; for the notes only. */
  timeZone?: string;
  /** When the recording began, "YYYY-MM-DDTHH:MM:SS", for a file that does not say. Never used when the file says. */
  start?: string;
  /** Only for a round-trip check whose NWB file is thrown away: write a file that gives no date with a placeholder. */
  placeholderStart?: boolean;
  /** gzip level for the samples, 0 to 9; 0 stores them uncompressed. */
  gzip?: number;
  /**
   * The animal, on the word of whoever converts the file: no recording holds it. Each part is written when given and
   * left out when not; nothing is filled in. sex is NWB's M, F, U or O; age an ISO 8601 duration such as P60D.
   */
  subject?: { id?: string; species?: string; sex?: string; age?: string };
  /**
   * Which stimulus drove which response, on the word of whoever converts the file (src/pairing.ts). Written to the
   * IntracellularRecordingsTable; without it the file has no such table.
   */
  pairs?: Pair[];
  /** The cell each electrode recorded, by the electrode's name in this file. Given, never made up. */
  cellIds?: Record<string, string>;
  /** The other files of the recording (a PatchMaster recording left unbundled: its .pul, .pgf, .amp ...). */
  companions?: Companion[];
}

/** What a subject or cell detail must look like, or the reason it is refused. Null when it is fine. */
export function refusePerson(opts: Pick<Options, "subject" | "cellIds">, electrodes: string[]): string | null {
  const s = opts.subject ?? {};
  for (const [k, v] of Object.entries(s)) if (v !== undefined && v.trim() === "") return `the subject's ${k} is empty`;
  if (s.sex !== undefined && !["M", "F", "U", "O"].includes(s.sex)) return `sex is M, F, U (unknown) or O (other) in NWB, not "${s.sex}"`;
  if (s.age !== undefined && !/^P(?=\d|T\d)(\d+(\.\d+)?Y)?(\d+(\.\d+)?M)?(\d+(\.\d+)?W)?(\d+(\.\d+)?D)?(T(\d+(\.\d+)?H)?(\d+(\.\d+)?M)?(\d+(\.\d+)?S)?)?$/.test(s.age)) return `age is an ISO 8601 duration in NWB, such as P60D for 60 days or P10W for 10 weeks, not "${s.age}"`;
  for (const [name, id] of Object.entries(opts.cellIds ?? {})) {
    if (!electrodes.includes(name)) return `no electrode named "${name}" in this file; its electrodes are ${electrodes.join(", ")}`;
    if (id.trim() === "") return `the cell ID for ${name} is empty`;
  }
  return null;
}

/** The plan for a file, by what the file begins with. */
export async function planOf(bytes: Uint8Array, companions: readonly Companion[] = []): Promise<Plan> {
  if (bytes.byteLength === 0) throw new Error("the file is empty");
  if (isAbf(bytes)) {
    if (companions.length) throw new Error(`an ABF recording is one file: ${companions.map((c) => c.name).join(", ")} cannot be converted with it`);
    return planAbf(bytes).plan;
  }
  return datSeries(await planDat(bytes, companions), bytes);
}

export async function toNwb(bytes: Uint8Array, out: string, opts: Options): Promise<Converted> {
  await h5wasm.ready;
  const companions = opts.companions ?? [];
  const names = new Set([opts.name, ...companions.map((c) => c.name)]);
  if (names.size !== companions.length + 1 || companions.some((c) => !c.name || /[\/\\]/.test(c.name) || c.name === "." || c.name === ".." || c.name === "segments" || c.name === "residual" || c.name === "residual_runs")) {
    throw new Error(`${opts.name}: the files of one recording must have different names, without a folder`);
  }
  const plan = await planOf(bytes, companions);
  const startFromFile = plan.start !== null;
  const start = plan.start ?? opts.start ?? (opts.placeholderStart ? "1900-01-01T00:00:00.000" : null);
  if (start === null) throw new Error(`${opts.name} does not say when it was recorded, and NWB requires a start time. Give it with --start YYYY-MM-DDTHH:MM:SS.`);
  const refused = refusePerson(opts, plan.electrodes.map((e) => e.name));
  if (refused) throw new Error(refused);
  if (opts.pairs !== undefined) {
    const rows = pairRows(plan.pairing, opts.pairs);
    if ("why" in rows) throw new Error(`${opts.name}: the pairing cannot be written: ${rows.why}`);
  }
  const segments = plan.series.map((s) => s.segment);
  const ranges = residualRanges(bytes.byteLength, segments);
  const map: ByteMap = {
    tool: TOOL, toolVersion: VERSION, format: plan.format,
    original: { name: opts.name, size: bytes.byteLength, sha256: sha256(bytes) },
    residual: ranges, segments,
    ...(companions.length ? { companions: companions.map((c) => ({ name: c.name, size: c.bytes.byteLength, sha256: sha256(c.bytes) })) } : {}),
  };
  const f = new h5wasm.File(out, "w");
  try {
    writeFile(f, plan, bytes, map, opts, start, startFromFile);
  } finally {
    f.close();
  }
  const back = await nwbToOriginal(out);
  const rebuiltSha256 = sha256(back.bytes);
  if (rebuiltSha256 !== map.original.sha256 || back.bytes.byteLength !== bytes.byteLength) {
    throw new Error(`${opts.name}: the file rebuilt from ${out} is not the original (SHA-256 ${rebuiltSha256}, want ${map.original.sha256}). The NWB file is not a lossless copy; do not use it.`);
  }
  // every other file of the recording, read back from the NWB file and compared with the bytes given
  if (back.companions.length !== companions.length) throw new Error(`${opts.name}: ${out} holds ${back.companions.length} companion file(s), not the ${companions.length} given. The NWB file is not a lossless copy; do not use it.`);
  for (const c of companions) {
    const got = back.companions.find((b) => b.name === c.name);
    if (!got || got.bytes.byteLength !== c.bytes.byteLength || sha256(got.bytes) !== sha256(c.bytes)) {
      throw new Error(`${c.name}: the file rebuilt from ${out} is not the original. The NWB file is not a lossless copy; do not use it.`);
    }
  }
  return {
    map, format: plan.format, series: plan.series.length, samples: segments.reduce((n, s) => n + s.count, 0),
    sampleBytes: segments.reduce((n, s) => n + s.count * s.bytesPerSample, 0),
    residualBytes: ranges.reduce((n, [, length]) => n + length, 0), nwbBytes: fileSize(out), rebuiltSha256,
    start: start + (opts.utcOffset ?? ""), startFromFile,
    companions: map.companions ?? [], remarks: plan.remarks ?? [], ...(plan.limits ? { limits: plan.limits } : {}),
  };
}
/** The name the first version gave it. */
export const datToNwb = toNwb;

function writeFile(f: InstanceType<typeof h5wasm.File>, plan: Plan, bytes: Uint8Array, map: ByteMap, opts: Options, start: string, startFromFile: boolean) {
  const when = start + (opts.utcOffset ?? "");
  f.create_attribute("namespace", "core");
  f.create_attribute("neurodata_type", "NWBFile");
  f.create_attribute("nwb_version", allSchemas().nwbVersion);
  f.create_attribute("object_id", uuid());
  f.create_dataset({ name: "file_create_date", data: [new Date().toISOString().replace("Z", "+00:00")], shape: [1] });
  text(f, "identifier", `${TOOL}:${map.original.sha256}`);
  text(f, "session_description", `${opts.name}: ${plan.summary} Converted by ${TOOL} ${VERSION}; the original file can be rebuilt from this one byte for byte.`);
  text(f, "session_start_time", when);
  text(f, "timestamps_reference_time", when);
  for (const g of ["acquisition", "analysis", "processing", "stimulus", "stimulus/presentation", "stimulus/templates", "general", "general/devices", "general/intracellular_ephys"]) f.create_group(g);
  const general = f.get("general") as Group;
  text(general, "source_script", `${TOOL} ${VERSION}`).create_attribute("file_name", `${TOOL} convert ${opts.name}`);
  text(general, "notes", [
    `Converted from ${opts.name} (${map.original.size} bytes, SHA-256 ${map.original.sha256}).`,
    ...(map.companions?.length ? [`With it, whole, in /general/original_file: ${map.companions.map((c) => `${c.name} (${c.size} bytes, SHA-256 ${c.sha256})`).join("; ")}.`] : []),
    ...(plan.notes ?? []),
    `Samples are stored as the file held them; data * conversion + offset gives SI units. Nothing was filtered, resampled or rescaled.`,
    startFromFile
      ? `Times are the acquisition computer's clock${opts.utcOffset ? `, taken as UTC${opts.utcOffset} on the word of whoever converted the file${opts.timeZone ? ` (who gave the place, ${opts.timeZone}; the offset is that place's on the recording's date)` : ""}` : "; the file records no time zone and none was given"}.`
      : opts.start
        ? `The file does not say when it was recorded. The start time, ${when}, is the word of whoever converted the file.`
        : `The file does not say when it was recorded, and no start time was given: the start time in this file is a placeholder and means nothing.`,
    `To rebuild the original without the program that wrote this file, with any HDF5 reader: everything needed is in /general/original_file. (1) Make a buffer of 'size' bytes (an attribute). (2) Copy 'residual' into it run by run; each row of 'residual_runs' is a run's byte offset in the original, then its length. (3) For each row of the table 'segments', write the dataset at 'data_path', in its own numeric type and the row's 'byte_order', starting at 'offset': as one run when the row's 'block_bytes' is 0, and otherwise in turns, as how_to_rebuild says (following this short form alone gives a wrong file then). (4) The SHA-256 of the buffer is the attribute 'sha256'. The steps in full, and a Python script that does them, are in /general/original_file/how_to_rebuild.`,
    `With the program that wrote this file (${TOOL}, ${REPOSITORY}): ${TOOL} restore THIS.nwb`,
  ].join("\n"));

  const subject = opts.subject ?? {};
  if (Object.values(subject).some((v) => v !== undefined)) {
    const g = general.create_group("subject");
    typed(g, "Subject");
    g.create_attribute("description", "As given by whoever converted the file; the recording holds none of it.");
    if (subject.id !== undefined) text(g, "subject_id", subject.id);
    if (subject.species !== undefined) text(g, "species", subject.species);
    if (subject.sex !== undefined) text(g, "sex", subject.sex);
    if (subject.age !== undefined) text(g, "age", subject.age);
  }

  const device = (f.get("general/devices") as Group).create_group("amplifier");
  typed(device, "Device");
  device.create_attribute("description", plan.deviceDescription);
  const ephys = f.get("general/intracellular_ephys") as Group;
  for (const el of plan.electrodes) {
    const e = ephys.create_group(el.name);
    typed(e, "IntracellularElectrode");
    text(e, "description", el.description);
    if (opts.cellIds?.[el.name] !== undefined) text(e, "cell_id", opts.cellIds[el.name]);
    e.create_soft_link("/general/devices/amplifier", "device");
  }

  const acquisition = f.get("acquisition") as Group;
  for (const s of plan.series) {
    const g = acquisition.create_group(s.name);
    const settings = s.settings ?? [];
    // a series with settings NWB core has no field for is the extension's type of the same kind
    if (settings.length) typed(g, `Roundtrip${s.type}`, NDX);
    else typed(g, s.type);
    g.create_attribute("description", s.description);
    g.create_attribute("comments", JSON.stringify(s.comments));
    if (s.type !== "TimeSeries") {
      g.create_attribute("stimulus_description", s.stimulusDescription ?? "");
      g.create_attribute("sweep_number", s.sweepNumber ?? 0, [], "<I");
      g.create_soft_link(`/general/intracellular_ephys/${s.electrode}`, "electrode");
    }
    const raw = gatherSegment(bytes, s.segment);
    const n = s.segment.count;
    const data = g.create_dataset({
      name: "data", data: asTyped(swapped(raw, s.segment.bytesPerSample, s.segment.littleEndian), s.dtype), shape: [n], dtype: s.dtype,
      ...(opts.gzip && n > 0 ? { chunks: [Math.min(n, 1 << 18)], compression: opts.gzip } : {}),
    });
    data.create_attribute("conversion", s.conversion, [], "<d");
    data.create_attribute("offset", s.offset, [], "<d");
    data.create_attribute("resolution", -1, [], "<d");
    data.create_attribute("unit", s.unit);
    const st = g.create_dataset({ name: "starting_time", data: f64(s.startingTime), shape: [], dtype: "<d" });
    st.create_attribute("rate", s.rate, [], "<d");
    st.create_attribute("unit", "seconds");
    for (const x of settings) {
      g.create_dataset({ name: x.name, data: f64(x.value), shape: [], dtype: "<d" }).create_attribute("unit", x.unit);
    }
    s.extra?.(g);
  }

  // commands made from the protocol: not in the original file, so no part of the byte map
  const presentation = f.get("stimulus/presentation") as Group;
  for (const s of plan.stimulus ?? []) {
    const g = presentation.create_group(s.name);
    typed(g, "TimeSeries");
    g.create_attribute("description", s.description);
    g.create_attribute("comments", JSON.stringify(s.comments));
    const values = s.data();
    const data = g.create_dataset({
      name: "data", data: values, shape: [values.length], dtype: "<d",
      ...(opts.gzip && values.length > 0 ? { chunks: [Math.min(values.length, 1 << 18)], compression: opts.gzip } : {}),
    });
    data.create_attribute("conversion", s.conversion, [], "<d");
    data.create_attribute("offset", 0, [], "<d");
    data.create_attribute("resolution", -1, [], "<d");
    data.create_attribute("unit", s.unit);
    const st = g.create_dataset({ name: "starting_time", data: f64(s.startingTime), shape: [], dtype: "<d" });
    st.create_attribute("rate", s.rate, [], "<d");
    st.create_attribute("unit", "seconds");
  }
  if (plan.stimulusNotes) text(general, "stimulus", plan.stimulusNotes);
  for (const a of plan.annotations ?? []) {
    const g = acquisition.create_group(a.name);
    typed(g, "AnnotationSeries");
    g.create_attribute("description", a.description);
    g.create_attribute("comments", "no comments");
    const data = g.create_dataset({ name: "data", data: a.texts, shape: [a.texts.length] });
    data.create_attribute("resolution", -1, [], "<d");
    data.create_attribute("unit", "n/a");
    const t = g.create_dataset({ name: "timestamps", data: Float64Array.from(a.times), shape: [a.times.length], dtype: "<d" });
    t.create_attribute("interval", 1, [], "<i");
    t.create_attribute("unit", "seconds");
  }

  // the pairing a person gave: NWB's IntracellularRecordingsTable, a row for each sweep of each pair
  const rows = opts.pairs === undefined ? [] : (pairRows(plan.pairing, opts.pairs) as PairRow[]);
  if (rows.length) {
    const n = rows.length;
    const ids = () => Int32Array.from(rows, (_, i) => i);
    const ref = (path: string) => (f.get(path.replace(/^\//, "")) as Group).create_reference();
    const table = ephys.create_group("intracellular_recordings");
    typed(table, "IntracellularRecordingsTable");
    table.create_attribute("description", "Which stimulus drove which response, one row for each sweep of each pair, as stated by whoever converted the file: the original file does not say it.");
    table.create_attribute("categories", ["electrodes", "stimuli", "responses"]);
    table.create_attribute("colnames", [] as string[], [0], "S1");
    typed(table.create_dataset({ name: "id", data: ids(), shape: [n], dtype: "<i" }), "ElementIdentifiers", "hdmf-common");
    const category = (name: string, type: string, description: string, col: string, colType: string, colNamespace: string, colDescription: string, data: Parameters<Group["create_dataset"]>[0]["data"], dtype?: Parameters<Group["create_dataset"]>[0]["dtype"]) => {
      const g = table.create_group(name);
      typed(g, type);
      g.create_attribute("description", description);
      g.create_attribute("colnames", [col]);
      typed(g.create_dataset({ name: "id", data: ids(), shape: [n], dtype: "<i" }), "ElementIdentifiers", "hdmf-common");
      const d = g.create_dataset({ name: col, data, shape: [n], ...(dtype ? { dtype } : {}) });
      typed(d, colType, colNamespace);
      d.create_attribute("description", colDescription);
    };
    const seriesRefs = (which: "stimulus" | "response") => new Map<string, unknown>([
      ["idx_start", Int32Array.from(rows, () => 0)],
      ["count", Int32Array.from(rows, (r) => r[which].count)],
      ["timeseries", rows.map((r) => ref(r[which].path))],
    ]);
    const compound: [string, string][] = [["idx_start", "<i"], ["count", "<i"], ["timeseries", "Reference"]];
    category("electrodes", "IntracellularElectrodesTable", "Table for storing intracellular electrode related metadata.", "electrode", "VectorData", "hdmf-common", "Column for storing the reference to the intracellular electrode.", rows.map((r) => ref(`/general/intracellular_ephys/${r.electrode}`)));
    category("stimuli", "IntracellularStimuliTable", "Table for storing intracellular stimulus related metadata.", "stimulus", "TimeSeriesReferenceVectorData", "core", "Column storing the reference to the recorded stimulus for the recording (rows).", seriesRefs("stimulus") as never, compound);
    category("responses", "IntracellularResponsesTable", "Table for storing intracellular response related metadata.", "response", "TimeSeriesReferenceVectorData", "core", "Column storing the reference to the recorded response for the recording (rows).", seriesRefs("response") as never, compound);
  }

  // the original file: its residual, and where every byte goes (ndx-roundtrip: OriginalFile, SampleSegments)
  const o = f.create_group(ORIGINAL);
  typed(o, "OriginalFile", NDX);
  o.create_attribute("file_name", map.original.name);
  o.create_attribute("size", new BigInt64Array([BigInt(map.original.size)]), [], "<q");
  o.create_attribute("sha256", map.original.sha256);
  o.create_attribute("format", map.format);
  o.create_attribute("converter", `${TOOL} ${VERSION}`);
  const residual = gather(bytes, map.residual);
  o.create_dataset({ name: "residual", data: residual, shape: [residual.byteLength], dtype: "<B", ...(opts.gzip && residual.byteLength > 0 ? { chunks: [Math.min(residual.byteLength, 1 << 18)], compression: opts.gzip } : {}) });
  const i64 = (xs: number[]) => BigInt64Array.from(xs, (x) => BigInt(x));
  o.create_dataset({ name: "residual_runs", data: i64(map.residual.flat()), shape: [map.residual.length, 2], dtype: "<q" });
  text(o, "how_to_rebuild", howToRebuild());
  const table = o.create_group("segments");
  typed(table, "SampleSegments", NDX);
  table.create_attribute("description", `Where the samples of each series sit in ${opts.name}.`);
  const n = map.segments.length;
  const column = (name: string, description: string, data: string[] | BigInt64Array) => {
    const d = typeof data[0] === "string" || (n === 0 && Array.isArray(data))
      ? table.create_dataset({ name, data: data as string[], shape: [n] })
      : table.create_dataset({ name, data: data as BigInt64Array, shape: [n], dtype: "<q" });
    typed(d, name === "id" ? "ElementIdentifiers" : "VectorData", "hdmf-common");
    if (name !== "id") d.create_attribute("description", description);
  };
  const columns: [string, string, string[] | BigInt64Array][] = [
    ["data_path", "Path in this file of the dataset holding the samples, for example /acquisition/sweep_0001_ch0_IN_0/data.", map.segments.map((s) => s.path)],
    ["offset", "Byte offset in the original file of this dataset's own first sample (not of a block it shares with other channels).", i64(map.segments.map((s) => s.offset))],
    ["bytes_per_sample", "Size of one sample in the original file, in bytes. Always the item size of the dataset: its elements are written back in the numeric type the dataset has (integer or float).", i64(map.segments.map((s) => s.bytesPerSample))],
    ["count", "Number of samples: always the number of elements of the dataset.", i64(map.segments.map((s) => s.count))],
    ["byte_order", "Byte order of the samples in the original file: 'little' or 'big'.", map.segments.map((s) => (s.littleEndian ? "little" : "big"))],
    ["block_bytes", "0 when this dataset's samples are one unbroken run in the original. Otherwise channels take turns there, and this is the number of bytes this dataset has at each of its turns.", i64(map.segments.map((s) => s.blockBytes ?? 0))],
    ["block_skip", "0 when the samples are one unbroken run. Otherwise the number of bytes from the start of one of this dataset's turns to the start of its next: turn number k, counted from 0, starts at offset + k * block_skip. The last turn may be short.", i64(map.segments.map((s) => s.blockSkip ?? 0))],
  ];
  table.create_attribute("colnames", columns.map((c) => c[0]), [columns.length]);
  column("id", "", i64(map.segments.map((_, i) => i)));
  for (const [name, description, data] of columns) column(name, description, data);
  // the other files of the recording, each whole (ndx-roundtrip: CompanionFile)
  for (const c of opts.companions ?? []) {
    const g = o.create_group(c.name);
    typed(g, "CompanionFile", NDX);
    g.create_attribute("file_name", c.name);
    g.create_attribute("size", new BigInt64Array([BigInt(c.bytes.byteLength)]), [], "<q");
    g.create_attribute("sha256", sha256(c.bytes));
    g.create_dataset({ name: "bytes", data: c.bytes, shape: [c.bytes.byteLength], dtype: "<B", ...(opts.gzip && c.bytes.byteLength > 0 ? { chunks: [Math.min(c.bytes.byteLength, 1 << 18)], compression: opts.gzip } : {}) });
  }

  // the schemas, NWB's and the extension's, so the file explains itself
  const specs = f.create_group("specifications");
  for (const [ns, versions] of Object.entries(allSchemas().namespaces)) {
    const g = specs.create_group(ns);
    for (const [version, files] of Object.entries(versions)) {
      const v = g.create_group(version);
      for (const [name, json] of Object.entries(files)) v.create_dataset({ name, data: json });
    }
  }
  f.create_attribute(".specloc", specs.create_reference());
}

/** The byte map and the residual of a file this tool wrote, in the present layout or the first versions'. */
function readMap(f: InstanceType<typeof h5wasm.File>, path: string): { map: ByteMap; residual: Uint8Array; companions?: RebuiltFile[] } {
  type Dataset = InstanceType<typeof h5wasm.Dataset>;
  const o = f.get(ORIGINAL) as Group | null;
  if (o) {
    const num = (name: string) => Array.from((o.get(`segments/${name}`) as Dataset).value as BigInt64Array, Number);
    const str = (name: string) => (o.get(`segments/${name}`) as Dataset).value as string[];
    const runs = Array.from((o.get("residual_runs") as Dataset).value as BigInt64Array, Number);
    const paths = str("data_path"), order = str("byte_order"), offset = num("offset"), bps = num("bytes_per_sample"), count = num("count"), bb = num("block_bytes"), bs = num("block_skip");
    const [tool, toolVersion] = String(o.attrs.converter.value).split(" ");
    // files written before the extension's version 0.2.0 have no CompanionFile groups
    const companions: RebuiltFile[] = [];
    for (const key of o.keys()) {
      const g = o.get(key);
      if (!(g instanceof h5wasm.Group) || g.attrs.neurodata_type?.value !== "CompanionFile") continue;
      const bytes = (g.get("bytes") as Dataset).value as Uint8Array;
      const c = { name: g.attrs.file_name.value as string, bytes: bytes.slice(), sha256: g.attrs.sha256.value as string };
      if (bytes.byteLength !== Number(g.attrs.size.value)) throw new Error(`${path}: ${c.name} holds ${bytes.byteLength} bytes, not the ${Number(g.attrs.size.value)} recorded`);
      companions.push(c);
    }
    return {
      companions,
      residual: (o.get("residual") as Dataset).value as Uint8Array,
      map: {
        tool, toolVersion, format: o.attrs.format.value as ByteMap["format"],
        original: { name: o.attrs.file_name.value as string, size: Number(o.attrs.size.value), sha256: o.attrs.sha256.value as string },
        ...(companions.length ? { companions: companions.map((c) => ({ name: c.name, size: c.bytes.byteLength, sha256: c.sha256 })) } : {}),
        residual: Array.from({ length: runs.length / 2 }, (_, i) => [runs[2 * i], runs[2 * i + 1]] as [number, number]),
        segments: paths.map((p, i) => ({
          path: p, offset: offset[i], bytesPerSample: bps[i], count: count[i], littleEndian: order[i] === "little",
          ...(bb[i] ? { blockBytes: bb[i], blockSkip: bs[i] } : {}),
        })),
      },
    };
  }
  const m = f.get(OLD_MAP) as Dataset | null;
  const r = f.get(OLD_RESIDUAL) as Dataset | null;
  if (!m || !r) throw new Error(`${path} was not written by ${TOOL}: it has no /${ORIGINAL}`);
  return { map: JSON.parse(m.value as string) as ByteMap, residual: r.value as Uint8Array };
}

/** A file of the recording as an NWB file gives it back, with the SHA-256 recorded for the original. */
export interface RebuiltFile { name: string; bytes: Uint8Array; sha256: string }

/**
 * The original file, rebuilt from an NWB file this tool wrote, and the other files of the recording when it was more
 * than one (`companions`, empty otherwise). The caller compares each with its recorded SHA-256.
 */
export async function nwbToOriginal(path: string): Promise<{ name: string; bytes: Uint8Array; map: ByteMap; companions: RebuiltFile[] }> {
  await h5wasm.ready;
  const f = new h5wasm.File(path, "r");
  try {
    const { map, residual, companions = [] } = readMap(f, path);
    const bytes = rebuild(map.original.size, residual, map.segments, (s) => {
      const d = f.get(s.path.replace(/^\//, "")) as InstanceType<typeof h5wasm.Dataset> | null;
      if (!d) throw new Error(`${path}: ${s.path} is missing`);
      const v = d.value as Int16Array;
      if (v.BYTES_PER_ELEMENT !== s.bytesPerSample || v.length !== s.count) throw new Error(`${path}: ${s.path} holds ${v.length} samples of ${v.BYTES_PER_ELEMENT} bytes, not ${s.count} of ${s.bytesPerSample}`);
      return swapped(new Uint8Array(v.buffer, v.byteOffset, v.byteLength), s.bytesPerSample, s.littleEndian);
    }, map.residual);
    return { name: map.original.name, bytes, map, companions };
  } finally {
    f.close();
  }
}
