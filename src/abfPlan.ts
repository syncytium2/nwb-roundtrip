// An ABF file laid out for conversion: each channel of each sweep a series, its samples one channel-count apart in
// the file's single block of data.

import { modeName, readAbf, type AbfChannel, type AbfLayout } from "./abf.ts";
import type { Plan, SeriesPlan } from "./plan.ts";

const PREFIX: Record<string, number> = { "": 1, p: 1e-12, n: 1e-9, u: 1e-6, m: 1e-3, k: 1e3, M: 1e6 };

/** The channel's unit in NWB's words and the factor to it, when the unit is amperes or volts with a prefix; else the unit as stored. */
export function siOf(unit: string): { unit: string; si: number; kind: "A" | "V" | null } {
  const m = /^([pnumkM]?)([AV])$/.exec(unit);
  if (!m) return { unit: unit || "unknown", si: 1, kind: null };
  return { unit: m[2] === "A" ? "amperes" : "volts", si: PREFIX[m[1]], kind: m[2] as "A" | "V" };
}

/** Which NWB type a channel is. Only what the amplifier telegraphed decides between the clamp types; nothing else is taken as a sign. */
function typeOf(c: AbfChannel, kind: "A" | "V" | null): SeriesPlan["type"] {
  if (!kind) return "TimeSeries";
  if (c.telegraph?.enabled && c.telegraph.mode === 0 && kind === "A") return "VoltageClampSeries";
  if (c.telegraph?.enabled && c.telegraph.mode === 1 && kind === "V") return "CurrentClampSeries";
  return "PatchClampSeries";
}

const safe = (s: string) => s.replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "");

export function planAbf(bytes: Uint8Array): { plan: Plan; abf: AbfLayout } {
  const abf = readAbf(bytes);
  const nch = abf.channels.length;
  const digits = Math.max(4, String(abf.sweeps.length).length);
  const electrodes: Plan["electrodes"] = [];
  const series: SeriesPlan[] = [];
  const kinds = abf.channels.map((c) => {
    const si = siOf(c.unit);
    const type = typeOf(c, si.kind);
    const electrode = type === "TimeSeries" ? undefined : `electrode_adc${c.adc}`;
    if (electrode) electrodes.push({ name: electrode, description: `ADC ${c.adc} "${c.name}" (${c.unit})${c.telegraph?.enabled ? `, amplifier telegraphed (instrument ${c.telegraph.instrument})` : ""}` });
    return { si, type, electrode };
  });
  // a sweep whose start the file does not give is placed after the one before, and the series says so
  let cursor = 0;
  for (const sweep of abf.sweeps) {
    const known = sweep.start !== null;
    const startingTime = sweep.start ?? cursor;
    cursor = startingTime + sweep.samples * abf.dt;
    for (const c of abf.channels) {
      const { si, type, electrode } = kinds[c.index];
      const name = `sweep_${String(sweep.index).padStart(digits, "0")}_ch${c.index}${safe(c.name) ? "_" + safe(c.name) : ""}`;
      series.push({
        name, type, unit: si.unit,
        description: `${abf.sweeps.length > 1 ? `Sweep ${sweep.index} of ${abf.sweeps.length}` : "The whole recording"}, channel ${c.index} "${c.name}" (ADC ${c.adc}), ${modeName(abf.mode)}.${known ? "" : " The file does not say when this sweep began: its start time places it straight after the sweep before."}`,
        comments: {
          unitAsStored: c.unit, startTimeFromFile: known, sweepsFrom: abf.sweepSource,
          instrumentScaleFactor: c.instrumentScaleFactor, signalGain: c.signalGain, programmableGain: c.programmableGain,
          instrumentOffset: c.instrumentOffset, signalOffset: c.signalOffset,
          telegraph: c.telegraph ? {
            enabled: c.telegraph.enabled, instrument: c.telegraph.instrument, additGain: c.telegraph.additGain, filter_Hz: c.telegraph.filterHz,
            membraneCap_pF: c.telegraph.membraneCapPf, mode: c.telegraph.mode,
            ...(c.telegraph.accessResistanceMohm === undefined ? {} : { accessResistance_Mohm: c.telegraph.accessResistanceMohm }),
          } : "none in this header version",
          ...(c.lowpassHz === null ? {} : { signalLowpass_Hz: c.lowpassHz, signalHighpass_Hz: c.highpassHz }),
        },
        ...(type === "TimeSeries" ? {} : { stimulusDescription: abf.protocolPath || "not named in the file", sweepNumber: sweep.index - 1, electrode }),
        // the telegraphed filter, where the amplifier telegraphed and the series is one of the clamp types
        ...((type === "VoltageClampSeries" || type === "CurrentClampSeries") && c.telegraph?.enabled && Number.isFinite(c.telegraph.filterHz) && c.telegraph.filterHz > 0
          ? { settings: [{ name: "lowpass_filter_bandwidth", value: c.telegraph.filterHz, unit: "hertz" }] } : {}),
        dtype: abf.float ? "<f" : "<h",
        conversion: c.factor * si.si, offset: c.offset * si.si,
        startingTime, rate: 1 / abf.dt,
        segment: {
          path: `/acquisition/${name}/data`, offset: sweep.offset + c.index * abf.bytesPerSample, bytesPerSample: abf.bytesPerSample,
          count: sweep.samples, littleEndian: true,
          ...(nch > 1 ? { blockBytes: abf.bytesPerSample, blockSkip: nch * abf.bytesPerSample } : {}),
        },
      });
    }
  }
  const plan: Plan = {
    format: abf.version === 1 ? "abf1" : "abf2",
    summary: `Axon ABF ${abf.versionText} recording${abf.creator ? ` written by ${abf.creator}` : ""}, ${modeName(abf.mode)}, ${abf.sweeps.length} sweep(s) of ${nch} channel(s)${abf.protocolPath ? `, protocol ${abf.protocolPath}` : ""}.${abf.flags.length ? " " + abf.flags.join(" ") : ""}`,
    start: abf.start,
    deviceDescription: `Digitizer and amplifier(s) as the ABF ${abf.versionText} header describes them. The whole header (protocol, epochs, telegraphs, tags) is carried verbatim; the stimulus is not decoded yet.`,
    electrodes, series,
    residualNote: "the ABF header and its sections (protocol, channels, epochs, strings, synch array, tags and the rest), padding, and any samples the header does not account for",
  };
  return { plan, abf };
}
