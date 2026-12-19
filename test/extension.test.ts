import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import h5wasm from "h5wasm/node";
import { extensionFields } from "../src/datAmp.ts";
import { howToRebuild, nwbToOriginal, SCRIPT_MARK, toNwb, VERSION } from "../src/nwb.ts";
import { inlineScripts, pagePolicy, statedPolicy, WORKER_POLICY } from "../src/pagePolicy.ts";

const root = join(import.meta.dirname, "..");
const dir = mkdtempSync(join(tmpdir(), "nwb-roundtrip-ext-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
type Group = InstanceType<typeof h5wasm.Group>;
type Dataset = InstanceType<typeof h5wasm.Dataset>;
const spec = (name: string) => JSON.parse(readFileSync(join(root, "spec", name), "utf8").replace(/^#.*\n/gm, ""));

describe("what states the version", () => {
  it("the page (site/index.html) and package.json state the converter's version, and the page the extension's", () => {
    const page = readFileSync(join(root, "site", "index.html"), "utf8");
    expect(page.split(`v${VERSION}`).length).toBe(3); // the top bar and the foot
    expect(JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version).toBe(VERSION);
    expect(page).toContain(`extension, version ${spec("ndx-roundtrip.namespace.yaml").namespaces[0].version},`);
  });
  it("the page carries the Content Security Policy its own scripts need, and loads nothing from another address", () => {
    const page = readFileSync(join(root, "site", "index.html"), "utf8");
    expect(inlineScripts(page).length).toBe(2);
    expect(statedPolicy(page)).toBe(pagePolicy(page));
    expect(/<(?:script|img|link|iframe)[^>]+(?:src|href)="https?:/.test(page)).toBe(false);
  });
  it("the converter the page runs (site/convert.js) is sent with its own policy, which lets it load nothing", () => {
    const headers = readFileSync(join(root, "site", "_headers"), "utf8");
    expect(headers).toContain(`/convert.js\n  Content-Security-Policy: ${WORKER_POLICY}\n`);
    expect(WORKER_POLICY.startsWith("default-src 'none';")).toBe(true);
  });
});

describe("the ndx-roundtrip extension", () => {
  it("the file says where every byte of the original is, in the extension's types, and carries the definitions", async () => {
    const original = new Uint8Array(readFileSync(join(root, "fixtures", "simulated-lp.dat")));
    const out = join(dir, "a.nwb");
    const r = await toNwb(original, out, { name: "simulated-lp.dat", utcOffset: "-05:00" });
    await h5wasm.ready;
    const f = new h5wasm.File(out, "r");
    try {
      const o = f.get("general/original_file") as Group;
      expect(o.attrs.neurodata_type.value).toBe("OriginalFile");
      expect(o.attrs.namespace.value).toBe("ndx-roundtrip");
      expect(o.attrs.file_name.value).toBe("simulated-lp.dat");
      expect(Number(o.attrs.size.value)).toBe(original.byteLength);
      expect(o.attrs.sha256.value).toBe(r.rebuiltSha256);
      expect(o.attrs.format.value).toBe("patchmaster-bundle");
      const t = o.get("segments") as Group;
      expect(t.attrs.neurodata_type.value).toBe("SampleSegments");
      expect(t.attrs.colnames.value).toEqual(["data_path", "offset", "bytes_per_sample", "count", "byte_order", "block_bytes", "block_skip"]);
      expect((t.get("data_path") as Dataset).value).toEqual(["/acquisition/g1_s1_sw1_t1/data", "/acquisition/g1_s2_sw1_t1/data"]);
      expect((t.get("byte_order") as Dataset).value).toEqual(["little", "little"]);
      // residual and samples account for every byte, once
      const runs = Array.from((o.get("residual_runs") as Dataset).value as BigInt64Array, Number);
      const residualBytes = runs.filter((_, i) => i % 2 === 1).reduce((a, b) => a + b, 0);
      expect(((o.get("residual") as Dataset).value as Uint8Array).byteLength).toBe(residualBytes);
      expect(residualBytes + r.sampleBytes).toBe(original.byteLength);
      // nothing is left in the old place
      expect(f.get("scratch")).toBeNull();
      // the definitions travel in the file: NWB's, and the extension's exactly as spec/ has them
      const ns = spec("ndx-roundtrip.namespace.yaml");
      const version = ns.namespaces[0].version;
      const cached = JSON.parse((f.get(`specifications/ndx-roundtrip/${version}/ndx-roundtrip.extensions`) as Dataset).value as string);
      expect(cached).toEqual(spec("ndx-roundtrip.extensions.yaml"));
      expect((f.get("specifications/core") as Group).keys()).toEqual([f.attrs.nwb_version.value]);
      // how to rebuild without this program travels in the file: the steps, then spec/rebuild.py whole
      const how = (o.get("how_to_rebuild") as Dataset).value as string;
      expect(how).toBe(howToRebuild());
      expect(how.split(SCRIPT_MARK + "\n")[1]).toBe(readFileSync(join(root, "spec", "rebuild.py"), "utf8"));
      for (const word of ["residual_runs", "segments", "data_path", "block_skip", "sha256", "exactly once", "CompanionFile"]) expect(how.split(SCRIPT_MARK)[0]).toContain(word);
      expect((f.get("general/notes") as Dataset).value as string).toContain("/general/original_file/how_to_rebuild");
      // the table's own descriptions are the extension's
      const ext = spec("ndx-roundtrip.extensions.yaml").groups.find((g: { neurodata_type_def: string }) => g.neurodata_type_def === "SampleSegments");
      for (const c of ext.datasets) expect((t.get(c.name) as Dataset).attrs.description.value).toBe(c.doc);
      // a series with no settings to add stays NWB's own type
      expect((f.get("acquisition/g1_s1_sw1_t1") as Group).attrs.neurodata_type.value).toBe("VoltageClampSeries");
    } finally {
      f.close();
    }
  });

  it("a file written with the extension's version 0.2.0, which has no how_to_rebuild, still rebuilds", async () => {
    // fixtures/simulated-lp.ext-0.2.0.nwb: the simulated bundle converted by nwb-roundtrip 0.5.1
    const back = await nwbToOriginal(join(root, "fixtures", "simulated-lp.ext-0.2.0.nwb"));
    expect(back.map.toolVersion).toBe("0.5.1");
    expect(Buffer.compare(back.bytes, readFileSync(join(root, "fixtures", "simulated-lp.dat")))).toBe(0);
  });

  it("every field the converter can write is defined in the extension, with the unit it writes", () => {
    const ext = spec("ndx-roundtrip.extensions.yaml");
    const defined = (type: string) => new Map<string, string>(ext.groups.find((g: { neurodata_type_def: string }) => g.neurodata_type_def === type).datasets.map((d: { name: string; attributes: { value: string }[] }) => [d.name, d.attributes[0].value]));
    const state = new Proxy({ mode: "VCMode" } as Record<string, unknown>, { get: (t, k) => (k in t ? t[k as string] : 1) });
    const found = { state, source: "test" } as unknown as Parameters<typeof extensionFields>[1];
    const vc = extensionFields("VoltageClampSeries", found);
    expect(vc.length).toBe(7);
    for (const x of vc) expect(defined("RoundtripVoltageClampSeries").get(x.name)).toBe(x.unit);
    state.mode = "CCMode";
    const cc = extensionFields("CurrentClampSeries", found);
    expect(cc.map((x) => x.name)).toEqual(["liquid_junction_potential", "pipette_offset"]);
    for (const x of cc) expect(defined("RoundtripCurrentClampSeries").get(x.name)).toBe(x.unit);
    // a state in the other mode, or none, adds nothing
    expect(extensionFields("VoltageClampSeries", found)).toEqual([]);
    expect(extensionFields("VoltageClampSeries", null)).toEqual([]);
    expect(defined("RoundtripCurrentClampSeries").get("lowpass_filter_bandwidth")).toBe("hertz");
  });
});
