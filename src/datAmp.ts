// The amplifier state of a PatchMaster bundle, written where an NWB reader looks for it.
//
// Two places, for each series under /acquisition:
//   1. The NWB fields that mean the same thing as a value the file stores (standardFields below says which and why).
//   2. The "amplifier" entry of the series' comments (JSON): every decoded value under HEKA's own name with its unit,
//      the liquid junction potential, the pipette offset and the holding among them. NWB has no field for those.
// Nothing here touches the samples, the residual or the byte map: these are additions for a reader, and the amplifier
// state's bytes stay in the file's residual (/general/original_file/residual) with the rest of PatchMaster's trees.
//
// Rules kept (AGENTS.md, "Nothing is guessed"):
//   - A field is written only from a state the file marks valid (hekaAmp.ts, stateIsValid) for this trace's amplifier
//     and in the clamp mode the NWB type says. No state, no field.
//   - A dial value is not written as a compensation in use. Series-resistance compensation that is switched off
//     (sRsOn 0) is written as 0 percent, with the dial's value left in the comments. The whole-cell capacitance is the
//     trace record's C-slow, which is 0 when that compensation is off even though the state keeps the dial's value;
//     the series resistance that goes with it is written only when that C-slow is not 0.
//   - A value whose meaning in NWB's terms is not settled by HEKA's notes is left in the comments under HEKA's name.

import type h5wasm from "h5wasm/node";
import type { DatTrace } from "./dat.ts";
import type { HekaFile } from "./heka.ts";
import { parseAmpTree, parseTraceAmplifier, stateFor, type AmplifierState, type AmpTree, type FoundState, type TraceAmplifier } from "./hekaAmp.ts";

type Group = InstanceType<typeof h5wasm.Group>;

export interface NwbField {
  /** The dataset's name in the series group. */
  name: string;
  value: number;
  /** The fixed `unit` attribute NWB gives the dataset; none for gain and bias_current, whose unit is in their definition. */
  unit?: string;
  /** Which stored value it is, for the comments. */
  from: string;
}

/**
 * The standard NWB fields for one series, from its amplifier state and its trace record.
 *
 * VoltageClampSeries, state in VCMode:
 *   gain                               sCurrentGain, V/A.
 *   capacitance_slow                   TrCSlow, farads: PatchMaster's C-slow (Tony DeFazio, 2026-12-18).
 *                                      docs/adr/2026-12-18-8ae1-patchmaster-s-c-slow-is-written-as-nwb-s-capacitance-slow.md
 *   whole_cell_capacitance_comp        TrCSlow, farads, the same value: C-slow is what an EPC amplifier compensates
 *                                      the whole-cell capacitance with.
 *   whole_cell_series_resistance_comp  1 / TrGSeries, ohms (the R-series of that compensation), only when TrCSlow is not 0.
 *   resistance_comp_correction         100 x sRsFraction, percent, when sRsOn is set and the fraction is from 0 to 1;
 *                                      0 when sRsOn is 0.
 *   capacitance_fast                   sCFastAmp1 + sCFastAmp2, farads: the amplifier's "C-Fast Total", which HEKA's
 *                                      EPC 10 USB manual (March 2023, section 5.3) defines as the sum of the unfiltered
 *                                      amplitude (1) and the filtered one (2). Written only when both are stored and
 *                                      neither is negative. The two amplitudes and the time constant are extension
 *                                      fields. docs/adr/2026-12-17-2b7b-nwb-s-capacitance-fast-is-the-sum-of-patchmaster-s-two-c-fas.md
 * CurrentClampSeries, state in CCMode:
 *   bias_current                       sCCIHold, amperes.
 *   capacitance_compensation           sCFastAmp1 + sCFastAmp2, farads, when sCCCFastOn is not 0: in current clamp the
 *                                      amplifier's C-fast "becomes a 'negative capacitance' adjustment" (HEKA EPC 10 USB
 *                                      manual, March 2023, on current clamp). When sCCCFastOn is 0 the field is left out:
 *                                      HEKA's notes give that byte a name and no meaning, so it is not read as "0 farads".
 *                                      docs/adr/2026-12-18-fe3f-the-questions-open-on-2026-12-18-are-settled-as-recommended.md
 *
 *   bridge_balance                     sRsValue, ohms, when sRsOn is set; 0 when sRsOn is 0. AN ASSUMPTION, and written
 *                                      into the file as one (BRIDGE_ASSUMPTION below). It has two parts. (1) In current
 *                                      clamp the amplifier's Rs compensation is the bridge: "Rs Comp becomes a 'bridge'
 *                                      adjustment" (HEKA EPC 10 USB manual, March 2023, on current clamp). (2) sRsValue
 *                                      is the resistance compensated, in ohms. HEKA's format notes name the field and do
 *                                      not define it; its PatchMaster manual (June 2023) defines the trace's value of
 *                                      the same name, "Compensated Series resistance value". In the voltage-clamp
 *                                      recordings looked at with the compensation on it
 *                                      is sRsFraction / sGSeries to within 0.4 percent, so it is not multiplied by the
 *                                      fraction again. Consistent on one rig (the ADR's amendments): in March 2020 the
 *                                      current-clamp series looked at store 95 percent of the series resistance, the setting
 *                                      Tony DeFazio says he used.
 *                                      docs/adr/2026-12-18-49a8-in-current-clamp-patchmaster-s-srsvalue-is-written-as-nwb-s.md
 *
 * Not written, because the file holds no value known to mean that:
 *   resistance_comp_bandwidth  the state holds a time constant (sRsTau) and a speed code (sRsSlow), not a bandwidth.
 *   resistance_comp_prediction no such value in the state.
 *   gain in current clamp (V/V): the state has no field of that name; what an EPC amplifier uses for it (sCCGain,
 *                              sVmonFactor ...) is in the comments, as stored.
 */
