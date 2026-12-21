// Axon Binary Format (.abf), versions 1 and 2: where the samples are, and what the header says about them.
//
// Field offsets are Axon's (ABFHEADR.H for ABF 1; the ABF 2 section map), as pyABF's headerV1.py and abf2/*.py give
// them (swharden/pyABF, commit 3ad9cd6f, MIT). Only what the NWB series need is read; every header byte is carried
// verbatim whether it is read here or not.
//
// - **Samples are multiplexed.** One block of the file holds every sample, the channels taking turns in the order
//   sampled. Each (sweep, channel) is a series whose samples sit one channel-count apart.
// - **Sweeps come from the synch array** when the file has one: each entry is a sweep's start time and its length in
//   multiplexed samples. Without one, a file whose header gives a sweep length that divides the data is cut into
//   sweeps of that length, and their start times are not known (flagged); any other file is one sweep.
// - **Scaling is Axon's**: range / resolution / (instrument scale factor * signal gain * programmable gain *
//   telegraphed gain when the telegraph is on), plus instrument offset minus signal offset. Float samples are already
//   in the channel's unit.
// - Samples a header does not account for (a remainder that is not a whole number of channels) stay in the residual.

export interface AbfChannel {
  /** Position in the sampling order. */
  index: number;
  /** The physical ADC. */
  adc: number;
  name: string;
  /** As the header gives it ("pA", "mV"); µ is written u. */
  unit: string;
  /** Axon's factor and offset in `unit` for integer samples: value = count * factor + offset. 1 and 0 for float samples. */
  factor: number;
  offset: number;
  instrumentScaleFactor: number;
  signalGain: number;
  programmableGain: number;
  instrumentOffset: number;
  signalOffset: number;
  /** Null where the header version has no telegraph fields (ABF 1 before 1.6). */
  telegraph: null | {
    enabled: boolean;
    instrument: number;
    additGain: number;
    filterHz: number;
    membraneCapPf: number;
    /** 0 voltage clamp, 1 current clamp, as the amplifier telegraphed it. */
    mode: number;
    /** ABF 2 only. */
    accessResistanceMohm?: number;
  };
  lowpassHz: number | null;
  highpassHz: number | null;
}

/** One column of Clampex's waveform editor: an epoch of one DAC's command, as stored. */
export interface AbfEpoch {
  /** From 0; Clampex letters them A, B, C ... */
  index: number;
  /** nEpochType: 0 off, 1 step, 2 ramp, 3 pulse train, 4 triangle train, 5 cosine train, 7 biphasic train. */
  type: number;
  /** In the DAC's unit, for the first sweep, and what is added each sweep. */
  level: number;
  levelInc: number;
  /** In samples of one channel, for the first sweep, and what is added each sweep. */
  duration: number;
  durationInc: number;
  /** ABF 2 only (trains); 0 in ABF 1. */
  pulsePeriod: number;
  pulseWidth: number;
}

/** An analog output and the command Clampex was set to put on it. */
export interface AbfDac {
  dac: number;
  name: string;
  /** As the header gives it ("mV", "pA"); µ is written u. */
  unit: string;
  /** fDACHoldingLevel, in `unit`. */
  holding: number;
  /** nWaveformEnable. */
  enabled: boolean;
  /** nWaveformSource: 0 none, 1 the epoch table, 2 a stimulus file. */
  source: number;
  /** nInterEpisodeLevel: false, the output returns to the holding level between sweeps; true, it stays at the last epoch's level. */
  holdsLastLevel: boolean;
  /** The epochs that are not off, in order. */
  epochs: AbfEpoch[];
}

export interface AbfTag {
  /** Seconds from the file's start, by the same clock as the sweeps' starts. */
  time: number;
  comment: string;
  /** nTagType: 0 time, 1 comment, 2 external, 3 voice. */
  type: number;
}

export interface AbfSweep {
  /** From 1. */
  index: number;
  /** Byte offset of the sweep's first sample (channel 0). */
  offset: number;
  /** Samples per channel. */
  samples: number;
  /** Seconds from the file's start, or null when the file does not say. */
  start: number | null;
}

