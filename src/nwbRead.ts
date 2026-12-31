// The patch-clamp series of any NWB file, whoever wrote it, as the file states them. Nothing is corrected here.

import { h5wasm } from "./platform.ts";

type H5File = InstanceType<typeof h5wasm.File>;
type H5Group = InstanceType<typeof h5wasm.Group>;
type H5Dataset = InstanceType<typeof h5wasm.Dataset>;
export type Samples = Int8Array | Uint8Array | Int16Array | Uint16Array | Int32Array | Uint32Array | Float32Array | Float64Array;

export interface NwbSeries {
  path: string;
  name: string;
  role: "response" | "stimulus";
  /** The NWB core type it is, or is made from: a lab's own type made from VoltageClampSeries is one. */
  type: string;
  /** As stated: "volts" or "amperes". */
  unit: "volts" | "amperes";
  conversion: number;
  offset: number;
  /** Samples per second. */
  rate: number;
  /** Seconds from the file's reference time; null when the file gives none. */
  start: number | null;
  sweep: number | null;
  /** The electrode's path, or null when the file links none. */
  electrode: string | null;
  /** stimulus_description, empty when it says nothing ("N/A"). */
  protocol: string;
  data: Samples;
}

/**
 * A plain TimeSeries that may be a recording from a cell: it has a sampling rate, and a unit that is not said or is one of
 * voltage or current. Nothing in the file says which clamp, so a person has to (src/unlabeled.ts).
 */
export interface UnlabeledSeries {
  path: string;
  name: string;
  description: string;
  /** As stated: "unknown", "", "mV". */
  unit: string;
  conversion: number;
  offset: number;
  rate: number;
  start: number | null;
  data: Samples;
}

export interface NwbIcephys {
  /** timestamps_reference_time, or session_start_time: ISO 8601 as the file has it. */
  reference: string;
  identifier: string;
  /** True when this tool wrote the file, so that it holds its original. */
  holdsOriginal: boolean;
  series: NwbSeries[];
  unlabeled: UnlabeledSeries[];
  /** What is not exported, and why, a line each. */
  leftOut: string[];
}

/** The first value of a scalar, or of an array of one, which some writers use instead. */
function one(v: unknown): unknown {
  return v !== null && typeof v === "object" && "length" in v ? (v as ArrayLike<unknown>)[0] : v;
}
const number = (v: unknown): number | null => {
  const x = one(v);
  return typeof x === "number" ? x : typeof x === "bigint" ? Number(x) : null;
};
const string = (v: unknown): string => { const x = one(v); return typeof x === "string" ? x : ""; };

/** Where a link leads, or the path itself when it is not a soft link. */
function target(f: H5File, path: string): string | null {
  const parent = path.slice(0, path.lastIndexOf("/")), leaf = path.slice(path.lastIndexOf("/") + 1);
  if (!(f.get(parent) as H5Group).keys().includes(leaf)) return null;
  try { return f.get_link(path) || path; } catch { return path; }
}

// PatchClampSeries itself is a recording that does not say which clamp
const RESPONSES = ["VoltageClampSeries", "CurrentClampSeries", "IZeroClampSeries", "PatchClampSeries"];
const STIMULI = ["VoltageClampStimulusSeries", "CurrentClampStimulusSeries", "PatchClampSeries"];

/** A stated unit that is one of voltage or current, as this tool writes it; "" when none is said; null when it is of something else. */
export function electricalUnit(stated: string): string | null {
  if (/^(unknown|unspecified|not specified|n\/?a|none|a\.?u\.?|)$/i.test(stated.trim())) return "";
  const m = /^(milli|micro|nano|pico|m|u|\u00b5|\u03bc|n|p)?(volts?|amperes?|amps?|V|A)$/.exec(stated.trim().replace(/^[a-z]*(volt|amp|ampere)s?$/i, (w) => w.toLowerCase()));
  if (!m) return null;
  const prefix = { milli: "m", micro: "u", nano: "n", pico: "p", "\u00b5": "u", "\u03bc": "u" }[m[1] ?? ""] ?? m[1] ?? "";
  const unit = prefix + (/^v/i.test(m[2]) ? "V" : "A");
  return ["V", "mV", "uV", "A", "mA", "uA", "nA", "pA"].includes(unit) ? unit : null;
}

