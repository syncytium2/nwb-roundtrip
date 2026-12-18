// Which stimulus drove which response, on the word of the person converting.
//
// An ABF file does not say which recorded channel is the cell an output drove, so the tool never pairs them itself.
// A person may: they name the response channel and its stimulus, with the names NeuroConv's Axon interface uses
// (response_channel_name, stimulus_command, stimulus_channel_name). The pairing is written to NWB's
// IntracellularRecordingsTable, one row for each sweep of each pair.
// docs/adr/2026-12-18-5069-a-stimulus-is-paired-with-a-response-only-on-the-word-of-the.md

/** One response and the stimulus that drove it, by the names the file gives its channels and outputs. */
export interface Pair {
  /** The recorded channel that is the cell's response. */
  response_channel_name: string;
  /** An output whose command was made from the protocol (a series under /stimulus/presentation). */
  stimulus_command?: string;
  /** A recorded channel that monitored the command (a series under /acquisition). */
  stimulus_channel_name?: string;
}

/** What a file offers for pairing. Only a format whose files do not say the pairing gives one. */
export interface PairingFacts {
  /** Every recorded channel, in the file's order. `series` are the paths of its series, one for each sweep. */
  channels: { name: string; unit: string; electrode?: string; series: { path: string; count: number }[] }[];
  /** Every output a command series was made for. */
  commands: { name: string; unit: string; series: { path: string; count: number }[] }[];
}

export interface PairRow {
  electrode: string;
  stimulus: { path: string; count: number };
  response: { path: string; count: number };
}

/** Whether there is anything a person could pair: a patch-clamp channel, and a command or a second channel. */
export const canPair = (p: PairingFacts | undefined): p is PairingFacts =>
  p !== undefined && p.channels.some((c) => c.electrode !== undefined) && (p.commands.length > 0 || p.channels.length > 1);

/** The file's channels and commands in one line: files with the same line can take the same pairing. */
export const layoutOf = (p: PairingFacts): string =>
  `channels ${p.channels.map((c) => `"${c.name}" (${c.unit})`).join(", ")}; commands ${p.commands.length ? p.commands.map((c) => `"${c.name}" (${c.unit})`).join(", ") : "none made"}`;

/** The pairs a person could state, for the options shown with the flag: each patch-clamp channel with each command and each other channel. */
export function possiblePairs(p: PairingFacts): Pair[] {
  const out: Pair[] = [];
  for (const c of p.channels.filter((c) => c.electrode !== undefined)) {
    for (const d of p.commands) out.push({ response_channel_name: c.name, stimulus_command: d.name });
    for (const m of p.channels) if (m !== c) out.push({ response_channel_name: c.name, stimulus_channel_name: m.name });
  }
  return out;
}

/** The rows of the recordings table for the pairs, or the reason the pairs cannot be written. Nothing is matched loosely. */
export function pairRows(p: PairingFacts | undefined, pairs: Pair[]): PairRow[] | { why: string } {
  if (p === undefined) return { why: "this kind of file takes no pairing from a person" };
  if (pairs.length === 0) return { why: "no pair was given" };
  const rows: PairRow[] = [];
  const one = <T extends { name: string }>(list: T[], name: string, what: string): T | { why: string } => {
    const found = list.filter((x) => x.name === name);
    if (found.length === 1) return found[0];
    const names = list.map((x) => `"${x.name}"`).join(", ") || "none";
    return { why: found.length ? `${found.length} ${what}s are named "${name}" in this file, so the name does not say which` : `no ${what} named "${name}" in this file; it has ${names}` };
  };
  const used = new Set<string>();
  for (const pair of pairs) {
    if (typeof pair.response_channel_name !== "string") return { why: "a pair wants response_channel_name" };
    if ((pair.stimulus_command === undefined) === (pair.stimulus_channel_name === undefined)) return { why: `the pair for "${pair.response_channel_name}" wants stimulus_command or stimulus_channel_name, one of them` };
    const response = one(p.channels, pair.response_channel_name, "channel");
    if ("why" in response) return response;
    if (response.electrode === undefined) return { why: `channel "${response.name}" (${response.unit}) is not a patch-clamp recording by its unit, so it cannot be the response` };
    if (used.has(response.name)) return { why: `channel "${response.name}" is the response of more than one pair` };
    used.add(response.name);
    const stimulus = pair.stimulus_command !== undefined ? one(p.commands, pair.stimulus_command, "command") : one(p.channels, pair.stimulus_channel_name!, "channel");
    if ("why" in stimulus) return pair.stimulus_command !== undefined && p.commands.length === 0 ? { why: `no command series was made for this file, so "${pair.stimulus_command}" cannot be a stimulus; a recorded channel can (stimulus_channel_name)` } : stimulus;
    if (stimulus === response) return { why: `channel "${response.name}" cannot be its own stimulus` };
    if (stimulus.series.length !== response.series.length) return { why: `"${stimulus.name}" has ${stimulus.series.length} sweep(s) and "${response.name}" has ${response.series.length}` };
    response.series.forEach((r, k) => rows.push({ electrode: response.electrode!, stimulus: stimulus.series[k], response: r }));
  }
  return rows;
}
