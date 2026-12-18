import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import h5wasm from "h5wasm/node";
import { companionsBeside } from "../src/companions.ts";
import { isUnbundledDat } from "../src/dat.ts";
import { nwbToOriginal, planOf, sha256, toNwb } from "../src/nwb.ts";
import type { Companion } from "../src/plan.ts";

// A recording PatchMaster did not finish, made up from the simulated bundle (fixtures/simulated-lp.dat, nothing in it
// recorded): the header with its list of items emptied and the samples stay as the .dat, each tree becomes a file of
// its own, and bytes no tree describes are added at the end, as a crash leaves them.
const root = join(import.meta.dirname, "..");
const bundle = new Uint8Array(readFileSync(join(root, "fixtures", "simulated-lp.dat")));
const dir = mkdtempSync(join(tmpdir(), "nwb-roundtrip-unbundled-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
type Group = InstanceType<typeof h5wasm.Group>;
type Dataset = InstanceType<typeof h5wasm.Dataset>;

const TAIL = 100_001; // not a whole number of samples: the bytes are kept whatever they are
function unbundle(stem: string): { dat: Uint8Array; companions: Companion[] } {
  const view = new DataView(bundle.buffer, bundle.byteOffset, bundle.byteLength);
  const items: { ext: string; start: number; length: number }[] = [];
  for (let i = 0; i < 12; i++) {
    const o = 64 + 16 * i;
    const start = view.getInt32(o, true), length = view.getInt32(o + 4, true);
    let ext = "";
    for (let k = o + 8; k < o + 16 && bundle[k] !== 0; k++) ext += String.fromCharCode(bundle[k]);
    if (length > 0 && ext && ext !== ".dat") items.push({ ext, start, length });
  }
  const samplesEnd = Math.min(...items.map((it) => it.start));
  const dat = new Uint8Array(samplesEnd + TAIL);
  dat.set(bundle.subarray(0, samplesEnd));
  dat.fill(0, 48, 52); // no items
  dat.fill(0, 64, 256);
  for (let i = 0; i < TAIL; i++) dat[samplesEnd + i] = (i * 31 + 7) & 0xff;
  return { dat, companions: items.map((it) => ({ name: `${stem}${it.ext}`, bytes: bundle.slice(it.start, it.start + it.length) })) };
}

describe("a PatchMaster recording left as separate files", () => {
  const { dat, companions } = unbundle("simulated-crashed");

  it("is told from a bundle by its header", () => {
    expect(isUnbundledDat(dat)).toBe(true);
    expect(isUnbundledDat(bundle)).toBe(false);
    expect(isUnbundledDat(new Uint8Array(300))).toBe(false);
    expect(companions.map((c) => c.name)).toContain("simulated-crashed.pul");
  });

  it("goes into one NWB file and every file comes back byte for byte", async () => {
    const out = join(dir, "a.nwb");
    const r = await toNwb(dat, out, { name: "simulated-crashed.dat", utcOffset: "-05:00", gzip: 4, companions });
    expect(r.format).toBe("patchmaster-unbundled");
    expect(r.rebuiltSha256).toBe(sha256(dat));
    expect(r.companions).toEqual(companions.map((c) => ({ name: c.name, size: c.bytes.byteLength, sha256: sha256(c.bytes) })));
    const back = await nwbToOriginal(out);
    expect(back.name).toBe("simulated-crashed.dat");
    expect(Buffer.compare(back.bytes, dat)).toBe(0);
    expect(back.companions.map((c) => c.name).sort()).toEqual(companions.map((c) => c.name).sort());
    for (const c of companions) {
      const got = back.companions.find((b) => b.name === c.name)!;
      expect(Buffer.compare(got.bytes, c.bytes)).toBe(0);
      expect(got.sha256).toBe(sha256(c.bytes));
    }
  });

  it("makes series only of what the .pul describes, and says how many bytes it does not describe", async () => {
    const plan = await planOf(dat, companions);
    const whole = await planOf(bundle);
    // the same traces as the bundle the trees came from, and no series for the bytes after them
    expect(plan.series.map((s) => [s.name, s.type, s.segment.offset, s.segment.count])).toEqual(whole.series.map((s) => [s.name, s.type, s.segment.offset, s.segment.count]));
    const lastSample = Math.max(...plan.series.map((s) => s.segment.offset + s.segment.count * s.segment.bytesPerSample));
    expect(dat.byteLength - lastSample).toBe(TAIL);
    expect(plan.summary).toContain(`${TAIL} bytes at the end of the .dat (from byte ${lastSample}) are in no trace the .pul describes`);
    expect(plan.summary).toContain("not presented as a series");
    expect(plan.notes?.[0]).toContain(`${TAIL} bytes`);
    // the amplifier's state is read from the separate .amp as from a bundle's
    expect(plan.series[0].comments.amplifier).toEqual(whole.series[0].comments.amplifier);

    const out = join(dir, "b.nwb");
    const r = await toNwb(dat, out, { name: "simulated-crashed.dat", utcOffset: "-05:00", companions });
    expect(r.series).toBe(whole.series.length);
    expect(r.residualBytes + r.sampleBytes).toBe(dat.byteLength);
    await h5wasm.ready;
    const f = new h5wasm.File(out, "r");
    try {
      expect((f.get("acquisition") as Group).keys().sort()).toEqual(whole.series.map((s) => s.name).sort());
      expect((f.get("general/notes") as Dataset).value as string).toContain(`${TAIL} bytes at the end of the .dat`);
      expect((f.get("session_description") as Dataset).value as string).toContain("did not finish");
      const o = f.get("general/original_file") as Group;
      expect(o.attrs.format.value).toBe("patchmaster-unbundled");
      // the bytes no tree describes are in the residual, verbatim
      const residual = (o.get("residual") as Dataset).value as Uint8Array;
      expect(Buffer.compare(residual.subarray(residual.byteLength - TAIL), dat.subarray(dat.byteLength - TAIL))).toBe(0);
      for (const c of companions) {
        const g = o.get(c.name) as Group;
        expect(g.attrs.neurodata_type.value).toBe("CompanionFile");
        expect(g.attrs.namespace.value).toBe("ndx-roundtrip");
        expect(g.attrs.file_name.value).toBe(c.name);
        expect(Number(g.attrs.size.value)).toBe(c.bytes.byteLength);
        expect(g.attrs.sha256.value).toBe(sha256(c.bytes));
        expect(Buffer.compare((g.get("bytes") as Dataset).value as Uint8Array, c.bytes)).toBe(0);
      }
    } finally {
      f.close();
    }
  });

  it("is refused without its .pul, and a bundle is refused with files beside it", async () => {
    await expect(planOf(dat)).rejects.toThrow(/its \.pul was not given/);
    await expect(planOf(dat, companions.filter((c) => !c.name.endsWith(".pul")))).rejects.toThrow(/its \.pul was not given/);
    await expect(planOf(bundle, companions)).rejects.toThrow(/holds its own trees/);
    const twice = [...companions, companions[0]];
    await expect(toNwb(dat, join(dir, "never.nwb"), { name: "simulated-crashed.dat", companions: twice, placeholderStart: true })).rejects.toThrow(/different names/);
  });

  it("the parts are found beside the .dat by name, and nothing else is taken", () => {
    const folder = join(dir, "rig");
    mkdirSync(folder);
    writeFileSync(join(folder, "simulated-crashed.dat"), dat);
    for (const c of companions) writeFileSync(join(folder, c.name), c.bytes);
    writeFileSync(join(folder, "simulated-crashed.txt"), "a note");
    writeFileSync(join(folder, "other.pul"), companions[0].bytes);
    writeFileSync(join(folder, "simulated-crashed2.pul"), companions[0].bytes);
    const found = companionsBeside(join(folder, "simulated-crashed.dat"), dat);
    expect(found.companions.map((c) => c.name)).toEqual(companions.map((c) => c.name).sort());
    for (const c of found.companions) expect(sha256(c.bytes)).toBe(sha256(companions.find((x) => x.name === c.name)!.bytes));
    expect(found.notTaken).toEqual(["simulated-crashed.txt"]);
    // a bundle is a recording on its own, whatever lies beside it
    writeFileSync(join(folder, "whole.dat"), bundle);
    writeFileSync(join(folder, "whole.pul"), companions[0].bytes);
    expect(companionsBeside(join(folder, "whole.dat"), bundle)).toEqual({ companions: [], notTaken: [] });
  });
});

describe("a file written before the extension could hold more than one original (ndx-roundtrip 0.1.0)", () => {
  // fixtures/simulated-lp.ext-0.1.0.nwb: the simulated bundle converted by nwb-roundtrip 0.2.1
  it("still rebuilds", async () => {
    const back = await nwbToOriginal(join(root, "fixtures", "simulated-lp.ext-0.1.0.nwb"));
    expect(back.map.toolVersion).toBe("0.2.1");
    expect(back.name).toBe("simulated-lp.dat");
    expect(back.companions).toEqual([]);
    expect(sha256(back.bytes)).toBe(back.map.original.sha256);
    expect(Buffer.compare(back.bytes, bundle)).toBe(0);
  });
});
