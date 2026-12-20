import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { bufferSource } from "../src/bytes.ts";
import { newerLayout, openHeka } from "../src/heka.ts";

const fixture = () => new Uint8Array(readFileSync(join(import.meta.dirname, "..", "fixtures", "simulated-lp.dat")));
// the fixture with another version text and file format number in its bundle header
function relabeled(version: string, fileFormat: number): Uint8Array {
  const b = fixture();
  b.fill(0, 8, 40);
  b.set(new TextEncoder().encode(version), 8);
  new DataView(b.buffer).setInt32(56, fileFormat, b[52] !== 0);
  return b;
}

describe("a bundle cut short", () => {
  it("is refused, and the message says that it is cut short", async () => {
    const whole = fixture();
    for (const n of [whole.length >> 1, whole.length - 4000]) await expect(openHeka(bufferSource(whole.slice(0, n)))).rejects.toThrow(/cut short.*look for a whole copy/);
  });
});

describe("PatchMaster Next", () => {
  it("versions 1.0 to 1.5 have PatchMaster's layout and are read; classic versions are untouched", async () => {
    // the version texts of real files: Next 1.0.0, Next 1.5.0, classic of 2016 and 2019, and one of 2004 with two numbers
    for (const [version, format] of [["v1.0.0", 1000], ["1.5.0 [Build 1061]", 1000], ["v2x90.1, 29-Feb-2016", 0], ["v2x90.5, 09-Apr-2019", 1000], ["v1.20, 07-Jul-2004", 0]] as const) {
      expect(newerLayout(version, format)).toBeNull();
      const heka = await openHeka(bufferSource(relabeled(version, format)));
      expect(heka.version).toBe(version);
      expect(heka.groups.length).toBeGreaterThan(0);
    }
  });

  it("1.6 and later is refused by name, from the version text or from the file format number, and not misread", async () => {
    for (const [version, format] of [["1.6.0 [Build 1100]", 2000], ["1.7.0 [Build 1234]", 2000], ["v1.6.0", 1000], ["2.0.1", 1000], ["something new", 2000]] as const) {
      expect(newerLayout(version, format)).toContain("PatchMaster Next 1.6 or later");
      await expect(openHeka(bufferSource(relabeled(version, format)))).rejects.toThrow(/PatchMaster Next 1\.6 or later.*refused/);
    }
  });
});
