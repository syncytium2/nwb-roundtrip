// A PatchMaster recording (.dat) laid out for conversion: each trace's samples as a segment of the byte map, with what
// the pulsed tree says about it for the NWB series.
//
// Two kinds. A bundle is one .dat holding the samples and PatchMaster's trees. A recording PatchMaster did not finish
// (a crash) is left unbundled: NAME.dat holds a header and samples, and the trees are separate files beside it
// (NAME.pul, NAME.pgf, NAME.amp ...), written when the last finished series ended. The .dat went on growing after
// that, so it may end with samples no tree describes. Those are kept as bytes and are not made into a series: nothing
// in the files says where the lost series began, how it was scaled or when it was recorded
// (docs/adr/2026-12-18-fe3f-the-questions-open-on-2026-12-18-are-settled-as-recommended.md, on recordings left as separate files).

import { bufferSource } from "./bytes.ts";
import { residualRanges, type Segment } from "./byteMap.ts";
import type { Companion, Dtype, Plan, SeriesPlan } from "./plan.ts";
import { readAmplifiers } from "./datAmp.ts";
import { checkLimits, limitWarning, warningText } from "./limits.ts";
import { BYTES_PER_SAMPLE as BYTES, acquisitionClock, clockSeconds, openHeka, type HekaFile, type HekaGroup, type HekaSeries, type HekaSweep, type HekaTrace } from "./heka.ts";

/**
 * Whether a PatchMaster time stamp (seconds) is a time. Some sweeps hold a fraction of a second there, which would be
 * 1990-01-01: the clock was not written. HEKA's demonstration files have such sweeps, in series that do have a time.
 */
const isTime = (stamp: number) => Number.isFinite(stamp) && stamp >= 86400;

export interface DatTrace {
  /** The NWB series' name: g<group>_s<series>_sw<sweep>_t<trace>, as PatchMaster numbers them. */
  name: string;
  group: HekaGroup;
  series: HekaSeries;
  sweep: HekaSweep;
  trace: HekaTrace;
  /** Counted from 0 over every sweep of the file, in file order: the NWB sweep_number. */
  sweepNumber: number;
  /** The sweep's time stamp, or its series' where the sweep's own was not set. */
  stamp: number;
  stampFrom: "sweep" | "series" | "not set";
  segment: Segment;
}

export interface DatPlan {
  heka: HekaFile;
  traces: DatTrace[];
  /** The earliest sweep's time on the acquisition computer's clock, "YYYY-MM-DDTHH:MM:SS.sss" (the file has no zone); null when no sweep or series has a time. */
  start: string | null;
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
  // The session starts at the earliest clock that can be right, so that a clock before PatchMaster existed does not
  // set it; when none can, at the earliest of all. Either way every sweep's time is its own clock: only the reference
  // the offsets are counted from moves.
  let earliest: number | null = null, earliestPossible: number | null = null;
  for (const group of heka.groups) for (const series of group.series) for (const sweep of series.sweeps) {
    const stampFrom = isTime(sweep.time) ? "sweep" : isTime(series.time) ? "series" : "not set";
    const stamp = stampFrom === "series" ? series.time : sweep.time;
    if (stampFrom !== "not set") {
      if (earliest === null || clockSeconds(stamp) < clockSeconds(earliest)) earliest = stamp;
      if (possible(stamp) && (earliestPossible === null || clockSeconds(stamp) < clockSeconds(earliestPossible))) earliestPossible = stamp;
    }
    for (const trace of sweep.traces) {
      const name = `g${group.index}_s${series.index}_sw${sweep.index}_t${trace.index}`;
      const interleaved = trace.interleaveSize > 0;
      traces.push({
        name, group, series, sweep, trace, sweepNumber, stamp, stampFrom,
        segment: {
          path: `/acquisition/${name}/data`, offset: trace.dataOffset, bytesPerSample: BYTES[trace.dataFormat], count: trace.dataPoints,
          littleEndian: heka.littleEndian,
          ...(interleaved ? { blockBytes: trace.interleaveSize, blockSkip: trace.interleaveSkip } : {}),
        },
      });
    }
    sweepNumber++;
  }
  const start = earliestPossible ?? earliest;
  return { heka, traces, start: start === null ? null : acquisitionClock(start), startStamp: start ?? 0, unbundled, ampFile: unbundled ? beside(".amp") : null };
}

const DTYPE: Record<string, Dtype> = { int16: "<h", int32: "<i", real32: "<f", real64: "<d" };

/**
 * What PatchMaster did to a trace before it stored it, from the trace's record (HEKA's PulsedFile_v9.txt: TrAverageCount
 * at 52, TrLeakTraces at 60, TrDataKind at 64, whose bit 1 is IsLeak and bit 2 IsVirtual). "Traces with leak pulses are
 * stored leak-subtracted" (HEKA, DataFormat_v1000.pdf), and the leak responses are traces of their own when they are kept.
 */
