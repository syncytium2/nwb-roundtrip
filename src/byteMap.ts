// The byte map: how a converted file is put back together, byte for byte.
//
// Every byte of the original file is in exactly one of two places:
//   - a sample segment: a run of samples that is the data of one NWB series (where every NWB reader finds it), or
//   - the residual: everything else (headers, trees, padding, samples no header describes), kept verbatim.
// Nothing is stored twice and nothing is left out, so the original is rebuilt by writing the residual and the
// segments back at their offsets. This holds whether or not the converter understands a header field: what it does
// not decode it still carries.

export interface Segment {
  /** The NWB dataset holding these samples, e.g. "/acquisition/g1_s1_sw1_t1/data". */
  path: string;
  /** Byte offset of the first sample in the original file. */
  offset: number;
  bytesPerSample: number;
  count: number;
  /** Byte order of the samples in the original file. */
  littleEndian: boolean;
  /** Interleaved samples: bytes of this segment per block, and bytes from one block's start to the next. */
  blockBytes?: number;
  blockSkip?: number;
}

/** The byte ranges [start, length] a segment occupies in the file, in file order. */
export function rangesOf(s: Segment): [number, number][] {
  const total = s.count * s.bytesPerSample;
  if (!s.blockBytes) return total > 0 ? [[s.offset, total]] : [];
  if (!s.blockSkip || s.blockSkip < s.blockBytes || s.blockBytes % s.bytesPerSample !== 0) {
    throw new Error(`${s.path}: interleave of ${s.blockBytes} bytes every ${s.blockSkip} cannot be mapped`);
  }
  const out: [number, number][] = [];
  for (let done = 0, pos = s.offset; done < total; pos += s.blockSkip) {
    const take = Math.min(s.blockBytes, total - done);
    out.push([pos, take]);
    done += take;
  }
  return out;
}

/**
 * The stretches of the file the segments occupy. Interleaved segments that together fill a stretch with no gaps (the
 * channels of a multiplexed sweep) are given as that one stretch, so a sweep of a million samples is one entry and
 * not a million.
 */
function taken(segments: readonly Segment[]): { start: number; length: number; path: string }[] {
  const out: { start: number; length: number; path: string }[] = [];
  const expand = (s: Segment) => { for (const [start, length] of rangesOf(s)) out.push({ start, length, path: s.path }); };
  const tiles = new Map<string, Segment[]>();
  for (const s of segments) {
    const total = s.count * s.bytesPerSample;
    if (s.blockBytes && s.blockSkip && total > 0 && total % s.blockBytes === 0 && s.blockSkip % s.blockBytes === 0 && s.blockBytes % s.bytesPerSample === 0) {
      const key = `${s.blockBytes}/${s.blockSkip}/${total}`;
      tiles.set(key, [...(tiles.get(key) ?? []), s]);
    } else expand(s);
  }
  for (const group of tiles.values()) {
    group.sort((x, y) => x.offset - y.offset);
    const first = group[0];
    const k = first.blockSkip! / first.blockBytes!;
    for (let i = 0; i < group.length; ) {
      let whole = i + k <= group.length;
      for (let j = 1; whole && j < k; j++) whole = group[i + j].offset === group[i].offset + j * first.blockBytes!;
      if (whole) {
        out.push({ start: group[i].offset, length: first.count * first.bytesPerSample * k, path: group[i].path });
        i += k;
      } else expand(group[i++]);
    }
  }
  return out.sort((x, y) => x.start - y.start);
}

/**
 * The ranges of a file of `size` bytes that no segment covers, in file order. Refuses segments that overlap one
 * another or run past the end: such a file cannot be mapped one byte to one place.
 */
export function residualRanges(size: number, segments: readonly Segment[]): [number, number][] {
  const out: [number, number][] = [];
  let pos = 0;
  for (const t of taken(segments)) {
    if (t.start < pos) throw new Error(`${t.path}: its samples at byte ${t.start} overlap another series' samples`);
    if (t.start + t.length > size) throw new Error(`${t.path}: its samples run past the end of the file (${t.start}+${t.length} of ${size})`);
    if (t.start > pos) out.push([pos, t.start - pos]);
    pos = t.start + t.length;
  }
  if (pos < size) out.push([pos, size - pos]);
  return out;
}