export interface AbfLayout {
  version: 1 | 2;
  /** "1.83", "2.6.0.0". */
  versionText: string;
  creator: string;
  /** nOperationMode: 1 event-driven variable length, 2 fixed length, 3 gap-free, 4 oscilloscope, 5 episodic. */
  mode: number;
  /** "YYYY-MM-DDTHH:MM:SS.sss" on the acquisition computer's clock, or null when the header's date is not a date. */
  start: string | null;
  protocolPath: string;
  bytesPerSample: 2 | 4;
  float: boolean;
  /** Seconds between samples of one channel. */
  dt: number;
  channels: AbfChannel[];
  sweeps: AbfSweep[];
  /** Where the sweeps came from. */
  sweepSource: "synch array" | "sweep length" | "one sweep";
  /** Samples per channel in a whole sweep as the header states it for recordings with sweeps of one length; null otherwise. */
  statedSweep: number | null;
  dataStart: number;
  /** Samples in the data section, all channels together, as the header counts them. */
  dataSamples: number;
  /** Things a reader should know, as sentences. */
  flags: string[];
  /** The analog outputs, or null where the header version keeps them somewhere this reader does not know (ABF 1 before 1.6). */
  dacs: AbfDac[] | null;
  /** True when a user list varies a parameter of the protocol from sweep to sweep: the epoch table alone is then not the command. */
  userList: boolean;
  /** True when the protocol alternates its DAC outputs between sweeps (nAlternateDACOutputState, in ABF 1 from version 1.6 and in ABF 2). */
  alternating: boolean;
  tags: AbfTag[];
}

const MODES: Record<number, string> = { 1: "event-driven, variable length", 2: "event-driven, fixed length", 3: "gap-free", 4: "oscilloscope", 5: "episodic" };
export const modeName = (m: number) => MODES[m] ?? `mode ${m}`;

const BLOCK = 512;
const latin = (b: Uint8Array) => Array.from(b, (c) => (c === 0xb5 ? "u" : String.fromCharCode(c))).join("");
const text = (b: Uint8Array, off: number, n: number) => latin(b.subarray(off, off + n)).replace(/\0.*$/s, "").trim();

function clock(date: number, ms: number): string | null {
  const y = Math.floor(date / 10000), m = Math.floor(date / 100) % 100, d = date % 100;
  if (!(y >= 1980 && y <= 2200 && m >= 1 && m <= 12 && d >= 1 && d <= 31) || !(ms >= 0 && ms < 86400000)) return null;
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  const s = Math.floor(ms / 1000);
  return `${p(y, 4)}-${p(m)}-${p(d)}T${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}.${p(ms % 1000, 3)}`;
}

interface Raw {
  mode: number;
  episodes: number;
  perEpisode: number;
  /** µs between multiplexed samples. */
  sampleIntervalUs: number;
  synchUnitUs: number;
  synchStart: number;
  synchCount: number;
}