export const BRIDGE_ASSUMPTION =
  "ASSUMED: that in current clamp the amplifier's Rs compensation is the bridge (HEKA's EPC 10 USB manual: \"Rs Comp becomes a 'bridge' adjustment\"), and that sRsValue is the resistance compensated, in ohms (HEKA's format notes name the field and do not define it; its PatchMaster manual of June 2023 defines the trace's value of the same name as \"Compensated Series resistance value\"; in voltage-clamp recordings with the compensation on it is sRsFraction / sGSeries to within 0.4 percent). Consistent on one rig: in Tony DeFazio's EPC 10 recordings of March 2020 (PatchMaster v2x90.1) where it is not 0 the value written is 95 percent of the stored series resistance in the series looked at (how many was not recorded), and the experimenter remembers 95 percent as the bridge setting (2026-12-18; there is no written note). In one public file from another amplifier, HEKA's FMN_DemoData.dat (PatchMaster Next 1.5.0), it is sRsFraction / sGSeries too, and nobody has said what was set.";

export function standardFields(type: string, found: FoundState | null, trace: TraceAmplifier): NwbField[] {
  if (!found) return [];
  const s = found.state;
  const out: NwbField[] = [];
  const ok = (x: number | null): x is number => x !== null && Number.isFinite(x);
  if (type === "VoltageClampSeries" && s.mode === "VCMode") {
    if (ok(s.currentGain_V_per_A) && s.currentGain_V_per_A > 0) out.push({ name: "gain", value: s.currentGain_V_per_A, from: "sCurrentGain, V/A" });
    if (ok(trace.cSlow_F) && trace.cSlow_F >= 0) {
      out.push({ name: "capacitance_slow", value: trace.cSlow_F, unit: "farads", from: trace.cSlow_F === 0 ? "TrCSlow, which is 0: no C-slow compensation" : "TrCSlow: PatchMaster's C-slow" });
      out.push({ name: "whole_cell_capacitance_comp", value: trace.cSlow_F, unit: "farads", from: trace.cSlow_F === 0 ? "TrCSlow, which is 0: no whole-cell compensation" : "TrCSlow" });
      if (trace.cSlow_F > 0 && ok(trace.gSeries_S) && trace.gSeries_S > 0) {
        out.push({ name: "whole_cell_series_resistance_comp", value: 1 / trace.gSeries_S, unit: "ohms", from: "1 / TrGSeries" });
      }
    }
    if (ok(s.cFastAmp1_F) && ok(s.cFastAmp2_F) && s.cFastAmp1_F >= 0 && s.cFastAmp2_F >= 0) {
      out.push({ name: "capacitance_fast", value: s.cFastAmp1_F + s.cFastAmp2_F, unit: "farads", from: "sCFastAmp1 + sCFastAmp2: C-Fast Total, the sum of the unfiltered and the filtered amplitude (HEKA EPC 10 USB manual, section 5.3)" });
    }
    if (!s.rsOn) out.push({ name: "resistance_comp_correction", value: 0, unit: "percent", from: "sRsOn is 0: series-resistance compensation off" });
    else if (ok(s.rsFraction) && s.rsFraction >= 0 && s.rsFraction <= 1) {
      out.push({ name: "resistance_comp_correction", value: 100 * s.rsFraction, unit: "percent", from: "100 x sRsFraction, sRsOn set" });
    }
  }
  if (type === "CurrentClampSeries" && s.mode === "CCMode") {
    if (ok(s.ccIHold_A)) out.push({ name: "bias_current", value: s.ccIHold_A, from: "sCCIHold, amperes" });
    if (s.codes.sCCCFastOn !== 0 && ok(s.cFastAmp1_F) && ok(s.cFastAmp2_F) && s.cFastAmp1_F >= 0 && s.cFastAmp2_F >= 0) {
      out.push({ name: "capacitance_compensation", value: s.cFastAmp1_F + s.cFastAmp2_F, unit: "farads", from: "sCFastAmp1 + sCFastAmp2, sCCCFastOn set: C-Fast Total, which in current clamp is the amplifier's negative-capacitance adjustment (HEKA EPC 10 USB manual)" });
    }
    if (!s.rsOn) out.push({ name: "bridge_balance", value: 0, unit: "ohms", from: `sRsOn is 0: the bridge is off. ${BRIDGE_ASSUMPTION}` });
    else if (ok(s.rsValue_ohm) && s.rsValue_ohm >= 0) {
      out.push({ name: "bridge_balance", value: s.rsValue_ohm, unit: "ohms", from: `sRsValue, sRsOn set. ${BRIDGE_ASSUMPTION}` });
    }
  }
  return out;
}

