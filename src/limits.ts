// PatchMaster stores the smallest and the largest value of each trace beside it, in the trace's unit (TrYmin at 224 and
// TrYmax at 232 of the trace's record, HEKA's PulsedFile_v9.txt). The samples times their scale should have those
// limits. Here they are compared, and a person is told when they do not agree.
//
// It is a check and nothing else: the samples are read as numbers here and nowhere on their way into the NWB file, and
// nothing is corrected. The rule is that of tools/scale_check.py (one part in a thousand of the largest sample), which
// reads the NWB file with code of its own and stays the independent check.

import { gatherSegment, rangesOf, swapped } from "./byteMap.ts";
import type { DatPlan, DatTrace } from "./dat.ts";

const PART = 1e-3;
/** How near a stored limit must be to a whole digitizer step to be called one. Limits of no whole step fall this near by chance 1 time in 100. */
const STEP = 0.005;

export interface Mismatch {
  name: string;
  /** PatchMaster's unit for the trace: "V", "A" or another. */
  unit: string;
  samples: [number, number];
  stored: [number, number];
  /** Both stored limits are whole steps of the trace's own scale, and no one factor turns the samples' limits into them. */
  wholeSteps: boolean;
}

export interface LimitCheck {
  /** Traces whose samples were compared with limits. */
  compared: number;
  /** Traces with no limits stored (both 0, or no such field), no samples, or no number among them. */
  none: number;
  differ: Mismatch[];
}

function extremes(file: Uint8Array, t: DatTrace): [number, number] | null {
  const s = t.segment;
  for (const [at, length] of rangesOf(s)) if (at < 0 || at + length > file.byteLength) return null; // refused elsewhere, with its reason
  const b = swapped(gatherSegment(file, s), s.bytesPerSample, s.littleEndian);
  const own = b.byteOffset % 8 === 0 ? b : b.slice();
  const x = t.trace.dataFormat === "int16" ? new Int16Array(own.buffer, own.byteOffset, s.count)
    : t.trace.dataFormat === "int32" ? new Int32Array(own.buffer, own.byteOffset, s.count)
      : t.trace.dataFormat === "real32" ? new Float32Array(own.buffer, own.byteOffset, s.count) : new Float64Array(own.buffer, own.byteOffset, s.count);
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < x.length; i++) { const v = x[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return null;
  const a = lo * t.trace.dataScaler, c = hi * t.trace.dataScaler;
  return a <= c ? [a, c] : [c, a];
}

/** Every trace's samples, in its unit, against the limits PatchMaster stored for it. */
export function checkLimits(plan: DatPlan, file: Uint8Array): LimitCheck {
  const out: LimitCheck = { compared: 0, none: 0, differ: [] };
  for (const t of plan.traces) {
    const r = t.trace.record;
    const v = new DataView(r.buffer, r.byteOffset, r.byteLength);
    const stored: [number, number] = r.byteLength >= 240 ? [v.getFloat64(224, plan.heka.littleEndian), v.getFloat64(232, plan.heka.littleEndian)] : [0, 0];
    const has = stored.every(Number.isFinite) && (stored[0] !== 0 || stored[1] !== 0);
    const samples = has && t.segment.count > 0 ? extremes(file, t) : null;
    if (!samples) { out.none++; continue; }
    out.compared++;
    const room = PART * Math.max(Math.abs(samples[0]), Math.abs(samples[1]));
    if (Math.abs(samples[0] - stored[0]) <= room && Math.abs(samples[1] - stored[1]) <= room) continue;
    const scale = t.trace.dataScaler, whole = (x: number) => Math.abs(x / scale - Math.round(x / scale)) < STEP;
    // one factor for both ends would be a wrong scale, and a whole one would make whole steps of any limits
    const [f, g] = [stored[0] / samples[0], stored[1] / samples[1]];
    const oneFactor = Math.abs(f - g) <= 0.01 * Math.abs(f);
    out.differ.push({
      name: t.name, unit: t.trace.yUnit, samples, stored,
      wholeSteps: (t.trace.dataFormat === "int16" || t.trace.dataFormat === "int32") && scale !== 0 && whole(stored[0]) && whole(stored[1]) && !oneFactor,
    });
  }
  return out;
}

/** How far a trace is off, as a share of the larger of the two spans: for choosing the one to show. */
function size(m: Mismatch): number {
  const span = Math.max(m.samples[1] - m.samples[0], m.stored[1] - m.stored[0]);
  const off = Math.max(Math.abs(m.samples[0] - m.stored[0]), Math.abs(m.samples[1] - m.stored[1]));
  return span > 0 ? off / span : off > 0 ? 1 : 0;
}

/** Two pairs of limits in a unit a person reads, with digits enough to show that they differ. */
function inWords(m: Mismatch): [string, string] {
  const [unit, k] = m.unit === "V" ? ["mV", 1e3] : m.unit === "A" ? ["pA", 1e12] : [m.unit, 1];
  for (let digits = 3; ; digits++) {
    const say = (p: [number, number]) => `${Number((p[0] * k).toPrecision(digits))} to ${Number((p[1] * k).toPrecision(digits))}${unit ? ` ${unit}` : ""}`;
    const a = say(m.samples), b = say(m.stored);
    if (a !== b || digits >= 15) return [a, b];
  }
}

/** The series' name with where to find it in PatchMaster: "g1_s2_sw3_t1 (group 1, series 2, sweep 3, trace 1)". */
function place(name: string): string {
  const m = /^g(\d+)_s(\d+)_sw(\d+)_t(\d+)$/.exec(name);
  return m ? `${name} (group ${m[1]}, series ${m[2]}, sweep ${m[3]}, trace ${m[4]})` : name;
}

export interface LimitWarning { title: string; what: string; why: string; todo: string }

/** What to tell a person, or null when every trace that could be compared agrees. */
export function limitWarning(c: LimitCheck | undefined): LimitWarning | null {
  if (!c || !c.differ.length) return null;
  const n = c.differ.length, worst = c.differ.reduce((a, b) => (size(b) > size(a) ? b : a));
  const [here, stored] = inWords(worst);
  return {
    title: n === c.compared ? "The numbers in this recording may be wrong" : `The numbers in ${n} of this recording's traces may be wrong`,
    what: `PatchMaster stores the smallest and largest value of each trace. ${n === c.compared ? (n === 1 ? "In the one trace" : `In all ${n} traces`) : `In ${n} of the ${c.compared} traces`} we could compare, the samples don't have those values. ${n === 1 ? "It is" : "The one furthest off is"} ${place(worst.name)}: its samples run from ${here}, and PatchMaster stored ${stored}.`,
    why: c.differ.every((m) => m.wholeSteps)
      ? "The samples and the stored values come from the same file, and they contradict each other. The scale looks right, because the stored values are whole digitizer steps of it. So either the samples changed after PatchMaster measured them, or this tool is reading the wrong part of the file. Nothing in the file says which."
      : "The samples, their scale and the stored values all come from the same file, and they contradict each other. The samples may have changed, the scale may be wrong, or this tool may be misreading the file. Nothing in the file says which.",
    todo: `Before you use or share these numbers, open the recording in PatchMaster and compare that trace with the NWB file. Nothing was corrected, and your original is stored exactly as it was.`,
  };
}

/** The warning as one paragraph, for the command line and for the NWB file's notes. */
export function warningText(w: LimitWarning): string {
  return `${w.title}. ${w.what} Why we can't say more: ${w.why[0].toLowerCase()}${w.why.slice(1)} What to do: ${w.todo[0].toLowerCase()}${w.todo.slice(1)}`;
}
