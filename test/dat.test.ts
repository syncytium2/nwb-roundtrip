import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import h5wasm from "h5wasm/node";
import { bufferSource } from "../src/bytes.ts";
import { datSeries, planDat } from "../src/dat.ts";
import { limitWarning, warningText } from "../src/limits.ts";
import { openHeka, readTrace } from "../src/heka.ts";
import { datToNwb, nwbToOriginal, sha256 } from "../src/nwb.ts";

// fixtures/simulated-lp.dat is a PatchMaster bundle made by cerebro's simulated-lp script: two series of noise with
// events put in. Nothing in it was recorded.
const FIXTURE = join(import.meta.dirname, "..", "fixtures", "simulated-lp.dat");
const dir = mkdtempSync(join(tmpdir(), "nwb-roundtrip-test-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("PatchMaster bundle to NWB and back", () => {
  const original = new Uint8Array(readFileSync(FIXTURE));

  it("gives back the original file, byte for byte", async () => {
    const out = join(dir, "a.nwb");
    const r = await datToNwb(original, out, { name: "simulated-lp.dat", utcOffset: "-05:00", gzip: 4 });
    expect(r.rebuiltSha256).toBe(sha256(original));
    const back = await nwbToOriginal(out);
    expect(back.name).toBe("simulated-lp.dat");
    expect(back.bytes.byteLength).toBe(original.byteLength);
    expect(Buffer.compare(back.bytes, original)).toBe(0);
    // samples and residual account for every byte, once
    expect(r.samples * 2 + r.residualBytes).toBe(original.byteLength);
  });

  it("the same uncompressed", async () => {
    const out = join(dir, "b.nwb");
    await datToNwb(original, out, { name: "simulated-lp.dat", utcOffset: "+00:00", gzip: 0 });
    expect(Buffer.compare((await nwbToOriginal(out)).bytes, original)).toBe(0);
  });

  it("stores the samples as the file holds them, with the scale, unit, rate and start time beside them", async () => {
    const out = join(dir, "c.nwb");
    await datToNwb(original, out, { name: "simulated-lp.dat", utcOffset: "-05:00" });
    await h5wasm.ready;
    const f = new h5wasm.File(out, "r");
    try {
      const names = (f.get("acquisition") as InstanceType<typeof h5wasm.Group>).keys();
      expect(names).toEqual(["g1_s1_sw1_t1", "g1_s2_sw1_t1"]);
      const data = f.get("acquisition/g1_s1_sw1_t1/data") as InstanceType<typeof h5wasm.Dataset>;
      expect(data.dtype).toBe("<h");
      const v = data.value as Int16Array;
      expect(v.length).toBe(60000);
      // values and places written here by hand (od -td2 -j256), not taken from the map the converter wrote
      expect([...v.slice(0, 5)]).toEqual([-31, -48, -16, -19, -57]);
      expect([...v.slice(-2)]).toEqual([-88, -67]);
      const second = (f.get("acquisition/g1_s2_sw1_t1/data") as InstanceType<typeof h5wasm.Dataset>).value as Int16Array;
      expect([...second.slice(0, 5)]).toEqual([-72, -31, 8, -5, -30]);
      expect(new DataView(original.buffer).getInt16(120256, true)).toBe(-72);
      expect(data.attrs.unit.value).toBe("amperes");
      expect(data.attrs.conversion.value).toBe(1e-13);
      const start = f.get("acquisition/g1_s2_sw1_t1/starting_time") as InstanceType<typeof h5wasm.Dataset>;
      expect(start.value).toBe(15); // 3 s of series 1, then the 12 s gap the simulation leaves
      expect(start.attrs.rate.value).toBe(20000);
      expect((f.get("session_start_time") as InstanceType<typeof h5wasm.Dataset>).value).toBe("2026-01-01T12:00:00.000-05:00");
    } finally {
      f.close();
    }
  });

  it("refuses to restore a file whose samples were changed", async () => {
    const out = join(dir, "d.nwb");
    await datToNwb(original, out, { name: "simulated-lp.dat", utcOffset: "-05:00", gzip: 0 });
    const f = new h5wasm.File(out, "a");
    const data = f.get("acquisition/g1_s1_sw1_t1/data") as InstanceType<typeof h5wasm.Dataset>;
    const v = (data.value as Int16Array).slice();
    v[100] += 1;
    data.write_slice([[0, v.length]], v);
    f.close();
    const back = await nwbToOriginal(out);
    expect(sha256(back.bytes)).not.toBe(back.map.original.sha256);
  });
});

