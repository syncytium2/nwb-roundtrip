// What a format's reader hands the NWB writer: the series to write, each with the place of its samples in the
// original file, and the words that describe the file. The writer knows nothing about PatchMaster or Axon.

import type { Segment } from "./byteMap.ts";
import type { LimitCheck } from "./limits.ts";
import type { PairingFacts } from "./pairing.ts";

export type Dtype = "<h" | "<i" | "<f" | "<d";

export interface SeriesPlan {
  /** The group's name under /acquisition. */
  name: string;
  type: "TimeSeries" | "PatchClampSeries" | "CurrentClampSeries" | "VoltageClampSeries";
  /** NWB's word for the unit ("volts", "amperes"), or the file's own unit where it is neither. */
  unit: string;
  description: string;
  /** What the file says about the series, as stored and not applied to the samples. Written as JSON. */
  comments: Record<string, unknown>;
  /** PatchClampSeries only. */
  stimulusDescription?: string;
  sweepNumber?: number;
  /** PatchClampSeries only: the name of one of the plan's electrodes. */
  electrode?: string;
  dtype: Dtype;
  /** data * conversion + offset is in `unit`. */
  conversion: number;
  offset: number;
  /** Seconds from the plan's start. */
  startingTime: number;
  /** Samples per second. */
  rate: number;
  segment: Segment;
  /**
   * Amplifier settings NWB core has no field for, written as fields of the ndx-roundtrip extension's series type
   * (spec/ndx-roundtrip.extensions.yaml). Only what the file holds for this series.
   */
  settings?: { name: string; value: number; unit: string }[];
  /** More fields for the series' group, written after the rest (the amplifier's settings). */
  extra?: (group: unknown) => void;
}

/**
 * A command waveform made from what the file says of its protocol. Its samples are not in the original file: nothing
 * of the round trip rests on it.
 */
export interface StimulusPlan {
  /** The group's name under /stimulus/presentation. */
  name: string;
  unit: string;
  description: string;
  comments: Record<string, unknown>;
  /** data * conversion is in `unit`. */
  conversion: number;
  startingTime: number;
  rate: number;
  /** Made when the series is written, so a long file's commands are not all in memory at once. */
  data: () => Float64Array;
}

/** Notes made during the recording, each at a time. */
export interface AnnotationPlan {
  /** The group's name under /acquisition. */
  name: string;
  description: string;
  /** Seconds from the plan's start. */
  times: number[];
  texts: string[];
}

/**
 * Another file of the same recording, which holds no samples of a series: a tree PatchMaster left as a separate file
 * when it did not finish the recording. Kept whole.
 */
export interface Companion {
  /** The file's name, without its folder. */
  name: string;
  bytes: Uint8Array;
}

export interface Plan {
  /** What a person should hear of this file when it is converted: that it is cut short, that a unit looks wrong. In the summary too. */
  remarks?: string[];
  /** The byte map's name for the kind of file. */
  format: "patchmaster-bundle" | "patchmaster-unbundled" | "abf1" | "abf2";
  /** One sentence for the session description: what the file is. */
  summary: string;
  /** When the recording began on the acquisition computer's clock, "YYYY-MM-DDTHH:MM:SS.sss", or null when the file does not say. */
  start: string | null;
  deviceDescription: string;
  electrodes: { name: string; description: string }[];
  series: SeriesPlan[];
  stimulus?: StimulusPlan[];
  /** For /general/stimulus: what the file says of its stimulus, and what was and was not made of it. */
  stimulusNotes?: string;
  annotations?: AnnotationPlan[];
  /** What a person may pair as stimulus and response, where the file does not say (ABF). */
  pairing?: PairingFacts;
  /** Sentences for /general/notes: what a reader must know of this file that the series do not show. */
  notes?: string[];
  /** PatchMaster: each trace's samples against the smallest and largest value the file stores for it. */
  limits?: LimitCheck;
  /** What the residual holds, for the note on it. */
  residualNote: string;
}
