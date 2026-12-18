#!/usr/bin/env node
// nwb-roundtrip: PatchMaster .dat and Axon .abf to NWB and back, byte for byte.
//
//   nwb-roundtrip convert FILE [-o OUT.nwb] --utc-offset -05:00 [--start YYYY-MM-DDTHH:MM:SS] [--gzip 4]
//       [--subject-id ID] [--species "Mus musculus"] [--sex M|F|U|O] [--age P60D] [--cell-id ID | --cell-id ELECTRODE=ID ...]
//   nwb-roundtrip restore FILE.nwb [-o OUT]
//   nwb-roundtrip describe FILE...      what convert would write: the series, their types and units, and what the file leaves unsaid
//   nwb-roundtrip verify FILE... [--report REPORT.md]        convert each to a temporary NWB, rebuild, compare; nothing is kept
//   nwb-roundtrip --version
//
// A PatchMaster recording left unbundled by a crash (NAME.dat with NAME.pul, NAME.pgf, NAME.amp ... beside it) is named
// by its .dat: the files beside it go into the same NWB file, and restore writes them all back, into the folder -o names.

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { residualRanges } from "./byteMap.ts";
import { companionsBeside } from "./companions.ts";
import { nwbToOriginal, planOf, sha256, toNwb, TOOL, VERSION } from "./nwb.ts";

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(name);
  return i < 0 ? undefined : args.splice(i, 2)[1];
};
const USAGE = `usage:
  ${TOOL} convert FILE [-o OUT.nwb] --utc-offset -05:00 [--start YYYY-MM-DDTHH:MM:SS] [--gzip 4]
      [--subject-id ID] [--species "Mus musculus"] [--sex M|F|U|O] [--age P60D]
      [--cell-id ID | --cell-id ELECTRODE=ID ...]     written as given; left out when not given
  ${TOOL} restore FILE.nwb [-o OUT]
  ${TOOL} describe FILE...
  ${TOOL} verify FILE... [--report REPORT.md]
  ${TOOL} --version
A PatchMaster recording left as separate files by a crash: name its .dat; the .pul, .pgf, .amp and other parts beside
it are converted with it into the one NWB file, and restore writes them all into the folder -o names (default: here).`;