/** Where a tree record begins in the file: the record's own bytes, found again. */
const placeOf = (file: Uint8Array, record: Uint8Array) => Buffer.from(file.buffer, file.byteOffset, file.byteLength).indexOf(record);

describe("PatchMaster samples in SI units, on recordings altered by hand", () => {
  // the first trace of the fixture, its record rewritten: TrRecordingMode at 68, TrDataFormat 70, TrDataScaler 72,
  // TrZeroData 88, TrYUnit 96, TrDataPoints 44 (HEKA's PulsedFile_v9.txt)
  const altered = async (change: (v: DataView, at: number, file: Uint8Array) => void) => {
    const file = new Uint8Array(readFileSync(FIXTURE));
    const { heka } = await planDat(file);
    const trace = heka.groups[0].series[0].sweeps[0].traces[0];
    change(new DataView(file.buffer), placeOf(file, trace.record), file);
    return file;
  };
  const samplesOf = async (file: Uint8Array, name: string, count: number) => {
    const out = join(dir, `${name}.nwb`);
    const r = await datToNwb(file, out, { name: `${name}.dat`, utcOffset: "+00:00" });
    expect(r.rebuiltSha256).toBe(sha256(file));
    const f = new h5wasm.File(out, "r");
    try {
      const g = f.get("acquisition/g1_s1_sw1_t1") as InstanceType<typeof h5wasm.Group>, d = g.get("data") as InstanceType<typeof h5wasm.Dataset>;
      const raw = d.value as Float32Array, k = d.attrs.conversion.value as number, o = d.attrs.offset.value as number;
      const all = Array.from(raw, (x) => Number(x) * k + o);
      // cerebro's reader, which is tested against Igor Pro's there, gives the same numbers for every sample
      const heka = await openHeka(bufferSource(file));
      const theirs = await readTrace(heka, heka.groups[0].series[0].sweeps[0].traces[0]);
      expect(all.length).toBe(theirs.length);
      for (let i = 0; i < all.length; i++) if (Math.abs(all[i] - theirs[i]) > 2e-7 * Math.abs(theirs[i])) throw new Error(`sample ${i}: ${all[i]}, not ${theirs[i]}`);
      return { type: g.attrs.neurodata_type.value, unit: d.attrs.unit.value, dtype: d.dtype, values: all.slice(0, count), comments: JSON.parse(g.attrs.comments.value as string) as Record<string, unknown> };
    } finally { f.close(); }
  };
  const close = (got: number[], want: number[]) => { expect(got.length).toBe(want.length); got.forEach((x, i) => expect(Math.abs(x - want[i])).toBeLessThan(1e-6 * Math.abs(want[i]))); };

  it("current clamp, 16-bit: the stored -31, -48, -16 at 31.25 uV a count are -0.96875, -1.5 and -0.5 mV", async () => {
    const file = await altered((v, at, b) => { b[at + 68] = 4; v.setFloat64(at + 72, 3.125e-5, true); b.fill(0, at + 96, at + 104); b[at + 96] = 0x56; v.setFloat64(at + 88, 0.002, true); });
    const s = await samplesOf(file, "cc", 3);
    expect([String(s.type).replace("Roundtrip", ""), s.unit]).toEqual(["CurrentClampSeries", "volts"]);
    close(s.values, [-0.96875e-3, -1.5e-3, -0.5e-3]);
    // the zero offset is given, said not to be applied, and not applied
    expect(s.comments.zeroData_not_applied).toBe(0.002);
    expect((await (async () => datSeries(await planDat(file), file))()).notes!.join(" ")).toMatch(/zero offset for 1 of the 2 traces.*not subtracted/);
  });

  it("a leak response says that it is one, and a leak-subtracted trace says so", async () => {
    // TrAverageCount at 52, TrLeakTraces at 60, TrDataKind at 64: bit 1 IsLeak
    const main = await altered((v, at) => { v.setInt32(at + 60, 4, true); v.setInt32(at + 52, 8, true); });
    const p = datSeries(await planDat(main), main);
    expect(p.series[0].comments).toMatchObject({ leakTraces_subtractedByPatchMaster: 4, averageCount: 8 });
    expect(p.series[0].description).not.toMatch(/leak/i);
    expect(p.series[1].comments).not.toHaveProperty("leakTraces_subtractedByPatchMaster");
    expect(p.notes!.join(" ")).toMatch(/1 of the 2 traces were leak-subtracted by PatchMaster.*Do not subtract the leak again/);
    const leak = await altered((v, at) => { v.setUint16(at + 64, v.getUint16(at + 64, true) | 2, true); v.setInt32(at + 60, 4, true); });
    const q = datSeries(await planDat(leak), leak);
    expect(q.series[0].description).toMatch(/A leak response/);
    expect(q.series[0].comments).not.toHaveProperty("leakTraces_subtractedByPatchMaster");
    expect(datSeries(await planDat(new Uint8Array(readFileSync(FIXTURE))), new Uint8Array(readFileSync(FIXTURE))).notes!.join(" ")).not.toMatch(/leak/i);
  });

  it("32-bit floats and 32-bit integers are scaled by the same rule", async () => {
    const real = await altered((v, at) => { v.setUint8(at + 70, 2); v.setInt32(at + 44, 30000, true); v.setFloat64(at + 72, 1e-9, true); for (let i = 0; i < 30000; i++) v.setFloat32(256 + 4 * i, [1.5, -0.25, 40][i % 3], true); });
    const a = await samplesOf(real, "real32", 3);
    expect(a.dtype).toBe("<f");
    close(a.values, [1.5e-9, -0.25e-9, 40e-9]);
    const whole = await altered((v, at) => { v.setUint8(at + 70, 1); v.setInt32(at + 44, 30000, true); v.setFloat64(at + 72, 1e-15, true); for (let i = 0; i < 30000; i++) v.setInt32(256 + 4 * i, [70000, -123456, 1][i % 3], true); });
    const b = await samplesOf(whole, "int32", 3);
    expect(b.dtype).toBe("<i");
    close(b.values, [7e-11, -1.23456e-10, 1e-15]);
  });
});

