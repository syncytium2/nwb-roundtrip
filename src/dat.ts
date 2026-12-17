// A PatchMaster bundle (.dat) laid out for conversion: each trace's samples as a segment of the byte map, with what
// the pulsed tree says about it for the NWB series.

import { bufferSource } from "./bytes.ts";
import type { Segment } from "./byteMap.ts";
import type { Dtype, Plan, SeriesPlan } from "./plan.ts";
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
}

export async function planDat(bytes: Uint8Array): Promise<DatPlan> {
  const heka = await openHeka(bufferSource(bytes));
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
  return { heka, traces, start: acquisitionClock(startStamp), startStamp };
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

/** The bundle as the NWB writer takes it. */
export function datSeries(plan: DatPlan, bytes: Uint8Array): Plan {
  const { heka } = plan;
  const amps = readAmplifiers(bytes, heka);
  const amplifiers = [...new Set(plan.traces.map((t) => t.trace.amplIndex))].filter((n) => n > 0).sort((a, b) => a - b);
  return {
    format: "patchmaster-bundle",
    summary: `PatchMaster ${heka.version} recording, ${heka.groups.length} group(s), ${plan.traces.length} trace(s).`,
    start: plan.start,
    deviceDescription: amps.deviceDescription,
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
          dataScaler: trace.dataScaler, zeroData: trace.zeroData, xStart_s: trace.xStart, bandwidth_Hz: trace.bandwidth,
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
    residualNote: "the bundle header, PatchMaster's trees (pulsed, stimulus, amplifier and the rest) and any bytes between them",
  };
}
