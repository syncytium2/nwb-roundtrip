// An NWB file as ABF files: what is asked, what is written, and that this repository's ABF reader finds it there.
// Other people's readers are tools/export_check.py's work.

import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import h5wasm from "h5wasm/node";
import { readAbf, type AbfLayout } from "../src/abf.ts";
import { commandOf } from "../src/abfStimulus.ts";
import { exportAbf, type ExportChoices, type ExportedAbf } from "../src/exportAbf.ts";
import { gridOf } from "../src/grid.ts";
import { toNwb } from "../src/nwb.ts";
import { readIcephys, type NwbIcephys, type NwbSeries, type Samples } from "../src/nwbRead.ts";

const N = 1280, RATE = 10000;
const from = { name: "cell.nwb", sha256: "00".repeat(32) }, tool = { name: "nwb-roundtrip", version: "9.8.7" };
const wave = (f: (i: number) => number, n = N) => Float64Array.from({ length: n }, (_, i) => f(i));
const rough = (k: number) => wave((i) => -70 + Math.sin(i / 37 + k) * Math.E + Math.sqrt(i) / 97);
const step = (level: number) => wave((i) => (i >= 200 && i < 900 ? level : 0));
const one = (over: Partial<NwbSeries> & { name: string; data: Samples }): NwbSeries => ({
  path: `/${over.role === "stimulus" ? "stimulus/presentation" : "acquisition"}/${over.name}`, role: "response", type: "CurrentClampSeries",
  unit: over.role === "stimulus" ? "amperes" : "volts", conversion: over.role === "stimulus" ? 1e-12 : 1e-3, offset: 0, rate: RATE, start: null, sweep: null, electrode: "/e0", protocol: "", ...over,
});
const file = (series: NwbSeries[]): NwbIcephys => ({ reference: "2024-03-05T23:59:58.500-05:00", identifier: "x", holdsOriginal: false, series, unlabeled: [], leftOut: [] });
const asked = (series: NwbSeries[], c: ExportChoices = {}) => { const r = exportAbf(file(series), from, c, tool); return "questions" in r ? r.questions.map((q) => q.flag) : []; };
const made = (series: NwbSeries[], c: ExportChoices = {}) => { const r = exportAbf(file(series), from, c, tool); if ("questions" in r) throw new Error(r.questions.map((q) => q.says).join()); return r; };
const samples = (x: ExportedAbf, a: AbfLayout, sweep: number, channel: number) => {
  const v = new DataView(x.bytes.buffer), s = a.sweeps[sweep], c = a.channels[channel], w = a.bytesPerSample;
  return Array.from({ length: s.samples }, (_, i) => { const o = s.offset + (i * a.channels.length + channel) * w; return (a.float ? v.getFloat32(o, true) : v.getInt16(o, true)) * c.factor + c.offset; });
};
const furthest = (a: ArrayLike<number>, b: ArrayLike<number>) => { let m = 0; for (let i = 0; i < b.length; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m; };

describe("the 16-bit grid", () => {
  it("is found under floats that a digitizer's counts were scaled into, and not where there is none", () => {
    const counts = Array.from({ length: 5000 }, (_, i) => Math.round(9000 * Math.sin(i / 70)) * 1 + (i % 7));
    const g = gridOf([Float32Array.from(counts, (c) => c * 0.0305176 - 12.5)]);
    expect(g.exact).toBe(true);
    expect(g.step).toBeCloseTo(0.0305176, 6);
    expect(gridOf([rough(0)]).exact).toBe(false);
    expect(gridOf([new Int16Array([-5, 4, 32767])])).toEqual({ base: 0, step: 1, exact: true });
  });

  it("is not claimed for a command of a few levels that it would move", () => {
    // -81.625, 0 and 240 pA (DANDI 000934): the old test took 81.625 for the step and put 240 at 241.43
    const near = (levels: number[]) => { const g = gridOf([Float64Array.from(levels)]); return { exact: g.exact, off: Math.max(...levels.map((x) => Math.abs(g.base + Math.round((x - g.base) / g.step) * g.step - x))) }; };
    expect(near([-81.625, 0, 240])).toEqual({ exact: true, off: 0 });
    for (const levels of [[0, 10, 10.05], [-70, -60.1, 33.33, 5], [0, 1, Math.PI * 10]]) { const g = near(levels); if (g.exact) expect(g.off).toBeLessThan(1e-4); }
    expect(near([0, Math.SQRT2, Math.PI, 100 * Math.E]).exact).toBe(false);
  });
});

describe("NWB to ABF", () => {
  const family = [0, 1, 2].flatMap((k) => [
    one({ name: `r${k}`, sweep: k, data: rough(k) }), one({ name: `s${k}`, role: "stimulus", type: "CurrentClampStimulusSeries", sweep: k, data: step(-50 + 25 * k) }),
  ]);

  it("asks for integers or floats only when integers would round, and writes what was chosen", () => {
    expect(asked(family)).toEqual(["sample-format"]);
    expect(asked([one({ name: "r", data: new Int16Array(N).map((_, i) => i % 50), conversion: 3e-5 })])).toEqual([]);
    for (const choice of ["integers", "floats"] as const) {
      const { files } = made(family, { samples: choice });
      expect(files).toHaveLength(1);
      const a = readAbf(files[0].bytes);
      expect([a.version, a.float, a.mode, a.sweeps.length, a.channels.length]).toEqual([choice === "floats" ? 2 : 1, choice === "floats", 5, 3, 1]);
      expect(a.dt).toBeCloseTo(1 / RATE, 10);
      expect(a.channels[0].unit).toBe("mV");
      const stated = (files[0].about.channels as { largestChange: number }[])[0].largestChange;
      for (let k = 0; k < 3; k++) expect(furthest(samples(files[0], a, k, 0), rough(k))).toBeLessThanOrEqual(stated * 1.001 + 1e-9);
      expect(stated).toBeLessThan(choice === "floats" ? 1e-5 : 1e-3);
      // the command of steps is in the epoch table, zero step included, and reads back as it was
      for (let k = 0; k < 3; k++) { const c = commandOf(a, a.dacs![0]); expect("why" in c ? c.why : furthest(c.sweep(k), step(-50 + 25 * k))).toBe(0); }
      expect(a.creator).toContain("nwb-roundtrip");
      expect(a.start).toBe("2024-03-05T23:59:58.500");
      expect(a.flags).toEqual([]);
    }
  });

  it("writes floats when told to, though integers would do", () => {
    const a = readAbf(made([one({ name: "r", data: new Int16Array(N).map((_, i) => i % 50), conversion: 3e-5 })], { samples: "floats" }).files[0].bytes);
    expect([a.version, a.float]).toEqual([2, true]);
  });

  it("says why the sweeps' starts are not the NWB file's, and gives them, when they overlap", () => {
    const at = (name: string, start: number) => one({ name, start, data: new Int16Array(N).map((_, i) => i % 9), conversion: 1e-4 });
    const about = made([at("a", 2), at("b", 2.05)]).files[0].about;
    expect(about.sweepStarts).toMatch(/closer together than the sweeps are long/);
    expect(about.startsInTheNwbFile).toEqual([2, 2.05]);
    expect(made([at("a", 2), at("b", 5)]).files[0].about.startsInTheNwbFile).toBeUndefined();
  });

  it("puts every series in an ABF or among those its .json says are left out", () => {
    const series = [...family, one({ name: "lone", role: "stimulus", data: step(1), sweep: 77 })];
    const { files } = made(series, { samples: "integers" });
    const placed = files.flatMap((f) => [...(f.about.channels as { series: string[] }[]), ...(f.about.commandsInEpochTable as { series: string[] }[])].flatMap((c) => c.series));
    expect(placed.sort()).toEqual(family.map((s) => s.path).sort());
    expect((files[0].about.seriesLeftOut as string[]).join()).toContain("/stimulus/presentation/lone");
  });

  it("says in the file itself that it is not an original", () => {
    for (const samplesAs of ["integers", "floats"] as const) expect(Buffer.from(made(family, { samples: samplesAs }).files[0].bytes).toString("latin1")).toContain("NOT an original");
  });

  it("puts a command that is not steps in a channel", () => {
    const ramp = wave((i) => i);
    const a = readAbf(made([one({ name: "r", sweep: 1, data: step(3) }), one({ name: "s", sweep: 1, role: "stimulus", data: ramp })]).files[0].bytes);
    expect(a.channels.map((c) => [c.name, c.unit])).toEqual([["Vm 0", "mV"], ["Cmd 0", "pA"]]);
    expect(a.dacs!.some((d) => d.enabled)).toBe(false);
  });

  it("makes one ABF for each run of sweeps of one length, rate and stimulus, with the starts the file gives", () => {
    const s = (name: string, start: number, n: number, protocol: string) => one({ name, start, data: new Int16Array(n).fill(3).map((x, i) => x + (i % 9)), conversion: 1e-4, protocol });
    const { files } = made([s("c", 12, N, "IV_3"), s("a", 2, N, "IV_1"), s("b", 5, N, "IV_2"), s("d", 20, 500, "IV_4"), s("e", 30, N, "Ramp")]);
    expect(files.map((f) => readAbf(f.bytes).sweeps.map((x) => x.start && Math.round(x.start * 1000) / 1000))).toEqual([[0, 3, 10], [0], [0]]);
    expect(files.map((f) => f.name)).toEqual(["cell_001_IV.abf", "cell_002_IV.abf", "cell_003_Ramp.abf"]);
    expect(readAbf(files[0].bytes).start).toBe("2024-03-06T00:00:00.500");
  });

  it("makes series recorded at once on two electrodes channels of one sweep, and never series that only lack a time", () => {
    const d = () => new Int16Array(N).map((_, i) => i % 9);
    expect(readAbf(made([one({ name: "a", sweep: 4, data: d(), conversion: 1e-4 }), one({ name: "b", sweep: 4, electrode: "/e1", data: d(), conversion: 1e-4 })]).files[0].bytes).channels).toHaveLength(2);
    expect(made([one({ name: "a", start: 0, data: d(), conversion: 1e-4 }), one({ name: "b", start: 0, electrode: "/e1", data: d(), conversion: 1e-4 })]).files).toHaveLength(2);
  });

  it("asks about a sweep that stopped early, and does as told", () => {
    const cut = Float32Array.from(step(5), (x, i) => (i >= 1000 ? NaN : x)), series = [one({ name: "a", sweep: 0, data: Float32Array.from(step(5)) }), one({ name: "b", sweep: 1, data: cut })];
    expect(asked(series)).toEqual(["short-sweeps"]);
    expect(made(series, { shortSweeps: "keep" }).files.map((f) => readAbf(f.bytes).sweeps[0].samples)).toEqual([N, 1000]);
    expect(made(series, { shortSweeps: "leave-out" }).files).toHaveLength(1);
  });

  it("asks about a unit the numbers cannot be in, and does as told", () => {
    const series = [one({ name: "a", conversion: 1, data: new Int16Array(N).fill(-75).map((x, i) => x + (i % 3)) })];
    expect(asked(series)).toEqual(["implausible-unit"]);
    const x = made(series, { units: { "response volts x1": "mV" } }).files[0];
    expect(samples(x, readAbf(x.bytes), 0, 0)[0]).toBeCloseTo(-75, 3);
    expect(() => made(series, { units: { "response volts x1": "pA" } })).toThrow(/not a unit/);
  });

  it("asks when only their names pair a stimulus with a response", () => {
    const series = [1, 2].flatMap((k) => [one({ name: `response_E${k}`, data: step(k) }), one({ name: `stimulus_E${k}`, role: "stimulus", data: step(10 * k) })]);
    expect(asked(series)).toEqual(["linked-by-name-only"]);
    expect(readAbf(made(series, { links: "by-name" }).files[0].bytes).dacs![0].enabled).toBe(true);
    expect(made(series, { links: "none" }).leftOut).toHaveLength(2);
  });

  it("exports the simulated recording's NWB file, and refuses a file with no patch-clamp series", async () => {
    const dir = mkdtempSync(join(tmpdir(), "export-")), nwb = join(dir, "x.nwb");
    try {
      await toNwb(new Uint8Array(readFileSync("fixtures/simulated-lp.dat")), nwb, { name: "simulated-lp.dat", utcOffset: "+00:00", gzip: 4 });
      const read = await readIcephys(nwb), r = exportAbf(read, from, {}, tool);
      expect(read.holdsOriginal).toBe(true);
      if ("questions" in r) throw new Error("it asked");
      expect(r.files.reduce((n, f) => n + readAbf(f.bytes).sweeps.length, 0)).toBe(2);
      expect(readAbf(r.files[0].bytes).channels[0].unit).toBe("pA");
    } finally { rmSync(dir, { recursive: true, force: true }); }
    expect(() => exportAbf(file([]), from, {}, tool)).toThrow(/no patch-clamp/);
  });
});

describe("which series are patch-clamp recordings", () => {
  const dir = mkdtempSync(join(tmpdir(), "nwb-roundtrip-types-"));
  it("a type made from NWB's, by the schema in the file, is one; the tool's own and any lab's", async () => {
    const path = join(dir, "own.nwb");
    const file = new Uint8Array(readFileSync(join(import.meta.dirname, "..", "fixtures", "simulated-lp.dat")));
    await toNwb(file, path, { name: "simulated-lp.dat", utcOffset: "+00:00" });
    const retype = (type: string, schema?: object) => {
      const f = new h5wasm.File(path, "a");
      const g = f.get("acquisition/g1_s1_sw1_t1") as InstanceType<typeof h5wasm.Group>;
      g.delete_attribute("neurodata_type"); g.create_attribute("neurodata_type", type);
      if (schema) (f.get("specifications") as InstanceType<typeof h5wasm.Group>).create_group("ndx-lab").create_group("1.0").create_dataset({ name: "lab", data: JSON.stringify(schema) });
      f.close();
    };
    retype("RoundtripVoltageClampSeries");
    expect((await readIcephys(path)).series.map((s) => s.type)).toEqual(["VoltageClampSeries", "VoltageClampSeries"]);
    // a type nobody defined is left out, and named
    retype("LabSeries");
    expect((await readIcephys(path)).leftOut).toEqual(["/acquisition: LabSeries, 1 of them: not a patch-clamp recording or stimulus"]);
    retype("LabSeries", { groups: [{ neurodata_type_def: "LabSeries", neurodata_type_inc: "LabBase" }, { neurodata_type_def: "LabBase", neurodata_type_inc: "CurrentClampSeries" }] });
    expect((await readIcephys(path)).series.map((s) => s.type)).toEqual(["CurrentClampSeries", "VoltageClampSeries"]);
    rmSync(dir, { recursive: true, force: true });
  });

  it("the voltage and the current of one electrode, recorded at once, are two channels of one ABF", () => {
    const v = [0, 1].map((k) => one({ name: `v${k}`, data: rough(k), sweep: k }));
    const i = [0, 1].map((k) => one({ name: `i${k}`, data: step(50), sweep: k, type: "PatchClampSeries", unit: "amperes", conversion: 1e-12 }));
    const r = made([...v, ...i], { samples: "floats" });
    expect(r.files.length).toBe(1);
    const a = readAbf(r.files[0].bytes);
    expect([a.sweeps.length, a.channels.map((c) => c.unit)]).toEqual([2, ["mV", "pA"]]);
  });
});