describe("the samples against the limits PatchMaster stored (TrYmin at 224, TrYmax at 232)", () => {
  const altered = async (change: (v: DataView, at: number, file: Uint8Array, scale: number) => void) => {
    const file = new Uint8Array(readFileSync(FIXTURE));
    const trace = (await planDat(file)).heka.groups[0].series[0].sweeps[0].traces[0];
    change(new DataView(file.buffer), placeOf(file, trace.record), file, trace.dataScaler);
    return file;
  };
  const planned = async (file: Uint8Array) => datSeries(await planDat(file), file);

  it("says nothing when they agree, and counts what was compared", async () => {
    for (const name of ["simulated-lp.dat", "simulated-gnrh.dat"]) {
      const p = await planned(new Uint8Array(readFileSync(join(import.meta.dirname, "../fixtures", name))));
      expect(p.limits).toEqual({ compared: p.series.length, none: 0, differ: [] });
      expect(limitWarning(p.limits)).toBeNull();
      expect(p.notes!.join(" ")).not.toMatch(/WARNING/);
    }
  });

  it("other samples than the ones measured: warns, and says the scale looks right", async () => {
    const file = await altered((v, at, _b, scale) => { v.setFloat64(at + 224, -4000 * scale, true); v.setFloat64(at + 232, 31 * scale, true); });
    const p = await planned(file), w = limitWarning(p.limits)!;
    expect(p.limits!.differ.map((m) => [m.name, m.wholeSteps])).toEqual([["g1_s1_sw1_t1", true]]);
    expect(w.title).toBe("The numbers in 1 of this recording's traces may be wrong");
    expect(w.what).toMatch(/In 1 of the 2 traces.*group 1, series 1, sweep 1, trace 1/);
    expect(w.why).toMatch(/scale looks right.*Nothing in the file says which/);
    expect(p.series[0].comments).toHaveProperty("samples_disagreeWithLimitsStoredByPatchMaster");
    expect(p.series[1].comments).not.toHaveProperty("samples_disagreeWithLimitsStoredByPatchMaster");
    // the conversion is the same, nothing is corrected, and the warning goes with the NWB file
    const out = join(dir, "limits.nwb"), r = await datToNwb(file, out, { name: "limits.dat", utcOffset: "+00:00" });
    expect(r.rebuiltSha256).toBe(sha256(file));
    const f = new h5wasm.File(out, "r");
    try { expect(String((f.get("general/notes") as InstanceType<typeof h5wasm.Dataset>).value)).toContain(`WARNING. ${warningText(w)}`); } finally { f.close(); }
  });

  it("a wrong scale: warns, and does not say that the scale looks right", async () => {
    for (const factor of [10, 1.0371]) {
      const p = await planned(await altered((v, at, _b, scale) => v.setFloat64(at + 72, scale * factor, true))), w = limitWarning(p.limits)!;
      expect(p.limits!.differ).toHaveLength(1);
      expect(w.why).toMatch(/the scale may be wrong/);
      expect(w.why).not.toMatch(/looks right/);
    }
  });

  it("one stray sample: says so, and where, and not that the whole trace may be wrong", async () => {
    // the lower limit stays; the one sample put far above it is the only one outside
    const file = await altered((v, _at, _b) => v.setInt16(256 + 2 * 1000, 30000, true));
    const p = await planned(file), w = limitWarning(p.limits)!;
    expect(p.limits!.differ[0].stray).toMatchObject({ count: 1, of: 60000, firstAt: 0.05 });
    expect(w.title).toBe("One sample doesn't fit what PatchMaster stored");
    expect(w.what).toMatch(/1 sample of 60,000, at 0.05 s/);
    expect(w.why).toMatch(/Nothing in the file says which/);
  });

  it("no limits stored: nothing to compare with, and no warning", async () => {
    const p = await planned(await altered((v, at) => { v.setFloat64(at + 224, 0, true); v.setFloat64(at + 232, 0, true); }));
    expect(p.limits).toEqual({ compared: 1, none: 1, differ: [] });
  });
});

