// A recording to NWB and back.
//
// The NWB file holds three things:
//   1. Standard NWB: one series per trace (PatchMaster) or per channel of a sweep (ABF) under /acquisition, its data
//      the samples exactly as stored (same integer or float type), with the scale to SI units, the unit, the sampling
//      rate and the start time beside them.
//   2. /scratch/nwb_roundtrip_residual: every byte of the original that is not a sample of one of those series.
//   3. /scratch/nwb_roundtrip_map: where each series' samples and each run of the residual sit in the original (JSON),
//      with the original's name, size and SHA-256.
// From 1, 2 and 3 the original file is rebuilt and its SHA-256 compared. convert does that itself before it reports.

import { createHash, randomUUID } from "node:crypto";
import { statSync } from "node:fs";
import h5wasm from "h5wasm/node";
import { isAbf } from "./abf.ts";
import { planAbf } from "./abfPlan.ts";
import { gather, gatherSegment, rebuild, residualRanges, swapped, type Segment } from "./byteMap.ts";
import { datSeries, planDat } from "./dat.ts";
import type { Dtype, Plan } from "./plan.ts";

export const TOOL = "nwb-roundtrip";
export const VERSION = "0.0.2";
const NWB_VERSION = "2.7.0";
const MAP = "nwb_roundtrip_map";
const RESIDUAL = "nwb_roundtrip_residual";

export interface ByteMap {
  tool: string;
  toolVersion: string;
  format: Plan["format"];
  original: { name: string; size: number; sha256: string };
  /** [offset, length] of each run of the residual, in the order its bytes are stored. */
  residual: [number, number][];
  segments: Segment[];
}

export const sha256 = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

type Group = InstanceType<typeof h5wasm.Group>;

function typed(g: { create_attribute: Group["create_attribute"] }, type: string) {
  g.create_attribute("namespace", "core");
  g.create_attribute("neurodata_type", type);
  g.create_attribute("object_id", randomUUID());
}
const text = (g: Group, name: string, value: string) => g.create_dataset({ name, data: value });
const f64 = (x: number) => new Float64Array([x]);

function asTyped(bytes: Uint8Array, dtype: Dtype) {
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
}

export interface Options {
  /** The original file's name, kept so restore can give it back. */
  name: string;
  /** The acquisition computer's offset from UTC, e.g. "-05:00". No format here holds one; without it the NWB times carry none. */
  utcOffset?: string;
  /** When the recording began, "YYYY-MM-DDTHH:MM:SS", for a file that does not say. Never used when the file says. */
  start?: string;
  /** Only for a round-trip check whose NWB file is thrown away: write a file that gives no date with a placeholder. */
  placeholderStart?: boolean;
  /** gzip level for the samples, 0 to 9; 0 stores them uncompressed. */
  gzip?: number;
}

/** The plan for a file, by what the file begins with. */
export async function planOf(bytes: Uint8Array): Promise<Plan> {
  if (isAbf(bytes)) return planAbf(bytes).plan;
  return datSeries(await planDat(bytes), bytes);
}

