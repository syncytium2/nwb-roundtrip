import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import h5wasm from "h5wasm/node";
import { readAbf, type AbfDac, type AbfLayout } from "../src/abf.ts";
import { planAbf } from "../src/abfPlan.ts";
import { cutShort, undrawn } from "../src/batch.ts";
import { commandOf } from "../src/abfStimulus.ts";
import { nwbToOriginal, toNwb } from "../src/nwb.ts";
import { handle, type Request } from "../src/page.ts";

const dir = mkdtempSync(join(tmpdir(), "nwb-roundtrip-stim-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const step = (index: number, level: number, levelInc: number, duration: number, durationInc = 0, type = 1) => ({ index, type, level, levelInc, duration, durationInc, pulsePeriod: 0, pulseWidth: 0 });
const dac = (o: Partial<AbfDac> = {}): AbfDac => ({ dac: 0, name: "Cmd 0", unit: "mV", holding: -70, enabled: true, source: 1, holdsLastLevel: false, epochs: [step(0, -80, 10, 10), step(1, -50, 0, 20, 5)], ...o });
const layout = (o: Partial<AbfLayout> = {}): AbfLayout => ({
  version: 2, versionText: "2.0.0.0", creator: "", mode: 5, start: null, protocolPath: "", bytesPerSample: 2, float: false, dt: 1e-4, channels: [],
  sweeps: [1, 2, 3].map((index) => ({ index, offset: 0, samples: 128, start: 0 })), sweepSource: "synch array", statedSweep: 128, dataStart: 0, dataSamples: 0, flags: [],
  dacs: [], userList: false, alternating: false, tags: [], ...o,
});
const runs = (x: Float64Array) => {
  const out: [number, number][] = [];
  for (const v of x) if (out.length && out[out.length - 1][0] === v) out[out.length - 1][1]++; else out.push([v, 1]);
  return out;
};

describe("the command from an epoch table", () => {
  it("steps: 1/64 of the sweep at holding, the epochs end to end with their increments, then holding", () => {
    const c = commandOf(layout(), dac());
    if ("why" in c) throw new Error(c.why);
    expect(c.samples).toBe(128);
    expect(runs(c.sweep(0))).toEqual([[-70, 2], [-80, 10], [-50, 20], [-70, 96]]);
    expect(runs(c.sweep(2))).toEqual([[-70, 2], [-60, 10], [-50, 30], [-70, 86]]);
  });

  it("an output set to stay at the last level does so after the epochs and before the next sweep's", () => {
    const c = commandOf(layout(), dac({ holdsLastLevel: true, epochs: [step(0, -80, 10, 10)] }));
    if ("why" in c) throw new Error(c.why);
    expect(runs(c.sweep(0))).toEqual([[-70, 2], [-80, 126]]);
    expect(runs(c.sweep(1))).toEqual([[-80, 2], [-70, 126]]);
  });

  it("epochs longer than the sweep are cut at its end, and that is said", () => {
    const c = commandOf(layout(), dac({ epochs: [step(0, -80, 0, 100, 40)] }));
    if ("why" in c) throw new Error(c.why);
    expect(c.cut).toBe(true);
    expect(runs(c.sweep(2))).toEqual([[-70, 2], [-80, 126]]);
  });

  it("is not made where the table alone does not decide it, and the reason is given", () => {
    const why = (l: Partial<AbfLayout>, d: Partial<AbfDac>) => (commandOf(layout(l), dac(d)) as { why: string }).why;
    expect(why({}, { enabled: false })).toMatch(/off/);
    expect(why({}, { source: 2 })).toMatch(/stimulus file/);
    expect(why({}, { epochs: [] })).toMatch(/no epoch/);
    expect(why({ mode: 3 }, {})).toMatch(/not episodic/);
    expect(why({ userList: true }, {})).toMatch(/user list/);
    expect(why({ alternating: true }, {})).toMatch(/alternates/);
    expect(why({}, { epochs: [step(0, -80, 0, 10), step(1, 0, 0, 10, 0, 2)] })).toMatch(/epoch B is a ramp/);
    expect(why({}, { epochs: [step(0, -80, 0, 10, -6)] })).toMatch(/negative at sweep 3/);
    expect(why({}, { holding: 3e30 })).toMatch(/holding level/);
    expect(why({ sweeps: [{ index: 1, offset: 0, samples: 128, start: 0 }, { index: 2, offset: 0, samples: 64, start: 1 }] }, {})).toMatch(/one length/);
  });
});

/** An ABF 1.83 file: one channel, 3 sweeps of 128 samples, a two-step protocol on DAC 0, one tag. */
function made(): Uint8Array {
  const per = 128, sweeps = 3, dataBlock = 12, tagBlock = 14, synchBlock = 15;
  const b = new Uint8Array(16 * 512);
  const v = new DataView(b.buffer);
  const ascii = (at: number, s: string) => b.set(new TextEncoder().encode(s), at);
  ascii(0, "ABF ");
  v.setFloat32(4, 1.83, true);
  v.setInt16(8, 5, true);
  v.setInt32(10, per * sweeps, true);
  v.setInt32(16, sweeps, true);
  v.setInt32(20, 20210629, true);
  v.setInt32(24, 3600, true);
  v.setInt32(40, dataBlock, true);
  v.setInt32(44, tagBlock, true);
  v.setInt32(48, 1, true);
  v.setInt32(92, synchBlock, true);
  v.setInt32(96, sweeps, true);
  v.setInt16(120, 1, true);
  v.setFloat32(122, 100, true); // 100 µs between samples
  v.setFloat32(130, 12.5, true);
  v.setInt32(138, per, true);
  v.setFloat32(244, 10, true);
  v.setInt32(252, 32768, true);
  ascii(442, "IN 0"); ascii(602, "pA");
  for (const at of [730, 922, 1050]) v.setFloat32(at, 1, true);
  ascii(1306, "Cmd 0"); ascii(1346, "mV");
  v.setFloat32(1394, -70, true);
  v.setInt16(2296, 1, true);
  v.setInt16(2300, 1, true);
  [1, 1].forEach((t, e) => v.setInt16(2308 + 2 * e, t, true));
  [-80, -50].forEach((x, e) => v.setFloat32(2348 + 4 * e, x, true));
  [10, 0].forEach((x, e) => v.setFloat32(2428 + 4 * e, x, true));
  [10, 20].forEach((x, e) => v.setInt32(2508 + 4 * e, x, true));
  [0, 5].forEach((x, e) => v.setInt32(2588 + 4 * e, x, true));
  for (let i = 0; i < per * sweeps; i++) v.setInt16(dataBlock * 512 + 2 * i, i, true);
  v.setInt32(tagBlock * 512, 80000, true); // 80000 * 12.5 µs = 1 s
  ascii(tagBlock * 512 + 4, "drug on");
  v.setInt16(tagBlock * 512 + 60, 1, true);
  for (let s = 0; s < sweeps; s++) {
    v.setInt32(synchBlock * 512 + 8 * s, s * 160000, true); // 2 s apart
    v.setInt32(synchBlock * 512 + 8 * s + 4, per, true);
  }
  return b;
}

describe("an ABF file's protocol in the NWB file", () => {
  it("reads the outputs, the epochs and the tags from an ABF 1 header", () => {
    const abf = readAbf(made());
    expect(abf.dacs![0]).toMatchObject({ dac: 0, name: "Cmd 0", unit: "mV", holding: -70, enabled: true, source: 1, holdsLastLevel: false });
    expect(abf.dacs![0].epochs.map((e) => [e.index, e.type, e.level, e.levelInc, e.duration, e.durationInc])).toEqual([[0, 1, -80, 10, 10, 0], [1, 1, -50, 0, 20, 5]]);
    expect(abf.dacs![1].enabled).toBe(false);
    expect(abf.tags).toEqual([{ time: 1, comment: "drug on", type: 1 }]);
    expect(abf.userList).toBe(false);
  });

  it("writes a command series per sweep, the table in /general/stimulus and the tags, and still rebuilds byte for byte", async () => {
    const original = made();
    const out = join(dir, "stim.nwb");
    await toNwb(original, out, { name: "made.abf", utcOffset: "+00:00", gzip: 4 });
    expect(Buffer.compare((await nwbToOriginal(out)).bytes, original)).toBe(0);
    await h5wasm.ready;
    const f = new h5wasm.File(out, "r");
    type Group = InstanceType<typeof h5wasm.Group>;
    type Dataset = InstanceType<typeof h5wasm.Dataset>;
    try {
      expect((f.get("stimulus/presentation") as Group).keys()).toEqual(["sweep_0001_dac0_Cmd_0", "sweep_0002_dac0_Cmd_0", "sweep_0003_dac0_Cmd_0"]);
      const g = f.get("stimulus/presentation/sweep_0003_dac0_Cmd_0") as Group;
      expect(g.attrs.neurodata_type.value).toBe("TimeSeries");
      expect(String(g.attrs.description.value)).toMatch(/made from the protocol's epoch table/);
      const d = g.get("data") as Dataset;
      expect(runs(d.value as Float64Array)).toEqual([[-70, 2], [-60, 10], [-50, 30], [-70, 86]]);
      expect(d.attrs.unit.value).toBe("volts");
      expect(d.attrs.conversion.value).toBe(1e-3);
      const st = g.get("starting_time") as Dataset;
      expect(st.value).toBe(4);
      expect(st.attrs.rate.value).toBeCloseTo(10000, 6);
      // the command is no part of the original file: no segment points at it
      const paths = (f.get("general/original_file/segments/data_path") as Dataset).value as string[];
      expect(paths.every((p) => p.startsWith("/acquisition/"))).toBe(true);
      const notes = (f.get("general/stimulus") as Dataset).value as string;
      const table = JSON.parse(notes.split("\n")[1]) as { output: string; epochs: { epoch: string; type: string }[]; commandSeries: string }[];
      expect(table).toHaveLength(1);
      expect(table[0].epochs.map((e) => e.epoch + " " + e.type)).toEqual(["A step", "B step"]);
      expect(table[0].commandSeries).toMatch(/^\/stimulus\/presentation/);
      const tags = f.get("acquisition/tags") as Group;
      expect(tags.attrs.neurodata_type.value).toBe("AnnotationSeries");
      expect((tags.get("data") as Dataset).value).toEqual(["drug on"]);
      expect(Array.from((tags.get("timestamps") as Dataset).value as Float64Array)).toEqual([1]);
    } finally {
      f.close();
    }
  });

  it("a pairing a person states is the IntracellularRecordingsTable, a row for each sweep; without one there is no table; the file still rebuilds", async () => {
    const original = made();
    const { pairing } = planAbf(original).plan;
    const response = pairing!.channels.find((c) => c.electrode !== undefined)!;
    const pairs = [{ response_channel_name: response.name, stimulus_command: pairing!.commands[0].name }];
    const out = join(dir, "paired.nwb");
    await toNwb(original, out, { name: "made.abf", utcOffset: "+00:00", pairs });
    expect(Buffer.compare((await nwbToOriginal(out)).bytes, original)).toBe(0);
    await expect(toNwb(original, join(dir, "bad.nwb"), { name: "made.abf", utcOffset: "+00:00", pairs: [{ response_channel_name: "nobody", stimulus_command: "Cmd 0" }] })).rejects.toThrow(/pairing cannot be written: no channel named "nobody"/);
    await h5wasm.ready;
    type Group = InstanceType<typeof h5wasm.Group>;
    type Dataset = InstanceType<typeof h5wasm.Dataset>;
    const plain = new h5wasm.File(join(dir, "stim.nwb"), "r");
    expect(plain.get("general/intracellular_ephys/intracellular_recordings")).toBeNull();
    plain.close();
    const f = new h5wasm.File(out, "r");
    try {
      const t = f.get("general/intracellular_ephys/intracellular_recordings") as Group;
      expect(t.attrs.neurodata_type.value).toBe("IntracellularRecordingsTable");
      expect(t.attrs.categories.value).toEqual(["electrodes", "stimuli", "responses"]);
      expect(Array.from((t.get("id") as Dataset).value as Int32Array)).toEqual([0, 1, 2]);
      const deref = (d: Dataset, ref: unknown) => (d.dereference(ref as never) as unknown as Group).path;
      const electrode = t.get("electrodes/electrode") as Dataset;
      expect((electrode.value as unknown[]).map((r) => deref(electrode, r))).toEqual(Array(3).fill(`/general/intracellular_ephys/${response.electrode}`));
      const stimulus = t.get("stimuli/stimulus") as Dataset;
      // where each reference of these two columns points is checked with pynwb (tools/pairing_check.py): this library
      // writes a reference inside a compound value and does not read one back
      const rows = stimulus.value as [number, number, unknown][];
      expect(rows.map((r) => [r[0], r[1]])).toEqual(Array(3).fill([0, pairing!.commands[0].series[0].count]));
      const resp = t.get("responses/response") as Dataset;
      expect((resp.value as [number, number, unknown][]).map((r) => [r[0], r[1]])).toEqual(response.series.map((x) => [0, x.count]));
    } finally {
      f.close();
    }
  });
});

describe("what the page is told of an ABF file (src/page.ts)", () => {
  const set = (at: number, n: number) => { const b = made(); new DataView(b.buffer).setInt16(at, n, true); return b; };

  it("an output counts as not drawn only when it had something to draw", () => {
    expect(undrawn(planAbf(made()).plan)).toBe(0); // DAC 0 is drawn, DAC 1 is off
    expect(undrawn(planAbf(set(2308, 2)).plan)).toBe(1); // a ramp
    expect(undrawn(planAbf(set(2296, 0)).plan)).toBe(0); // off
  });

  it("a file cut short is told apart from a whole one, with how much it holds", () => {
    expect(cutShort(planAbf(made()).plan)).toBe(null);
    expect(cutShort(planAbf(made().slice(0, 12 * 512 + 2 * 200)).plan)).toEqual({ held: 200, counted: 384 });
  });

  const ask = (bytes: Uint8Array, answers: Request["answers"]) => handle({ id: 1, files: [{ name: "made.abf", bytes: bytes.slice().buffer as ArrayBuffer }], answers }, () => {});

  it("in the hour the clocks repeat, the zone is not enough, the page's form knows it is asked for the offset, and the offset is taken", async () => {
    const b = made(), v = new DataView(b.buffer);
    v.setInt32(20, 20261101, true); v.setInt32(24, 5400, true);
    const r = await ask(b, { timeZone: "America/New_York", pair: "unpaired" });
    expect(r.kind).toBe("questions");
    if (r.kind !== "questions") return;
    expect(r.questions.map((q) => q.flag)).toEqual(["no-time-zone"]);
    expect(r.questions[0].says).toContain("Give the offset itself");
    expect(readFileSync(join(import.meta.dirname, "..", "site", "index.html"), "utf8")).toContain("/Give the offset itself/");
    expect((await ask(b, { utcOffset: "-04:00", pair: "unpaired" })).kind).toBe("done");
  });
});