/**
 * The fields of the ndx-roundtrip extension for one series: settings the state holds that NWB core has no field for.
 * Written under the same rule as the standard fields: a valid state for this trace's amplifier, in the clamp mode the
 * NWB type says. Values are as stored (a liquid junction potential stored as 0 is written as 0).
 */
export function extensionFields(type: string, found: FoundState | null): { name: string; value: number; unit: string }[] {
  if (!found) return [];
  const s = found.state;
  const out: { name: string; value: number; unit: string }[] = [];
  const put = (name: string, value: number | null, unit: string) => { if (value !== null && Number.isFinite(value)) out.push({ name, value, unit }); };
  if (type === "VoltageClampSeries" && s.mode === "VCMode") {
    put("capacitance_fast_amplitude_1", s.cFastAmp1_F, "farads");
    put("capacitance_fast_amplitude_2", s.cFastAmp2_F, "farads");
    put("capacitance_fast_tau", s.cFastTau_s, "seconds");
    put("liquid_junction_potential", s.vLiquidJunction_V, "volts");
    put("pipette_offset", s.vpOffset_V, "volts");
    put("holding_potential", s.vHold_V, "volts");
    put("lowpass_filter_bandwidth", s.f2Bandwidth_Hz, "hertz");
  }
  if (type === "CurrentClampSeries" && s.mode === "CCMode") {
    put("liquid_junction_potential", s.vLiquidJunction_V, "volts");
    put("pipette_offset", s.vpOffset_V, "volts");
  }
  return out;
}

// JSON has no NaN or Infinity: say them in words instead of losing them to null. A null (a field the record is too short
// to hold, a code HEKA's notes do not name) is left out.
const plain = (o: object): Record<string, unknown> =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null).map(([k, v]) => [k, typeof v === "number" && !Number.isFinite(v) ? String(v) : v]));

/** The "amplifier" entry of a series' comments. */
export function readable(found: FoundState | null, trace: TraceAmplifier, fields: NwbField[], amplifierName: string | null): Record<string, unknown> {
  const traceRecord = plain(trace);
  if (!found) return { state: "none stored for this trace", traceRecord };
  const { noUnit, codes, rsOn, stimFilterOn, ...rest } = found.state as AmplifierState;
  return {
    state: found.source,
    ...(amplifierName ? { amplifierName } : {}),
    ...plain(rest),
    seriesResistanceCompensation: rsOn ? "on" : "off (sRsOn is 0); rsFraction and rsValue_ohm are the dial's",
    stimulusFilter: stimFilterOn ? "on" : "off (sStimFilterOn is 0)",
    asStoredNoUnitGiven: plain(noUnit),
    codesNotInterpreted: codes,
    traceRecord,
    nwbFields: Object.fromEntries(fields.map((f) => [f.name, f.from])),
  };
}