export async function toNwb(bytes: Uint8Array, out: string, opts: Options): Promise<Converted> {
  await h5wasm.ready;
  const plan = await planOf(bytes);
  const startFromFile = plan.start !== null;
  const start = plan.start ?? opts.start ?? (opts.placeholderStart ? "1900-01-01T00:00:00.000" : null);
  if (start === null) throw new Error(`${opts.name} does not say when it was recorded, and NWB requires a start time. Give it with --start YYYY-MM-DDTHH:MM:SS.`);
  const segments = plan.series.map((s) => s.segment);
  const ranges = residualRanges(bytes.byteLength, segments);
  const map: ByteMap = {
    tool: TOOL, toolVersion: VERSION, format: plan.format,
    original: { name: opts.name, size: bytes.byteLength, sha256: sha256(bytes) },
    residual: ranges, segments,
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
  return {
    map, format: plan.format, series: plan.series.length, samples: segments.reduce((n, s) => n + s.count, 0),
    sampleBytes: segments.reduce((n, s) => n + s.count * s.bytesPerSample, 0),
    residualBytes: ranges.reduce((n, [, length]) => n + length, 0), nwbBytes: statSync(out).size, rebuiltSha256,
    start: start + (opts.utcOffset ?? ""), startFromFile,
  };
}
/** The name the first version gave it. */
export const datToNwb = toNwb;

function writeFile(f: InstanceType<typeof h5wasm.File>, plan: Plan, bytes: Uint8Array, map: ByteMap, opts: Options, start: string, startFromFile: boolean) {
  const when = start + (opts.utcOffset ?? "");
  f.create_attribute("namespace", "core");
  f.create_attribute("neurodata_type", "NWBFile");
  f.create_attribute("nwb_version", NWB_VERSION);
  f.create_attribute("object_id", randomUUID());
  f.create_dataset({ name: "file_create_date", data: [new Date().toISOString().replace("Z", "+00:00")], shape: [1] });
  text(f, "identifier", `${TOOL}:${map.original.sha256}`);
  text(f, "session_description", `${opts.name}: ${plan.summary} Converted by ${TOOL} ${VERSION}; the original file can be rebuilt from this one byte for byte.`);
  text(f, "session_start_time", when);
  text(f, "timestamps_reference_time", when);
  for (const g of ["acquisition", "analysis", "processing", "stimulus", "stimulus/presentation", "stimulus/templates", "general", "general/devices", "general/intracellular_ephys", "scratch"]) f.create_group(g);
  const general = f.get("general") as Group;
  text(general, "source_script", `${TOOL} ${VERSION}`).create_attribute("file_name", `${TOOL} convert ${opts.name}`);
  text(general, "notes", [
    `Converted from ${opts.name} (${map.original.size} bytes, SHA-256 ${map.original.sha256}).`,
    `Samples are stored as the file held them; data * conversion + offset gives SI units. Nothing was filtered, resampled or rescaled.`,
    startFromFile
      ? `Times are the acquisition computer's clock${opts.utcOffset ? `, taken as UTC${opts.utcOffset} on the word of whoever converted the file` : "; the file records no time zone and none was given"}.`
      : opts.start
        ? `The file does not say when it was recorded. The start time, ${when}, is the word of whoever converted the file.`
        : `The file does not say when it was recorded, and no start time was given: the start time in this file is a placeholder and means nothing.`,
    `To rebuild the original: ${TOOL} restore THIS.nwb`,
  ].join("\n"));

  const device = (f.get("general/devices") as Group).create_group("amplifier");
  typed(device, "Device");
  device.create_attribute("description", plan.deviceDescription);
  const ephys = f.get("general/intracellular_ephys") as Group;
  for (const el of plan.electrodes) {
    const e = ephys.create_group(el.name);
    typed(e, "IntracellularElectrode");
    text(e, "description", el.description);
    e.create_soft_link("/general/devices/amplifier", "device");
  }

  const acquisition = f.get("acquisition") as Group;
  for (const s of plan.series) {
    const g = acquisition.create_group(s.name);
    typed(g, s.type);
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
    s.extra?.(g);
  }

  const scratch = f.get("scratch") as Group;
  const residual = gather(bytes, map.residual);
  const r = scratch.create_dataset({ name: RESIDUAL, data: residual, shape: [residual.byteLength], dtype: "<B", ...(opts.gzip && residual.byteLength > 0 ? { chunks: [Math.min(residual.byteLength, 1 << 18)], compression: opts.gzip } : {}) });
  typed(r, "ScratchData");
  r.create_attribute("notes", `Every byte of ${opts.name} that is not a sample of a series under /acquisition, in file order: ${plan.residualNote}. /scratch/${MAP} says where each run goes.`);
  const m = text(scratch, MAP, JSON.stringify(map));
  typed(m, "ScratchData");
  m.create_attribute("notes", `JSON. How ${opts.name} is rebuilt byte for byte from this file: the original's size and SHA-256, the [offset, length] of each run of /scratch/${RESIDUAL}, and for each series' data its offset, sample size, count and byte order in the original (and, for samples that take turns with other channels', the bytes of each turn and the bytes from one turn to the next).`);
}

/** The original file, rebuilt from an NWB file this tool wrote. */
export async function nwbToOriginal(path: string): Promise<{ name: string; bytes: Uint8Array; map: ByteMap }> {
  await h5wasm.ready;
  const f = new h5wasm.File(path, "r");
  try {
    const m = f.get(`scratch/${MAP}`) as InstanceType<typeof h5wasm.Dataset> | null;
    const r = f.get(`scratch/${RESIDUAL}`) as InstanceType<typeof h5wasm.Dataset> | null;
    if (!m || !r) throw new Error(`${path} was not written by ${TOOL}: it has no /scratch/${MAP}`);
    const map = JSON.parse(m.value as string) as ByteMap;
    const residual = r.value as Uint8Array;
    const bytes = rebuild(map.original.size, residual, map.segments, (s) => {
      const d = f.get(s.path.replace(/^\//, "")) as InstanceType<typeof h5wasm.Dataset> | null;
      if (!d) throw new Error(`${path}: ${s.path} is missing`);
      const v = d.value as Int16Array;
      if (v.BYTES_PER_ELEMENT !== s.bytesPerSample || v.length !== s.count) throw new Error(`${path}: ${s.path} holds ${v.length} samples of ${v.BYTES_PER_ELEMENT} bytes, not ${s.count} of ${s.bytesPerSample}`);
      return swapped(new Uint8Array(v.buffer, v.byteOffset, v.byteLength), s.bytesPerSample, s.littleEndian);
    });
    return { name: map.original.name, bytes, map };
  } finally {
    f.close();
  }
}
