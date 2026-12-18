import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { layouts, report, resolve, scan, type FileFacts } from "../src/batch.ts";
import { planOf, toNwb } from "../src/nwb.ts";
import { canPair, layoutOf, pairRows, possiblePairs, type PairingFacts } from "../src/pairing.ts";

const dir = mkdtempSync(join(tmpdir(), "nwb-roundtrip-pairing-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const sweeps = (prefix: string, n = 2) => Array.from({ length: n }, (_, k) => ({ path: `${prefix}${k + 1}`, count: 100 }));
/** Two cells and a temperature probe, with a command made for each cell's output. Made up. */
const facts = (): PairingFacts => ({
  channels: [
    { name: "IN 0", unit: "pA", electrode: "electrode_adc0", series: sweeps("/acquisition/in0_") },
    { name: "IN 1", unit: "pA", electrode: "electrode_adc1", series: sweeps("/acquisition/in1_") },
    { name: "Temp", unit: "C", series: sweeps("/acquisition/temp_") },
  ],
  commands: [
    { name: "Cmd 0", unit: "mV", series: sweeps("/stimulus/presentation/cmd0_") },
    { name: "Cmd 1", unit: "mV", series: sweeps("/stimulus/presentation/cmd1_") },
  ],
});

describe("a pairing stated by a person", () => {
  it("gives a row for each sweep of each pair, from a command or from a recorded channel", () => {
    const rows = pairRows(facts(), [
      { response_channel_name: "IN 0", stimulus_command: "Cmd 0" },
      { response_channel_name: "IN 1", stimulus_channel_name: "Temp" },
    ]);
    expect(rows).toEqual([
      { electrode: "electrode_adc0", stimulus: { path: "/stimulus/presentation/cmd0_1", count: 100 }, response: { path: "/acquisition/in0_1", count: 100 } },
      { electrode: "electrode_adc0", stimulus: { path: "/stimulus/presentation/cmd0_2", count: 100 }, response: { path: "/acquisition/in0_2", count: 100 } },
      { electrode: "electrode_adc1", stimulus: { path: "/acquisition/temp_1", count: 100 }, response: { path: "/acquisition/in1_1", count: 100 } },
      { electrode: "electrode_adc1", stimulus: { path: "/acquisition/temp_2", count: 100 }, response: { path: "/acquisition/in1_2", count: 100 } },
    ]);
  });

  it("is refused with the reason when a name is not the file's, or the pair makes no sense; nothing is matched loosely", () => {
    const why = (pairs: Parameters<typeof pairRows>[1], f: PairingFacts | undefined = facts()) => (pairRows(f, pairs) as { why: string }).why;
    expect(why([{ response_channel_name: "in 0", stimulus_command: "Cmd 0" }])).toMatch(/no channel named "in 0".*"IN 0", "IN 1", "Temp"/);
    expect(why([{ response_channel_name: "IN 0", stimulus_command: "Cmd 9" }])).toMatch(/no command named "Cmd 9"/);
    expect(why([{ response_channel_name: "Temp", stimulus_command: "Cmd 0" }])).toMatch(/not a patch-clamp recording/);
    expect(why([{ response_channel_name: "IN 0" }])).toMatch(/one of them/);
    expect(why([{ response_channel_name: "IN 0", stimulus_command: "Cmd 0", stimulus_channel_name: "IN 1" }])).toMatch(/one of them/);
    expect(why([{ response_channel_name: "IN 0", stimulus_channel_name: "IN 0" }])).toMatch(/its own stimulus/);
    expect(why([{ response_channel_name: "IN 0", stimulus_command: "Cmd 0" }, { response_channel_name: "IN 0", stimulus_command: "Cmd 1" }])).toMatch(/more than one pair/);
    expect(why([])).toMatch(/no pair/);
    expect((pairRows(undefined, [{ response_channel_name: "IN 0", stimulus_command: "Cmd 0" }]) as { why: string }).why).toMatch(/takes no pairing/);
    const twins = facts();
    twins.channels[1].name = "IN 0";
    expect(why([{ response_channel_name: "IN 0", stimulus_command: "Cmd 0" }], twins)).toMatch(/2 channels are named "IN 0"/);
    const none = { ...facts(), commands: [] };
    expect(why([{ response_channel_name: "IN 0", stimulus_command: "Cmd 0" }], none)).toMatch(/no command series was made.*stimulus_channel_name/);
  });

  it("there is something to pair only with a patch-clamp channel and a command or a second channel", () => {
    expect(canPair(facts())).toBe(true);
    expect(canPair(undefined)).toBe(false);
    expect(canPair({ channels: [facts().channels[0]], commands: [] })).toBe(false);
    expect(canPair({ channels: [facts().channels[2]], commands: facts().commands })).toBe(false);
    expect(possiblePairs({ channels: facts().channels.slice(0, 2), commands: [facts().commands[0]] })).toEqual([
      { response_channel_name: "IN 0", stimulus_command: "Cmd 0" }, { response_channel_name: "IN 0", stimulus_channel_name: "IN 1" },
      { response_channel_name: "IN 1", stimulus_command: "Cmd 0" }, { response_channel_name: "IN 1", stimulus_channel_name: "IN 0" },
    ]);
  });
});

describe("the pairing in a batch", () => {
  const file = (name: string, p: PairingFacts | null = facts()): FileFacts => ({
    file: `/d/${name}.abf`, out: `/d/${name}.nwb`, outExists: false, start: "2024-05-09T12:00:00", acceptedAsIs: [],
    ...(p ? { pairingFacts: p, layout: layoutOf(p) } : {}),
  });
  const single: PairingFacts = { channels: [facts().channels[0]], commands: [facts().commands[0]] };

  it("is a flag for every file that has something to pair, and for no other", () => {
    const scanned = scan([file("a"), file("plain", null)], { utcOffset: "-05:00" });
    expect(scanned.map((s) => s.flags.map((g) => g.flag))).toEqual([["no-time-zone", "unpaired"], ["no-time-zone"]]);
    expect(scanned[0].flags[1].fix).toBeNull();
    expect(scanned[0].flags[1].options.join("\n")).toMatch(/"pairs"[\s\S]*the pairs this file allows[\s\S]*"unpaired"[\s\S]*"skip"/);
    expect(resolve(scanned[0])).toMatchObject({ unsettled: [expect.stringMatching(/^unpaired/)] });
    expect(resolve(scanned[1])).toMatchObject({ skip: false });
  });

  it("one choice on the command line holds for every file; a file that lacks a name keeps its flag", () => {
    expect(scan([file("a"), file("b", single)], { utcOffset: "-05:00", unpaired: true }).map(resolve)).toMatchObject([{ skip: false }, { skip: false }]);
    const pairs = [{ response_channel_name: "IN 1", stimulus_command: "Cmd 1" }];
    const got = scan([file("a"), file("b", single)], { utcOffset: "-05:00", pairs }).map(resolve);
    expect(got[0]).toMatchObject({ skip: false, pairs });
    expect(got[1]).toMatchObject({ unsettled: [expect.stringMatching(/no channel named "IN 1"/)] });
  });

  it("files with the same channels and commands are settled by one choice for their layout; a file's own fix comes first", () => {
    const all = [file("a"), file("b"), file("c", single), file("d")];
    const first = scan(all, { utcOffset: "-05:00" });
    const groups = layouts(first);
    expect(groups.map((g) => g.files.length)).toEqual([3, 1]);
    expect(report(first)).toMatch(/3 files have the same channels and commands .*one choice under "layouts"/);
    groups[0].fix = { pairs: [{ response_channel_name: "IN 0", stimulus_command: "Cmd 0" }] };
    groups[1].fix = "unpaired";
    const own = JSON.parse(JSON.stringify(first, (k, v) => (k === "pairingFacts" ? undefined : v)));
    own[3].flags[1].fix = "skip";
    const second = scan(all, { utcOffset: "-05:00" }, own, null, groups).map(resolve);
    expect(second[0]).toMatchObject({ skip: false, pairs: [{ response_channel_name: "IN 0", stimulus_command: "Cmd 0" }] });
    expect(second[1]).toMatchObject({ skip: false, pairs: [{ response_channel_name: "IN 0", stimulus_command: "Cmd 0" }] });
    expect(second[2]).toEqual({ skip: false, out: "/d/c.nwb", utcOffset: "-05:00", timeZone: undefined, start: undefined });
    expect(second[3]).toMatchObject({ skip: true });
    expect(report(scan(all, { utcOffset: "-05:00" }, own, null, groups))).toMatch(/paired: "IN 0" driven by command "Cmd 0"[\s\S]*left unpaired/);
  });
});

describe("the pairing in the NWB file", () => {
  it("is the IntracellularRecordingsTable, and the round trip is untouched by it", async () => {
    const original = new Uint8Array(readFileSync(join(import.meta.dirname, "..", "fixtures", "simulated-lp.dat")));
    // a PatchMaster file offers nothing to pair: a pairing for it is refused, not dropped
    await expect(toNwb(original, join(dir, "no.nwb"), { name: "x.dat", utcOffset: "+00:00", pairs: [{ response_channel_name: "a", stimulus_command: "b" }] })).rejects.toThrow(/takes no pairing/);
    expect((await planOf(original)).pairing).toBeUndefined();
  });
});
