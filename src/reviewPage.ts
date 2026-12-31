// The page on which a person sees each unlabeled group as a graph and says what it is. One HTML file with the drawings'
// numbers in it: it asks for nothing from any address, and it holds a drawing of the recording, so it is as private as that.

import { UNITS } from "./exportAbf.ts";
import { asset } from "./platform.ts";
import type { UnlabeledGroup } from "./unlabeled.ts";

/** In every page this tool wrote, so that no other file is replaced by one. */
export const REVIEW_MARK = "nwb-roundtrip-review-page";
const COLUMNS = 400;

/** The least and greatest value in each column of each sweep, sweep after sweep, as base64 of 32-bit floats. */
function envelopes(g: UnlabeledGroup): { columns: number; lohi: string } {
  const columns = Math.min(COLUMNS, g.samples), all = new Float32Array(g.series.length * columns * 2);
  g.series.forEach((s, k) => {
    for (let c = 0; c < columns; c++) {
      let lo = Infinity, hi = -Infinity;
      for (let i = Math.floor((c * g.samples) / columns); i < Math.floor(((c + 1) * g.samples) / columns); i++) {
        const v = s.data[i] * s.conversion + s.offset;
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
      all[(k * columns + c) * 2] = lo <= hi ? lo : NaN;
      all[(k * columns + c) * 2 + 1] = lo <= hi ? hi : NaN;
    }
  });
  return { columns, lohi: Buffer.from(all.buffer).toString("base64") };
}

export function reviewPage(groups: UnlabeledGroup[], nwb: { file: string; sha256: string }, tool: { name: string; version: string }): string {
  const facts = {
    madeBy: `${tool.name} ${tool.version}`, nwb, units: UNITS,
    groups: groups.map((g) => ({
      key: g.key, says: g.says, unit: g.unit, rate: g.rate, samples: g.samples, names: g.series.map((s) => s.name), low: g.low, high: g.high, middle: g.middle,
      proposal: g.proposal, sameAs: g.sameAs, ...envelopes(g),
    })),
  };
  // "<" is escaped so that no name in the file can end the script element
  return asset("src/review.html").replace("/*FACTS*/null", () => JSON.stringify(facts).replace(/</g, "\\u003c"));
}
