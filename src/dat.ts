// A PatchMaster recording (.dat) laid out for conversion: each trace's samples as a segment of the byte map, with what
// the pulsed tree says about it for the NWB series.
//
// Two kinds. A bundle is one .dat holding the samples and PatchMaster's trees. A recording PatchMaster did not finish
// (a crash) is left unbundled: NAME.dat holds a header and samples, and the trees are separate files beside it
// (NAME.pul, NAME.pgf, NAME.amp ...), written when the last finished series ended. The .dat went on growing after
// that, so it may end with samples no tree describes. Those are kept as bytes and are not made into a series: nothing
// in the files says where the lost series began, how it was scaled or when it was recorded
// (docs/adr/2026-12-18-fe3f-the-questions-open-on-2026-12-18-are-settled-as-recommended.md, point 4).

import { bufferSource } from "./bytes.ts";
import { residualRanges, type Segment } from "./byteMap.ts";
import type { Companion, Dtype, Plan, SeriesPlan } from "./plan.ts";
import { readAmplifiers } from "./datAmp.ts";
import { acquisitionClock, openHeka, type HekaFile, type HekaGroup, type HekaSeries, type HekaSweep, type HekaTrace } from "./heka.ts";

const BYTES = { int16: 2, int32: 4, real32: 4, real64: 8 } as const;

export interface DatTrace {
  /** The NWB series' name: g<group>_s<series>_sw<sweep>_t<trace>, as PatchMaster numbers them. */
  name: string;
  group: HekaGroup;
  series: HekaSeries;
  sweep: HekaSweep;
  trace: HekaTrace;
  /** Counted from 0 over every sweep of the file, in file order: the NWB sweep_number. */
  sweepNumber: number;
  segment: Segment;
}

export interface DatPlan {
  heka: HekaFile;
  traces: DatTrace[];
  /** The earliest sweep's time on the acquisition computer's clock, "YYYY-MM-DDTHH:MM:SS.sss" (the file has no zone). */
  start: string;
  /** PatchMaster's stamp for that moment, seconds. */
  startStamp: number;
  /** The trees are separate files: the recording was not finished. */
  unbundled: boolean;
  /** The amplifier tree of an unbundled recording, when it is among the files given. */
  ampFile: Uint8Array | null;
}

const extensionOf = (name: string) => (/\.[^.]+$/.exec(name)?.[0] ?? "").toLowerCase();

/**
 * Whether these bytes are the .dat of a recording PatchMaster left unbundled: its signature, and a header that lists
 * no item (a bundle lists its trees there).
 */
export function isUnbundledDat(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 256) return false;
  const signature = String.fromCharCode(...bytes.subarray(0, 4));
  if (signature !== "DAT1" && signature !== "DAT2") return false;
  for (let i = 0; i < 12; i++) {
    const o = 64 + 16 * i;
    // an item is listed when it has a length and an extension, in either byte order
    if (bytes.subarray(o + 4, o + 8).some((b) => b !== 0) && bytes[o + 8] !== 0) return false;
  }
  return true;
}

export async function planDat(bytes: Uint8Array, companions: readonly Companion[] = []): Promise<DatPlan> {
  const unbundled = isUnbundledDat(bytes);
  const beside = (ext: string) => companions.find((c) => extensionOf(c.name) === ext)?.bytes ?? null;
  const pul = unbundled ? beside(".pul") : null;
  if (unbundled && !pul) {
    throw new Error("an unbundled PatchMaster .dat (a recording PatchMaster did not finish): its trees are separate files, and its .pul was not given or is not beside it. Without the .pul nothing says where a trace's samples are");
  }
  if (!unbundled && companions.length) throw new Error(`a PatchMaster bundle holds its own trees: ${companions.map((c) => c.name).join(", ")} cannot be converted with it`);
  const heka = await openHeka(bufferSource(bytes), pul ? { pul: bufferSource(pul) } : {});
  const traces: DatTrace[] = [];
  let sweepNumber = 0;
  let startStamp = Infinity;
  for (const group of heka.groups) for (const series of group.series) for (const sweep of series.sweeps) {
    if (Number.isFinite(sweep.time)) startStamp = Math.min(startStamp, sweep.time);
    for (const trace of sweep.traces) {
      const name = `g${group.index}_s${series.index}_sw${sweep.index}_t${trace.index}`;
      const interleaved = trace.interleaveSize > 0;
      traces.push({
        name, group, series, sweep, trace, sweepNumber,
        segment: {
          path: `/acquisition/${name}/data`, offset: trace.dataOffset, bytesPerSample: BYTES[trace.dataFormat], count: trace.dataPoints,
          littleEndian: heka.littleEndian,
          ...(interleaved ? { blockBytes: trace.interleaveSize, blockSkip: trace.interleaveSkip } : {}),
        },
      });
    }
    sweepNumber++;
  }
  if (!Number.isFinite(startStamp)) throw new Error("No sweep in the file has a time stamp");
  return { heka, traces, start: acquisitionClock(startStamp), startStamp, unbundled, ampFile: unbundled ? beside(".amp") : null };
}

const DTYPE: Record<string, Dtype> = { int16: "<h", int32: "<i", real32: "<f", real64: "<d" };

