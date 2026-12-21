// A simulated current-clamp recording of a GnRH neuron as a PatchMaster .dat: the page's demonstration file.
//
//   node scripts/simulated-gnrh.ts RECORDING.json OUT.dat
//
// RECORDING.json is made by gaba_excites (`node scripts/recording.ts RECORDING.json`, at the commit it names): the
// Adams et al. (2018) GnRH model under the step protocol of that paper, with recording and membrane noise. This writes
// its sweeps as one PatchMaster series of 19 sweeps, each one current-clamp voltage trace in 16-bit integers, with the
// step protocol in the stimulus tree, and OUT.truth.json beside it (what went in, the spikes in each step, and the
// commit). Nothing in the file was recorded. The same RECORDING.json gives the same bytes.
//
// The layout is that of a real PatchMaster v2x90.3 file (HEKA's Evoked_APs.dat: file format 0; record sizes 640, 144,
// 1728, 352 and 512 in the pulsed tree and 1144, 248, 400 and 80 in the stimulus tree); field offsets are HEKA's
// (PulsedFile_v9.txt, StimFile_v9.txt, FileFormat.txt). Fields not set are zero.

import { readFileSync, writeFileSync } from "node:fs";
import { serializeTree, type Tree, type TreeNode } from "../src/hekaTree.ts";
import { patchmasterTimeFromClock } from "../src/heka.ts";
import { VERSION } from "../src/nwb.ts";

interface Recording {
  what: string; tool: string; commit: string | null; dirty: boolean; preset: string; label: string; citation: string; doi: string;
  seed: number; sampleMs: number; stepStart_ms: number; stepDur_ms: number; sweepMs: number; ihold_pA: number;
  noise: Record<string, number>; electrode: Record<string, number>;
  sweeps: { step_pA: number; spikes: number; vRec_mV: number[]; iCmd_pA: number[] }[];
}

const LE = true;
const VERSION_TEXT = "v2x90.3, simulated";
const START = "2026-01-01T12:00:00";
/** Volts per integer: ±1 V in 16 bits, as an EPC 10's voltage monitor is digitized. */
const SCALER = 2 ** -15;
/** A new sweep every 2 s, as a step family is usually run. */
const SWEEP_INTERVAL = 2;
const BUNDLE_HEADER_SIZE = 256;

const ascii = new TextEncoder();
function rec(size: number, fill: (v: DataView, b: Uint8Array) => void): Uint8Array {
  const b = new Uint8Array(size);
  fill(new DataView(b.buffer), b);
  return b;
}
const text = (b: Uint8Array, at: number, s: string) => b.set(ascii.encode(s), at);
const node = (level: number, bytes: Uint8Array, children: TreeNode[] = []): TreeNode => ({ level, bytes, children });

