// Which files of a list are the parts of a PatchMaster recording left unbundled: the rule of src/companions.ts, for
// files a person handed over (the page) and not found in a folder. NAME.dat's parts are NAME.pul, NAME.pgf ... ;
// any other file is not taken, and is named so that the person knows.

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

/** The parts of the recording `name` among `others`, by the same rule whether they came from a folder or a person. */
export function partsAmong(name: string, bytes: Uint8Array, others: { name: string; bytes: () => Uint8Array }[]): Beside {
  if (!isUnbundledDat(bytes)) return { companions: [], notTaken: [] };
  const stem = name.replace(/\.[^.]+$/, "");
  const companions: Companion[] = [], notTaken: string[] = [];
  for (const o of [...others].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    if (o.name === name || !o.name.startsWith(stem + ".")) continue;
    const ext = o.name.slice(stem.length).toLowerCase();
    if (PATCHMASTER_PARTS.includes(ext)) companions.push({ name: o.name, bytes: o.bytes() });
    else notTaken.push(o.name);
  }
  return { companions, notTaken };
}
