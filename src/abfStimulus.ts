// The command an ABF file's protocol put on its analog outputs, from the epoch table.
//
// An ABF file does not record the command: it stores the table Clampex made it from (one column per epoch: a type, a
// level, a duration, and what each changes by from sweep to sweep). A command waveform in the NWB file is therefore
// made here, not copied, and every series made says so. It is made only where the table alone decides every sample:
//
// - episodic stimulation, every sweep the same length;
// - the output's waveform is on and comes from the epoch table (not from a stimulus file, which is not in the ABF);
// - every epoch is a step. A ramp or a train (pulse, triangle, cosine, biphasic) is not made: how Clampex places their
//   samples (whether a ramp's first sample is the old level or one increment past it, where a train's pulses fall) is
//   not confirmed against Clampex, and pyABF's reading of them is its author's own;
// - no user list varies the protocol, and the protocol does not alternate its outputs between sweeps;
// - no epoch runs to a negative length.
//
// Where a command is not made the reason is written beside the epoch table, which is always written as stored.
// The decision: docs/adr/2026-12-17-9a90-a-command-waveform-is-written-only-where-the-abf-epoch-table.md
//
// The rules for a step protocol are Axon's, as pyABF's waveform.py applies them (swharden/pyABF, commit 3ad9cd6f, MIT):
// the first 1/64 of a sweep is before the first epoch, at the holding level, or at the last sweep's last epoch level
// when the output is set to stay there between sweeps; the epochs follow end to end; after the last the output is at
// the holding level, or stays at the last epoch's level under the same setting. An epoch's level at sweep n (from 0)
// is its first level plus n times its increment, and likewise its duration.

import type { AbfDac, AbfLayout } from "./abf.ts";

export const EPOCH_TYPES: Record<number, string> = { 0: "off", 1: "step", 2: "ramp", 3: "pulse train", 4: "triangle train", 5: "cosine train", 7: "biphasic train" };
const letter = (i: number) => (i >= 0 && i < 26 ? String.fromCharCode(65 + i) : `#${i}`);

/** The epoch table of one output as a reader can take it in, values as stored. */
export function epochTable(d: AbfDac) {
  return d.epochs.map((e) => ({
    epoch: letter(e.index), type: EPOCH_TYPES[e.type] ?? `type ${e.type}`, firstLevel: e.level, levelIncrement: e.levelInc,
    firstDuration_samples: e.duration, durationIncrement_samples: e.durationInc,
    ...(e.pulsePeriod || e.pulseWidth ? { pulsePeriod_samples: e.pulsePeriod, pulseWidth_samples: e.pulseWidth } : {}),
  }));
}

export interface Command {
  /** Samples per sweep. */
  samples: number;
  /** True when some sweep's epochs run past the sweep's end and are cut there. */
  cut: boolean;
  /** The command of one sweep (from 0), in the output's unit. */
  sweep(n: number): Float64Array;
}

/** The command of one output, or the reason it is not made. */
export function commandOf(abf: AbfLayout, d: AbfDac): Command | { why: string } {
  if (!d.enabled || d.source === 0) return { why: "the output's waveform is off" };
  if (d.source === 2) return { why: "the waveform came from a stimulus file, which is not in the ABF file" };
  if (d.source !== 1) return { why: `the waveform source (${d.source}) is not one this reader knows` };
  if (d.epochs.length === 0) return { why: "the epoch table has no epoch that is on" };
  if (abf.mode !== 5) return { why: "the recording is not episodic stimulation" };
  const samples = abf.sweeps[0]?.samples ?? 0;
  if (samples === 0 || abf.sweeps.some((s) => s.samples !== samples)) return { why: "the sweeps are not all of one length" };
  if (abf.statedSweep !== null && abf.statedSweep !== samples) return { why: `the sweep holds ${samples} samples of each channel and the protocol's has ${abf.statedSweep}` };
  if (abf.userList) return { why: "a user list varies the protocol from sweep to sweep, so the epoch table alone is not the command" };
  if (abf.alternating) return { why: "the protocol alternates its outputs between sweeps" };
  const other = d.epochs.find((e) => e.type !== 1);
  if (other) return { why: `epoch ${letter(other.index)} is a ${EPOCH_TYPES[other.type] ?? `type ${other.type}`}: only step epochs are made into a waveform so far` };
  if (!Number.isFinite(d.holding) || Math.abs(d.holding) > 1e6) return { why: `the holding level (${d.holding}) is not a plausible number` };
  if (d.epochs.some((e) => !Number.isFinite(e.level) || !Number.isFinite(e.levelInc))) return { why: "an epoch's level is not a number" };
  const n = abf.sweeps.length;
  const duration = (e: AbfDac["epochs"][number], k: number) => e.duration + e.durationInc * k;
  for (let k = 0; k < n; k++) if (d.epochs.some((e) => duration(e, k) < 0)) return { why: `an epoch's duration is negative at sweep ${k + 1}` };
  const before = Math.floor(samples / 64);
  const total = (k: number) => before + d.epochs.reduce((sum, e) => sum + duration(e, k), 0);
  let cut = false;
  for (let k = 0; k < n; k++) if (total(k) > samples) cut = true;
  const last = d.epochs[d.epochs.length - 1];
  const lastLevel = (k: number) => last.level + last.levelInc * k;
  return {
    samples, cut,
    sweep(k) {
      const out = new Float64Array(samples);
      out.fill(k > 0 && d.holdsLastLevel ? lastLevel(k - 1) : d.holding, 0, before);
      let at = before;
      for (const e of d.epochs) {
        const to = Math.min(samples, at + duration(e, k));
        if (to > at) out.fill(e.level + e.levelInc * k, at, to);
        at = to;
      }
      if (at < samples) out.fill(d.holdsLastLevel ? lastLevel(k) : d.holding, at, samples);
      return out;
    },
  };
}
