#!/usr/bin/env node
// nwb-roundtrip: PatchMaster .dat to NWB and back, byte for byte.
//
//   nwb-roundtrip convert FILE.dat [-o OUT.nwb] [--utc-offset -05:00] [--gzip 4]
//   nwb-roundtrip restore FILE.nwb [-o OUT]
//   nwb-roundtrip verify FILE.dat...        convert each to a temporary NWB, rebuild, compare; nothing is kept
//   nwb-roundtrip --version

import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { datToNwb, nwbToOriginal, sha256, TOOL, VERSION } from "./nwb.ts";

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(name);
  return i < 0 ? undefined : args.splice(i, 2)[1];
};
const USAGE = `usage:
  ${TOOL} convert FILE.dat [-o OUT.nwb] [--utc-offset -05:00] [--gzip 4]
  ${TOOL} restore FILE.nwb [-o OUT]
  ${TOOL} verify FILE.dat...
  ${TOOL} --version`;

if (args.includes("--version")) {
  console.log(`${TOOL} ${VERSION}`);
  process.exit(0);
}
const out = flag("-o");
const utcOffset = flag("--utc-offset");
const gzip = Number(flag("--gzip") ?? 4);
const [command, ...files] = args;
if (utcOffset !== undefined && !/^[+-]\d\d:\d\d$/.test(utcOffset)) {
  console.error(`--utc-offset wants the form -05:00, not "${utcOffset}"`);
  process.exit(2);
}
if (!command || files.length === 0 || !["convert", "restore", "verify"].includes(command) || !(gzip >= 0 && gzip <= 9)) {
  console.error(USAGE);
  process.exit(2);
}
const mb = (n: number) => `${(n / 1e6).toFixed(1)} MB`;

if (command === "convert") {
  const [file] = files;
  if (utcOffset === undefined) {
    // NWB requires a time zone and PatchMaster stores none: it is asked for, never guessed
    console.error(`${TOOL}: say where the recording was made with --utc-offset, e.g. --utc-offset -05:00.\nPatchMaster stores the acquisition computer's clock with no time zone, and an NWB file without one is not valid.`);
    process.exit(2);
  }
  const to = out ?? file.replace(/\.dat$/i, "") + ".nwb";
  if (existsSync(to)) {
    console.error(`${to} exists; it is not replaced. Name another with -o.`);
    process.exit(1);
  }
  const bytes = new Uint8Array(readFileSync(file));
  try {
    const r = await datToNwb(bytes, to, { name: basename(file), utcOffset, gzip });
    console.log(`${TOOL} ${VERSION}: ${file} -> ${to}`);
    console.log(`  ${r.series} series, ${r.samples} samples; ${r.residualBytes} bytes of headers and the rest kept verbatim`);
    console.log(`  original ${mb(bytes.byteLength)}, NWB ${mb(r.nwbBytes)}`);
    console.log(`  rebuilt from the NWB and compared: identical, SHA-256 ${r.rebuiltSha256}`);
  } catch (e) {
    rmSync(to, { force: true });
    console.error(`${TOOL}: ${(e as Error).message}`);
    process.exit(1);
  }
} else if (command === "restore") {
  const [file] = files;
  const r = await nwbToOriginal(file);
  const to = out ?? r.name;
  if (existsSync(to)) {
    console.error(`${to} exists; it is not replaced. Name another with -o.`);
    process.exit(1);
  }
  const got = sha256(r.bytes);
  if (got !== r.map.original.sha256) {
    console.error(`${TOOL}: the file rebuilt from ${file} has SHA-256 ${got}, not the original's ${r.map.original.sha256}. Nothing was written.`);
    process.exit(1);
  }
  writeFileSync(to, r.bytes);
  console.log(`${TOOL} ${VERSION}: ${file} -> ${to} (${r.bytes.byteLength} bytes, SHA-256 ${got}, as recorded for the original)`);
} else {
  const dir = mkdtempSync(join(tmpdir(), "nwb-roundtrip-"));
  let failed = 0;
  console.log(`${TOOL} ${VERSION} verify: ${files.length} file(s)`);
  for (const file of files) {
    const to = join(dir, "check.nwb");
    try {
      const bytes = new Uint8Array(readFileSync(file));
      const r = await datToNwb(bytes, to, { name: basename(file), gzip });
      console.log(`ok    ${file}: ${r.series} series, ${mb(bytes.byteLength)}, identical after the round trip (SHA-256 ${r.rebuiltSha256.slice(0, 16)}…)`);
    } catch (e) {
      failed++;
      console.log(`FAIL  ${file}: ${(e as Error).message}`);
    }
    rmSync(to, { force: true });
  }
  rmSync(dir, { recursive: true, force: true });
  console.log(`${files.length - failed} of ${files.length} identical after the round trip`);
  process.exit(failed ? 1 : 0);
}
