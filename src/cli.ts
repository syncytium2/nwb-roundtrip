#!/usr/bin/env node
// nwb-roundtrip: PatchMaster .dat and Axon .abf to NWB and back, byte for byte.
//
//   nwb-roundtrip convert FILE [-o OUT.nwb] --utc-offset -05:00 [--start YYYY-MM-DDTHH:MM:SS] [--gzip 4]
//   nwb-roundtrip restore FILE.nwb [-o OUT]
//   nwb-roundtrip describe FILE...      what convert would write: the series, their types and units, and what the file leaves unsaid
//   nwb-roundtrip verify FILE...        convert each to a temporary NWB, rebuild, compare; nothing is kept
//   nwb-roundtrip --version

import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { residualRanges } from "./byteMap.ts";
import { nwbToOriginal, planOf, sha256, toNwb, TOOL, VERSION } from "./nwb.ts";

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(name);
  return i < 0 ? undefined : args.splice(i, 2)[1];
};
const USAGE = `usage:
  ${TOOL} convert FILE [-o OUT.nwb] --utc-offset -05:00 [--start YYYY-MM-DDTHH:MM:SS] [--gzip 4]
  ${TOOL} restore FILE.nwb [-o OUT]
  ${TOOL} describe FILE...
  ${TOOL} verify FILE...
  ${TOOL} --version`;

if (args.includes("--version")) {
  console.log(`${TOOL} ${VERSION}`);
  process.exit(0);
}
const out = flag("-o");
const utcOffset = flag("--utc-offset");
const start = flag("--start");
const gzip = Number(flag("--gzip") ?? 4);
const [command, ...files] = args;
if (utcOffset !== undefined && !/^[+-]\d\d:\d\d$/.test(utcOffset)) {
  console.error(`--utc-offset wants the form -05:00, not "${utcOffset}"`);
  process.exit(2);
}
if (start !== undefined && !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?$/.test(start)) {
  console.error(`--start wants the form 2021-06-29T14:03:00, not "${start}"`);
  process.exit(2);
}
if (!command || files.length === 0 || !["convert", "restore", "verify", "describe"].includes(command) || !(gzip >= 0 && gzip <= 9)) {
  console.error(USAGE);
  process.exit(2);
}
const mb = (n: number) => `${(n / 1e6).toFixed(1)} MB`;

if (command === "describe") {
  console.log(`${TOOL} ${VERSION} describe: ${files.length} file(s)`);
  let failed = 0;
  for (const file of files) {
    try {
      const bytes = new Uint8Array(readFileSync(file));
      const plan = await planOf(bytes);
      const sampleBytes = plan.series.reduce((n, s) => n + s.segment.count * s.segment.bytesPerSample, 0);
      residualRanges(bytes.byteLength, plan.series.map((s) => s.segment));
      const kinds = new Map<string, number>();
      for (const s of plan.series) {
        const k = `${s.type} in ${s.unit}, ${s.dtype === "<h" ? "int16" : s.dtype === "<i" ? "int32" : s.dtype === "<f" ? "float32" : "float64"}, ${+s.rate.toPrecision(7)} Hz`;
        kinds.set(k, (kinds.get(k) ?? 0) + 1);
      }
      console.log(`${file}\n  ${plan.summary}\n  start: ${plan.start ?? "not in the file"}\n  ${plan.series.length} series; samples are ${sampleBytes} of ${bytes.byteLength} bytes (${(100 * sampleBytes / bytes.byteLength).toFixed(1)}%)`);
      for (const [k, n] of kinds) console.log(`    ${n} x ${k}`);
    } catch (e) {
      failed++;
      console.log(`${file}\n  cannot be converted: ${(e as Error).message}`);
    }
  }
  process.exit(failed ? 1 : 0);
} else if (command === "convert") {
  const [file] = files;
  if (utcOffset === undefined) {
    // NWB requires a time zone and PatchMaster stores none: it is asked for, never guessed
    console.error(`${TOOL}: say where the recording was made with --utc-offset, e.g. --utc-offset -05:00.\nNeither PatchMaster nor ABF stores a time zone with the acquisition computer's clock, and an NWB file without one is not valid.`);
    process.exit(2);
  }
  const to = out ?? file.replace(/\.(dat|abf)$/i, "") + ".nwb";
  if (existsSync(to)) {
    console.error(`${to} exists; it is not replaced. Name another with -o.`);
    process.exit(1);
  }
  const bytes = new Uint8Array(readFileSync(file));
  try {
    const r = await toNwb(bytes, to, { name: basename(file), utcOffset, start, gzip });
    console.log(`${TOOL} ${VERSION}: ${file} -> ${to}`);
    if (!r.startFromFile) console.log(`  the file does not say when it was recorded; start time ${r.start} as given`);
    else if (start !== undefined) console.log(`  --start was not used: the file says it began ${r.start}`);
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
      const r = await toNwb(bytes, to, { name: basename(file), gzip, placeholderStart: true });
      console.log(`ok    ${file}: ${r.format}, ${r.series} series, ${mb(bytes.byteLength)}, identical after the round trip (SHA-256 ${r.rebuiltSha256.slice(0, 16)}…)`);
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