export interface Amplifiers {
  /** For the Device: what the amplifier is, and where its state went. */
  deviceDescription: string;
  /** The "amplifier" entry of the trace's comments. */
  comments(type: string, t: DatTrace): Record<string, unknown>;
  /** The ndx-roundtrip extension's fields for the trace. */
  settings(type: string, t: DatTrace): { name: string; value: number; unit: string }[];
  /** Write the trace's standard fields into its series group. */
  write(g: Group, type: string, t: DatTrace): void;
}

/**
 * Everything the recording says of its amplifiers. `bytes` is the whole .dat; `ampFile` is the amplifier tree of a
 * recording whose trees are separate files (an unbundled .dat has none inside it).
 */
export function readAmplifiers(bytes: Uint8Array, heka: HekaFile, ampFile: Uint8Array | null = null): Amplifiers {
  const item = heka.items.find((it) => it.extension.toLowerCase() === ".amp");
  const ampTree: AmpTree | null = item ? parseAmpTree(bytes.subarray(item.start, item.start + item.length)) : ampFile ? parseAmpTree(ampFile) : null;
  const name = ampTree?.amplifierName || null;
  const of = (type: string, t: DatTrace) => {
    const found = stateFor(t.series.record, heka.littleEndian, t.trace.amplIndex, ampTree);
    const trace = parseTraceAmplifier(t.trace.record, heka.littleEndian);
    return { found, trace, fields: standardFields(type, found, trace) };
  };
  return {
    deviceDescription: [
      `Patch-clamp amplifier(s) as driven by PatchMaster ${heka.version}.${name ? ` PatchMaster names the amplifier "${name}".` : ""}`,
      `Where PatchMaster stored an amplifier state for a series, the liquid junction potential and pipette offset are fields of the series (ndx-roundtrip extension), and in voltage clamp also the holding potential, the C-fast amplitudes and time constant, and the filter bandwidth, and the whole state is decoded in the "amplifier" entry of that series' comments (JSON; a series without one says so there): HEKA's field names, SI units in the names, among them the liquid junction potential (vLiquidJunction_V), the pipette offset (vpOffset_V), the holding (vHold_V, ccIHold_A), the filters and the compensations with whether each is on.`,
      `In NWB's own fields: gain (sCurrentGain, V/A, voltage clamp), capacitance_slow and whole_cell_capacitance_comp (both the trace's C-slow, the same value; 0 means none applied), whole_cell_series_resistance_comp (1/G-series, only when C-slow is not 0), resistance_comp_correction (100 x sRsFraction; 0 when the compensation is off), capacitance_fast (sCFastAmp1 + sCFastAmp2, the amplifier's C-Fast Total: the sum of the unfiltered and the filtered C-fast amplitude, as HEKA's EPC 10 USB manual defines it; the two amplitudes and the time constant are also written apart, as capacitance_fast_amplitude_1, _2 and capacitance_fast_tau), bias_current (sCCIHold, current clamp), capacitance_compensation (current clamp: sCFastAmp1 + sCFastAmp2 when sCCCFastOn is set; left out when it is not), bridge_balance (current clamp: sRsValue when sRsOn is set, 0 when it is not).`,
      `bridge_balance rests on a reading HEKA does not state. ${BRIDGE_ASSUMPTION} The stored sRsValue, sRsFraction and sGSeries are in each series' comments.`,
      `Not written, because the file holds no value known to mean that: resistance_comp_bandwidth, resistance_comp_prediction, gain in current clamp.`,
      `Layouts: HEKA's AmplTreeFile_v9.txt and PulsedFile_v9.txt (PatchMaster v2.74). The state's bytes are also in /general/original_file/residual, verbatim, with the rest of PatchMaster's trees.`,
    ].join(" "),
    comments(type, t) {
      const { found, trace, fields } = of(type, t);
      return readable(found, trace, fields, name);
    },
    settings(type, t) {
      return extensionFields(type, of(type, t).found);
    },
    write(g, type, t) {
      for (const f of of(type, t).fields) {
        const d = g.create_dataset({ name: f.name, data: new Float64Array([f.value]), shape: [], dtype: "<d" });
        if (f.unit) d.create_attribute("unit", f.unit);
      }
    },
  };
}