describe("a PatchMaster sweep whose clock was never set", () => {
  // the stamp of the second series' sweep (the last place it is stored: the series' own record comes before it)
  const unset = async (both: boolean) => {
    const file = new Uint8Array(readFileSync(FIXTURE)), v = new DataView(file.buffer);
    const { heka } = await planDat(file);
    const stamp = new Uint8Array(8), series = heka.groups[0].series[1];
    new DataView(stamp.buffer).setFloat64(0, series.sweeps[0].time, true);
    const b = Buffer.from(file.buffer), at = b.lastIndexOf(stamp);
    v.setFloat64(at, 0.0488, true);
    if (both) v.setFloat64(placeOf(file, series.record) + 136, 0, true);
    return { file, time: series.time };
  };

  it("takes its series' time, and says so, instead of 1990", async () => {
    const { file } = await unset(false);
    const plan = datSeries(await planDat(file), file);
    expect(plan.start).toBe("2026-01-01T12:00:00.000");
    expect(plan.series[1].startingTime).toBeCloseTo(15, 3);
    expect(plan.series[1].comments.startTimeFrom).toMatch(/the series' time/);
    expect(plan.series[0].comments.startTimeFrom).toBeUndefined();
    expect(plan.remarks!.join(" ")).toMatch(/^1 sweep\(s\) have no clock time of their own/);
  });

  it("is said to have none when its series has none either", async () => {
    const { file } = await unset(true);
    const plan = datSeries(await planDat(file), file);
    expect(plan.start).toBe("2026-01-01T12:00:00.000");
    expect(plan.remarks!.join(" ")).toMatch(/1 sweep\(s\) have no clock time in the file, nor has their series/);
  });
});

describe("PatchMaster stamps on both sides of the step where HEKA adds 2^32", () => {
  // the first series keeps its time (2026); the second's is given as `stored`, wherever the file keeps it
  const withSecond = async (stored: number) => {
    const file = new Uint8Array(readFileSync(FIXTURE)), v = new DataView(file.buffer);
    const { heka } = await planDat(file);
    const stamp = new Uint8Array(8);
    new DataView(stamp.buffer).setFloat64(0, heka.groups[0].series[1].sweeps[0].time, true);
    v.setFloat64(Buffer.from(file.buffer).lastIndexOf(stamp), stored, true);
    return datSeries(await planDat(file), file);
  };

  it("are put on one line before they are subtracted", async () => {
    // FMN_DemoData.dat's 462207226.064758 is 2004-08-24T21:22:02, and is a smaller number than 2026's stamp
    const plan = await withSecond(462207226.064758);
    expect(plan.start!.slice(0, 19)).toBe("2004-08-24T21:22:02");
    expect(plan.series[1].startingTime).toBeCloseTo(0, 3);
    expect(plan.series[0].startingTime).toBeCloseTo((Date.UTC(2026, 0, 1, 12) - Date.parse(plan.start + "Z")) / 1000, 2);
    expect(plan.remarks!.join(" ")).toMatch(/run from 2004-08-24 to 2026-01-01/);
  });

  it("give an impossible year as the file has it, say so, and do not start the session there", async () => {
    const plan = await withSecond(3242724251.614); // FMN_DemoData.dat's fifth group
    expect(plan.start!.slice(0, 19)).toBe("2026-01-01T12:00:00");
    expect(plan.series[0].startingTime).toBeCloseTo(0, 3);
    // the impossible sweep keeps its own clock: 1956-08-28T12:44:11.614, before the session
    expect(plan.series[1].startingTime).toBeCloseTo((Date.parse("1956-08-28T12:44:11.614Z") - Date.UTC(2026, 0, 1, 12)) / 1000, 2);
    expect(plan.remarks!.join(" ")).toMatch(/1 sweep\(s\) have a clock time before 1980 \(the earliest is 1956-08-28\).*the session, which starts at the earliest clock time that can be right \(2026-01-01\)/);
  });

  it("start at the earliest when no clock can be right", async () => {
    const file = new Uint8Array(readFileSync(FIXTURE)), v = new DataView(file.buffer);
    const { heka } = await planDat(file);
    for (const se of heka.groups[0].series) for (const sw of se.sweeps) for (const t of [sw.time, se.time]) {
      const stamp = new Uint8Array(8); new DataView(stamp.buffer).setFloat64(0, t, true);
      for (let at = Buffer.from(file.buffer).indexOf(stamp); at >= 0; at = Buffer.from(file.buffer).indexOf(stamp, at + 1)) v.setFloat64(at, 3242724251.614 + (t - heka.groups[0].series[0].time), true);
    }
    const plan = datSeries(await planDat(file), file);
    expect(plan.start!.slice(0, 10)).toBe("1956-08-28");
    expect(plan.remarks!.join(" ")).toMatch(/Every sweep's clock time is before 1980/);
  });
});

describe("the page's demonstration file, fixtures/simulated-gnrh.dat", () => {
  // made by scripts/simulated-gnrh.ts from gaba_excites's GnRH model (the commit is in fixtures/simulated-gnrh.truth.json)
  const file = new Uint8Array(readFileSync(join(import.meta.dirname, "..", "fixtures", "simulated-gnrh.dat")));
  const truth = JSON.parse(readFileSync(join(import.meta.dirname, "..", "fixtures", "simulated-gnrh.truth.json"), "utf8"));

  it("is 19 current-clamp sweeps of a step family, and comes back byte for byte", async () => {
    const plan = datSeries(await planDat(file), file);
    expect(plan.series.map((s) => s.type)).toEqual(Array(19).fill("CurrentClampSeries"));
    expect(plan.series.every((s) => s.unit === "volts" && s.rate === 20000 && s.segment.count === 16001)).toBe(true);
    expect(truth.sweeps.map((s: { step_pA: number }) => s.step_pA)).toEqual(Array.from({ length: 19 }, (_, k) => -6 + 2 * k));
    const out = join(mkdtempSync(join(tmpdir(), "gnrh-")), "g.nwb");
    await datToNwb(file, out, { name: "simulated-gnrh.dat", utcOffset: "+00:00" });
    expect(Buffer.compare((await nwbToOriginal(out)).bytes, file)).toBe(0);
  });

  it("holds spikes where the model fired: above 0 mV in those sweeps only", async () => {
    const plan = datSeries(await planDat(file), file);
    const peak = (k: number) => Math.max(...new Int16Array(file.slice(plan.series[k].segment.offset, plan.series[k].segment.offset + 2 * 16001).buffer)) * plan.series[k].conversion;
    truth.sweeps.forEach((s: { spikes_in_step: number }, k: number) => expect(peak(k) > 0).toBe(s.spikes_in_step > 0));
  });
});
