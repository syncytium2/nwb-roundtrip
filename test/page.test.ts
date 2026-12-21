import { createHash, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { sha256 } from "../src/sha256.ts";
import { handle, type Request } from "../src/page.ts";
// @ts-expect-error a script, not a typed module
import { convertJs, OUT } from "../scripts/build-page.mjs";

const root = join(import.meta.dirname, "..");
const demo = readFileSync(join(root, "site", "demo", "simulated-gnrh.dat"));

describe("the page's converter (src/page.ts, built into site/convert.js)", () => {
  it("its SHA-256 is Node's, on every length around a block's edges and on a large file", () => {
    for (let n = 0; n < 200; n++) {
      const b = randomBytes(n);
      expect(sha256(b)).toBe(createHash("sha256").update(b).digest("hex"));
    }
    const big = randomBytes(3_000_001);
    expect(sha256(big)).toBe(createHash("sha256").update(big).digest("hex"));
  });

  it("the demonstration's file is the repository's simulated fixture, byte for byte", () => {
    expect(demo.equals(readFileSync(join(root, "fixtures", "simulated-gnrh.dat")))).toBe(true);
  });

  const ask = (answers: Request["answers"]) => handle({ id: 1, files: [{ name: "simulated-gnrh.dat", bytes: demo.buffer.slice(demo.byteOffset, demo.byteOffset + demo.byteLength) as ArrayBuffer }], answers }, () => {});

  it("converts nothing until the person answers what the file does not hold, as the command does", async () => {
    const r = await ask({});
    expect(r.kind).toBe("questions");
    if (r.kind !== "questions") return;
    expect(r.questions.map((q) => q.flag)).toEqual(["no-time-zone"]);
  });

  it("then writes the NWB file, rebuilds the original from it alone, and the two are the same, byte for byte", async () => {
    const r = await ask({ timeZone: "UTC" });
    expect(r.kind).toBe("done");
    if (r.kind !== "done") return;
    const p = r.panels;
    expect(p.rebuilt.same).toBe(true);
    expect(p.rebuilt.differing).toBe(0);
    expect(p.rebuilt.sha256).toBe(createHash("sha256").update(demo).digest("hex"));
    expect(Buffer.from(r.rebuilt[0].bytes).equals(demo)).toBe(true);
    expect(p.original.sampleBytes + p.original.otherBytes).toBe(demo.byteLength);
    expect(p.nwb.size).toBe(r.nwb.byteLength);
    // the trace read from the NWB file is the trace read from the original
    expect(p.nwb.trace).toEqual(p.original.trace);
    expect(p.rebuilt.trace).toEqual(p.original.trace);
    expect(p.nwb.tree.map((t) => t.path)).toContain("/general/original_file/residual");
  });

  it("refuses a file that is not a recording, and says why", async () => {
    const r = await handle({ id: 2, files: [{ name: "notes.txt", bytes: new ArrayBuffer(4) }], answers: {} }, () => {});
    expect(r.kind).toBe("error");
  });

  it("site/convert.js is what scripts/build-page.mjs makes from the source now", async () => {
    expect(readFileSync(OUT, "utf8") === (await convertJs())).toBe(true);
  });

  it("site/convert.js names no folder of the computer that built it", () => {
    const text = readFileSync(OUT, "utf8");
    expect(text.includes(process.cwd())).toBe(false);
    expect(/\/(Users|home)\/[^/\s]+\//.test(text)).toBe(false);
  });
});
