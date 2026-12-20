import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import h5wasm from "h5wasm/node";
import { datToNwb, nwbToOriginal, sha256 } from "../src/nwb.ts";

// fixtures/simulated-lp.dat is a PatchMaster bundle made by cerebro's simulated-lp script: two series of noise with
// events put in. Nothing in it was recorded.
const FIXTURE = join(import.meta.dirname, "..", "fixtures", "simulated-lp.dat");
const dir = mkdtempSync(join(tmpdir(), "nwb-roundtrip-test-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("PatchMaster bundle to NWB and back", () => {
  const original = new Uint8Array(readFileSync(FIXTURE));

  it("gives back the original file, byte for byte", async () => {
    const out = join(dir, "a.nwb");
    const r = await datToNwb(original, out, { name: "simulated-lp.dat", utcOffset: "-05:00", gzip: 4 });
    expect(r.rebuiltSha256).toBe(sha256(original));
    const back = await nwbToOriginal(out);
    expect(back.name).toBe("simulated-lp.dat");
    expect(back.bytes.byteLength).toBe(original.byteLength);
    expect(Buffer.compare(back.bytes, original)).toBe(0);
    // samples and residual account for every byte, once
    expect(r.samples * 2 + r.residualBytes).toBe(original.byteLength);
  });

  it("the same uncompressed", async () => {
    const out = join(dir, "b.nwb");
    await datToNwb(original, out, { name: "simulated-lp.dat", utcOffset: "+00:00", gzip: 0 });
    expect(Buffer.compare((await nwbToOriginal(out)).bytes, original)).toBe(0);
  });

  it("stores the samples as the file holds them, with the scale, unit, rate and start time beside them", async () => {
    const out = join(dir, "c.nwb");
    await datToNwb(original, out, { name: "simulated-lp.dat", utcOffset: "-05:00" });
    await h5wasm.ready;
    const f = new h5wasm.File(out, "r");
    try {
      const names = (f.get("acquisition") as InstanceType<typeof h5wasm.Group>).keys();
      expect(names).toEqual(["g1_s1_sw1_t1", "g1_s2_sw1_t1"]);
      const data = f.get("acquisition/g1_s1_sw1_t1/data") as InstanceType<typeof h5wasm.Dataset>;
      expect(data.dtype).toBe("<h");
      const v = data.value as Int16Array;
      expect(v.length).toBe(60000);
      // values and places written here by hand (od -td2 -j256), not taken from the map the converter wrote
      expect([...v.slice(0, 5)]).toEqual([-31, -48, -16, -19, -57]);
      expect([...v.slice(-2)]).toEqual([-88, -67]);
      const second = (f.get("acquisition/g1_s2_sw1_t1/data") as InstanceType<typeof h5wasm.Dataset>).value as Int16Array;
      expect([...second.slice(0, 5)]).toEqual([-72, -31, 8, -5, -30]);
      expect(new DataView(original.buffer).getInt16(120256, true)).toBe(-72);
      expect(data.attrs.unit.value).toBe("amperes");
      expect(data.attrs.conversion.value).toBe(1e-13);
      const start = f.get("acquisition/g1_s2_sw1_t1/starting_time") as InstanceType<typeof h5wasm.Dataset>;
      expect(start.value).toBe(15); // 3 s of series 1, then the 12 s gap the simulation leaves
      expect(start.attrs.rate.value).toBe(20000);
      expect((f.get("session_start_time") as InstanceType<typeof h5wasm.Dataset>).value).toBe("2026-01-01T12:00:00.000-05:00");
    } finally {
      f.close();
    }
  });

  it("refuses to restore a file whose samples were changed", async () => {
    const out = join(dir, "d.nwb");
    await datToNwb(original, out, { name: "simulated-lp.dat", utcOffset: "-05:00", gzip: 0 });
    const f = new h5wasm.File(out, "a");
    const data = f.get("acquisition/g1_s1_sw1_t1/data") as InstanceType<typeof h5wasm.Dataset>;
    const v = (data.value as Int16Array).slice();
    v[100] += 1;
    data.write_slice([[0, v.length]], v);
    f.close();
    const back = await nwbToOriginal(out);
    expect(sha256(back.bytes)).not.toBe(back.map.original.sha256);
  });
});