function sweepsOf(b: Uint8Array, v: DataView, L: Pick<AbfLayout, "dataStart" | "dataSamples" | "bytesPerSample">, nch: number, raw: Raw, flags: string[]): Pick<AbfLayout, "sweeps" | "sweepSource" | "statedSweep"> {
  const { dataStart, dataSamples, bytesPerSample } = L;
  const available = Math.min(dataSamples, Math.max(0, Math.floor((b.byteLength - dataStart) / bytesPerSample)));
  const cutShort = available < dataSamples;
  const fixed = (raw.mode === 5 || raw.mode === 2 || raw.mode === 4) && raw.perEpisode > 0 && raw.perEpisode % nch === 0;
  const statedSweep = fixed ? raw.perEpisode / nch : null;
  if (cutShort) flags.push(`The header counts ${dataSamples} samples and the file holds ${available} from the data's start: the file is cut short.`);
  // a synch entry's start is in synch time units, or in multiplexed samples when the unit is 0
  const tick = (raw.synchUnitUs > 0 ? raw.synchUnitUs : raw.sampleIntervalUs) / 1e6;
  if (raw.synchCount > 0 && raw.synchStart + raw.synchCount * 8 <= b.byteLength) {
    const sweeps: AbfSweep[] = [];
    let at = 0;
    for (let i = 0; i < raw.synchCount; i++) {
      const start = v.getInt32(raw.synchStart + 8 * i, true);
      const length = v.getInt32(raw.synchStart + 8 * i + 4, true);
      if (length < 0 || at + length > available) {
        flags.push(`Synch array entry ${i + 1} (${length} samples at ${at}) runs past the data; sweeps from there on are not made into series.`);
        break;
      }
      if (length % nch !== 0) flags.push(`Sweep ${i + 1} holds ${length} samples, not a whole number of ${nch} channels; the remainder stays with the bytes kept verbatim.`);
      sweeps.push({ index: i + 1, offset: dataStart + at * bytesPerSample, samples: Math.floor(length / nch), start: start * tick });
      at += length;
    }
    if (at < available) flags.push(`${available - at} samples after the last sweep of the synch array are not made into series; they are kept verbatim.`);
    return { sweeps, sweepSource: "synch array", statedSweep };
  }
  const lostSynch = raw.synchCount > 0;
  // a file cut short ends inside a sweep: the whole sweeps before it are still sweeps
  if (fixed && available >= raw.perEpisode && (available % raw.perEpisode === 0 || (cutShort && dataSamples % raw.perEpisode === 0))) {
    const n = Math.floor(available / raw.perEpisode), over = available - n * raw.perEpisode;
    if (over > 0) flags.push(`The last ${over} samples are part of a sweep the file does not hold whole; they are kept verbatim and are in no series.`);
    if (n !== raw.episodes) flags.push(`The header says ${raw.episodes} sweeps; the data hold ${n} of the stated length.`);
    if (n > 1) flags.push(`${lostSynch ? "The file's synch array is cut off" : "The file has no synch array"}, so it does not say when each sweep after the first began. Their start times here place the sweeps end to end, which is not when they were recorded.`);
    const sweeps = Array.from({ length: n }, (_, i) => ({
      index: i + 1, offset: dataStart + i * raw.perEpisode * bytesPerSample, samples: raw.perEpisode / nch,
      start: i === 0 ? 0 : null,
    }));
    return { sweeps, sweepSource: "sweep length", statedSweep };
  }
  if (available % nch !== 0) flags.push(`The data hold ${available} samples, not a whole number of ${nch} channels; the remainder stays with the bytes kept verbatim.`);
  return { sweeps: [{ index: 1, offset: dataStart, samples: Math.floor(available / nch), start: 0 }], sweepSource: "one sweep", statedSweep };
}

function scale(range: number, resolution: number, c: Pick<AbfChannel, "instrumentScaleFactor" | "signalGain" | "programmableGain" | "instrumentOffset" | "signalOffset" | "telegraph">, float: boolean) {
  if (float) return { factor: 1, offset: 0 };
  const gain = c.instrumentScaleFactor * c.signalGain * c.programmableGain * (c.telegraph?.enabled ? c.telegraph.additGain : 1);
  return { factor: range / resolution / gain, offset: c.instrumentOffset - c.signalOffset };
}

