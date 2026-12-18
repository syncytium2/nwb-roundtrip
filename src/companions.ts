// The other files of a recording that is more than one file, found on disk.
//
// PatchMaster writes a finished recording as one .dat (a bundle). A recording it did not finish (a crash) is left as
// NAME.dat with its trees in separate files beside it. Those are found here by name: the same folder, the same NAME,
// and one of the extensions PatchMaster gives the parts of a recording. Any other file named NAME.* is not taken, and
// is reported so that the person converting knows.

import { readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { isUnbundledDat } from "./dat.ts";
import type { Companion } from "./plan.ts";

/** The parts of a PatchMaster recording other than the .dat: pulsed, stimulus, amplifier, solutions, online analysis, methods, markers, analysis. */
export const PATCHMASTER_PARTS = [".pul", ".pgf", ".amp", ".sol", ".onl", ".mth", ".mrk", ".ana"];

export interface Beside {
  /** In name order. Empty when the file is a recording on its own. */
  companions: Companion[];
  /** Files named NAME.* beside it that are not parts of a PatchMaster recording: left where they are. */
  notTaken: string[];
}

export function companionsBeside(file: string, bytes: Uint8Array): Beside {
  if (!isUnbundledDat(bytes)) return { companions: [], notTaken: [] };
  const dir = dirname(file), name = basename(file);
  const stem = name.replace(/\.[^.]+$/, "");
  const companions: Companion[] = [], notTaken: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    if (!entry.isFile() || entry.name === name || !entry.name.startsWith(stem + ".")) continue;
    const ext = entry.name.slice(stem.length).toLowerCase();
    if (PATCHMASTER_PARTS.includes(ext)) companions.push({ name: entry.name, bytes: new Uint8Array(readFileSync(join(dir, entry.name))) });
    else notTaken.push(entry.name);
  }
  return { companions, notTaken };
}
