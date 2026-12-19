// What the converter needs from where it runs, in a browser: the page's build puts this file in the place of
// src/platform.ts. The files of the repository the NWB file carries are built in, h5wasm keeps its files in memory, and
// SHA-256 is src/sha256.ts, because the browser's own (crypto.subtle) answers only later and the converter asks for
// it as it goes.

import h5wasm, { FS } from "h5wasm";
import { sha256 } from "./sha256.ts";
// "?text": the file's text, built in by scripts/build-page.mjs (src/text.d.ts)
import core from "../schema/core-cache.json?text";
import namespace from "../spec/ndx-roundtrip.namespace.yaml?text";
import extensions from "../spec/ndx-roundtrip.extensions.yaml?text";
import rebuild from "../spec/rebuild.py?text";

export { h5wasm, sha256 };

const assets: Record<string, string> = {
  "schema/core-cache.json": core,
  "spec/ndx-roundtrip.namespace.yaml": namespace,
  "spec/ndx-roundtrip.extensions.yaml": extensions,
  "spec/rebuild.py": rebuild,
};

export const asset = (path: string): string => {
  const text = assets[path];
  if (text === undefined) throw new Error(`${path} is not built into the page`);
  return text;
};

// h5wasm's files, in the browser's memory
const fs = () => FS as unknown as { stat(p: string): { size: number }; readFile(p: string): Uint8Array; unlink(p: string): void; analyzePath(p: string): { exists: boolean } };
export const fileSize = (path: string): number => fs().stat(path).size;
export const readFile = (path: string): Uint8Array => fs().readFile(path);
export const removeFile = (path: string): void => { if (fs().analyzePath(path).exists) fs().unlink(path); };

/** Where a file that is written and then removed goes: h5wasm's memory. */
export const workPath = (name: string): string => `/${name}`;

export const uuid = (): string => globalThis.crypto.randomUUID();
