// An episodic ABF file made from sweeps of equal length: version 1.83 for integer samples, which older programs read
// too, and version 2.6 for float samples, because pyABF reads floats in version 2 only.
//
// Field offsets are Axon's (ABFHEADR.H, and the ABF 2 section map), the ones src/abf.ts reads; those it does not read
// were checked against the headers Clampex wrote in pyABF's sample files.

export interface OutChannel {
  /** At most 10 characters. */
  name: string;
  /** "mV" or "pA". */
  unit: string;
  /** value = count * factor + offset, for integer samples. Ignored for floats. */
  factor: number;
  offset: number;
}

export interface OutDac {
  name: string;
  unit: string;
  holding: number;
  /** Steps: level and its change per sweep, duration in samples of one channel. At most 10. */
  epochs: { level: number; levelInc: number; duration: number }[];
}

export interface OutAbf {
  float: boolean;
  /** Samples per second of one channel. */
  rate: number;
  channels: OutChannel[];
  /** Per sweep: seconds from the file's start, and each channel's samples (counts, or values when float). */
  sweeps: { start: number; data: ArrayLike<number>[] }[];
  /** At most 2. pyABF takes an ABF 1 output's holding level from the first output's first epoch levels, one per output. */
  dacs: OutDac[];
  /** 0 voltage clamp, 1 current clamp, 2 neither. */
  experiment: 0 | 1 | 2;
  /** yyyymmdd, and milliseconds since midnight, on the clock of the recording. */
  date: number;
  ms: number;
  creator: string;
  creatorVersion: string;
  /** At most 128 characters; the first 56 go in the older comment field too. */
  comment: string;
  protocol: string;
  /** 16 bytes. */
  guid: Uint8Array;
}

const BLOCK = 512, HEADER = 6144, RANGE = 10, RESOLUTION = 32768;

/** The scale a reader ends with: the header holds it as a 32-bit instrument scale factor. */
export const scaleFactorFor = (factor: number): number => Math.fround(RANGE / RESOLUTION / factor);
export const factorOf = (scaleFactor: number): number => RANGE / RESOLUTION / scaleFactor;

/** The 32-bit float at or just under x, so that a reader truncating 1e6 / interval to a whole rate gets the rate. */
function floatAtMost(x: number): number {
  const f = new Float32Array([x]);
  if (f[0] > x) new Uint32Array(f.buffer)[0]--;
  return f[0];
}

export function writeAbf(a: OutAbf): Uint8Array {
  const nch = a.channels.length, n = a.sweeps[0]?.data[0]?.length ?? 0;
  if (nch < 1 || nch > 16) throw new Error(`an ABF holds 1 to 16 channels, not ${nch}`);
  if (n < 1 || a.sweeps.some((s) => s.data.length !== nch || s.data.some((d) => d.length !== n))) throw new Error("the sweeps of one ABF must have the same channels and length");
  if (a.dacs.length > 2 || a.dacs.some((d) => d.epochs.length > 10)) throw new Error("ABF 1 holds two outputs of ten epochs each");
  return a.float ? writeV2(a, nch, n) : writeV1(a, nch, n);
}

/** Sweep starts are whole ticks: the sampling interval, doubled until the last start fits 32 bits. */
function tickOf(a: OutAbf, interval: number): number {
  let tick = interval;
  while ((a.sweeps[a.sweeps.length - 1].start * 1e6) / tick > 0x7ffffff0) tick *= 2;
  return tick;
}

/** Seconds from one sweep's start to the next, when it is the same for all; else 0. */
function startToStart(a: OutAbf): number {
  const gaps = a.sweeps.slice(1).map((s, i) => s.start - a.sweeps[i].start);
  return gaps.length && gaps.every((g) => Math.abs(g - gaps[0]) < 1e-3) ? gaps[0] : 0;
}

/** The output's unit per volt: the usual gain, or what the command needs to stay within the output's range. */
function dacScale(a: OutAbf, o: OutDac | undefined): number {
  const most = o ? Math.max(Math.abs(o.holding), ...o.epochs.flatMap((e) => [Math.abs(e.level), Math.abs(e.level + e.levelInc * (a.sweeps.length - 1))])) : 0;
  return Math.max(o?.unit === "pA" ? 400 : 20, most / RANGE);
}

function putSamples(a: OutAbf, b: Uint8Array, v: DataView, dataAt: number, synchAt: number, tick: number, nch: number, n: number) {
  const total = n * nch * a.sweeps.length;
  const out = a.float ? new Float32Array(b.buffer, dataAt, total) : new Int16Array(b.buffer, dataAt, total);
  let at = 0;
  a.sweeps.forEach((s, k) => {
    for (let i = 0; i < n; i++) for (let c = 0; c < nch; c++) out[at++] = s.data[c][i];
    v.setInt32(synchAt + 8 * k, Math.round((s.start * 1e6) / tick), true);
    v.setInt32(synchAt + 8 * k + 4, n * nch, true);
  });
}