export function madeHow(t: DatTrace, littleEndian: boolean): { isLeak: boolean; isVirtual: boolean; leakTraces: number; averageCount: number } {
  const r = t.trace.record;
  if (r.byteLength < 66) return { isLeak: false, isVirtual: false, leakTraces: 0, averageCount: 0 };
  const v = new DataView(r.buffer, r.byteOffset, r.byteLength), kind = v.getUint16(64, littleEndian);
  const isLeak = (kind & 2) !== 0;
  return { isLeak, isVirtual: (kind & 4) !== 0, leakTraces: isLeak ? 0 : v.getInt32(60, littleEndian), averageCount: v.getInt32(52, littleEndian) };
}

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

/**
 * What to say of clock times that cannot all be right, or null. The times are written as the file's clock gives them, and
 * none is corrected: only the person who recorded can say what they should be.
 */
function oddClock(plan: DatPlan): string[] {
  const timed = plan.traces.filter((t) => t.stampFrom !== "not set");
  if (!timed.length) return [];
  const clocks = timed.map((t) => acquisitionClock(t.stamp));
  const first = clocks.reduce((a, b) => (b < a ? b : a)), last = clocks.reduce((a, b) => (b > a ? b : a));
  const early = new Set(timed.filter((_, i) => clocks[i] < CLOCK_FLOOR).map((t) => t.sweepNumber)).size;
  const possibleClocks = clocks.filter((c) => c >= CLOCK_FLOOR);
  const firstPossible = possibleClocks.length ? possibleClocks.reduce((a, b) => (b < a ? b : a)) : first;
  const days = (Date.parse(last + "Z") - Date.parse(firstPossible + "Z")) / 86400000;
  return [
    ...(early
      ? [possibleClocks.length
        ? `${early} sweep(s) have a clock time before 1980 (the earliest is ${first.slice(0, 10)}), which cannot be right. Each is written as the file gives it, so they start before the session, which starts at the earliest clock time that can be right (${firstPossible.slice(0, 10)}).`
        : `Every sweep's clock time is before 1980 (the earliest is ${first.slice(0, 10)}), which cannot be right. They are written as the file gives them, and the session starts at the earliest.`]
      : []),
    ...(days > 366 ? [`The sweeps' clock times run from ${firstPossible.slice(0, 10)} to ${last.slice(0, 10)}: recordings of different days in one file, or a clock that was wrong. The NWB file's session starts at the first of them.`] : []),
  ];
}

