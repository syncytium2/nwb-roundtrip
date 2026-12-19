// What the converter needs from where it runs, under Node. The page's build (scripts/build-page.mjs) puts
// src/platform.browser.ts in this file's place, so the same converter runs in a browser: the code that reads and
// writes the files is one, and only these few things differ.

import { createHash } from "node:crypto";
import { readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import h5wasm from "h5wasm/node";

export { h5wasm };

const ROOT = join(import.meta.dirname, "..");

/** A file of the repository the converter writes into every NWB file (schema/, spec/), as text. */
export const asset = (path: string): string => readFileSync(join(ROOT, path), "utf8");

export const sha256 = (b: Uint8Array): string => createHash("sha256").update(b).digest("hex");

/** The size of a file h5wasm has written. */
export const fileSize = (path: string): number => statSync(path).size;

/** A file h5wasm has written, as bytes; and that file removed (nothing when it is not there). */
export const readFile = (path: string): Uint8Array => new Uint8Array(readFileSync(path));
export const removeFile = (path: string): void => rmSync(path, { force: true });

/** Where a file that is written and then removed goes: the system's temporary folder. */
export const workPath = (name: string): string => join(tmpdir(), name);

export const uuid = (): string => globalThis.crypto.randomUUID();
