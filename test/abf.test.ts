import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import h5wasm from "h5wasm/node";
import { readAbf } from "../src/abf.ts";
import { planAbf, siOf } from "../src/abfPlan.ts";
import { acceptedAsIs } from "../src/batch.ts";
import { residualRanges } from "../src/byteMap.ts";
import { nwbToOriginal, refusePerson, sha256, toNwb } from "../src/nwb.ts";

// ABF files built here, byte by byte, from Axon's header layout. Nothing in them was recorded.
const dir = mkdtempSync(join(tmpdir(), "nwb-roundtrip-abf-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const ascii = (b: Uint8Array, at: number, s: string, width: number) => {
  for (let i = 0; i < width; i++) b[at + i] = i < s.length ? s.charCodeAt(i) : 0x20;
};

/** An ABF 1.83 file: 2 channels (pA telegraphed voltage clamp, mV), 3 sweeps of 5 samples, a synch array, int16. */
function abf1(opts: { synch?: boolean; version?: number; date?: number } = {}): Uint8Array {
  const nch = 2, per = 5, sweeps = 3;
  const dataBlock = 12, synchBlock = 13;
  const b = new Uint8Array(14 * 512 + 7); // 7 bytes after the last block that no header mentions
  const v = new DataView(b.buffer);
  for (let i = 0; i < b.length; i++) b[i] = (i * 37 + 11) & 0xff; // no byte is left at a convenient 0
  ascii(b, 0, "ABF ", 4);
  v.setFloat32(4, opts.version ?? 1.83, true);
  v.setInt16(8, 5, true);
  v.setInt32(10, nch * per * sweeps, true);
  v.setInt16(14, 0, true);
  v.setInt32(16, sweeps, true);
  v.setInt32(20, opts.date ?? 20210629, true);
  v.setInt32(24, 14 * 3600 + 3 * 60 + 7, true);
  v.setInt32(40, dataBlock, true);
  v.setInt32(92, opts.synch === false ? 0 : synchBlock, true);
  v.setInt32(96, opts.synch === false ? 0 : sweeps, true);
  v.setInt16(100, 0, true);
  v.setInt16(120, nch, true);
  v.setFloat32(122, 25, true); // µs between multiplexed samples: 50 µs per channel
  v.setFloat32(130, 12.5, true);
  v.setInt32(138, nch * per, true);
  v.setFloat32(244, 10, true);
  v.setInt32(252, 32768, true);
  v.setInt16(366, 250, true);
  v.setInt16(410, 1, true); // sampled first: ADC 1
  v.setInt16(412, 0, true);
  ascii(b, 442 + 10, "IN 1", 10); ascii(b, 442, "IN 0", 10);
  ascii(b, 602 + 8, "pA", 8); ascii(b, 602, "mV", 8);
  for (const adc of [0, 1]) {
    v.setFloat32(730 + 4 * adc, 1, true);
    v.setFloat32(922 + 4 * adc, adc === 1 ? 0.0005 : 0.01, true);
    v.setFloat32(986 + 4 * adc, adc === 0 ? 2 : 0, true); // an instrument offset on the mV channel
    v.setFloat32(1050 + 4 * adc, 1, true);
    v.setFloat32(1114 + 4 * adc, 0, true);
    v.setInt16(4512 + 2 * adc, adc === 1 ? 1 : 0, true);
    v.setInt16(4544 + 2 * adc, 24, true);
    v.setFloat32(4576 + 4 * adc, adc === 1 ? 5 : 1, true);
    v.setInt16(4768 + 2 * adc, 0, true);
  }
  ascii(b, 294, "clampex", 16);
  ascii(b, 4898, "C:\\protocols\\test.pro", 256);
  for (let i = 0; i < nch * per * sweeps; i++) v.setInt16(dataBlock * 512 + 2 * i, i % 2 === 0 ? 1000 + i : -2000 - i, true);
  for (let s = 0; s < sweeps; s++) {
    v.setInt32(synchBlock * 512 + 8 * s, s * 800000, true); // 800000 * 12.5 µs = 10 s apart
    v.setInt32(synchBlock * 512 + 8 * s + 4, nch * per, true);
  }
  return b;
}

/** An ABF 2 file: 1 channel of float32 samples (one a NaN with a payload), gap-free, no synch array. */
function abf2(): Uint8Array {
  const b = new Uint8Array(8 * 512);
  const v = new DataView(b.buffer);
  for (let i = 512; i < b.length; i++) b[i] = (i * 29 + 5) & 0xff;
  ascii(b, 0, "ABF2", 4);
  b.set([0, 0, 6, 2], 4);
  v.setUint32(12, 1, true);
  v.setUint32(16, 20190301, true);
  v.setUint32(20, 3600000 + 1234, true);
  v.setUint16(30, 1, true);
  b.set([3, 0, 7, 10], 56);
  v.setUint32(60, 1, true);
  v.setUint32(72, 2, true);
  const section = (at: number, block: number, size: number, count: number) => {
    v.setUint32(at, block, true); v.setUint32(at + 4, size, true); v.setBigInt64(at + 8, BigInt(count), true);
  };
  section(76, 1, 512, 1); section(92, 2, 128, 1); section(220, 3, 100, 1); section(236, 4, 4, 9);
  b.fill(0, 512, 4 * 512);
  v.setInt16(512, 3, true); // gap-free
  v.setFloat32(512 + 2, 100, true); // µs per sample of each channel
  v.setFloat32(512 + 110, 10, true);
  v.setInt32(512 + 118, 32768, true);
  const a = 2 * 512;
  v.setInt16(a + 2, 1, true); v.setFloat32(a + 6, 1, true); v.setInt16(a + 18, 1, true);
  v.setFloat32(a + 28, 1, true); v.setFloat32(a + 40, 0.01, true); v.setFloat32(a + 48, 1, true);
  v.setInt32(a + 74, 3, true); v.setInt32(a + 78, 4, true);
  const s = 3 * 512;
  ascii(b, s, "SSCH", 4);
  let at = s + 44;
  for (const str of ["Clampex", "C:\\p\\gap.pro", "IN 0", "mV"]) { for (const ch of str) b[at++] = ch.charCodeAt(0); b[at++] = 0; }
  for (let i = 0; i < 9; i++) v.setFloat32(4 * 512 + 4 * i, -70 + i * 0.25, true);
  v.setUint32(4 * 512 + 4 * 4, 0x7fc12345, true); // a NaN with a payload: its bits must come back
  return b;
}

describe("ABF layout", () => {
  it("reads an ABF 1 file: channels in the order sampled, Axon's scaling, sweeps and their times from the synch array", () => {
    const f = readAbf(abf1());
    expect(f.version).toBe(1);
    expect(f.start).toBe("2021-06-29T14:03:07.250");
    expect(f.channels.map((c) => [c.adc, c.name, c.unit])).toEqual([[1, "IN 1", "pA"], [0, "IN 0", "mV"]]);
    // 10 V / 32768 counts / (0.0005 V/pA * telegraphed gain 5)
    expect(f.channels[0].factor).toBeCloseTo(10 / 32768 / 0.0025, 6);
    expect(f.channels[1].factor).toBeCloseTo(10 / 32768 / 0.01, 6);
    expect(f.channels[1].offset).toBe(2);
    expect(f.dt).toBeCloseTo(50e-6, 12);
    expect(f.sweepSource).toBe("synch array");
    expect(f.sweeps.map((s) => [s.samples, s.start])).toEqual([[5, 0], [5, 10], [5, 20]]);
  });

  it("without a synch array the sweeps are cut by the stated length, and their start times are not claimed", () => {
    const f = readAbf(abf1({ synch: false }));
    expect(f.sweepSource).toBe("sweep length");
    expect(f.sweeps.map((s) => s.start)).toEqual([0, null, null]);
    expect(f.flags.join(" ")).toMatch(/does not say when each sweep after the first began/);
    const { plan } = planAbf(abf1({ synch: false }));
    expect(plan.series[2].comments.startTimeFromFile).toBe(false);
    expect(plan.series[2].description).toMatch(/does not say when this sweep began/);
  });

  it("a file cut short inside a sweep keeps its whole sweeps, and says what happened to the rest", async () => {
    // 3 sweeps of 5 samples of 2 channels; 12 * 512 is the first sample. 24 samples are left: 2 whole sweeps and 4 over
    const cut = abf1().slice(0, 12 * 512 + 2 * 24);
    const f = readAbf(cut);
    expect(f.sweeps.map((s) => [s.samples, s.start])).toEqual([[5, 0], [5, null]]);
    const said = acceptedAsIs(planAbf(cut).plan).join(" ");
    expect(said).toMatch(/counts 30 samples and the file holds 24 .*cut short/);
    expect(said).toMatch(/last 4 samples are part of a sweep the file does not hold whole/);
    expect(said).toMatch(/synch array is cut off/);
    expect(said).not.toMatch(/has no synch array/);
    const r = await toNwb(cut, join(dir, "cut.nwb"), { name: "cut.abf", utcOffset: "+00:00" });
    expect(r.rebuiltSha256).toBe(sha256(cut));
    expect(r.remarks.join(" ")).toMatch(/cut short/);
    // less than one sweep left: a part of a sweep is not called a whole recording, and no command is made for it
    const less = planAbf(abf1().slice(0, 12 * 512 + 2 * 6)).plan;
    expect(less.series.map((s) => s.segment.count)).toEqual([3, 3]);
    expect(less.series[0].description).toMatch(/^Part of the first sweep/);
    expect(less.stimulus).toEqual([]);
  });

  it("an ABF 2 file that loses a section after its samples is said to be cut short", () => {
    const b = abf2();
    new DataView(b.buffer).setUint32(252, 7, true); new DataView(b.buffer).setUint32(256, 64, true); new DataView(b.buffer).setBigInt64(260, 4n, true);
    expect(readAbf(b).flags.join(" ")).not.toMatch(/cut short/);
    expect(readAbf(b.slice(0, 7 * 512 + 100)).flags.join(" ")).toMatch(/lists parts up to byte 3840 and the file has 3684: the file is cut short after its samples/);
  });

  it("an empty file is refused in plain words", async () => {
    await expect(toNwb(new Uint8Array(0), join(dir, "empty.nwb"), { name: "empty.dat" })).rejects.toThrow("the file is empty");
  });

  it("a file cut short, and a current no patch-clamp recording holds, are said to the person converting and change nothing", () => {
    const whole = abf1();
    expect(acceptedAsIs(planAbf(whole).plan).join(" ")).not.toMatch(/cut short|more than a patch-clamp/);
    expect(acceptedAsIs(planAbf(whole.slice(0, 12 * 512 + 20)).plan).join(" ")).toMatch(/counts 30 samples and the file holds 10 .*cut short/);
    ascii(whole, 602 + 8, "A", 8);
    const { plan } = planAbf(whole);
    expect(acceptedAsIs(plan).join(" ")).toMatch(/Channel "IN 1" is in "A" .*more than a patch-clamp recording holds/);
    expect(plan.summary).toMatch(/more than a patch-clamp recording holds/);
    expect(plan.series[0].conversion).toBeCloseTo(10 / 32768 / 0.0025, 6);
  });

  it("an ABF 1 protocol that alternates its outputs is seen, at the byte Axon's header gives", () => {
    const b = abf1(), v = new DataView(b.buffer);
    v.setInt16(5876, 0, true);
    expect(readAbf(b).alternating).toBe(false);
    v.setInt16(5876, 1, true);
    expect(readAbf(b).alternating).toBe(true);
  });

  it("a date that is not a date gives no start", () => {
    expect(readAbf(abf1({ date: 0 })).start).toBeNull();
  });

  it("the short header before ABF 1.6 has no telegraph fields, and says so", () => {
    const f = readAbf(abf1({ version: 1.3 }));
    expect(f.channels[0].telegraph).toBeNull();
    expect(f.channels[0].factor).toBeCloseTo(10 / 32768 / 0.0005, 6);
    expect(f.flags.join(" ")).toMatch(/short header/);
  });

  it("units", () => {
    expect(siOf("pA")).toEqual({ unit: "amperes", si: 1e-12, kind: "A" });
    expect(siOf("mV")).toEqual({ unit: "volts", si: 1e-3, kind: "V" });
    expect(siOf("mmHg")).toEqual({ unit: "mmHg", si: 1, kind: null });
    expect(siOf("")).toEqual({ unit: "unknown", si: 1, kind: null });
  });

  it("the channels of a sweep are one stretch of the file, not one range per sample", () => {
    const bytes = abf1();
    const { plan } = planAbf(bytes);
    const ranges = residualRanges(bytes.byteLength, plan.series.map((s) => s.segment));
    expect(ranges).toEqual([[0, 12 * 512], [12 * 512 + 60, bytes.byteLength - 12 * 512 - 60]]);
  });
});

describe("ABF to NWB and back", () => {
  it("ABF 1, two channels taking turns: byte for byte, each channel a series with its own type, unit and scale", async () => {
    const original = abf1();
    const out = join(dir, "a.nwb");
    const r = await toNwb(original, out, { name: "made.abf", utcOffset: "-05:00", gzip: 4 });
    expect(r.format).toBe("abf1");
    expect(r.rebuiltSha256).toBe(sha256(original));
    expect(r.sampleBytes + r.residualBytes).toBe(original.byteLength);
    const back = await nwbToOriginal(out);
    expect(Buffer.compare(back.bytes, original)).toBe(0);
    await h5wasm.ready;
    const f = new h5wasm.File(out, "r");
    try {
      const acq = f.get("acquisition") as InstanceType<typeof h5wasm.Group>;
      expect(acq.keys()).toEqual(["sweep_0001_ch0_IN_1", "sweep_0001_ch1_IN_0", "sweep_0002_ch0_IN_1", "sweep_0002_ch1_IN_0", "sweep_0003_ch0_IN_1", "sweep_0003_ch1_IN_0"]);
      const g = f.get("acquisition/sweep_0002_ch0_IN_1") as InstanceType<typeof h5wasm.Group>;
      expect(g.attrs.neurodata_type.value).toBe("VoltageClampSeries");
      const d = g.get("data") as InstanceType<typeof h5wasm.Dataset>;
      expect(Array.from(d.value as Int16Array)).toEqual([1010, 1012, 1014, 1016, 1018]);
      expect(d.attrs.unit.value).toBe("amperes");
      expect((d.attrs.conversion.value as number) / ((10 / 32768 / 0.0025) * 1e-12)).toBeCloseTo(1, 6); // the header holds 0.0005 as float32
      const st = g.get("starting_time") as InstanceType<typeof h5wasm.Dataset>;
      expect(st.value).toBe(10);
      expect(st.attrs.rate.value).toBeCloseTo(20000, 6);
      // the channel the amplifier did not telegraph is not called a clamp of either kind
      const other = f.get("acquisition/sweep_0002_ch1_IN_0") as InstanceType<typeof h5wasm.Group>;
      expect(other.attrs.neurodata_type.value).toBe("PatchClampSeries");
      const od = other.get("data") as InstanceType<typeof h5wasm.Dataset>;
      expect(Array.from(od.value as Int16Array)).toEqual([-2011, -2013, -2015, -2017, -2019]);
      expect(od.attrs.unit.value).toBe("volts");
      expect(od.attrs.offset.value).toBeCloseTo(2e-3, 12);
      expect((f.get("session_start_time") as InstanceType<typeof h5wasm.Dataset>).value).toBe("2021-06-29T14:03:07.250-05:00");
    } finally {
      f.close();
    }
  });

  it("ABF 2, float samples: byte for byte, a NaN's bits included", async () => {
    const original = abf2();
    const out = join(dir, "b.nwb");
    const r = await toNwb(original, out, { name: "made2.abf", utcOffset: "+00:00", gzip: 0 });
    expect(r.format).toBe("abf2");
    expect(r.series).toBe(1);
    expect(r.samples).toBe(9);
    const back = await nwbToOriginal(out);
    expect(Buffer.compare(back.bytes, original)).toBe(0);
    expect(new DataView(back.bytes.buffer).getUint32(4 * 512 + 16, true)).toBe(0x7fc12345);
    const f = new h5wasm.File(out, "r");
    try {
      const g = f.get("acquisition/sweep_0001_ch0_IN_0") as InstanceType<typeof h5wasm.Group>;
      expect(g.attrs.neurodata_type.value).toBe("CurrentClampSeries");
      const d = g.get("data") as InstanceType<typeof h5wasm.Dataset>;
      expect(d.dtype).toBe("<f");
      expect(d.attrs.conversion.value).toBe(1e-3);
      expect((g.get("starting_time") as InstanceType<typeof h5wasm.Dataset>).attrs.rate.value).toBeCloseTo(10000, 6);
      expect((f.get("session_start_time") as InstanceType<typeof h5wasm.Dataset>).value).toBe("2019-03-01T01:00:01.234+00:00");
    } finally {
      f.close();
    }
  });

  it("a file that gives no date is refused until a start is given, and the file's own date is never replaced", async () => {
    const undated = abf1({ date: 0 });
    await expect(toNwb(undated, join(dir, "c.nwb"), { name: "undated.abf", utcOffset: "-05:00" })).rejects.toThrow(/does not say when it was recorded/);
    const r = await toNwb(undated, join(dir, "d.nwb"), { name: "undated.abf", utcOffset: "-05:00", start: "2001-02-03T04:05:06" });
    expect(r.start).toBe("2001-02-03T04:05:06-05:00");
    expect(r.startFromFile).toBe(false);
    const dated = await toNwb(abf1(), join(dir, "e.nwb"), { name: "dated.abf", utcOffset: "-05:00", start: "2001-02-03T04:05:06" });
    expect(dated.start).toBe("2021-06-29T14:03:07.250-05:00");
  });

  it("subject and cell ID are written as given, left out when not given, and refused when they are not NWB's forms", async () => {
    await h5wasm.ready;
    const plain = join(dir, "s0.nwb");
    await toNwb(abf1(), plain, { name: "made.abf", utcOffset: "-05:00" });
    let f = new h5wasm.File(plain, "r");
    const electrodes = (f.get("general/intracellular_ephys") as InstanceType<typeof h5wasm.Group>).keys();
    expect(f.get("general/subject")).toBeNull();
    expect(f.get(`general/intracellular_ephys/${electrodes[0]}/cell_id`)).toBeNull();
    f.close();
    expect(electrodes.length).toBe(2);

    const out = join(dir, "s1.nwb");
    const original = abf1();
    const r = await toNwb(original, out, { name: "made.abf", utcOffset: "-05:00", subject: { id: "m1", sex: "F", age: "P60D" }, cellIds: { [electrodes[1]]: "cell 2" } });
    expect(r.rebuiltSha256).toBe(sha256(original));
    f = new h5wasm.File(out, "r");
    try {
      const subject = f.get("general/subject") as InstanceType<typeof h5wasm.Group>;
      expect(subject.attrs.neurodata_type.value).toBe("Subject");
      expect((subject.get("subject_id") as InstanceType<typeof h5wasm.Dataset>).value).toBe("m1");
      expect((subject.get("sex") as InstanceType<typeof h5wasm.Dataset>).value).toBe("F");
      expect((subject.get("age") as InstanceType<typeof h5wasm.Dataset>).value).toBe("P60D");
      expect(subject.get("species")).toBeNull();
      expect(f.get(`general/intracellular_ephys/${electrodes[0]}/cell_id`)).toBeNull();
      expect((f.get(`general/intracellular_ephys/${electrodes[1]}/cell_id`) as InstanceType<typeof h5wasm.Dataset>).value).toBe("cell 2");
    } finally {
      f.close();
    }

    const bad = (o: Parameters<typeof refusePerson>[0]) => refusePerson(o, electrodes);
    expect(bad({ subject: { sex: "female" } })).toMatch(/M, F, U/);
    expect(bad({ subject: { age: "60 days" } })).toMatch(/ISO 8601/);
    expect(bad({ subject: { age: "P" } })).toMatch(/ISO 8601/);
    expect(bad({ subject: { age: "P10W" } })).toBeNull();
    expect(bad({ subject: { id: " " } })).toMatch(/empty/);
    expect(bad({ cellIds: { nobody: "c" } })).toMatch(/no electrode named/);
    await expect(toNwb(abf1(), join(dir, "s2.nwb"), { name: "made.abf", utcOffset: "-05:00", subject: { sex: "x" } })).rejects.toThrow(/M, F, U/);
  });
});