const TOO_LARGE = "the run is larger than this writer makes an ABF file (2 GB)";

function writeV1(a: OutAbf, nch: number, n: number): Uint8Array {
  const width = a.float ? 4 : 2, total = n * nch * a.sweeps.length;
  const dataBlocks = Math.ceil((total * width) / BLOCK), synchBlock = HEADER / BLOCK + dataBlocks;
  const size = synchBlock * BLOCK + Math.ceil((a.sweeps.length * 8) / BLOCK) * BLOCK;
  if (total > 0x7fffffff || size > 0x7fffffff) throw new Error(TOO_LARGE);
  const b = new Uint8Array(size), v = new DataView(b.buffer);
  const i16 = (o: number, x: number) => v.setInt16(o, x, true), i32 = (o: number, x: number) => v.setInt32(o, x, true), f32 = (o: number, x: number) => v.setFloat32(o, x, true);
  // text fields are padded with spaces, as Axon's are; anything outside ASCII becomes "?"
  const text = (o: number, len: number, s: string) => { for (let i = 0; i < len; i++) { const c = i < s.length ? s.charCodeAt(i) : 32; b[o + i] = c >= 32 && c < 127 ? c : 63; } };
  const interval = floatAtMost(1e6 / (a.rate * nch));
  const tick = tickOf(a, interval);

  text(0, 4, "ABF ");
  f32(4, 1.83); i16(8, 5); i32(10, total); i32(16, a.sweeps.length);
  i32(20, a.date); i32(24, Math.floor(a.ms / 1000)); i16(366, Math.floor(a.ms % 1000));
  f32(32, 1.83); i16(36, 1);
  i32(40, HEADER / BLOCK); i32(92, synchBlock); i32(96, a.sweeps.length); i16(100, a.float ? 1 : 0);
  i16(120, nch); f32(122, interval); f32(130, tick);
  f32(134, (n * a.sweeps.length) / a.rate); i32(138, n * nch); i32(146, a.sweeps.length); i32(150, 1); i32(154, 1); i16(168, -3); i32(190, 1); i16(198, 1);
  f32(178, startToStart(a));
  f32(244, RANGE); f32(248, RANGE); i32(252, RESOLUTION); i32(256, RESOLUTION);
  i16(260, a.experiment);
  text(294, 16, a.creator); text(310, 56, a.comment); text(5154, 128, a.comment); i16(368, 1);
  a.creatorVersion.split(".").slice(0, 4).forEach((x, k) => i16(5798 + 2 * k, Number(x) || 0));
  for (let k = 0; k < 16; k++) {
    const c = a.channels[k];
    i16(378 + 2 * k, k); i16(410 + 2 * k, c ? k : -1);
    text(442 + 10 * k, 10, c?.name ?? `IN ${k}`); text(602 + 8 * k, 8, c?.unit ?? "V");
    f32(730 + 4 * k, 1); f32(794 + 4 * k, 1); f32(1050 + 4 * k, 1); f32(1178 + 4 * k, 100000);
    f32(922 + 4 * k, c ? scaleFactorFor(c.factor) : 1);
    f32(986 + 4 * k, c ? c.offset : 0);
    f32(4576 + 4 * k, 1); f32(4640 + 4 * k, 100000);
  }
  for (let d = 0; d < 4; d++) {
    const o = a.dacs[d];
    text(1306 + 10 * d, 10, o?.name ?? `OUT ${d}`); text(1346 + 8 * d, 8, o?.unit ?? "mV");
    f32(1378 + 4 * d, dacScale(a, o));
    f32(1394 + 4 * d, o?.holding ?? 0); f32(2074 + 4 * d, 1);
    if (d > 1) continue;
    i16(2296 + 2 * d, o ? 1 : 0); i16(2300 + 2 * d, o ? 1 : 0);
    o?.epochs.forEach((e, k) => {
      const j = 10 * d + k;
      i16(2308 + 2 * j, 1); f32(2348 + 4 * j, e.level); f32(2428 + 4 * j, e.levelInc); i32(2508 + 4 * j, e.duration);
    });
  }
  text(4898, 256, a.protocol);
  b.set(a.guid.subarray(0, 16), 5282);

  putSamples(a, b, v, HEADER, synchBlock * BLOCK, tick, nch, n);
  return b;
}

