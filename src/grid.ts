// Whether samples lie on a 16-bit grid: each is base + k * step for whole k within 16 bits. A digitizer's samples do,
// whatever type they were stored as afterward, and such samples can go into 16-bit integers without losing anything.

export interface Grid { base: number; step: number; exact: boolean }

const SPAN = 65534;
/** How far from the grid, in steps, a sample may sit: rounding in storage, and nothing a digitizer could resolve. */
const NEAR = 0.02;
/**
 * And how far as a part of the largest sample: what keeping it as a 32-bit float can do, and no more. Without this a
 * command of three levels, whose "step" is tens of pA, counted as on a grid that moved one of them by more than 1 pA.
 */
const STORED = 1e-6;

function fits(chunks: ArrayLike<number>[], base: number, step: number, size: number): boolean {
  const near = Math.min(NEAR, (STORED * size) / step);
  for (const c of chunks) for (let i = 0; i < c.length; i++) { const k = (c[i] - base) / step; if (Math.abs(k - Math.round(k)) > near) return false; }
  return true;
}

/** The largest step that all these levels are whole numbers of, above the lowest, or 0: Euclid's method, within rounding. */
function common(levels: number[], size: number): number {
  let g = 0;
  for (const x of levels) {
    let a = Math.max(g, x - levels[0]), b = Math.min(g, x - levels[0]);
    while (b > STORED * size) { const r = a % b; a = b; b = b - r < STORED * size ? 0 : r; }
    g = a;
  }
  return g;
}

/** The grid the samples lie on, or the finest even one that covers them (`exact` false). Every sample must be finite. */
export function gridOf(chunks: ArrayLike<number>[]): Grid {
  let min = Infinity, max = -Infinity, count = 0;
  for (const c of chunks) { count += c.length; for (let i = 0; i < c.length; i++) { if (c[i] < min) min = c[i]; if (c[i] > max) max = c[i]; } }
  if (min === max) return { base: min, step: Math.abs(min) / 32767 || 1, exact: true };
  if (chunks.every((c) => !(c instanceof Float32Array || c instanceof Float64Array)) && max - min <= SPAN) {
    return { base: min >= -32767 && max <= 32767 ? 0 : min + Math.floor((max - min) / 2), step: 1, exact: true };
  }
  // the step is sought in a part of the samples, then every sample is tried against it
  const every = Math.max(1, Math.floor(count / 50000)), some: number[] = [min, max];
  let at = 0;
  for (const c of chunks) { for (; at < c.length; at += every) some.push(c[at]); at -= c.length; }
  const sorted = Float64Array.from(some).sort();
  const size = Math.max(Math.abs(min), Math.abs(max));
  for (const noise of [size * 2.4e-7, size * 1e-13]) {
    const u: number[] = [sorted[0]];
    for (const x of sorted) if (x - u[u.length - 1] > noise) u.push(x);
    let smallest = Infinity;
    for (let i = 1; i < u.length; i++) smallest = Math.min(smallest, u[i] - u[i - 1]);
    for (const parts of [1, 2, 3, 4, 5, 6]) {
      let step = smallest / parts;
      if ((max - min) / step > SPAN * 1.5) break;
      // refined over a widening span, so that rounding in the first estimate does not build up
      for (let reach = 8; ; reach *= 2) {
        let kk = 0, kx = 0;
        for (const x of u) { const k = Math.round((x - min) / step); if (k > reach) break; kk += k * k; kx += k * (x - min); }
        if (kk > 0) step = kx / kk;
        if (reach * step > max - min) break;
      }
      if ((max - min) / step <= SPAN && fits(chunks, min, step, size)) return centered(min, max, step, size, true);
    }
    // a command of a few levels: their spacings need not be small multiples of the smallest one
    if (u.length <= 100) {
      const step = common(u, size);
      if (step > 0 && (max - min) / step <= SPAN && fits(chunks, min, step, size)) return centered(min, max, step, size, true);
    }
  }
  return centered(min, max, (max - min) / SPAN, size, false);
}

/** The base put mid-range, or at zero when zero is on the grid and the counts fit. */
function centered(min: number, max: number, step: number, size: number, exact: boolean): Grid {
  const low = min / step;
  if (exact && Math.abs(low - Math.round(low)) <= Math.min(NEAR, (STORED * size) / step) && Math.abs(min) / step <= 32767 && Math.abs(max) / step <= 32767) return { base: 0, step, exact };
  return { base: min + Math.round((max - min) / step / 2) * step, step, exact };
}
