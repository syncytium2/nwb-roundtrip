// Series that may be recordings and are not labeled: how they are found, grouped and proposed, and that nothing is
// exported on a proposal alone.

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import h5wasm from "h5wasm/node";
import { readAbf } from "../src/abf.ts";
import { electricalUnit, readIcephys, type NwbIcephys, type UnlabeledSeries } from "../src/nwbRead.ts";
import { REVIEW_MARK, reviewPage } from "../src/reviewPage.ts";
import { exportAll, groupUnlabeled, propose, readAnswers, type Answer } from "../src/unlabeled.ts";

const N = 2000, from = { name: "cell.nwb", sha256: "ab".repeat(32) }, tool = { name: "nwb-roundtrip", version: "9.8.7" };
const spike = (scale: number, k: number) => Float64Array.from({ length: N }, (_, i) => scale * (-70 + (i % 500 === 100 + k ? 100 : 0) - (i > 900 ? 5 * k : 0)));
const series = (file: number, sweep: number, scale: number, over: Partial<UnlabeledSeries> = {}): UnlabeledSeries => ({
  path: `/acquisition/file_${file}_segment_${sweep}_channel_0`, name: `file_${file}_segment_${sweep}_channel_0`, description: `Source: r${file}.axgx; segment: ${sweep}`,
  unit: "unknown", conversion: 1, offset: 0, rate: 50, start: 0, data: spike(scale, sweep), ...over,
});
const two = [0, 1].flatMap((f) => Array.from({ length: 11 }, (_, k) => series(f, k, f ? 1e-3 : 1)));
const file = (unlabeled: UnlabeledSeries[], more: Partial<NwbIcephys> = {}): NwbIcephys => ({ reference: "2025-05-22T17:09:00-05:00", identifier: "x", holdsOriginal: false, series: [], unlabeled, leftOut: [], ...more });
const A = "file_0_segment_*_channel_0", B = "file_1_segment_*_channel_0";
const run = (nwb: NwbIcephys, answers: [string, Answer][] = [], leave = false) => exportAll(nwb, from, {}, new Map(answers), leave, tool);
const mV: Answer = { unit: "mV", recording: "current-clamp", samplesPerSecond: 50000 };