function writeV2(a: OutAbf, nch: number, n: number): Uint8Array {
  // indexed strings, counted from 1, none of them empty: pyABF finds the first by the zero bytes before it
  const strings: string[] = [];
  const index = (s: string) => { const t = s.replace(/[^\x20-\x7e]/g, "?"); if (!t) return 0; strings.push(t); return strings.length; };
  const creator = index(a.creator), protocolPath = index(a.protocol), comment = index(a.comment);
  const adcNames = a.channels.map((c) => [index(c.name), index(c.unit)]);
  const outputs = [0, 1].map((d) => a.dacs[d]);
  const dacNames = outputs.map((o, d) => [index(o?.name ?? `OUT ${d}`), index(o?.unit ?? "mV")]);
  const epochs = a.dacs.flatMap((o, d) => o.epochs.map((e, k) => ({ ...e, d, k })));
  const textSize = strings.reduce((m, s) => m + s.length + 1, 0), total = n * nch * a.sweeps.length;
  let block = 1;
  const place = (size: number, count: number) => { const s = { block: count ? block : 0, at: block * BLOCK, size, count }; block += Math.ceil((size * count) / BLOCK); return s; };
  const protocol = place(512, 1), adc = place(128, nch), dac = place(256, 2), epoch = place(48, epochs.length), digital = place(32, Math.max(0, ...a.dacs.map((o) => o.epochs.length)));
  const text = { ...place(44 + textSize, 1), count: strings.length };
  const data = place(4, total), synch = place(8, a.sweeps.length);
  if (total > 0x7fffffff || block * BLOCK > 0x7fffffff) throw new Error(TOO_LARGE);
  const b = new Uint8Array(block * BLOCK), v = new DataView(b.buffer);
  const i16 = (o: number, x: number) => v.setInt16(o, x, true), i32 = (o: number, x: number) => v.setInt32(o, x, true), f32 = (o: number, x: number) => v.setFloat32(o, x, true);
  const ascii = (o: number, s: string) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); };
  const interval = floatAtMost(1e6 / a.rate), tick = tickOf(a, interval / nch);

  ascii(0, "ABF2"); b.set([0, 0, 6, 2], 4);
  i32(8, 512); i32(12, a.sweeps.length); i32(16, a.date); i32(20, a.ms); i16(28, 1); i16(30, 1);
  b.set(a.guid.subarray(0, 16), 40);
  a.creatorVersion.split(".").slice(0, 4).forEach((x, k) => { b[59 - k] = Number(x) || 0; });
  i32(60, creator); i32(72, protocolPath);
  for (const [o, s] of [[76, protocol], [92, adc], [108, dac], [124, digital], [156, epoch], [220, text], [236, data], [316, synch]] as const) {
    if (s.count) { i32(o, s.block); i32(o + 4, s.size); v.setBigInt64(o + 8, BigInt(s.count), true); }
  }
  const p = protocol.at;
  i16(p, 5); f32(p + 2, interval); i32(p + 10, 1); f32(p + 14, tick); f32(p + 18, (n * a.sweeps.length) / a.rate); i32(p + 22, n * nch);
  i32(p + 30, a.sweeps.length); i32(p + 34, 1); i32(p + 38, 1); i16(p + 52, -3); f32(p + 62, startToStart(a)); i32(p + 70, 1); i16(p + 78, 1);
  i32(p + 86, n * nch); i32(p + 94, n);
  f32(p + 110, RANGE); f32(p + 114, RANGE); i32(p + 118, RESOLUTION); i32(p + 122, RESOLUTION); i16(p + 126, a.experiment); i16(p + 130, 1); i32(p + 132, comment);
  a.channels.forEach((_, k) => {
    const o = adc.at + 128 * k;
    i16(o, k); f32(o + 6, 1); f32(o + 10, 100000); i16(o + 24, k); i16(o + 26, k);
    f32(o + 28, 1); f32(o + 32, 1); f32(o + 40, 1); f32(o + 48, 1); f32(o + 56, 100000);
    i32(o + 74, adcNames[k][0]); i32(o + 78, adcNames[k][1]);
  });
  outputs.forEach((d, k) => {
    const o = dac.at + 256 * k;
    i16(o, k); f32(o + 8, dacScale(a, d)); f32(o + 12, d?.holding ?? 0); f32(o + 16, 1);
    i32(o + 24, dacNames[k][0]); i32(o + 28, dacNames[k][1]); i16(o + 40, d ? 1 : 0); i16(o + 42, d ? 1 : 0); f32(o + 46, 1);
  });
  epochs.forEach((e, k) => {
    const o = epoch.at + 48 * k;
    i16(o, e.k); i16(o + 2, e.d); i16(o + 4, 1); f32(o + 6, e.level); f32(o + 10, e.levelInc); i32(o + 14, e.duration);
  });
  for (let k = 0; k < digital.count; k++) i16(digital.at + 32 * k, k);
  ascii(text.at, "SSCH"); i32(text.at + 4, 1); i32(text.at + 8, strings.length); i32(text.at + 12, Math.max(...strings.map((s) => s.length)) + 1); i32(text.at + 16, textSize);
  let t = text.at + 44;
  for (const s of strings) { ascii(t, s); t += s.length + 1; }
  putSamples(a, b, v, data.at, synch.at, tick, nch, n);
  return b;
}