/** Which NWB type a trace is, and its unit in NWB's words. */
function kindOf(t: DatTrace): { type: SeriesPlan["type"]; unit: string } {
  const { yUnit, recordingMode, amplIndex } = t.trace;
  const unit = yUnit === "V" ? "volts" : yUnit === "A" ? "amperes" : yUnit || "unknown";
  if (amplIndex === 0) return { type: "TimeSeries", unit };
  if (yUnit === "V" && recordingMode === "CClamp") return { type: "CurrentClampSeries", unit };
  if (yUnit === "A" && recordingMode !== "CClamp" && recordingMode !== null) return { type: "VoltageClampSeries", unit };
  // an amplifier channel that is neither the voltage of a current clamp nor the current of a voltage clamp
  return { type: "PatchClampSeries", unit };
}

/**
 * The bytes of an unbundled .dat that are in no trace its .pul describes: before the first described sample (the
 * header), between described traces, and after the last described sample (what PatchMaster wrote after it last saved
 * the trees).
 */
export function undescribed(plan: DatPlan, size: number): { before: number; between: number; after: number; afterStart: number } {
  const runs = residualRanges(size, plan.traces.map((t) => t.segment));
  const used = plan.traces.filter((t) => t.segment.count > 0);
  if (!used.length) return { before: 0, between: 0, after: size, afterStart: 0 };
  const first = Math.min(...used.map((t) => t.segment.offset));
  let before = 0, between = 0, after = 0, afterStart = size;
  const last = runs[runs.length - 1];
  const tail = last && last[0] + last[1] === size ? last : null;
  for (const run of runs) {
    if (run === tail) { after = run[1]; afterStart = run[0]; }
    else if (run[0] + run[1] <= first) before += run[1];
    else between += run[1];
  }
  return { before, between, after, afterStart };
}

/** The recording as the NWB writer takes it. */
export function datSeries(plan: DatPlan, bytes: Uint8Array): Plan {
  const { heka } = plan;
  const amps = readAmplifiers(bytes, heka, plan.ampFile);
  const u = plan.unbundled ? undescribed(plan, bytes.byteLength) : null;
  const lost = u
    ? u.after > 0
      ? `${u.after} bytes at the end of the .dat (from byte ${u.afterStart}) are in no trace the .pul describes: PatchMaster wrote them after it last saved its trees. They are kept as bytes in /general/original_file/residual and are not presented as a series, because no file of the recording says how they are laid out, scaled or timed.`
      : "Every byte of the .dat after its first described sample is in a trace the .pul describes."
    : "";
  const amplifiers = [...new Set(plan.traces.map((t) => t.trace.amplIndex))].filter((n) => n > 0).sort((a, b) => a - b);
  return {
    format: plan.unbundled ? "patchmaster-unbundled" : "patchmaster-bundle",
    summary: plan.unbundled
      ? `PatchMaster ${heka.version} recording that PatchMaster did not finish (its trees are separate files), ${heka.groups.length} group(s), ${plan.traces.length} trace(s) described by its .pul. ${lost}`
      : `PatchMaster ${heka.version} recording, ${heka.groups.length} group(s), ${plan.traces.length} trace(s).`,
    start: plan.start,
    deviceDescription: plan.unbundled
      ? `${amps.deviceDescription} In this recording PatchMaster's trees are separate files: their bytes are in the CompanionFile groups of /general/original_file, verbatim, and not in its residual.${plan.ampFile ? "" : " No amplifier tree (.amp) was among the files: an amplifier state is taken only from a series record."}`
      : amps.deviceDescription,
    electrodes: amplifiers.map((n) => ({ name: `electrode_${n}`, description: `PatchMaster amplifier ${n}` })),
    series: plan.traces.map((t) => {
      const { trace, series, sweep, group } = t;
      const kind = kindOf(t);
      return {
        name: t.name, type: kind.type, unit: kind.unit,
        description: `PatchMaster group ${group.index} "${group.label}", series ${series.index} "${series.label}", sweep ${sweep.index}, trace ${trace.index} "${trace.label}"`,
        // what the trace record says about itself, as stored: not applied to the samples
        comments: {
          recordingMode: trace.recordingMode, amplIndex: trace.amplIndex, adcChannel: trace.adcChannel, dataFormat: trace.dataFormat,
          dataScaler: trace.dataScaler, zeroData: trace.zeroData, xStart_s: trace.xStart, timeOffset_s_not_applied: trace.timeOffset, bandwidth_Hz: trace.bandwidth,
          cSlow_F: trace.cSlow, rsValue_ohm: trace.rsValue, holding: trace.holding,
          sweepTime_stamp: sweep.time, sweepTimer_s: sweep.timer, temperature: sweep.temperature, seriesComment: series.comment,
          amplifier: amps.comments(kind.type, t),
        },
        ...(kind.type === "TimeSeries" ? {} : { stimulusDescription: series.label, sweepNumber: t.sweepNumber, electrode: `electrode_${trace.amplIndex}` }),
        dtype: DTYPE[trace.dataFormat], conversion: trace.dataScaler, offset: 0,
        startingTime: sweep.time - plan.startStamp + trace.xStart, rate: 1 / trace.xInterval, segment: t.segment,
        settings: amps.settings(kind.type, t),
        extra: (g) => amps.write(g as Parameters<typeof amps.write>[0], kind.type, t),
      };
    }),
    ...(u ? { notes: [`This recording was not finished by PatchMaster (a crash): the .dat holds a header and samples, and the trees are separate files. ${lost}${u.between > 0 ? ` ${u.between} bytes between described traces are also in no trace.` : ""} Nothing was repaired or added.`] } : {}),
    residualNote: plan.unbundled
      ? "the .dat's header and every byte of it that is in no trace the .pul describes"
      : "the bundle header, PatchMaster's trees (pulsed, stimulus, amplifier and the rest) and any bytes between them",
  };
}
