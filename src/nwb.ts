// PatchMaster .dat to NWB and back.
//
// The NWB file holds three things:
//   1. Standard NWB: one series per trace under /acquisition, its data the samples exactly as stored (same integer or
//      float type), with the scale to SI units, the unit, the sampling rate and the real start time beside them.
//   2. /scratch/nwb_roundtrip_residual: every byte of the original that is not a sample of one of those series.
//   3. /scratch/nwb_roundtrip_map: where each series' samples and each run of the residual sit in the original (JSON),
//      with the original's name, size and SHA-256.
// From 1, 2 and 3 the original file is rebuilt and its SHA-256 compared. convert does that itself before it reports.

import { createHash, randomUUID } from "node:crypto";
import h5wasm from "h5wasm/node";
import { gather, rangesOf, rebuild, residualRanges, swapped, type Segment } from "./byteMap.ts";
import { planDat, type DatPlan, type DatTrace } from "./dat.ts";

export const TOOL = "nwb-roundtrip";
export const VERSION = "0.0.1";
const NWB_VERSION = "2.7.0";
const MAP = "nwb_roundtrip_map";
const RESIDUAL = "nwb_roundtrip_residual";

export interface ByteMap {
  tool: string;
  toolVersion: string;
  format: "patchmaster-bundle";
  original: { name: string; size: number; sha256: string };
  /** [offset, length] of each run of the residual, in the order its bytes are stored. */
  residual: [number, number][];
  segments: Segment[];
}

export const sha256 = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

type Group = InstanceType<typeof h5wasm.Group>;
type Dtype = "<h" | "<i" | "<f" | "<d";
const DTYPE: Record<string, Dtype> = { int16: "<h", int32: "<i", real32: "<f", real64: "<d" };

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

/** Which NWB type a trace is, and its unit in NWB's words. */
function kindOf(t: DatTrace): { type: string; unit: string } {
  const { yUnit, recordingMode, amplIndex } = t.trace;
  const unit = yUnit === "V" ? "volts" : yUnit === "A" ? "amperes" : yUnit || "unknown";
  if (amplIndex === 0) return { type: "TimeSeries", unit };
  if (yUnit === "V" && recordingMode === "CClamp") return { type: "CurrentClampSeries", unit };
  if (yUnit === "A" && recordingMode !== "CClamp" && recordingMode !== null) return { type: "VoltageClampSeries", unit };
  // an amplifier channel that is neither the voltage of a current clamp nor the current of a voltage clamp
  return { type: "PatchClampSeries", unit };
}

export interface Converted {
  map: ByteMap;
  series: number;
  samples: number;
  residualBytes: number;
  nwbBytes: number;
  /** SHA-256 of the file rebuilt from the NWB just written; equal to map.original.sha256 or convert throws. */
  rebuiltSha256: string;
}

export interface Options {
  /** The original file's name, kept so restore can give it back. */
  name: string;
  /** The acquisition computer's offset from UTC, e.g. "-05:00". The file does not hold one; without it the NWB times carry none. */
  utcOffset?: string;
  /** gzip level for the samples, 0 to 9; 0 stores them uncompressed. */
  gzip?: number;
}

export async function datToNwb(bytes: Uint8Array, out: string, opts: Options): Promise<Converted> {
  await h5wasm.ready;
  const plan = await planDat(bytes);
  const segments = plan.traces.map((t) => t.segment);
  const ranges = residualRanges(bytes.byteLength, segments);
  const map: ByteMap = {
    tool: TOOL, toolVersion: VERSION, format: "patchmaster-bundle",
    original: { name: opts.name, size: bytes.byteLength, sha256: sha256(bytes) },
    residual: ranges, segments,
  };
  const f = new h5wasm.File(out, "w");
  try {
    writeFile(f, plan, bytes, map, opts);
  } finally {
    f.close();
  }
  const back = await nwbToOriginal(out);
  const rebuiltSha256 = sha256(back.bytes);
  if (rebuiltSha256 !== map.original.sha256 || back.bytes.byteLength !== bytes.byteLength) {
    throw new Error(`${opts.name}: the file rebuilt from ${out} is not the original (SHA-256 ${rebuiltSha256}, want ${map.original.sha256}). The NWB file is not a lossless copy; do not use it.`);
  }
  const { statSync } = await import("node:fs");
  return {
    map, series: plan.traces.length, samples: plan.traces.reduce((n, t) => n + t.trace.dataPoints, 0),
    residualBytes: ranges.reduce((n, [, length]) => n + length, 0), nwbBytes: statSync(out).size, rebuiltSha256,
  };
}

