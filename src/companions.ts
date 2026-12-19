// The other files of a recording that is more than one file, found on disk.
//
// PatchMaster writes a finished recording as one .dat (a bundle). A recording it did not finish (a crash) is left as
// NAME.dat with its trees in separate files beside it. Those are found here by name: the same folder, the same NAME,
// and one of the extensions PatchMaster gives the parts of a recording (src/parts.ts). Any other file named NAME.* is
// not taken, and is reported so that the person converting knows.

import { readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { partsAmong, type Beside } from "./parts.ts";

export { PATCHMASTER_PARTS, type Beside } from "./parts.ts";

export function companionsBeside(file: string, bytes: Uint8Array): Beside {
  const dir = dirname(file);
  const others = readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile())
    .map((e) => ({ name: e.name, bytes: () => new Uint8Array(readFileSync(join(dir, e.name))) }));
  return partsAmong(basename(file), bytes, others);
}