function readV1(b: Uint8Array, v: DataView): AbfLayout {
  const i16 = (o: number) => v.getInt16(o, true), i32 = (o: number) => v.getInt32(o, true), f32 = (o: number) => v.getFloat32(o, true);
  if (b.byteLength < 2048) throw new Error("ABF 1 file shorter than its header (2048 bytes)");
  const version = f32(4);
  const versionText = version.toFixed(2);
  // the header grew from 2048 to 6144 bytes at version 1.6; the telegraph fields are in the added part
  const extended = version >= 1.595 && b.byteLength >= 6144;
  const flags: string[] = [];
  const nch = i16(120);
  if (!(nch >= 1 && nch <= 16)) throw new Error(`ABF 1 header gives ${nch} channels`);
  const format = i16(100);
  if (format !== 0 && format !== 1) throw new Error(`ABF nDataFormat ${format} is neither integer (0) nor float (1)`);
  const float = format === 1;
  const bytesPerSample = float ? 4 : 2;
  const range = f32(244), resolution = i32(252);
  if (!extended) flags.push(`ABF ${versionText} has the short header, with no telegraph fields at the place later versions keep them: a gain telegraphed by the amplifier, if there was one, is not in the scale factor given here.`);
  const channels: AbfChannel[] = [];
  for (let c = 0; c < nch; c++) {
    const adc = i16(410 + 2 * c);
    if (!(adc >= 0 && adc < 16)) throw new Error(`ABF 1 sampling sequence names ADC ${adc}`);
    const telegraph = extended ? {
      enabled: i16(4512 + 2 * adc) !== 0, instrument: i16(4544 + 2 * adc), additGain: f32(4576 + 4 * adc),
      filterHz: f32(4640 + 4 * adc), membraneCapPf: f32(4704 + 4 * adc), mode: i16(4768 + 2 * adc),
    } : null;
    const part = {
      instrumentScaleFactor: f32(922 + 4 * adc), signalGain: f32(1050 + 4 * adc), programmableGain: f32(730 + 4 * adc),
      instrumentOffset: f32(986 + 4 * adc), signalOffset: f32(1114 + 4 * adc), telegraph,
    };
    channels.push({ index: c, adc, name: text(b, 442 + 10 * adc, 10), unit: text(b, 602 + 8 * adc, 8), ...scale(range, resolution, part, float), ...part, lowpassHz: null, highpassHz: null });
  }
  const ms = extended ? i16(366) : 0;
  const start = clock(i32(20), i32(24) * 1000 + (ms >= 0 && ms < 1000 ? ms : 0));
  if (!start) flags.push(`The header's date (${i32(20)}) is not a date: the file does not say when it was recorded.`);
  const sampleIntervalUs = f32(122);
  const head = { dataStart: i32(40) * BLOCK + i16(14) * bytesPerSample, dataSamples: i32(10), bytesPerSample } as const;
  if (i16(14) !== 0) flags.push(`${i16(14)} samples at the start of the data are marked to be ignored (nNumPointsIgnored); they are kept verbatim and are in no series.`);
  const mode = i16(8);
  const raw: Raw = { mode, episodes: i32(16), perEpisode: i32(138), sampleIntervalUs, synchUnitUs: f32(130), synchStart: i32(92) * BLOCK, synchCount: i32(92) > 0 ? i32(96) : 0 };
  const creatorVersion = extended ? " " + [5798, 5800, 5802, 5804].map(i16).join(".") : "";
  // the command: two DACs with ten epochs each, in the part of the header added at version 1.6
  let dacs: AbfDac[] | null = null;
  if (extended) {
    dacs = [0, 1].map((d) => {
      const epochs: AbfEpoch[] = [];
      for (let e = 0; e < 10; e++) {
        const k = 10 * d + e;
        const type = i16(2308 + 2 * k);
        if (type !== 0) epochs.push({ index: e, type, level: f32(2348 + 4 * k), levelInc: f32(2428 + 4 * k), duration: i32(2508 + 4 * k), durationInc: i32(2588 + 4 * k), pulsePeriod: 0, pulseWidth: 0 });
      }
      return {
        dac: d, name: text(b, 1306 + 10 * d, 10), unit: text(b, 1346 + 8 * d, 8), holding: f32(1394 + 4 * d),
        enabled: i16(2296 + 2 * d) !== 0, source: i16(2300 + 2 * d), holdsLastLevel: i16(2304 + 2 * d) !== 0, epochs,
      };
    });
  }
  const userList = extended && [0, 1, 2, 3].some((k) => i16(3360 + 2 * k) !== 0);
  // tags: 64 bytes each, their time in synch time units (multiplexed samples when the unit is 0)
  const tags: AbfTag[] = [];
  const tagStart = i32(44) * BLOCK, tagCount = i32(48);
  const tagTick = (f32(130) > 0 ? f32(130) : sampleIntervalUs) / 1e6;
  if (tagStart > 0 && tagCount > 0 && tagStart + 64 * tagCount <= b.byteLength) {
    for (let k = 0; k < tagCount; k++) tags.push({ time: i32(tagStart + 64 * k) * tagTick, comment: text(b, tagStart + 64 * k + 4, 56), type: i16(tagStart + 64 * k + 60) });
  }
  return {
    // nAlternateDACOutputState, the first field of the header's group on alternating episodic mode
    dacs, userList, alternating: extended && i16(5876) !== 0, tags,
    version: 1, versionText, creator: `${text(b, 294, 16)}${creatorVersion}`.trim(), mode, start,
    protocolPath: extended ? text(b, 4898, 256) : "", float, dt: (sampleIntervalUs * nch) / 1e6, channels,
    ...head, ...sweepsOf(b, v, head, nch, raw, flags), flags,
  };
}

