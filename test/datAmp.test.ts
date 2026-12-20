import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import h5wasm from "h5wasm/node";
import { bufferSource } from "../src/bytes.ts";
import { BRIDGE_ASSUMPTION, readable, standardFields } from "../src/datAmp.ts";
import { openHeka } from "../src/heka.ts";
import { AMPLIFIER_STATE_SIZE, Am, Se, parseAmpTree, parseAmplifierState, parseTraceAmplifier, stateFor, stateIsValid, type TraceAmplifier } from "../src/hekaAmp.ts";
import { parseTree, serializeTree, type TreeNode } from "../src/hekaTree.ts";
import { datToNwb, nwbToOriginal } from "../src/nwb.ts";

// Every amplifier state here is made up in the test, at the offsets of HEKA's AmplTreeFile_v9.txt. The simulated
// fixture stores none (its series records hold 400 zero bytes and it has no .amp tree).
const FIXTURE = join(import.meta.dirname, "..", "fixtures", "simulated-lp.dat");
const dir = mkdtempSync(join(tmpdir(), "nwb-roundtrip-amp-test-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

interface Made { mode?: number; gain?: number; rsOn?: number; rsFraction?: number; rsValue?: number; gSeries?: number; lj?: number; vp?: number; iHold?: number; kind?: number; cccFastOn?: number }

function madeState(o: Made = {}, le = true): Uint8Array {
  const b = new Uint8Array(AMPLIFIER_STATE_SIZE);
  const v = new DataView(b.buffer);
  b.set(new TextEncoder().encode("EPC_v9"), 0);
  v.setFloat64(8, o.gain ?? 2e9, le); // sCurrentGain
  v.setFloat64(16, 2900, le); // sF2Bandwidth
  v.setFloat64(32, o.rsValue ?? 0, le); // sRsValue
  v.setFloat64(40, o.rsFraction ?? 0, le); // sRsFraction
  v.setFloat64(56, 3e-12, le); // sCFastAmp1
  v.setFloat64(64, 2e-12, le); // sCFastAmp2
  v.setFloat64(72, 1e-6, le); // sCFastTau
  v.setFloat64(80, 12e-12, le); // sCSlow
  v.setFloat64(88, o.gSeries ?? 1e-7, le); // sGSeries
  v.setFloat64(112, -0.07, le); // sVHold
  v.setFloat64(128, o.vp ?? -0.004, le); // sVpOffset
  v.setFloat64(136, o.lj ?? 0.013, le); // sVLiquidJunction
  v.setFloat64(144, o.iHold ?? -2e-11, le); // sCCIHold
  b.set(new TextEncoder().encode("123456"), 200); // sSerialNumber
  v.setInt16(212, 4, le); // sIMonAdc
  b[232] = o.kind ?? 3; // sAmplKind
  b[237] = o.mode ?? 1; // sMode
  b[240] = o.rsOn ?? 0; // sRsOn
  b[285] = o.cccFastOn ?? 0; // sCCCFastOn
  b[282] = 1; // sStimFilterOn
  v.setFloat64(264, 10000, le); // sImon1Bandwidth
  b.set(new TextEncoder().encode("01-Jan-2026"), 344); // sCalibDate
  return b;
}

const trace = (o: Partial<TraceAmplifier> = {}): TraceAmplifier => ({
  pipetteResistance_ohm: 4e6, cellPotential_V: 0, sealResistance_ohm: 2e9, cSlow_F: 12e-12, gSeries_S: 1e-7, rsValue_ohm: 0,
  gLeak_S: 0, mConductance_S: 0, cm_F: 0, gm_S: 0, gs_S: 0, bandwidth_Hz: 2900, holding: -0.07, ...o,
});
const found = (o: Made = {}) => ({ state: parseAmplifierState(madeState(o), true)!, source: "made up" });
const byName = (type: string, o: Made, t: Partial<TraceAmplifier> = {}) => Object.fromEntries(standardFields(type, found(o), trace(t)).map((f) => [f.name, f]));

describe("an AmplifierState record", () => {
  it("is read at HEKA's offsets, in either byte order", () => {
    for (const le of [true, false]) {
      const s = parseAmplifierState(madeState({}, le), le)!;
      expect(s.stateVersion).toBe("EPC_v9");
      expect(s.serialNumber).toBe("123456");
      expect(s.calibDate).toBe("01-Jan-2026");
      expect(s.currentGain_V_per_A).toBe(2e9);
      expect(s.vLiquidJunction_V).toBe(0.013);
      expect(s.vpOffset_V).toBe(-0.004);
      expect(s.vHold_V).toBe(-0.07);
      expect(s.ccIHold_A).toBe(-2e-11);
      expect([s.cFastAmp1_F, s.cFastAmp2_F, s.cFastTau_s]).toEqual([3e-12, 2e-12, 1e-6]);
      expect(s.imon1Bandwidth_Hz).toBe(10000);
      expect(s.mode).toBe("VCMode");
      expect(s.amplifierType).toBe("Epc10Ampl");
      expect(s.stimFilterOn).toBe(true);
      expect(s.rsOn).toBe(false);
      expect(s.codes.sIMonAdc).toBe(4);
    }
  });

  it("is not there when the bytes are all zero or too few", () => {
    expect(parseAmplifierState(new Uint8Array(AMPLIFIER_STATE_SIZE), true)).toBeNull();
    expect(parseAmplifierState(madeState().subarray(0, 399), true)).toBeNull();
  });

  it("is invalid in NoMode, and a code past HEKA's lists is given as a code and not named", () => {
    expect(stateIsValid(parseAmplifierState(madeState({ mode: 3 }), true))).toBe(false);
    expect(stateIsValid(parseAmplifierState(madeState({ mode: 9 }), true))).toBe(false);
    const s = parseAmplifierState(madeState({ kind: 5 }), true)!;
    expect(s.amplifierType).toBeNull();
    expect(s.codes.sAmplKind).toBe(5);
    expect("amplifierType" in readable({ state: s, source: "made up" }, trace(), [], null)).toBe(false);
  });
});

describe("which state belongs to a trace", () => {
  const node = (level: number, bytes: Uint8Array, children: TreeNode[] = []): TreeNode => ({ level, bytes, children });
  const stateRecord = (count: number, o: Made) => {
    const b = new Uint8Array(560);
    new DataView(b.buffer).setInt32(Am.StateCount, count, true);
    b.set(madeState(o), Am.AmplifierState);
    return b;
  };
  const ampSeries = (count: number, states: Uint8Array[]) => {
    const b = new Uint8Array(16);
    new DataView(b.buffer).setInt32(4, count, true);
    return node(1, b, states.map((s) => node(2, s)));
  };
  const root = new Uint8Array(80);
  root.set(new TextEncoder().encode("EPC10_USB"), 40);
  const amp = parseAmpTree(serializeTree({
    littleEndian: true, sizes: [80, 16, 560],
    root: node(0, root, [
      ampSeries(1, [stateRecord(1, { gain: 1e9 }), stateRecord(2, { gain: 5e9 })]),
      ampSeries(2, [stateRecord(1, { gain: 1e8 }), stateRecord(2, { gain: 5e8 })]),
    ]),
  }));
  const seriesRecord = (amplStateSeries: number, embedded?: Uint8Array) => {
    const b = new Uint8Array(1408);
    new DataView(b.buffer).setInt32(Se.AmplStateSeries, amplStateSeries, true);
    if (embedded) b.set(embedded, Se.AmplifierState);
    return b;
  };

  it("in the .amp tree: the series SeAmplStateSeries names, the state numbered as the trace's amplifier", () => {
    expect(amp.amplifierName).toBe("EPC10_USB");
    expect(stateFor(seriesRecord(1), true, 2, amp)!.state.currentGain_V_per_A).toBe(5e9);
    expect(stateFor(seriesRecord(2), true, 1, amp)!.state.currentGain_V_per_A).toBe(1e8);
    expect(stateFor(seriesRecord(2), true, 2, amp)!.source).toBe(".amp tree, series 2, state 2");
  });

  it("none when the .amp tree has no such series or amplifier and the series record holds zeros", () => {
    expect(stateFor(seriesRecord(3), true, 1, amp)).toBeNull();
    expect(stateFor(seriesRecord(1), true, 3, amp)).toBeNull();
    expect(stateFor(seriesRecord(1), true, 0, amp)).toBeNull();
  });

  it("in the series record when there is no .amp tree", () => {
    const f = stateFor(seriesRecord(1, madeState({ gain: 7e9 })), true, 1, null)!;
    expect(f.state.currentGain_V_per_A).toBe(7e9);
    expect(f.source).toMatch(/series record/);
    expect(stateFor(seriesRecord(1, madeState({ mode: 3 })), true, 1, null)).toBeNull();
    const leftover = madeState({ gain: 7e9 });
    leftover.set([0x80, 3, 0xff], 0); // no version text: not a state
    expect(stateFor(seriesRecord(1, leftover), true, 1, null)).toBeNull();
  });

  it("in the series record beside an .amp tree only when the reference is 0: any other names a state in the tree", () => {
    expect(stateFor(seriesRecord(0, madeState({ gain: 7e9 })), true, 1, amp)!.state.currentGain_V_per_A).toBe(7e9);
    expect(stateFor(seriesRecord(3, madeState({ gain: 7e9 })), true, 1, amp)).toBeNull();
  });
});

describe("the NWB fields", () => {
  it("voltage clamp: gain, whole-cell capacitance and its series resistance, compensation off as 0 percent", () => {
    const f = byName("VoltageClampSeries", { gain: 5e9 });
    expect(f.gain.value).toBe(5e9);
    expect(f.gain.unit).toBeUndefined();
    expect(f.whole_cell_capacitance_comp).toMatchObject({ value: 12e-12, unit: "farads" });
    expect(f.capacitance_slow).toMatchObject({ value: 12e-12, unit: "farads" });
    expect(f.whole_cell_series_resistance_comp).toMatchObject({ value: 1e7, unit: "ohms" });
    expect(f.resistance_comp_correction).toMatchObject({ value: 0, unit: "percent" });
    expect(f.resistance_comp_correction.from).toMatch(/off/);
    // C-Fast Total: the unfiltered amplitude (3 pF) plus the filtered one (2 pF)
    expect(f.capacitance_fast.value).toBeCloseTo(5e-12, 24);
    expect(f.capacitance_fast.unit).toBe("farads");
    expect(f.capacitance_fast.from).toMatch(/sCFastAmp1 \+ sCFastAmp2/);
    for (const never of ["resistance_comp_bandwidth", "resistance_comp_prediction"]) expect(f[never]).toBeUndefined();
  });

  it("a dial is not written as a compensation in use", () => {
    // C-slow off: the trace record holds 0 though the state keeps the dial's 12 pF and a G-series
    const off = byName("VoltageClampSeries", {}, { cSlow_F: 0 });
    expect(off.whole_cell_capacitance_comp.value).toBe(0);
    expect(off.capacitance_slow.value).toBe(0);
    expect(off.whole_cell_series_resistance_comp).toBeUndefined();
    // Rs compensation off with the dial at 0.7
    expect(byName("VoltageClampSeries", { rsOn: 0, rsFraction: 0.7 }).resistance_comp_correction.value).toBe(0);
    expect(byName("VoltageClampSeries", { rsOn: 1, rsFraction: 0.7 }).resistance_comp_correction.value).toBeCloseTo(70, 12);
    // a "fraction" that is not one is not turned into a percentage
    expect(byName("VoltageClampSeries", { rsOn: 1, rsFraction: 70 }).resistance_comp_correction).toBeUndefined();
  });

  it("current clamp: the bias current, and nothing the file does not name", () => {
    const f = byName("CurrentClampSeries", { mode: 2, iHold: -2e-11 });
    expect(Object.keys(f)).toEqual(["bias_current", "bridge_balance"]);
    expect(f.bias_current.value).toBe(-2e-11);
  });

  it("current clamp: the bridge is sRsValue as stored when sRsOn is set, 0 when it is not, and says it is an assumption", () => {
    // the value is not multiplied by the fraction again
    const on = byName("CurrentClampSeries", { mode: 2, rsOn: 1, rsValue: 8.4e6, rsFraction: 0.84 }).bridge_balance;
    expect(on.value).toBe(8.4e6);
    expect(on.unit).toBe("ohms");
    expect(on.from).toContain("ASSUMED");
    // the dial is not written as a bridge in use
    const off = byName("CurrentClampSeries", { mode: 2, rsOn: 0, rsValue: 8.4e6, rsFraction: 0.84 }).bridge_balance;
    expect(off.value).toBe(0);
    expect(off.from).toContain("ASSUMED");
    // a stored value that is no resistance gives no field
    expect(byName("CurrentClampSeries", { mode: 2, rsOn: 1, rsValue: -1 }).bridge_balance).toBeUndefined();
    expect(byName("CurrentClampSeries", { mode: 2, rsOn: 1, rsValue: NaN }).bridge_balance).toBeUndefined();
    // never in voltage clamp
    expect(byName("VoltageClampSeries", { rsOn: 1, rsValue: 8.4e6 }).bridge_balance).toBeUndefined();
    // the Device's description carries the assumption too
    expect(BRIDGE_ASSUMPTION).toContain("not stated by HEKA");
    expect(BRIDGE_ASSUMPTION).toContain("Confirmed on one rig");
  });

  it("current clamp: C-fast is the capacitance compensation when the state says it is on, and is left out when not", () => {
    const on = byName("CurrentClampSeries", { mode: 2, iHold: 0, cccFastOn: 1 });
    expect(Object.keys(on)).toEqual(["bias_current", "capacitance_compensation", "bridge_balance"]);
    expect(on.capacitance_compensation.value).toBeCloseTo(5e-12, 24);
    expect(on.capacitance_compensation.unit).toBe("farads");
    expect(byName("CurrentClampSeries", { mode: 2, iHold: 0, cccFastOn: 0 }).capacitance_compensation).toBeUndefined();
    // never in voltage clamp
    expect(byName("VoltageClampSeries", { cccFastOn: 1 }).capacitance_compensation).toBeUndefined();
  });

  it("nothing without a state, or when the state's mode is not the series' clamp", () => {
    expect(standardFields("VoltageClampSeries", null, trace())).toEqual([]);
    expect(byName("VoltageClampSeries", { mode: 2 })).toEqual({});
    expect(byName("CurrentClampSeries", { mode: 1 })).toEqual({});
    expect(byName("PatchClampSeries", { mode: 1 })).toEqual({});
  });

  it("a trace record too short to hold a field gives none", () => {
    const t = parseTraceAmplifier(new Uint8Array(180), true);
    expect(t.cSlow_F).toBeNull();
    expect(t.sealResistance_ohm).toBe(0);
    expect(standardFields("VoltageClampSeries", found(), t).map((f) => f.name)).toEqual(["gain", "capacitance_fast", "resistance_comp_correction"]);
  });
});

describe("in the NWB file", () => {
  const original = new Uint8Array(readFileSync(FIXTURE));
  const open = async (path: string) => { await h5wasm.ready; return new h5wasm.File(path, "r"); };
  type Dataset = InstanceType<typeof h5wasm.Dataset>;
  type Group = InstanceType<typeof h5wasm.Group>;

  it("the fixture stores no amplifier state: no field is written, and the comments say so", async () => {
    const out = join(dir, "none.nwb");
    await datToNwb(original, out, { name: "simulated-lp.dat", utcOffset: "-05:00" });
    const f = await open(out);
    try {
      const g = f.get("acquisition/g1_s1_sw1_t1") as Group;
      expect(g.keys().sort()).toEqual(["data", "electrode", "starting_time"]);
      const amplifier = JSON.parse(g.attrs.comments.value as string).amplifier;
      expect(amplifier.state).toBe("none stored for this trace");
      expect(amplifier.traceRecord.bandwidth_Hz).toBe(2900);
    } finally {
      f.close();
    }
  });

  it("a state put into the fixture's first series record is written as scalars with units, and the round trip holds", async () => {
    const bytes = original.slice();
    const heka = await openHeka(bufferSource(bytes));
    const pul = heka.items.find((it) => it.extension === ".pul")!;
    // the tree's records are views of `bytes`: writing into one changes the file in memory
    const series = parseTree(bytes.subarray(pul.start, pul.start + pul.length)).root.children[0].children[0];
    series.bytes.set(madeState({ gain: 5e9, lj: 0.013, rsOn: 1, rsFraction: 0.6 }), Se.AmplifierState);
    const out = join(dir, "made.nwb");
    await datToNwb(bytes, out, { name: "made.dat", utcOffset: "-05:00" });
    expect(Buffer.compare((await nwbToOriginal(out)).bytes, bytes)).toBe(0);
    const f = await open(out);
    try {
      const g = f.get("acquisition/g1_s1_sw1_t1") as Group;
      const gain = g.get("gain") as Dataset;
      expect(gain.shape).toEqual([]);
      expect(gain.value).toBe(5e9);
      const correction = g.get("resistance_comp_correction") as Dataset;
      expect(correction.value).toBe(60);
      expect(correction.attrs.unit.value).toBe("percent");
      // the fixture's trace record holds C-slow 0: written as 0 farads, and no series resistance beside it
      expect((g.get("whole_cell_capacitance_comp") as Dataset).value).toBe(0);
      expect(g.keys()).not.toContain("whole_cell_series_resistance_comp");
      const amplifier = JSON.parse(g.attrs.comments.value as string).amplifier;
      expect(amplifier.vLiquidJunction_V).toBe(0.013);
      expect(amplifier.vpOffset_V).toBe(-0.004);
      expect(amplifier.seriesResistanceCompensation).toBe("on");
      expect(amplifier.nwbFields.gain).toBe("sCurrentGain, V/A");
      // the second series was left alone
      expect((f.get("acquisition/g1_s2_sw1_t1") as Group).keys()).not.toContain("gain");
      expect((f.get("general/devices/amplifier") as Group).attrs.description.value).toMatch(/liquid junction/);
    } finally {
      f.close();
    }
  });
});