/** What each type is made from, as the schemas stored in the file (/specifications) define it. */
function madeFrom(f: H5File): Map<string, string> {
  const from = new Map<string, string>();
  const read = (x: unknown): void => {
    if (Array.isArray(x)) return x.forEach(read);
    if (x === null || typeof x !== "object") return;
    const o = x as Record<string, unknown>, def = o.neurodata_type_def ?? o.data_type_def, inc = o.neurodata_type_inc ?? o.data_type_inc;
    if (typeof def === "string" && typeof inc === "string") from.set(def, inc);
    read(o.groups); read(o.datasets);
  };
  const walk = (g: H5Group) => {
    for (const k of g.keys()) {
      const x = g.get(k);
      if (x instanceof h5wasm.Group) walk(x as H5Group);
      else if (x instanceof h5wasm.Dataset) try { read(JSON.parse(string(x.value))); } catch { /* not a schema in JSON: nothing is learned from it */ }
    }
  };
  const specs = f.get("specifications");
  if (specs instanceof h5wasm.Group) walk(specs as H5Group);
  return from;
}

export async function readIcephys(path: string): Promise<NwbIcephys> {
  await h5wasm.ready;
  const f = new h5wasm.File(path, "r");
  try {
    const text = (p: string) => string((f.get(p) as H5Dataset | null)?.value);
    if (!f.get("session_start_time")) throw new Error("not an NWB 2 file: it has no session_start_time");
    const series: NwbSeries[] = [], unlabeled: UnlabeledSeries[] = [], leftOut: string[] = [];
    const others = new Map<string, number>(), from = madeFrom(f);
    const coreOf = (type: string, types: readonly string[]) => {
      for (let t: string | undefined = type, n = 0; t !== undefined && n < 20; t = from.get(t), n++) if (types.includes(t)) return t;
      return null;
    };
    for (const [where, role, types] of [["acquisition", "response", RESPONSES], ["stimulus/presentation", "stimulus", STIMULI]] as const) {
      const g = f.get(where) as H5Group | null;
      if (!g) continue;
      for (const name of g.keys()) {
        const p = `${where}/${name}`;
        const s = f.get(p) as H5Group | null;
        const stated = string(s?.attrs?.neurodata_type?.value) || "object with no type", type = coreOf(stated, types) ?? stated;
        const plain = role === "response" && stated === "TimeSeries" && electricalUnit(string((f.get(`${p}/data`) as H5Dataset | null)?.attrs?.unit?.value)) !== null;
        if (!types.includes(type) && !plain) { others.set(`/${where}: ${type}`, (others.get(`/${where}: ${type}`) ?? 0) + 1); continue; }
        const no = (why: string) => leftOut.push(`/${p}: ${why}`);
        const d = f.get(`${p}/data`) as H5Dataset | null, t = f.get(`${p}/starting_time`) as H5Dataset | null;
        if (!d) { no("it has no data"); continue; }
        if (!t) { no("it gives a time for each sample and no sampling rate; an ABF has one rate"); continue; }
        if (d.shape?.length !== 1) { no(`its data have ${d.shape?.length} dimensions, not one`); continue; }
        const rate = number(t.attrs.rate?.value), unit = string(d.attrs.unit?.value);
        if (rate === null || !(rate > 0)) { no("it states no sampling rate"); continue; }
        if (!plain && unit !== "volts" && unit !== "amperes") { no(`its unit is "${unit}", not volts or amperes`); continue; }
        const data = d.value;
        if (!ArrayBuffer.isView(data) || data instanceof BigInt64Array || data instanceof BigUint64Array || data instanceof DataView) { no(`its samples (${String(d.dtype)}) are not numbers this reader takes`); continue; }
        if ((data as Samples).length === 0) { no("it has no samples"); continue; }
        if (plain) {
          const at = number(t.value);
          unlabeled.push({
            path: `/${p}`, name, description: string(s!.attrs.description?.value), unit, rate, data: data as Samples,
            conversion: number(d.attrs.conversion?.value) ?? 1, offset: number(d.attrs.offset?.value) ?? 0, start: at !== null && Number.isFinite(at) ? at : null,
          });
          continue;
        }
        const start = number(t.value), protocol = string(s!.attrs.stimulus_description?.value).trim();
        series.push({
          path: `/${p}`, name, role, type, unit: unit as NwbSeries["unit"], rate, data: data as Samples,
          conversion: number(d.attrs.conversion?.value) ?? 1, offset: number(d.attrs.offset?.value) ?? 0,
          start: start !== null && Number.isFinite(start) ? start : null,
          sweep: number(s!.attrs.sweep_number?.value), electrode: target(f, `${p}/electrode`),
          protocol: /^(n\/?a|none|placeholder|)$/i.test(protocol) ? "" : protocol,
        });
      }
    }
    for (const [what, n] of others) leftOut.push(`${what}, ${n} of them: not a patch-clamp recording or stimulus`);
    return { reference: text("timestamps_reference_time") || text("session_start_time"), identifier: text("identifier"), holdsOriginal: !!f.get("general/original_file"), series, unlabeled, leftOut };
  } finally {
    f.close();
  }
}