describe("unlabeled series", () => {
  it("are one group for each source file, in the sweeps' order", () => {
    const g = groupUnlabeled([...two].reverse());
    expect(g.map((x) => x.key).sort()).toEqual([A, B]);
    expect(g[0].series.map((s) => s.name.split("_")[3])).toEqual(Array.from({ length: 11 }, (_, k) => String(k)));
    expect(groupUnlabeled(two)[1].sameAs).toEqual({ key: A, times: 0.001 });
    // the same shape with a baseline moved is not the same samples
    const moved = two.map((s) => (s.name.startsWith("file_1") ? { ...s, data: (s.data as Float64Array).map((x) => x + 0.003) } : s));
    expect(groupUnlabeled(moved)[1].sameAs).toBeNull();
    // a channel's number is not a sweep's
    expect(groupUnlabeled([0, 1].map((k) => series(0, 0, 1, { name: `rec_channel_${k}`, description: "" })))).toHaveLength(2);
    expect(groupUnlabeled([1, 2].map((k) => series(0, 0, 1, { name: `Sweep${k}`, description: "" })))).toHaveLength(1);
  });

  it("are proposed a unit only where the numbers fit one", () => {
    const of = (low: number, high: number, middle: number, unit = "unknown", rate = 20000) => { const p = propose(unit, rate, 20000, low, high, middle); return [p.unit, p.recording, p.samplesPerSecond]; };
    expect(of(-0.15, 0.025, -0.07)).toEqual(["V", "current-clamp", 20000]);
    expect(of(-150, 25, -70)).toEqual(["mV", "current-clamp", 20000]);
    expect(of(-8e-10, 5e-10, 0)).toEqual(["A", "voltage-clamp", 20000]);
    expect(of(-800, 500, -5)).toEqual(["pA", "voltage-clamp", 20000]);
    expect(of(36.5, 37.5, 37)).toEqual([null, null, 20000]);
    expect(of(-150, 25, -70, "pA")[0]).toBe("pA");
    expect(of(-150, 25, -70, "unknown", 50)[2]).toBe(50000);
  });

  it("export nothing until every group is answered, and then as answered", () => {
    const q = run(file(two), [[A, mV]]);
    if (!("questions" in q)) throw new Error("it did not ask");
    expect(q.questions.map((x) => x.flag)).toEqual(["unlabeled-series"]);
    expect(q.groups.map((g) => g.key)).toEqual([B]);
    const r = run(file(two), [[A, mV], [B, "leave-out"]]);
    if ("questions" in r) throw new Error("it asked");
    expect(r.files.map((f) => f.name)).toEqual(["cell_file_0_segment_channel_0_001.abf"]);
    const a = readAbf(r.files[0].bytes), v = new DataView(r.files[0].bytes.buffer);
    expect([a.sweeps.length, a.channels[0].unit, a.channels[0].name.trim()]).toEqual([11, "mV", "Vm 0"]);
    expect(a.dt).toBeCloseTo(1 / 50000, 10);
    for (const k of [0, 10]) for (const i of [0, 100 + k, 1999]) expect(v.getInt16(a.sweeps[k].offset + i * 2, true) * a.channels[0].factor + a.channels[0].offset).toBeCloseTo(two[k].data[i], 3);
    expect(r.files[0].about.saidByAPerson).toMatchObject({ group: A, answer: mV, inTheNwbFile: { unit: "unknown", samplesPerSecond: 50 } });
    expect(r.files[0].about.sweepStarts).toMatch(/person corrected the sampling rate/);
    expect(r.leftOut).toHaveLength(11);
  });

  it("in volts and in millivolts come to the same ABF samples, and do not mix with each other", () => {
    const r = run(file(two), [[A, mV], [B, { ...mV, unit: "V" }]]);
    if ("questions" in r) throw new Error("it asked");
    expect(r.files).toHaveLength(2);
    const first = r.files.map((f) => { const a = readAbf(f.bytes); return new DataView(f.bytes.buffer).getInt16(a.sweeps[0].offset, true) * a.channels[0].factor + a.channels[0].offset; });
    for (const x of first) expect(x).toBeCloseTo(-70, 3);
  });

  it("beside labeled recordings stop the export too, until answered or left out", () => {
    const labeled = { path: "/acquisition/v", name: "v", role: "response" as const, type: "CurrentClampSeries", unit: "volts" as const, conversion: 1e-3, offset: 0, rate: 1000, start: 0, sweep: null, electrode: null, protocol: "", data: new Int16Array(N).fill(-70) };
    expect("questions" in run(file(two, { series: [labeled] }))).toBe(true);
    const r = run(file(two, { series: [labeled] }), [], true);
    if ("questions" in r) throw new Error("it asked");
    expect([r.files.map((f) => f.name), r.leftOut.length]).toEqual([["cell_001.abf"], 22]);
    expect(() => run(file(two), [], true)).toThrow(/left out by choice/);
    expect(() => run(file([]))).toThrow(/no patch-clamp/);
  });

  it("answers are refused when they name no group of the file, or say nothing usable", () => {
    expect(() => run(file(two), [["other", mV]])).toThrow(/no such group/);
    const text = (answer: unknown) => JSON.stringify({ nwb: { sha256: from.sha256 }, groups: [{ group: A, answer }] });
    expect(readAnswers(text(mV)).answers.get(A)).toEqual(mV);
    expect(readAnswers(text(null)).answers.size).toBe(0);
    for (const bad of [{ ...mV, unit: "toString" }, { ...mV, recording: "" }, { ...mV, samplesPerSecond: 0 }, "yes"]) expect(() => readAnswers(text(bad))).toThrow();
  });

  it("are drawn on a page that asks nothing of any address and cannot be broken by a name", () => {
    const nasty = two.map((s) => ({ ...s, description: "</script><script>alert(1)</script> $& " }));
    const page = reviewPage(groupUnlabeled(nasty), { file: "cell.nwb", sha256: from.sha256 }, tool);
    expect(page).toContain(REVIEW_MARK);
    expect(page).toContain("default-src 'none'");
    expect(page.match(/<\/script>/g)).toHaveLength(1);
    expect(page).toContain("$&");
    expect(page).not.toMatch(/https?:\/\//);
  });

  it("are read from an NWB file by type and unit; an extracellular series is not one", async () => {
    expect(["unknown", "", "mV", "Volts", "picoamperes", "\u00b5V"].map(electricalUnit)).toEqual(["", "", "mV", "V", "pA", "uV"]);
    expect(["degrees", "MV", "kV", "lumens"].map(electricalUnit)).toEqual([null, null, null, null]);
    const dir = mkdtempSync(join(tmpdir(), "unlabeled-")), path = join(dir, "x.nwb");
    try {
      await h5wasm.ready;
      const f = new h5wasm.File(path, "w");
      f.create_dataset({ name: "session_start_time", data: "2025-05-22T17:09:00-05:00" });
      const q = f.create_group("acquisition");
      for (const [name, type, unit] of [["a", "TimeSeries", "unknown"], ["b", "TimeSeries", "degrees"], ["c", "ElectricalSeries", "volts"]]) {
        const g = q.create_group(name);
        g.create_attribute("neurodata_type", type);
        g.create_dataset({ name: "data", data: new Float64Array([1, 2, 3]) }); (g.get("data") as InstanceType<typeof h5wasm.Dataset>).create_attribute("unit", unit);
        g.create_dataset({ name: "starting_time", data: 0 }); (g.get("starting_time") as InstanceType<typeof h5wasm.Dataset>).create_attribute("rate", 100);
      }
      f.close();
      const r = await readIcephys(path);
      expect([r.unlabeled.map((s) => s.name), r.series.length, r.leftOut.length]).toEqual([["a"], 0, 2]);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