function writeFile(f: InstanceType<typeof h5wasm.File>, plan: DatPlan, bytes: Uint8Array, map: ByteMap, opts: Options) {
  const { heka } = plan;
  const when = plan.start + (opts.utcOffset ?? "");
  f.create_attribute("namespace", "core");
  f.create_attribute("neurodata_type", "NWBFile");
  f.create_attribute("nwb_version", NWB_VERSION);
  f.create_attribute("object_id", randomUUID());
  f.create_dataset({ name: "file_create_date", data: [new Date().toISOString().replace("Z", "+00:00")], shape: [1] });
  text(f, "identifier", `${TOOL}:${map.original.sha256}`);
  text(f, "session_description", `${opts.name}: PatchMaster ${heka.version} recording, ${heka.groups.length} group(s), ${plan.traces.length} trace(s). Converted by ${TOOL} ${VERSION}; the original file can be rebuilt from this one byte for byte.`);
  text(f, "session_start_time", when);
  text(f, "timestamps_reference_time", when);
  for (const g of ["acquisition", "analysis", "processing", "stimulus", "stimulus/presentation", "stimulus/templates", "general", "general/devices", "general/intracellular_ephys", "scratch"]) f.create_group(g);
  const general = f.get("general") as Group;
  text(general, "source_script", `${TOOL} ${VERSION}`).create_attribute("file_name", `${TOOL} convert ${opts.name}`);
  text(general, "notes", [
    `Converted from ${opts.name} (${map.original.size} bytes, SHA-256 ${map.original.sha256}).`,
    `Samples are stored as the file held them; data * conversion gives SI units. Nothing was filtered, resampled or rescaled.`,
    `Times are the acquisition computer's clock${opts.utcOffset ? `, taken as UTC${opts.utcOffset} on the word of whoever converted the file` : "; the file records no time zone and none was given"}.`,
    `To rebuild the original: ${TOOL} restore THIS.nwb`,
  ].join("\n"));

  const device = (f.get("general/devices") as Group).create_group("amplifier");
  typed(device, "Device");
  device.create_attribute("description", `Patch-clamp amplifier(s) as driven by PatchMaster ${heka.version}. The amplifier state PatchMaster stored (.amp tree) is carried verbatim in /scratch/${RESIDUAL}; it is not decoded yet.`);
  const ephys = f.get("general/intracellular_ephys") as Group;
  for (const n of [...new Set(plan.traces.map((t) => t.trace.amplIndex))].filter((n) => n > 0).sort((a, b) => a - b)) {
    const e = ephys.create_group(`electrode_${n}`);
    typed(e, "IntracellularElectrode");
    text(e, "description", `PatchMaster amplifier ${n}`);
    e.create_soft_link("/general/devices/amplifier", "device");
  }

  const acquisition = f.get("acquisition") as Group;
  for (const t of plan.traces) {
    const { trace, series, sweep, group } = t;
    const kind = kindOf(t);
    const dtype = DTYPE[trace.dataFormat];
    const g = acquisition.create_group(t.name);
    typed(g, kind.type);
    g.create_attribute("description", `PatchMaster group ${group.index} "${group.label}", series ${series.index} "${series.label}", sweep ${sweep.index}, trace ${trace.index} "${trace.label}"`);
    // what the trace record says about itself, as stored: not applied to the samples
    g.create_attribute("comments", JSON.stringify({
      recordingMode: trace.recordingMode, amplIndex: trace.amplIndex, adcChannel: trace.adcChannel, dataFormat: trace.dataFormat,
      dataScaler: trace.dataScaler, zeroData: trace.zeroData, xStart_s: trace.xStart, bandwidth_Hz: trace.bandwidth,
      cSlow_F: trace.cSlow, rsValue_ohm: trace.rsValue, holding: trace.holding,
      sweepTime_stamp: sweep.time, sweepTimer_s: sweep.timer, temperature: sweep.temperature, seriesComment: series.comment,
    }));
    if (kind.type !== "TimeSeries") {
      g.create_attribute("stimulus_description", series.label);
      g.create_attribute("sweep_number", t.sweepNumber, [], "<I");
      g.create_soft_link(`/general/intracellular_ephys/electrode_${trace.amplIndex}`, "electrode");
    }
    const raw = gather(bytes, rangesOf(t.segment));
    const n = trace.dataPoints;
    const data = g.create_dataset({
      name: "data", data: asTyped(swapped(raw, t.segment.bytesPerSample, t.segment.littleEndian), dtype), shape: [n], dtype,
      ...(opts.gzip && n > 0 ? { chunks: [Math.min(n, 1 << 18)], compression: opts.gzip } : {}),
    });
    data.create_attribute("conversion", trace.dataScaler, [], "<d");
    data.create_attribute("offset", 0, [], "<d");
    data.create_attribute("resolution", -1, [], "<d");
    data.create_attribute("unit", kind.unit);
    const start = g.create_dataset({ name: "starting_time", data: f64(sweep.time - plan.startStamp + trace.xStart), shape: [], dtype: "<d" });
    start.create_attribute("rate", 1 / trace.xInterval, [], "<d");
    start.create_attribute("unit", "seconds");
  }

  const scratch = f.get("scratch") as Group;
  const residual = gather(bytes, map.residual);
  const r = scratch.create_dataset({ name: RESIDUAL, data: residual, shape: [residual.byteLength], dtype: "<B", ...(opts.gzip && residual.byteLength > 0 ? { chunks: [Math.min(residual.byteLength, 1 << 18)], compression: opts.gzip } : {}) });
  typed(r, "ScratchData");
  r.create_attribute("notes", `Every byte of ${opts.name} that is not a sample of a series under /acquisition, in file order: the bundle header, PatchMaster's trees (pulsed, stimulus, amplifier and the rest) and any bytes between them. /scratch/${MAP} says where each run goes.`);
  const m = text(scratch, MAP, JSON.stringify(map));
  typed(m, "ScratchData");
  m.create_attribute("notes", `JSON. How ${opts.name} is rebuilt byte for byte from this file: the original's size and SHA-256, the [offset, length] of each run of /scratch/${RESIDUAL}, and for each series' data its offset, sample size, count and byte order in the original.`);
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
