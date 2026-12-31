#!/usr/bin/env node
// nwb-roundtrip: PatchMaster .dat and Axon .abf to NWB and back, byte for byte.
//
//   nwb-roundtrip convert FILE [-o OUT.nwb] (--utc-offset -05:00 | --time-zone America/New_York) [--start YYYY-MM-DDTHH:MM:SS] [--gzip 4]
//   nwb-roundtrip convert FILE... [--out-dir FOLDER] [--utc-offset .. | --time-zone ..] [--fixes FIXES.json]     a batch: scanned first
//   nwb-roundtrip scan FILE... [-o FIXES.json]     what each file needs from you before it can be converted, and the choices
//       [--subject-id ID] [--species "Mus musculus"] [--sex M|F|U|O] [--age P60D] [--cell-id ID | --cell-id ELECTRODE=ID ...]
//   nwb-roundtrip restore FILE.nwb [-o OUT]
//   nwb-roundtrip export FILE.nwb... [--out-dir FOLDER]     ABF files made from any NWB file, for programs that read ABF; not originals
//   nwb-roundtrip describe FILE...      what convert would write: the series, their types and units, and what the file leaves unsaid
//   nwb-roundtrip verify FILE... [--report REPORT.md]        convert each to a temporary NWB, rebuild, compare; nothing is kept
//   nwb-roundtrip --version
//
// A PatchMaster recording left unbundled by a crash (NAME.dat with NAME.pul, NAME.pgf, NAME.amp ... beside it) is named
// by its .dat: the files beside it go into the same NWB file, and restore writes them all back, into the folder -o names.

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { residualRanges } from "./byteMap.ts";
import { OFFSET, START, acceptedAsIs, describePairs, isTimeZone, layouts, report as scanReport, resolve as settle, scan, type FileFacts, type LayoutFix, type Scanned } from "./batch.ts";
import { canPair, layoutOf, type Pair } from "./pairing.ts";
import { companionsBeside } from "./companions.ts";
import type { ExportChoices } from "./exportAbf.ts";
import { REVIEW_MARK, reviewPage } from "./reviewPage.ts";
import { exportAll, readAnswers, type Answer, type UnlabeledGroup } from "./unlabeled.ts";
import { readIcephys } from "./nwbRead.ts";
import { nwbToOriginal, planOf, sha256, toNwb, TOOL, VERSION } from "./nwb.ts";