if (args.includes("--version")) {
  console.log(`${TOOL} ${VERSION}`);
  process.exit(0);
}
const out = flag("-o");
const utcOffset = flag("--utc-offset");
const start = flag("--start");
const report = flag("--report");
const gzip = Number(flag("--gzip") ?? 4);
const subject = { id: flag("--subject-id"), species: flag("--species"), sex: flag("--sex"), age: flag("--age") };
const cellIdArgs: string[] = [];
for (let c = flag("--cell-id"); c !== undefined; c = flag("--cell-id")) cellIdArgs.push(c);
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
      const beside = companionsBeside(file, bytes);
      const plan = await planOf(bytes, beside.companions);
      const sampleBytes = plan.series.reduce((n, s) => n + s.segment.count * s.segment.bytesPerSample, 0);
      residualRanges(bytes.byteLength, plan.series.map((s) => s.segment));
      const kinds = new Map<string, number>();
      for (const s of plan.series) {
        const k = `${s.type} in ${s.unit}, ${s.dtype === "<h" ? "int16" : s.dtype === "<i" ? "int32" : s.dtype === "<f" ? "float32" : "float64"}, ${+s.rate.toPrecision(7)} Hz`;
        kinds.set(k, (kinds.get(k) ?? 0) + 1);
      }
      console.log(`${file}\n  ${plan.summary}\n  start: ${plan.start ?? "not in the file"}\n  ${plan.series.length} series; samples are ${sampleBytes} of ${bytes.byteLength} bytes (${(100 * sampleBytes / bytes.byteLength).toFixed(1)}%)`);
      for (const [k, n] of kinds) console.log(`    ${n} x ${k}`);
      if (plan.stimulus?.length) console.log(`  ${plan.stimulus.length} command series made from the epoch table`);
      for (const a of plan.annotations ?? []) console.log(`  ${a.times.length} tag(s)`);
      for (const c of beside.companions) console.log(`  with it, kept whole: ${c.name}, ${c.bytes.byteLength} bytes`);
      for (const n of beside.notTaken) console.log(`  not taken (not a part of a PatchMaster recording): ${n}`);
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
    const beside = companionsBeside(file, bytes);
    // a cell ID belongs to an electrode: bare when the file has one, ELECTRODE=ID when it has several
    let cellIds: Record<string, string> | undefined;
    if (cellIdArgs.length) {
      const electrodes = (await planOf(bytes, beside.companions)).electrodes.map((e) => e.name);
      cellIds = {};
      for (const a of cellIdArgs) {
        const eq = a.indexOf("=");
        const named = eq > 0 && electrodes.includes(a.slice(0, eq));
        if (named) cellIds[a.slice(0, eq)] = a.slice(eq + 1);
        else if (electrodes.length === 1) cellIds[electrodes[0]] = a;
        else throw new Error(`this file has ${electrodes.length} electrodes (${electrodes.join(", ")}); say which cell is whose: --cell-id ${electrodes[0]}=ID`);
      }
    }
    const r = await toNwb(bytes, to, { name: basename(file), utcOffset, start, gzip, subject, cellIds, companions: beside.companions });
    console.log(`${TOOL} ${VERSION}: ${file} -> ${to}`);
    if (r.companions.length) console.log(`  a recording PatchMaster did not finish: ${r.companions.length} file(s) beside the .dat are in the NWB file whole`);
    for (const n of beside.notTaken) console.log(`  not taken (not a part of a PatchMaster recording): ${n}`);
    if (!r.startFromFile) console.log(`  the file does not say when it was recorded; start time ${r.start} as given`);
    else if (start !== undefined) console.log(`  --start was not used: the file says it began ${r.start}`);
    console.log(`  ${r.series} series, ${r.samples} samples; ${r.residualBytes} bytes of headers and the rest kept verbatim`);
    const given = [subject.id && "subject ID", subject.species && "species", subject.sex && "sex", subject.age && "age", cellIds && "cell ID"].filter(Boolean);
    console.log(given.length ? `  written as given: ${given.join(", ")}` : `  no subject or cell ID given: none is written (DANDI asks for both)`);
    console.log(`  original ${mb(bytes.byteLength)}, NWB ${mb(r.nwbBytes)}`);
    console.log(`  rebuilt from the NWB and compared: identical, SHA-256 ${r.rebuiltSha256}`);
    for (const c of r.companions) console.log(`  ${c.name}: ${c.size} bytes, rebuilt from the NWB and compared: identical, SHA-256 ${c.sha256}`);
  } catch (e) {
    rmSync(to, { force: true });
    console.error(`${TOOL}: ${(e as Error).message}`);
    process.exit(1);
  }
} else if (command === "restore") {
  const [file] = files;
  const r = await nwbToOriginal(file);
  if (r.companions.length) {
    // a recording of several files: all of them, under their own names, into one folder
    const dir = out ?? ".";
    const all = [{ name: r.name, bytes: r.bytes, sha256: r.map.original.sha256 }, ...r.companions];
    for (const x of all) {
      if (existsSync(join(dir, x.name))) {
        console.error(`${join(dir, x.name)} exists; it is not replaced. Name another folder with -o.`);
        process.exit(1);
      }
      const got = sha256(x.bytes);
      if (got !== x.sha256) {
        console.error(`${TOOL}: ${x.name} rebuilt from ${file} has SHA-256 ${got}, not the original's ${x.sha256}. Nothing was written.`);
        process.exit(1);
      }
    }
    mkdirSync(dir, { recursive: true });
    console.log(`${TOOL} ${VERSION}: ${file} -> ${all.length} files in ${dir}`);
    for (const x of all) {
      writeFileSync(join(dir, x.name), x.bytes, { flag: "wx" });
      console.log(`  ${x.name} (${x.bytes.byteLength} bytes, SHA-256 ${x.sha256}, as recorded for the original)`);
    }
    process.exit(0);
  }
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
  // The demonstration: each file to NWB, the NWB file closed, the original rebuilt from the NWB file alone and written
  // to disk, and the two files' SHA-256 compared. Nothing is kept but the report.
  const dir = mkdtempSync(join(tmpdir(), "nwb-roundtrip-"));
  let failed = 0;
  const rows: string[] = [];
  let totalBytes = 0;
  console.log(`${TOOL} ${VERSION} verify: ${files.length} file(s)`);
  for (const file of files) {
    const to = join(dir, "check.nwb"), again = join(dir, "restored");
    let row: string;
    try {
      const bytes = new Uint8Array(readFileSync(file));
      const before = sha256(bytes);
      totalBytes += bytes.byteLength;
      const { companions } = companionsBeside(file, bytes);
      const r = await toNwb(bytes, to, { name: basename(file), gzip, placeholderStart: true, companions });
      const back = await nwbToOriginal(to);
      writeFileSync(again, back.bytes);
      const after = sha256(new Uint8Array(readFileSync(again)));
      // the other files of an unbundled recording: each written to disk from the NWB file, read back and compared
      let others = back.companions.length === companions.length;
      for (const c of companions) {
        totalBytes += c.bytes.byteLength;
        const got = back.companions.find((b) => b.name === c.name);
        if (got) writeFileSync(again, got.bytes);
        const ok = !!got && sha256(new Uint8Array(readFileSync(again))) === sha256(c.bytes);
        others &&= ok;
        console.log(`      ${ok ? "ok   " : "FAIL "} ${c.name}: ${c.bytes.byteLength} bytes, ${ok ? "identical after the round trip" : "NOT identical"}`);
      }
      const same = after === before && others;
      if (!same) failed++;
      console.log(`${same ? "ok   " : "FAIL "} ${file}: ${r.format}, ${r.series} series, ${mb(bytes.byteLength)}, ${same ? "identical after the round trip" : "NOT identical"} (SHA-256 ${before.slice(0, 16)}… -> ${after.slice(0, 16)}…)`);
      row = `| ${basename(file)}${companions.length ? ` with ${companions.map((c) => c.name).join(", ")} (each compared)` : ""} | ${r.format} | ${bytes.byteLength} | ${r.series} | ${((100 * r.sampleBytes) / bytes.byteLength).toFixed(1)}% | \`${before}\` | ${same ? "identical" : `**DIFFERENT**: \`${after}\``} |`;
    } catch (e) {
      failed++;
      console.log(`FAIL  ${file}: ${(e as Error).message}`);
      row = `| ${basename(file)} | | | | | | **failed**: ${(e as Error).message.replace(/\|/g, "/").slice(0, 200)} |`;
    }
    rows.push(row);
    rmSync(to, { force: true });
    rmSync(again, { force: true });
  }
  rmSync(dir, { recursive: true, force: true });
  const summary = `${files.length - failed} of ${files.length} identical after the round trip`;
  console.log(summary);
  if (report) {
    writeFileSync(report, [
      "# Round-trip demonstration",
      "",
      `${TOOL} ${VERSION}, Node ${process.version}, ${new Date().toISOString().slice(0, 10)}. **${summary}** (${mb(totalBytes)} in all).`,
      "",
      "For each file: it was converted to NWB and the NWB file closed; the original was then rebuilt from the NWB file alone",
      "and written to disk; the SHA-256 of the rebuilt file was compared with the SHA-256 of the original. \"Identical\" means",
      "the two are equal, so the files are the same byte for byte. \"In series\" is the share of the original's bytes that are",
      "samples of an NWB series any NWB reader sees; the rest (headers and the like) is carried verbatim.",
      "",
      `To repeat it on the same files or your own: \`${TOOL} verify FILE... --report REPORT.md\`. To check a converted file without`,
      "this program: `python tools/restore_check.py FILE.nwb ORIGINAL` rebuilds the original with h5py alone.",
      "",
      "| File | Format | Bytes | Series | In series | SHA-256 of the original | Rebuilt from the NWB file |",
      "|---|---|---|---|---|---|---|",
      ...rows, "",
    ].join("\n"));
    console.log(`report: ${report}`);
  }
  process.exit(failed ? 1 : 0);
}