function readV2(b: Uint8Array, v: DataView): AbfLayout {
  if (b.byteLength < 512) throw new Error("ABF 2 file shorter than its header (512 bytes)");
  const section = (at: number) => {
    const count = v.getBigInt64(at + 8, true);
    if (count < 0n || count > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error(`ABF 2 section at ${at} counts ${count} entries`);
    const s = { start: v.getUint32(at, true) * BLOCK, size: v.getUint32(at + 4, true), count: Number(count) };
    return s;
  };
  const inFile = (s: { start: number; size: number; count: number }, n = s.count) => s.start > 0 && s.start + s.size * n <= b.byteLength;
  const flags: string[] = [];
  const protocol = section(76), adcs = section(92), strings = section(220), data = section(236), synch = section(316);
  const dacSection = section(108), epochSection = section(156), userSection = section(172), tagSection = section(252);
  if (!inFile(protocol, 1) || protocol.size < 122) throw new Error("ABF 2 file with no protocol section");
  if (!inFile(adcs) || adcs.count < 1 || adcs.size < 82) throw new Error("ABF 2 file with no ADC section");
  // indexed strings: a 44-byte header, then strings each ended by a zero byte, counted from 1
  const names: string[] = [""];
  if (inFile(strings, 1) && strings.count > 0 && latin(b.subarray(strings.start, strings.start + 4)) === "SSCH") {
    const end = Math.min(b.byteLength, strings.start + strings.size);
    for (let at = strings.start + 44; at < end; ) {
      let z = at;
      while (z < end && b[z] !== 0) z++;
      names.push(latin(b.subarray(at, z)).trim());
      at = z + 1;
    }
  } else flags.push("The file's strings section could not be read: channel names and units are missing.");
  const name = (i: number) => (i > 0 && i < names.length ? names[i] : "");
  const p = protocol.start;
  const format = v.getUint16(30, true);
  if (format !== 0 && format !== 1) throw new Error(`ABF nDataFormat ${format} is neither integer (0) nor float (1)`);
  const float = format === 1;
  if (data.size !== (float ? 4 : 2)) throw new Error(`ABF 2 data section has ${data.size}-byte samples and nDataFormat ${format}`);
  const bytesPerSample = data.size as 2 | 4;
  const range = v.getFloat32(p + 110, true), resolution = v.getInt32(p + 118, true);
  const nch = adcs.count;
  const channels: AbfChannel[] = [];
  for (let c = 0; c < nch; c++) {
    const a = adcs.start + c * adcs.size;
    const f32 = (o: number) => v.getFloat32(a + o, true), i16 = (o: number) => v.getInt16(a + o, true);
    const part = {
      instrumentScaleFactor: f32(40), signalGain: f32(48), programmableGain: f32(28), instrumentOffset: f32(44), signalOffset: f32(52),
      telegraph: { enabled: i16(2) !== 0, instrument: i16(4), additGain: f32(6), filterHz: f32(10), membraneCapPf: f32(14), mode: i16(18), accessResistanceMohm: f32(20) },
    };
    channels.push({
      index: c, adc: i16(0), name: name(v.getInt32(a + 74, true)), unit: name(v.getInt32(a + 78, true)),
      ...scale(range, resolution, part, float), ...part, lowpassHz: f32(56), highpassHz: f32(60),
    });
  }
  const start = clock(v.getUint32(16, true), v.getUint32(20, true));
  if (!start) flags.push(`The header's date (${v.getUint32(16, true)}) is not a date: the file does not say when it was recorded.`);
  const sequenceUs = v.getFloat32(p + 2, true);
  const mode = v.getInt16(p, true);
  const head = { dataStart: data.start, dataSamples: data.count, bytesPerSample } as const;
  const raw: Raw = {
    mode, episodes: v.getUint32(12, true), perEpisode: v.getInt32(p + 22, true), sampleIntervalUs: sequenceUs / nch,
    synchUnitUs: v.getFloat32(p + 14, true), synchStart: synch.start, synchCount: synch.start > 0 && synch.size === 8 ? synch.count : 0,
  };
  // the command: one entry per DAC, and one per epoch of each DAC
  const dacs: AbfDac[] = [];
  if (inFile(dacSection) && dacSection.size >= 46) {
    for (let k = 0; k < dacSection.count; k++) {
      const a = dacSection.start + k * dacSection.size;
      const dac = v.getInt16(a, true);
      const epochs: AbfEpoch[] = [];
      if (inFile(epochSection) && epochSection.size >= 30) {
        for (let e = 0; e < epochSection.count; e++) {
          const q = epochSection.start + e * epochSection.size;
          if (v.getInt16(q + 2, true) !== dac || v.getInt16(q + 4, true) === 0) continue;
          epochs.push({
            index: v.getInt16(q, true), type: v.getInt16(q + 4, true), level: v.getFloat32(q + 6, true), levelInc: v.getFloat32(q + 10, true),
            duration: v.getInt32(q + 14, true), durationInc: v.getInt32(q + 18, true), pulsePeriod: v.getInt32(q + 22, true), pulseWidth: v.getInt32(q + 26, true),
          });
        }
      }
      dacs.push({
        dac, name: name(v.getInt32(a + 24, true)), unit: name(v.getInt32(a + 28, true)), holding: v.getFloat32(a + 12, true),
        enabled: v.getInt16(a + 40, true) !== 0, source: v.getInt16(a + 42, true), holdsLastLevel: v.getInt16(a + 44, true) !== 0, epochs,
      });
    }
  }
  // a user list entry: its list number, whether it is on, the parameter it varies
  let userList = false;
  if (inFile(userSection) && userSection.size >= 6) {
    for (let k = 0; k < userSection.count; k++) {
      const a = userSection.start + k * userSection.size;
      if (v.getInt16(a + 2, true) !== 0 || v.getInt16(a + 4, true) > 0) userList = true;
    }
  }
  const alternating = protocol.size >= 184 && v.getInt16(p + 182, true) !== 0;
  const tags: AbfTag[] = [];
  const tagTick = (v.getFloat32(p + 14, true) > 0 ? v.getFloat32(p + 14, true) : sequenceUs / nch) / 1e6;
  if (inFile(tagSection) && tagSection.size >= 64) {
    for (let k = 0; k < tagSection.count; k++) {
      const a = tagSection.start + k * tagSection.size;
      tags.push({ time: v.getInt32(a, true) * tagTick, comment: text(b, a + 4, 56), type: v.getInt16(a + 60, true) });
    }
  }
  // a section the header lists past the end of the file: something is cut off, though perhaps no sample
  const listed = [76, 92, 108, 124, 140, 156, 172, 188, 204, 220, 236, 252, 268, 284, 300, 316, 332, 348].map(section);
  const end = Math.max(...listed.filter((s) => s.start > 0 && s.count > 0).map((s) => s.start + s.size * s.count));
  if (end > b.byteLength && data.start + data.size * data.count <= b.byteLength) flags.push(`The header lists parts up to byte ${end} and the file has ${b.byteLength}: the file is cut short after its samples.`);
  const ver = [7, 6, 5, 4].map((o) => b[o]).join(".");
  const creator = `${name(v.getUint32(60, true))} ${[59, 58, 57, 56].map((o) => b[o]).join(".")}`.trim();
  return {
    dacs, userList, alternating, tags,
    version: 2, versionText: ver, creator, mode, start, protocolPath: name(v.getUint32(72, true)), float, dt: sequenceUs / 1e6, channels,
    ...head, ...sweepsOf(b, v, head, nch, raw, flags), flags,
  };
}

/** True for a file that begins as an ABF file does. */
export function isAbf(bytes: Uint8Array): boolean {
  const s = latin(bytes.subarray(0, 4));
  return s === "ABF " || s === "ABF2";
}

export function readAbf(bytes: Uint8Array): AbfLayout {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const sig = latin(bytes.subarray(0, 4));
  if (sig === "ABF ") return readV1(bytes, v);
  if (sig === "ABF2") return readV2(bytes, v);
  throw new Error(`not an ABF file: it begins ${JSON.stringify(sig)}`);
}