/** How a report names a format. */
const FORMAT_NAMES: Record<string, string> = { abf1: "ABF 1", abf2: "ABF 2", "patchmaster-bundle": "PatchMaster, one `.dat`", "patchmaster-unbundled": "PatchMaster, separate files" };

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(name);
  return i < 0 ? undefined : args.splice(i, 2)[1];
};
const USAGE = `usage:
  ${TOOL} convert FILE [-o OUT.nwb] (--utc-offset -05:00 | --time-zone America/New_York)
      [--start YYYY-MM-DDTHH:MM:SS] [--gzip 4]
  ${TOOL} convert FILE... [--out-dir FOLDER] [--utc-offset .. | --time-zone ..] [--fixes FIXES.json]
      a batch: every file is scanned first, and nothing is converted until each flag has your choice
      pairing (ABF): --unpaired | --response-channel NAME (--stimulus-command NAME | --stimulus-channel NAME) | --pairs JSON
  ${TOOL} scan FILE... [-o FIXES.json]
      what each file needs from you (a time zone always; a date, or a choice, for some), with the options
      [--subject-id ID] [--species "Mus musculus"] [--sex M|F|U|O] [--age P60D]
      [--cell-id ID | --cell-id ELECTRODE=ID ...]     written as given; left out when not given
  ${TOOL} restore FILE.nwb [-o OUT]
  ${TOOL} export FILE.nwb... [--out-dir FOLDER]
      ABF files made from any NWB file, for programs that read ABF. They are new files, not originals, and say so.
      It asks only what the file leaves open: [--samples integers|floats] [--short-sweeps keep|leave-out]
      [--stored-unit "KEY=mV" ... | --units-as-stated] [--link-by-name | --no-link]
      Series that may be recordings and are not labeled are drawn on a review page, where you say what each is:
      [--answers ANSWERS.json ... | --unlabeled leave-out]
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
const timeZone = flag("--time-zone");
const fixesFile = flag("--fixes");
const outDir = flag("--out-dir");
const pairsJson = flag("--pairs");
const responseChannel = flag("--response-channel");
const stimulusCommand = flag("--stimulus-command");
const stimulusChannel = flag("--stimulus-channel");
const unpairedAt = args.indexOf("--unpaired");
const unpaired = unpairedAt >= 0;
if (unpaired) args.splice(unpairedAt, 1);
const fail = (message: string): never => {
  console.error(`${TOOL}: ${message}`);
  process.exit(2);
};
const start = flag("--start");
const report = flag("--report");
const gzip = Number(flag("--gzip") ?? 4);
const subject = { id: flag("--subject-id"), species: flag("--species"), sex: flag("--sex"), age: flag("--age") };
const cellIdArgs: string[] = [];
for (let c = flag("--cell-id"); c !== undefined; c = flag("--cell-id")) cellIdArgs.push(c);
const lone = (name: string) => { const i = args.indexOf(name); if (i >= 0) args.splice(i, 1); return i >= 0; };
const samples = flag("--samples"), shortSweeps = flag("--short-sweeps");
const unitsAsStated = lone("--units-as-stated"), linkByName = lone("--link-by-name"), noLink = lone("--no-link");
const unlabeled = flag("--unlabeled");
const answerFiles: string[] = [];
for (let a = flag("--answers"); a !== undefined; a = flag("--answers")) answerFiles.push(a);
const storedUnits: string[] = [];
for (let u = flag("--stored-unit"); u !== undefined; u = flag("--stored-unit")) storedUnits.push(u);
const [command, ...files] = args;
const notKnown = args.find((x) => /^--?[a-zA-Z]/.test(x));
if (notKnown !== undefined) fail(`there is no option ${notKnown}, or it was given twice; a file of that name is given as ./${notKnown}`);
if (utcOffset !== undefined && !OFFSET.test(utcOffset)) {
  console.error(`--utc-offset wants the form -05:00, not "${utcOffset}"`);
  process.exit(2);
}
if (utcOffset !== undefined && timeZone !== undefined) fail("give --utc-offset or --time-zone, not both");
let pairsForAll: Pair[] | undefined;
if (pairsJson !== undefined) {
  try {
    pairsForAll = JSON.parse(pairsJson) as Pair[];
    if (!Array.isArray(pairsForAll)) throw new Error("not a list");
  } catch (e) {
    fail(`--pairs wants a JSON list such as '[{"response_channel_name": "IN 0", "stimulus_command": "Cmd 0"}]': ${(e as Error).message}`);
  }
}
if (responseChannel !== undefined) {
  if (pairsForAll !== undefined) fail("give --pairs or --response-channel, not both");
  if ((stimulusCommand === undefined) === (stimulusChannel === undefined)) fail("--response-channel wants --stimulus-command NAME or --stimulus-channel NAME, one of them");
  pairsForAll = [{ response_channel_name: responseChannel, ...(stimulusCommand !== undefined ? { stimulus_command: stimulusCommand } : { stimulus_channel_name: stimulusChannel }) }];
} else if (stimulusCommand !== undefined || stimulusChannel !== undefined) fail("a stimulus wants its response: --response-channel NAME");
if (unpaired && pairsForAll !== undefined) fail("--unpaired and a pairing cannot both be given");
if (timeZone !== undefined && !isTimeZone(timeZone)) fail(`--time-zone wants a name such as America/New_York, not "${timeZone}"`);
if (start !== undefined && !START.test(start)) {
  console.error(`--start wants the form 2021-06-29T14:03:00, not "${start}"`);
  process.exit(2);
}
if (!command || files.length === 0 || !["convert", "scan", "restore", "export", "verify", "describe"].includes(command) || !(gzip >= 0 && gzip <= 9)) {
  console.error(USAGE);
  process.exit(2);
}
const mb = (n: number) => `${(n / 1e6).toFixed(1)} MB`;

if (command === "export") {
  if (samples !== undefined && samples !== "integers" && samples !== "floats") fail(`--samples is integers or floats, not "${samples}"`);
  if (shortSweeps !== undefined && shortSweeps !== "keep" && shortSweeps !== "leave-out") fail(`--short-sweeps is keep or leave-out, not "${shortSweeps}"`);
  if (unitsAsStated && storedUnits.length) fail("give --stored-unit or --units-as-stated, not both");
  if (linkByName && noLink) fail("give --link-by-name or --no-link, not both");
  if (storedUnits.some((u) => !/^.+=\w+$/.test(u))) fail('--stored-unit wants "KEY=mV", the key as the question gives it');
  if (unlabeled !== undefined && unlabeled !== "leave-out") fail(`--unlabeled is leave-out, not "${unlabeled}"; to export them, say what they are with --answers`);
  const answered = new Map<string, Map<string, Answer>>();
  for (const a of answerFiles) {
    try {
      const { sha256: of, answers } = readAnswers(readFileSync(a, "utf8"));
      if (answered.has(of)) throw new Error("another file of answers is for the same NWB file");
      answered.set(of, answers);
    } catch (e) { fail(`--answers ${a}: ${(e as Error).message}`); }
  }
  const choices: ExportChoices = {
    ...(samples ? { samples: samples as "integers" | "floats" } : {}), ...(shortSweeps ? { shortSweeps: shortSweeps as "keep" | "leave-out" } : {}),
    ...(unitsAsStated ? { units: "as-stated" as const } : storedUnits.length ? { units: Object.fromEntries(storedUnits.map((u) => [u.slice(0, u.lastIndexOf("=")), u.slice(u.lastIndexOf("=") + 1)])) } : {}),
    ...(linkByName ? { links: "by-name" as const } : noLink ? { links: "none" as const } : {}),
  };
  // as with convert: every file is looked at before anything is written, and an open question in any stops them all
  const used = new Set<string>();
  // the graphs a person answers from: a page beside where the ABF files will go, replaced only when this tool wrote it
  const draw = (file: string, hash: string, groups: UnlabeledGroup[]): string => {
    const to = join(outDir ?? dirname(file), `${basename(file).replace(/\.nwb$/i, "")}-review.html`);
    if (existsSync(to) && !readFileSync(to, "utf8").includes(REVIEW_MARK)) throw new Error(`${to} exists and is not a review page of this tool; it is not replaced`);
    if (outDir !== undefined) mkdirSync(outDir, { recursive: true });
    writeFileSync(to, reviewPage(groups, { file: basename(file), sha256: hash }, { name: TOOL, version: VERSION }));
    return to;
  };
  const look = async (file: string) => {
    const nwb = await readIcephys(file);
    try {
      const hash = sha256(new Uint8Array(readFileSync(file)));
      used.add(hash);
      return { hash, holdsOriginal: nwb.holdsOriginal, ...exportAll(nwb, { name: basename(file), sha256: hash }, choices, answered.get(hash) ?? new Map(), unlabeled === "leave-out", { name: TOOL, version: VERSION }) };
    } catch (e) {
      if (nwb.holdsOriginal) (e as Error).message += `\n  this NWB file holds its original recording: "${TOOL} restore ${file}" gives that back, byte for byte`;
      throw e;
    }
  };
  let open = 0, failed = 0, drawn = 0;
  for (const file of files) {
    try {
      const r = await look(file);
      if ("questions" in r) {
        open++;
        console.error(`${file}`);
        for (const q of r.questions) console.error(`  FLAG    ${q.flag}: ${q.says}\n${q.options.map((o) => `      - ${o}`).join("\n")}`);
        if (r.groups.length) { console.error(`  GRAPHS  ${resolve(draw(file, r.hash, r.groups))}\n      open it in a browser; it shows the recording, and sends nothing anywhere`); drawn++; }
        continue;
      }
      const dir = outDir ?? dirname(file);
      for (const x of r.files) for (const n of [x.name, x.name.replace(/abf$/, "json")]) if (existsSync(join(dir, n))) throw new Error(`${join(dir, n)} exists; it is not replaced`);
    } catch (e) {
      failed++;
      console.error(`${file}\n  cannot be exported: ${(e as Error).message}`);
    }
  }
  for (const [i, of] of [...answered.keys()].entries()) if (!used.has(of) && !failed) { failed++; console.error(`${answerFiles[i]}\n  these answers are for another NWB file (SHA-256 ${of})`); }
  if (open || failed) {
    console.error(`${TOOL} ${VERSION}: no ABF was written${drawn ? "; only the review page was" : ""}.${open ? ` ${open} of ${files.length} file(s) need your choice first; the options are above.` : ""}`);
    process.exit(2);
  }
  const dir = (file: string) => outDir ?? dirname(file);
  if (outDir !== undefined) mkdirSync(outDir, { recursive: true });
  for (const file of files) {
    const r = await look(file);
    if ("questions" in r) continue;
    for (const x of r.files) {
      writeFileSync(join(dir(file), x.name), x.bytes, { flag: "wx" });
      writeFileSync(join(dir(file), x.name.replace(/abf$/, "json")), JSON.stringify(x.about, null, 2) + "\n", { flag: "wx" });
    }
    console.log(`${TOOL} ${VERSION}: ${file} -> ${r.files.length} ABF file(s) in ${dir(file)}, each with a .json that says what is in it`);
    console.log(`  made from the NWB file; not originals. Samples: ${[...new Set(r.files.map((x) => x.about.samples))].join("; ")}`);
    if (r.holdsOriginal) console.log(`  this NWB file holds its original recording: "${TOOL} restore ${file}" gives that back, byte for byte`);
    for (const l of r.leftOut.slice(0, 10)) console.log(`  left out: ${l}`);
    if (r.leftOut.length > 10) console.log(`  left out: ${r.leftOut.length - 10} more`);
  }
  process.exit(0);
} else if (command === "describe") {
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
} else if (command === "convert" || command === "scan") {
  // Every file is looked at before any is converted. What a file needs from a person (a time zone, a date, a choice
  // about a file that cannot be converted or an output that exists) is a flag; each flag needs a fix, from the command
  // line or the fixes file, and until every one has its fix nothing is written.
  const batch = files.length > 1;
  if (command === "convert" && batch && out !== undefined) fail("-o names one NWB file; for several recordings use --out-dir FOLDER");
  if (batch && start !== undefined) fail("--start is one recording's; for several, give each its start in the fixes file (scan FILE... -o FIXES.json)");
  if (batch && cellIdArgs.length) fail("--cell-id is one recording's; convert the recordings of different cells one at a time");
  let fixes: Scanned[] | undefined;
  let layoutFixes: LayoutFix[] | undefined;
  if (fixesFile !== undefined) {
    try {
      const read = JSON.parse(readFileSync(fixesFile, "utf8")) as { files: Scanned[]; layouts?: LayoutFix[] };
      fixes = read.files;
      layoutFixes = read.layouts;
      if (!Array.isArray(fixes)) throw new Error("no \"files\" list");
    } catch (e) {
      fail(`${fixesFile} is not a fixes file: ${(e as Error).message}`);
    }
  }
  const facts: FileFacts[] = [];
  for (const file of files) {
    const nwb = command === "convert" && !batch && out !== undefined ? out
      : join(outDir ?? dirname(file), basename(file).replace(/\.(dat|abf)$/i, "") + ".nwb");
    const fact: FileFacts = { file: resolve(file), out: resolve(nwb), outExists: existsSync(nwb), start: null, acceptedAsIs: [] };
    try {
      const bytes = new Uint8Array(readFileSync(file));
      const plan = await planOf(bytes, companionsBeside(file, bytes).companions);
      residualRanges(bytes.byteLength, plan.series.map((s) => s.segment));
      fact.start = plan.start;
      fact.acceptedAsIs = acceptedAsIs(plan);
      if (canPair(plan.pairing)) [fact.pairingFacts, fact.layout] = [plan.pairing, layoutOf(plan.pairing)];
    } catch (e) {
      fact.error = (e as Error).message;
    }
    facts.push(fact);
  }
  const scanned = scan(facts, { utcOffset, timeZone, start, unpaired, pairs: pairsForAll }, fixes, undefined, layoutFixes);
  const resolved = scanned.map(settle);
  const open = resolved.filter((r) => "unsettled" in r).length;
  if (command === "scan") {
    console.log(`${TOOL} ${VERSION} scan: ${files.length} file(s), ${open} with a flag that has no fix`);
    console.log(scanReport(scanned));
    if (out !== undefined) {
      if (existsSync(out)) fail(`${out} exists; it is not replaced.`);
      writeFileSync(out, JSON.stringify({
        tool: TOOL, version: VERSION, made: new Date().toISOString(),
        how: "For each flag, replace \"fix\": null with one of its options, then: " + TOOL + " convert FILE... --fixes THIS.json. A choice for every file can be given on the command line instead (--utc-offset, --time-zone, --unpaired). A fix under \"layouts\" is the pairing for every file with those channels and commands; a file's own fix comes first.",
        layouts: layouts(scanned),
        files: scanned,
      }, (key, value) => (key === "pairingFacts" ? undefined : value), 2) + "\n");
      console.log(`fixes file to fill in: ${out}`);
    }
    process.exit(open ? 1 : 0);
  }
  if (open) {
    console.error(`${TOOL} ${VERSION}: nothing was converted. ${open} of ${files.length} file(s) ${open === 1 ? "has a flag that needs" : "have flags that need"} your choice first.`);
    console.error(scanReport(scanned));
    console.error(batch
      ? `Choose for every file on the command line (--utc-offset -05:00, or --time-zone America/New_York), or for each file: ${TOOL} scan FILE... -o FIXES.json, fill it in, then ${TOOL} convert FILE... --fixes FIXES.json`
      : facts[0].error !== undefined ? "" : `Choose on the command line: --utc-offset -05:00, or --time-zone America/New_York${facts[0].pairingFacts ? "; and --unpaired, or --response-channel NAME with --stimulus-command NAME or --stimulus-channel NAME (several pairs: --pairs JSON)" : ""}${facts[0].start === null && !facts[0].error ? ", and --start YYYY-MM-DDTHH:MM:SS" : ""}${facts[0].outExists ? ", and -o OTHER.nwb" : ""}.`);
    process.exit(2);
  }
  if (outDir !== undefined) mkdirSync(outDir, { recursive: true });
  let failed = 0, done = 0, skipped = 0;
  for (let i = 0; i < files.length; i++) {
    const file = files[i], r = resolved[i];
    if ("unsettled" in r) continue;
    if (r.skip) {
      skipped++;
      console.log(`${file}: ${r.why}`);
      continue;
    }
    const to = r.out;
    if (existsSync(to)) {
      failed++;
      console.error(`${to} exists; it is not replaced.`);
      continue;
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
      const conv = await toNwb(bytes, to, { name: basename(file), utcOffset: r.utcOffset, timeZone: r.timeZone, start: r.start, gzip, subject, cellIds, pairs: r.pairs, companions: beside.companions });
      console.log(`${TOOL} ${VERSION}: ${file} -> ${to}`);
      if (r.pairs) console.log(`  paired, as you stated: ${describePairs(r.pairs)}`);
      else if (scanned[i].flags.some((g) => g.flag === "unpaired")) console.log("  no stimulus is paired with a response, as you chose");
      console.log(`  times as UTC${r.utcOffset}, as you chose${r.timeZone ? ` (${r.timeZone} on that date)` : ""}`);
      if (conv.companions.length) console.log(`  a recording PatchMaster did not finish: ${conv.companions.length} file(s) beside the .dat are in the NWB file whole`);
      for (const n of beside.notTaken) console.log(`  not taken (not a part of a PatchMaster recording): ${n}`);
      if (!conv.startFromFile) console.log(`  the file does not say when it was recorded; start time ${conv.start} as given`);
      else if (start !== undefined) console.log(`  --start was not used: the file says it began ${conv.start}`);
      console.log(`  ${conv.series} series, ${conv.samples} samples; ${conv.residualBytes} bytes of headers and the rest kept verbatim`);
      for (const a of scanned[i].acceptedAsIs) console.log(`  to know: ${a}`);
      const given = [subject.id && "subject ID", subject.species && "species", subject.sex && "sex", subject.age && "age", cellIds && "cell ID"].filter(Boolean);
      console.log(given.length ? `  written as given: ${given.join(", ")}` : `  no subject or cell ID given: none is written (DANDI asks for both)`);
      console.log(`  original ${mb(bytes.byteLength)}, NWB ${mb(conv.nwbBytes)}`);
      console.log(`  rebuilt from the NWB and compared: identical, SHA-256 ${conv.rebuiltSha256}`);
      for (const c of conv.companions) console.log(`  ${c.name}: ${c.size} bytes, rebuilt from the NWB and compared: identical, SHA-256 ${c.sha256}`);
      done++;
    } catch (e) {
      rmSync(to, { force: true });
      console.error(`${TOOL}: ${file}: ${(e as Error).message}`);
      failed++;
    }
  }
  if (batch) console.log(`${done} of ${files.length} converted${skipped ? `, ${skipped} left out by choice` : ""}${failed ? `, ${failed} FAILED` : ""}`);
  process.exit(failed ? 1 : 0);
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
      for (const a of r.remarks) console.log(`      to know: ${a}`);
      row = `| ${basename(file)}${companions.length ? ` with ${companions.map((c) => c.name).join(", ")} (each compared)` : ""} | ${same ? "identical" : `**DIFFERENT**: \`${after}\``} | ${FORMAT_NAMES[r.format] ?? r.format} | ${bytes.byteLength} | ${r.series} | ${((100 * r.sampleBytes) / bytes.byteLength).toFixed(1)}% | \`${before}\` |`;
    } catch (e) {
      failed++;
      console.log(`FAIL  ${file}: ${(e as Error).message}`);
      row = `| ${basename(file)} | **failed**: ${(e as Error).message.replace(/\|/g, "/").slice(0, 200)} | | | | | |`;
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
      `${TOOL} ${VERSION}, Node ${process.version}, ${new Date().toLocaleDateString("sv-SE")}. **${summary}** (${mb(totalBytes)} in all).`,
      "",
      "For each file: it was converted to NWB and the NWB file closed; the original was then rebuilt from the NWB file alone",
      "and written to disk; the SHA-256 of the rebuilt file was compared with the SHA-256 of the original. \"Identical\" means",
      "the two are equal, so the files are the same byte for byte. \"In series\" is the share of the original's bytes that are",
      "samples of an NWB series; the rest (headers and the like) is carried verbatim.",
      "",
      `To repeat it on the same files or your own: \`node src/cli.ts verify FILE... --report REPORT.md\`. To check a converted file`,
      "without this program: `python tools/restore_check.py FILE.nwb ORIGINAL` rebuilds the original with h5py and numpy, then",
      "opens the NWB file with pynwb.",
      "",
      "| File | Rebuilt from the NWB file | Format | Bytes | NWB series | In series | SHA-256 of the original |",
      "|---|---|---|---|---|---|---|",
      ...rows, "",
    ].join("\n"));
    console.log(`report: ${report}`);
  }
  process.exit(failed ? 1 : 0);
}
