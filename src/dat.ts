// A PatchMaster bundle (.dat) laid out for conversion: each trace's samples as a segment of the byte map, with what
// the pulsed tree says about it for the NWB series.

import { bufferSource } from "./bytes.ts";
import type { Segment } from "./byteMap.ts";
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