export function simulatedGnrh(r: Recording): { bytes: Uint8Array; truth: object } {
  if (r.dirty || !r.commit) throw new Error("the recording was not made from a committed gaba_excites: make it again from a clean checkout");
  const dt = r.sampleMs / 1000;
  const t0 = patchmasterTimeFromClock(START);
  const chunks: Int16Array[] = [];
  const sweeps: TreeNode[] = [];
  let offset = BUNDLE_HEADER_SIZE;
  r.sweeps.forEach((s, k) => {
    const n = s.vRec_mV.length;
    const raw = new Int16Array(n);
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < n; i++) {
      raw[i] = Math.max(-32768, Math.min(32767, Math.round(s.vRec_mV[i] / 1000 / SCALER)));
      lo = Math.min(lo, raw[i]);
      hi = Math.max(hi, raw[i]);
    }
    chunks.push(raw);
    const trace = rec(512, (v, b) => {
      text(b, 4, "Vmon-1"); // TrLabel
      v.setInt32(40, offset, LE); // TrData
      v.setInt32(44, n, LE); // TrDataPoints
      b[68] = 4; // TrRecordingMode: CClamp
      b[69] = 1; // TrAmplIndex
      b[70] = 0; // TrDataFormat: int16
      v.setFloat64(72, SCALER, LE); // TrDataScaler
      text(b, 96, "V"); // TrYUnit
      v.setFloat64(104, dt, LE); // TrXInterval
      text(b, 120, "s"); // TrXUnit
      v.setFloat64(128, 1, LE); // TrYRange, V
      v.setFloat64(144, 1000 * (r.noise.recFilter || 10), LE); // TrBandwidth, Hz
      b[220] = 1; // TrValidYrange
      v.setFloat64(224, lo * SCALER, LE); // TrYmin
      v.setFloat64(232, hi * SCALER, LE); // TrYmax
      v.setFloat64(408, r.ihold_pA * 1e-12, LE); // TrTrHolding, A
    });
    offset += 2 * n;
    sweeps.push(node(3, rec(352, (v, b) => {
      text(b, 4, `${s.step_pA} pA`); // SwLabel
      v.setInt32(40, 1, LE); // SwStimCount
      v.setInt32(44, k + 1, LE); // SwSweepCount
      v.setFloat64(48, t0 + k * SWEEP_INTERVAL, LE); // SwTime
      v.setFloat64(56, k * SWEEP_INTERVAL, LE); // SwTimer
      v.setFloat64(96, 32, LE); // SwTemperature, °C
    }), [node(4, trace)]));
  });
  const series = rec(1728, (v, b) => {
    text(b, 4, "IV"); // SeLabel
    text(b, 36, "simulated by gaba_excites: not a recording"); // SeComment
    v.setInt32(116, 1, LE); // SeSeriesCount
    v.setInt32(120, r.sweeps.length, LE); // SeNumberSweeps
    v.setFloat64(136, t0, LE); // SeTime
  });
  const group = rec(144, (v, b) => {
    text(b, 4, "GnRH neuron, simulated"); // GrLabel
    text(b, 36, `${r.citation}`.slice(0, 79)); // GrText
    v.setInt32(116, 1, LE); // GrExperimentNumber
    v.setInt32(120, 1, LE); // GrGroupCount
  });
  const pul: Tree = {
    littleEndian: LE, sizes: [640, 144, 1728, 352, 512],
    root: node(0, rec(640, (v, b) => { text(b, 8, VERSION_TEXT); v.setFloat64(520, t0, LE); }), [node(1, group, [node(2, series, sweeps)])]),
  };

  // The stimulus: hold, step, hold, in amperes; the step's level rises by the family's increment from sweep to sweep.
  const steps = r.sweeps.map((s) => s.step_pA);
  const delta = steps.length > 1 ? steps[1] - steps[0] : 0;
  if (steps.some((a, k) => Math.abs(a - (steps[0] + k * delta)) > 1e-9)) throw new Error("the steps are not a family with one increment");
  const segment = (level_A: number, seconds: number, increment_A = 0) => node(3, rec(80, (v) => {
    v.setUint8(4, 0); // seClass: constant
    v.setUint8(5, 1); // seStoreKind: store
    v.setUint8(6, 0); // seVoltageIncMode: increase
    v.setUint8(7, 0); // seDurationIncMode: increase
    v.setFloat64(8, level_A, LE); // seVoltage (the channel's unit, here A)
    v.setFloat64(20, 1, LE); // seDeltaVFactor
    v.setFloat64(28, increment_A, LE); // seDeltaVIncrement
    v.setFloat64(36, seconds, LE); // seDuration
    v.setFloat64(48, 1, LE); // seDeltaTFactor
  }));
  const hold = r.ihold_pA * 1e-12;
  const channel = node(2, rec(400, (v, b) => {
    text(b, 12, "V"); // chYUnit: what is recorded
    v.setInt16(20, 0, LE); // chAdcChannel
    b[22] = 1; // chAdcMode: analog
    b[23] = 1; // chDoWrite
    b[25] = 2; // chAmplMode: current clamp
    v.setInt16(28, 0, LE); // chDacChannel
    text(b, 40, "A"); // chDacUnit: what is applied
    v.setFloat64(48, hold, LE); // chHolding
    v.setUint16(76, 1, LE); // chStimToDacID: use the stimulus scale
  }), [
    segment(hold, r.stepStart_ms / 1000),
    segment(hold + steps[0] * 1e-12, r.stepDur_ms / 1000, delta * 1e-12),
    segment(hold, (r.sweepMs - r.stepStart_ms - r.stepDur_ms) / 1000),
  ]);
  const stimulation = node(1, rec(248, (v, b) => {
    text(b, 4, "IV"); // stEntryName
    v.setInt32(100, 1, LE); // stDataStartSegment
    v.setFloat64(104, r.stepStart_ms / 1000, LE); // stDataStartTime
    v.setFloat64(112, dt, LE); // stSampleInterval
    v.setFloat64(120, SWEEP_INTERVAL, LE); // stSweepInterval
    v.setInt32(144, r.sweeps.length, LE); // stNumberSweeps
    v.setInt32(152, 1, LE); // stNumberAverages
    v.setInt32(156, 1, LE); // stActualAdcChannels
    v.setInt32(160, 1, LE); // stActualDacChannels
  }), [channel]);
  const pgf: Tree = { littleEndian: LE, sizes: [1144, 248, 400, 80], root: node(0, rec(1144, (_v, b) => text(b, 8, VERSION_TEXT)), [stimulation]) };

  const pulBytes = serializeTree(pul), pgfBytes = serializeTree(pgf);
  const items: [string, number, number][] = [[".dat", BUNDLE_HEADER_SIZE, offset - BUNDLE_HEADER_SIZE], [".pul", offset, pulBytes.length], [".pgf", offset + pulBytes.length, pgfBytes.length]];
  const header = rec(BUNDLE_HEADER_SIZE, (v, b) => {
    text(b, 0, "DAT2");
    text(b, 8, VERSION_TEXT);
    v.setFloat64(40, t0, LE); // time
    v.setInt32(48, items.length, LE); // items
    b[52] = 1; // little-endian
    v.setInt32(56, 0, LE); // file format
    items.forEach(([ext, start, length], i) => { v.setInt32(64 + 16 * i, start, LE); v.setInt32(68 + 16 * i, length, LE); text(b, 72 + 16 * i, ext); });
  });
  const bytes = new Uint8Array(offset + pulBytes.length + pgfBytes.length);
  bytes.set(header, 0);
  let at = BUNDLE_HEADER_SIZE;
  for (const c of chunks) { bytes.set(new Uint8Array(c.buffer), at); at += c.byteLength; }
  bytes.set(pulBytes, at);
  bytes.set(pgfBytes, at + pulBytes.length);
  return {
    bytes,
    truth: {
      what: "A simulated current-clamp recording of a GnRH neuron model. Nothing here was recorded.",
      made: `nwb-roundtrip ${VERSION}, scripts/simulated-gnrh.ts, from ${r.tool} at commit ${r.commit}`,
      model: r.citation, doi: r.doi, preset: `${r.preset}: ${r.label}`, seed: r.seed, rate_Hz: 1000 / r.sampleMs,
      start: START, sweepInterval_s: SWEEP_INTERVAL, holding_pA: r.ihold_pA, step: { start_ms: r.stepStart_ms, duration_ms: r.stepDur_ms, sweep_ms: r.sweepMs },
      noise: r.noise, electrode: r.electrode, volts_per_integer: SCALER,
      sweeps: r.sweeps.map((s) => ({ step_pA: s.step_pA, spikes_in_step: s.spikes })),
    },
  };
}

if (import.meta.main) {
  const [input, out] = process.argv.slice(2);
  if (!input || !out?.endsWith(".dat")) {
    console.error("usage: node scripts/simulated-gnrh.ts RECORDING.json OUT.dat");
    process.exit(2);
  }
  const { bytes, truth } = simulatedGnrh(JSON.parse(readFileSync(input, "utf8")));
  writeFileSync(out, bytes);
  writeFileSync(out.replace(/\.dat$/, ".truth.json"), JSON.stringify(truth, null, 1) + "\n");
  console.log(`nwb-roundtrip ${VERSION} simulated-gnrh: wrote ${out} (${bytes.length} bytes) and its .truth.json`);
}
