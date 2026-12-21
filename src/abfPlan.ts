// An ABF file laid out for conversion: each channel of each sweep a series, its samples one channel-count apart in
// the file's single block of data.

import { modeName, readAbf, type AbfChannel, type AbfLayout } from "./abf.ts";
import { commandOf, epochTable } from "./abfStimulus.ts";
import type { PairingFacts } from "./pairing.ts";
import type { AnnotationPlan, Plan, SeriesPlan, StimulusPlan } from "./plan.ts";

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
    const part = abf.sweeps.length === 1 && abf.statedSweep !== null && sweep.samples < abf.statedSweep;
    const startingTime = sweep.start ?? cursor;
    cursor = startingTime + sweep.samples * abf.dt;
    for (const c of abf.channels) {
      const { si, type, electrode } = kinds[c.index];
      const name = `sweep_${String(sweep.index).padStart(digits, "0")}_ch${c.index}${safe(c.name) ? "_" + safe(c.name) : ""}`;
      series.push({
        name, type, unit: si.unit,
        description: `${abf.sweeps.length > 1 ? `Sweep ${sweep.index} of ${abf.sweeps.length}` : part ? "Part of the first sweep, which is all the file holds" : "The whole recording"}, channel ${c.index} "${c.name}" (ADC ${c.adc}), ${modeName(abf.mode)}.${known ? "" : " The file does not say when this sweep began: its start time places it straight after the sweep before."}`,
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
  // a unit is carried as the file states it; a current no patch-clamp amplifier passes is remarked on, not changed
  const samples = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const remarks = [...abf.flags];
  for (const c of abf.channels) {
    if (kinds[c.index].si.kind !== "A") continue;
    let most = 0;
    for (const sweep of abf.sweeps) for (let i = 0; i < sweep.samples; i++) {
      const o = sweep.offset + (i * nch + c.index) * abf.bytesPerSample;
      const x = Math.abs((abf.float ? samples.getFloat32(o, true) : samples.getInt16(o, true)) * c.factor + c.offset);
      if (x > most) most = x;
    }
    most *= kinds[c.index].si.si;
    if (most > 1e-6) remarks.push(`Channel "${c.name}" is in "${c.unit}" in the file and reaches ${+most.toPrecision(2)} A, more than a patch-clamp recording holds: the unit set in Clampex may be wrong. It is written as the file states it.`);
  }
  // the command of each output whose epoch table decides it; the table itself and the reason, for every output
  const stimulus: StimulusPlan[] = [];
  const outputs: Record<string, unknown>[] = [];
  const starts: number[] = [];
  let at = 0;
  for (const sweep of abf.sweeps) {
    starts.push(sweep.start ?? at);
    at = starts[starts.length - 1] + sweep.samples * abf.dt;
  }
  for (const d of abf.dacs ?? []) {
    const command = commandOf(abf, d);
    const si = siOf(d.unit);
    const table = {
      output: `DAC ${d.dac}`, name: d.name, unit: d.unit, holdingLevel: d.holding, waveformOn: d.enabled,
      waveformSource: d.source === 0 ? "none" : d.source === 1 ? "epoch table" : d.source === 2 ? "stimulus file" : `source ${d.source}`,
      betweenSweeps: d.holdsLastLevel ? "stays at the last epoch's level" : "returns to the holding level", epochs: epochTable(d),
    };
    if ("why" in command) {
      outputs.push({ ...table, commandSeries: `none: ${command.why}` });
      continue;
    }
    outputs.push({ ...table, commandSeries: `/stimulus/presentation/sweep_NNNN_dac${d.dac}...: made from this table${command.cut ? "; the epochs of some sweep run past its end and are cut there" : ""}` });
    abf.sweeps.forEach((sweep, k) => {
      const name = `sweep_${String(sweep.index).padStart(digits, "0")}_dac${d.dac}${safe(d.name) ? "_" + safe(d.name) : ""}`;
      stimulus.push({
        name, unit: si.unit,
        description: `The command on DAC ${d.dac} "${d.name}" during sweep ${sweep.index} of ${abf.sweeps.length}, made from the protocol's epoch table: the ABF file does not record the command, and these samples are not in it. The file does not say which input recorded the cell this output drove.`,
        comments: { madeFrom: "epoch table", unitAsStored: d.unit, ...table, startTimeFromFile: sweep.start !== null, rules: "Axon's, as pyABF's waveform.py applies them: the first 1/64 of the sweep precedes the first epoch" },
        conversion: si.si, startingTime: starts[k], rate: 1 / abf.dt,
        data: () => command.sweep(k),
      });
    });
  }
  const live = outputs.filter((o) => o.waveformOn || (o.epochs as unknown[]).length > 0);
  const stimulusNotes = abf.dacs === null
    ? `ABF ${abf.versionText} keeps its protocol where this reader does not read it (the short header, before version 1.6): no command was made. The header is in /general/original_file/residual, verbatim.`
    : [
      `What the ABF header says of its analog outputs, as stored (levels in each output's unit, durations in samples of one channel). An ABF file does not record the command it sent: a command series in /stimulus/presentation was made from the epoch table, and only where the table alone decides every sample (episodic stimulation, sweeps of one length, step epochs only, no user list, no alternating outputs).${abf.userList ? " A user list is on in this protocol." : ""}${abf.alternating ? " The protocol alternates its outputs between sweeps." : ""} The whole header is in /general/original_file/residual, verbatim.`,
      JSON.stringify(live.length ? live : "no output has a waveform on or an epoch that is on"),
    ].join("\n");
  const annotations: AnnotationPlan[] = abf.tags.length ? [{
    name: "tags",
    description: `The ${abf.tags.length} tag(s) made during the recording, as Clampex stored them: each a time from the file's start and a comment.`,
    times: abf.tags.map((t) => t.time), texts: abf.tags.map((t) => t.comment),
  }] : [];
  // what a person may pair: every channel with its series, every output a command was made for
  const sweepName = (k: number) => `sweep_${String(abf.sweeps[k].index).padStart(digits, "0")}`;
  const pairing: PairingFacts = {
    channels: abf.channels.map((c) => ({
      name: c.name, unit: c.unit, electrode: kinds[c.index].electrode,
      series: abf.sweeps.map((sweep, k) => ({ path: `/acquisition/${sweepName(k)}_ch${c.index}${safe(c.name) ? "_" + safe(c.name) : ""}`, count: sweep.samples })),
    })),
    commands: (abf.dacs ?? []).filter((d) => stimulus.some((s) => s.name.startsWith(`${sweepName(0)}_dac${d.dac}`))).map((d) => ({
      name: d.name, unit: d.unit,
      series: abf.sweeps.map((sweep, k) => ({ path: `/stimulus/presentation/${sweepName(k)}_dac${d.dac}${safe(d.name) ? "_" + safe(d.name) : ""}`, count: sweep.samples })),
    })),
  };
  const plan: Plan = {
    format: abf.version === 1 ? "abf1" : "abf2",
    summary: `Axon ABF ${abf.versionText} recording${abf.creator ? ` written by ${abf.creator}` : ""}, ${modeName(abf.mode)}, ${abf.sweeps.length} sweep(s) of ${nch} channel(s)${abf.protocolPath ? `, protocol ${abf.protocolPath}` : ""}.${remarks.length ? " " + remarks.join(" ") : ""}`,
    start: abf.start,
    deviceDescription: `Digitizer and amplifier(s) as the ABF ${abf.versionText} header describes them. The whole header (protocol, epochs, telegraphs, tags) is carried verbatim. What it says of the stimulus is in /general/stimulus.`,
    remarks, electrodes, series, stimulus, stimulusNotes, annotations, pairing,
    residualNote: "the ABF header and its sections (protocol, channels, epochs, strings, synch array, tags and the rest), padding, and any samples the header does not account for",
  };
  return { plan, abf };
}