/** 1980 is before any PatchMaster: a clock time earlier than this cannot be right. */
const CLOCK_FLOOR = "1980";
const possible = (stamp: number) => acquisitionClock(stamp) >= CLOCK_FLOOR;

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
  // what a reader must know of the times and the zero offset, said when it applies
  const sweepsFrom = (from: DatTrace["stampFrom"]) => new Set(plan.traces.filter((t) => t.stampFrom === from).map((t) => t.sweepNumber)).size;
  const bySeries = sweepsFrom("series"), untimed = sweepsFrom("not set");
  const remarks = [
    ...(bySeries ? [`${bySeries} sweep(s) have no clock time of their own in the file. Each is given the time of the series it is in, so the sweeps of such a series share one start.`] : []),
    ...(untimed ? [`${untimed} sweep(s) have no clock time in the file, nor has their series: their start times mean nothing.`] : []),
    ...oddClock(plan),
  ];
  const zeroed = plan.traces.filter((t) => t.trace.zeroData !== 0).length;
  const zeroNote = zeroed ? `PatchMaster stored a zero offset for ${zeroed} of the ${plan.traces.length} traces. It is given in the series' comments (zeroData_not_applied, in the trace's unit) and is not subtracted from the samples. PatchMaster subtracts it on its screen and in its exports when "Subtract Zero Offset" is on, so its numbers can differ from these by that amount.` : "";
  const how = new Map(plan.traces.map((t) => [t, madeHow(t, heka.littleEndian)]));
  const count = (f: (h: ReturnType<typeof madeHow>) => boolean) => [...how.values()].filter(f).length;
  const leaks = count((h) => h.isLeak), subtracted = count((h) => h.leakTraces > 0);
  const leakNote = [
    ...(subtracted ? [`${subtracted} of the ${plan.traces.length} traces were leak-subtracted by PatchMaster before it stored them (leakTraces_subtractedByPatchMaster in the series' comments). Do not subtract the leak again.`] : []),
    ...(leaks ? [`${leaks} of the series are leak responses, not responses to the protocol: the series' description says so.`] : []),
  ].join(" ");
  const limits = checkLimits(plan, bytes), warning = limitWarning(limits);
  const off = new Map(limits.differ.map((m) => [m.name, m]));
  const amplifiers = [...new Set(plan.traces.map((t) => t.trace.amplIndex))].filter((n) => n > 0).sort((a, b) => a - b);
  return {
    format: plan.unbundled ? "patchmaster-unbundled" : "patchmaster-bundle",
    summary: plan.unbundled
      ? `PatchMaster ${heka.version} recording that PatchMaster did not finish (its trees are separate files), ${heka.groups.length} group(s), ${plan.traces.length} trace(s) described by its .pul. ${lost}${remarks.length ? " " + remarks.join(" ") : ""}`
      : `PatchMaster ${heka.version} recording, ${heka.groups.length} group(s), ${plan.traces.length} trace(s).${remarks.length ? " " + remarks.join(" ") : ""}`,
    start: plan.start,
    deviceDescription: plan.unbundled
      ? `${amps.deviceDescription} In this recording PatchMaster's trees are separate files: their bytes are in the CompanionFile groups of /general/original_file, verbatim, and not in its residual.${plan.ampFile ? "" : " No amplifier tree (.amp) was among the files: an amplifier state is taken only from a series record."}`
      : amps.deviceDescription,
    electrodes: amplifiers.map((n) => ({ name: `electrode_${n}`, description: `PatchMaster amplifier ${n}` })),
    series: plan.traces.map((t) => {
      const { trace, series, sweep, group } = t;
      const kind = kindOf(t), h = how.get(t)!;
      return {
        name: t.name, type: kind.type, unit: kind.unit,
        description: `PatchMaster group ${group.index} "${group.label}", series ${series.index} "${series.label}", sweep ${sweep.index}, trace ${trace.index} "${trace.label}"${h.isLeak ? ". A leak response, recorded for leak subtraction: not the response to the protocol" : ""}${h.isVirtual ? ". Computed by PatchMaster, not recorded" : ""}`,
        // what the trace record says about itself, as stored: not applied to the samples
        comments: {
          recordingMode: trace.recordingMode, amplIndex: trace.amplIndex, adcChannel: trace.adcChannel, dataFormat: trace.dataFormat,
          dataScaler: trace.dataScaler, zeroData_not_applied: trace.zeroData, xStart_s: trace.xStart, timeOffset_s_not_applied: trace.timeOffset, bandwidth_Hz: trace.bandwidth,
          ...(h.leakTraces > 0 ? { leakTraces_subtractedByPatchMaster: h.leakTraces } : {}), ...(h.averageCount > 1 ? { averageCount: h.averageCount } : {}),
          ...(off.has(t.name) ? { samples_disagreeWithLimitsStoredByPatchMaster: { samples: off.get(t.name)!.samples, stored: off.get(t.name)!.stored, ...(off.get(t.name)!.stray ? { samplesOutside: off.get(t.name)!.stray!.count, firstAt_s: off.get(t.name)!.stray!.firstAt } : {}) } } : {}),
          cSlow_F: trace.cSlow, rsValue_ohm: trace.rsValue, holding: trace.holding,
          sweepTime_stamp: sweep.time, ...(t.stampFrom === "sweep" ? {} : { startTimeFrom: t.stampFrom === "series" ? "the series' time: the sweep's own was not set" : "nothing: neither the sweep nor its series has a time" }), sweepTimer_s: sweep.timer, temperature: sweep.temperature, seriesComment: series.comment,
          amplifier: amps.comments(kind.type, t),
        },
        ...(kind.type === "TimeSeries" ? {} : { stimulusDescription: series.label, sweepNumber: t.sweepNumber, electrode: `electrode_${trace.amplIndex}` }),
        dtype: DTYPE[trace.dataFormat], conversion: trace.dataScaler, offset: 0,
        startingTime: (t.stampFrom === "not set" ? 0 : clockSeconds(t.stamp) - clockSeconds(plan.startStamp)) + trace.xStart, rate: 1 / trace.xInterval, segment: t.segment,
        settings: amps.settings(kind.type, t),
        extra: (g) => amps.write(g as Parameters<typeof amps.write>[0], kind.type, t),
      };
    }),
    remarks,
    limits,
    notes: [...(warning ? [`WARNING. ${warningText(warning)}`] : []), ...remarks, ...(zeroNote ? [zeroNote] : []), ...(leakNote ? [leakNote] : []), ...(u ? [`This recording was not finished by PatchMaster (a crash): the .dat holds a header and samples, and the trees are separate files. ${lost}${u.between > 0 ? ` ${u.between} bytes between described traces are also in no trace.` : ""} Nothing was repaired or added.`] : [])],
    residualNote: plan.unbundled
      ? "the .dat's header and every byte of it that is in no trace the .pul describes"
      : "the bundle header, PatchMaster's trees (pulsed, stimulus, amplifier and the rest) and any bytes between them",
  };
}