/** A segment's samples out of the file, in order. */
export function gatherSegment(file: Uint8Array, s: Segment): Uint8Array {
  if (!s.blockBytes) return gather(file, rangesOf(s));
  if (!s.blockSkip || s.blockSkip < s.blockBytes) throw new Error(`${s.path}: interleave of ${s.blockBytes} bytes every ${s.blockSkip} cannot be mapped`);
  const total = s.count * s.bytesPerSample;
  const out = new Uint8Array(total);
  for (let done = 0, pos = s.offset; done < total; pos += s.blockSkip!) {
    const take = Math.min(s.blockBytes, total - done);
    for (let i = 0; i < take; i++) out[done + i] = file[pos + i];
    done += take;
  }
  return out;
}

/** A segment's samples back into the file. */
export function scatterSegment(into: Uint8Array, s: Segment, bytes: Uint8Array): void {
  const total = s.count * s.bytesPerSample;
  if (bytes.byteLength !== total) throw new Error(`${s.path}: ${bytes.byteLength} bytes given for ${total}`);
  if (!s.blockBytes) return scatter(into, rangesOf(s), bytes);
  if (!s.blockSkip || s.blockSkip < s.blockBytes) throw new Error(`${s.path}: interleave of ${s.blockBytes} bytes every ${s.blockSkip} cannot be mapped`);
  for (let done = 0, pos = s.offset; done < total; pos += s.blockSkip!) {
    const take = Math.min(s.blockBytes, total - done);
    if (pos + take > into.byteLength) throw new Error(`${s.path}: its samples run past the end of the file`);
    for (let i = 0; i < take; i++) into[pos + i] = bytes[done + i];
    done += take;
  }
}

export function gather(file: Uint8Array, ranges: readonly [number, number][]): Uint8Array {
  const out = new Uint8Array(ranges.reduce((n, [, length]) => n + length, 0));
  let at = 0;
  for (const [start, length] of ranges) {
    out.set(file.subarray(start, start + length), at);
    at += length;
  }
  return out;
}

export function scatter(into: Uint8Array, ranges: readonly [number, number][], bytes: Uint8Array): void {
  let at = 0;
  for (const [start, length] of ranges) {
    into.set(bytes.subarray(at, at + length), start);
    at += length;
  }
  if (at !== bytes.byteLength) throw new Error(`${bytes.byteLength} bytes given for ranges that hold ${at}`);
}

/**
 * Samples between file order and this computer's order, as bytes: reversed within each sample when the two differ.
 * Bytes are never read as numbers, so a NaN keeps its exact bits.
 */
export function swapped(bytes: Uint8Array, bytesPerSample: number, fileLittleEndian: boolean): Uint8Array {
  const out = bytes.slice();
  if (fileLittleEndian === HOST_LITTLE_ENDIAN || bytesPerSample === 1) return out;
  for (let i = 0; i + bytesPerSample <= out.byteLength; i += bytesPerSample) out.subarray(i, i + bytesPerSample).reverse();
  return out;
}
export const HOST_LITTLE_ENDIAN = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;

/**
 * The original file from its residual and its segments' samples (each as bytes in file order). `runs` is where the NWB
 * file says the residual goes. It is followed, as anyone's own code would follow it, and must be exactly what the
 * segments leave over: a file whose stored runs were wrong could be rebuilt by this program and by no one else.
 */
export function rebuild(size: number, residual: Uint8Array, segments: readonly Segment[], samplesOf: (s: Segment) => Uint8Array, runs: readonly [number, number][]): Uint8Array {
  const left = residualRanges(size, segments);
  if (left.length !== runs.length || left.some(([start, length], i) => runs[i][0] !== start || runs[i][1] !== length)) {
    throw new Error("the table of where the other bytes go (residual_runs) does not match the samples' places: the file cannot be rebuilt from it");
  }
  const out = new Uint8Array(size);
  scatter(out, runs, residual);
  for (const s of segments) scatterSegment(out, s, samplesOf(s));
  return out;
}
