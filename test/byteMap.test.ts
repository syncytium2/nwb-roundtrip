import { describe, expect, it } from "vitest";
import { gather, rangesOf, rebuild, residualRanges, swapped, type Segment } from "../src/byteMap.ts";

const seg = (o: Partial<Segment> & { offset: number; count: number }): Segment => ({ path: "/a", bytesPerSample: 2, littleEndian: true, ...o });
const file = (n: number) => Uint8Array.from({ length: n }, (_, i) => (i * 37 + 11) & 0xff);

describe("the byte map", () => {
  it("puts every byte in a segment or in the residual, and none in both", () => {
    const f = file(100);
    const segments = [seg({ path: "/a", offset: 10, count: 20 }), seg({ path: "/b", offset: 60, count: 5, bytesPerSample: 4 })];
    const ranges = residualRanges(f.length, segments);
    expect(ranges).toEqual([[0, 10], [50, 10], [80, 20]]);
    const covered = ranges.reduce((n, [, l]) => n + l, 0) + segments.reduce((n, s) => n + s.count * s.bytesPerSample, 0);
    expect(covered).toBe(f.length);
  });

  it("rebuilds the file from the residual and the segments", () => {
    const f = file(257);
    const segments = [seg({ path: "/a", offset: 3, count: 40 }), seg({ path: "/b", offset: 83, count: 20, bytesPerSample: 8 })];
    const residual = gather(f, residualRanges(f.length, segments));
    const back = rebuild(f.length, residual, segments, (s) => gather(f, rangesOf(s)), residualRanges(f.length, segments));
    expect(back).toEqual(f);
    // stored runs that are wrong are a fault even though this program could work the right ones out
    expect(() => rebuild(f.length, residual, segments, (s) => gather(f, rangesOf(s)), [[0, 0], [83, 0], [243, 14]])).toThrow(/residual_runs.*does not match/);
  });

  it("maps interleaved samples block by block", () => {
    const f = file(64);
    // two channels of int16 in blocks of 8 bytes each, one after the other
    const a = seg({ path: "/a", offset: 0, count: 14, blockBytes: 8, blockSkip: 16 });
    const b = seg({ path: "/b", offset: 8, count: 16, blockBytes: 8, blockSkip: 16 });
    expect(rangesOf(a)).toEqual([[0, 8], [16, 8], [32, 8], [48, 4]]);
    expect(residualRanges(f.length, [a, b])).toEqual([[52, 4]]);
    const residual = gather(f, residualRanges(f.length, [a, b]));
    expect(rebuild(f.length, residual, [a, b], (s) => gather(f, rangesOf(s)), residualRanges(f.length, [a, b]))).toEqual(f);
  });

  it("refuses segments that overlap or run past the end, instead of guessing", () => {
    expect(() => residualRanges(100, [seg({ offset: 0, count: 20 }), seg({ path: "/b", offset: 30, count: 20 })])).toThrow(/overlap/);
    expect(() => residualRanges(100, [seg({ offset: 90, count: 20 })])).toThrow(/past the end/);
  });

  it("an empty file part, or no segments at all, is all residual", () => {
    expect(residualRanges(10, [])).toEqual([[0, 10]]);
    expect(residualRanges(10, [seg({ offset: 4, count: 0 })])).toEqual([[0, 10]]);
  });

  it("changes byte order as bytes, twice over giving the same bytes back, NaN bits included", () => {
    const nan = new Uint8Array([0x7f, 0xc0, 0x12, 0x34, 0xff, 0xf8, 0x00, 0x01]); // two big-endian float32 NaNs with payloads
    const host = swapped(nan, 4, false);
    expect(host).not.toEqual(nan);
    expect(swapped(host, 4, false)).toEqual(nan);
    expect(swapped(nan, 4, true)).toEqual(nan);
  });
});
