// The page's deploy, executed rather than described: the way Tony's other sites are deployed (cerebro's
// scripts/deploy.mjs, after first_audition's and gaba_excites'), fitted to a page with no build. ADR 07c1.
//
//   npm run deploy               preflight -> tests -> gates -> site check -> upload -> verify -> record
//   npm run deploy -- --dry-run  everything before the upload
//
// What is uploaded is ./site (the page, its icon, its headers, the converter built for the page and the simulated
// file it demonstrates on), to Cloudflare as wrangler.jsonc says. Only on Tony's
// go-ahead. It deploys the commit that origin/main points at and nothing else, so the live page is always a commit
// that is public. DEPLOYED.md is written by this script.

import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { VERSION } from "../src/nwb.ts";
import { pagePolicy, statedPolicy, WORKER_POLICY } from "../src/pagePolicy.ts";
import { convertJs } from "./build-page.mjs";

const CUSTOM_URL = "https://nwb-roundtrip.tonydefazio.com";
const WORKERS_URL = "https://nwb-roundtrip.tonydefazio.workers.dev";
const WRANGLER = "wrangler@4.171.0";
const SITE = "site";
const FILES = ["_headers", "convert.js", "demo", "favicon.svg", "index.html"];
// every file served, by its address; each is compared with the live one after the upload
const SERVED = ["index.html", "favicon.svg", "convert.js", "demo/simulated-gnrh.dat"];

if (process.argv.includes("--version")) {
  console.log(`deploy, nwb-roundtrip ${VERSION}`);
  process.exit(0);
}
const DRY = process.argv.includes("--dry-run");
process.chdir(join(dirname(fileURLToPath(import.meta.url)), ".."));

const sh = (cmd, opts = {}) => execSync(cmd, { stdio: ["ignore", "pipe", "pipe"], encoding: "utf8", ...opts }).trim();
const run = (cmd) => execSync(cmd, { stdio: "inherit" });
const step = (s) => console.log(`\n==> ${s}`);
const fail = (s) => { console.error(`\nABORT: ${s}`); process.exit(1); };

step("Preflight");
run("git fetch -q origin");
const head = sh("git rev-parse HEAD");
if (head !== sh("git rev-parse origin/main")) fail("this checkout is not at origin/main: bring it up to date, or push, first");
if (sh("git status --porcelain")) fail("uncommitted changes here: the page must be a commit, so DEPLOYED.md can name it");
const committed = sh("git log -1 --format=%cs");
console.log(`  origin/main @ ${head.slice(0, 8)} (${committed}), nwb-roundtrip ${VERSION}`);

step("Tests");
run("npx vitest run");

step("Gates");
const present = readdirSync(SITE).sort();
if (present.join() !== FILES.join()) fail(`${SITE}/ must hold exactly ${FILES.join(", ")}; it holds ${present.join(", ")}`);
if (readdirSync(join(SITE, "demo")).join() !== "simulated-gnrh.dat") fail(`${SITE}/demo/ must hold only simulated-gnrh.dat, the simulated fixture`);
if (!readFileSync(join(SITE, "demo", "simulated-gnrh.dat")).equals(readFileSync(join("fixtures", "simulated-gnrh.dat")))) fail(`${SITE}/demo/simulated-gnrh.dat is not fixtures/simulated-gnrh.dat`);
if (readFileSync(join(SITE, "convert.js"), "utf8") !== (await convertJs())) fail(`${SITE}/convert.js is not what the source makes: node scripts/build-page.mjs`);
if (!readFileSync(join(SITE, "_headers"), "utf8").includes(`/convert.js\n  Content-Security-Policy: ${WORKER_POLICY}\n`)) fail(`${SITE}/_headers does not give convert.js its policy (WORKER_POLICY in src/pagePolicy.ts)`);
const page = readFileSync(join(SITE, "index.html"));
const html = page.toString("utf8");
if (statedPolicy(html) !== pagePolicy(html)) fail(`the Content Security Policy in ${SITE}/index.html is not the one its scripts need (src/pagePolicy.ts)`);
if (html.split(`v${VERSION}`).length !== 3) fail(`${SITE}/index.html does not state v${VERSION} in its top bar and its foot`);
if (/(?:src|href)="(?!#|https:\/\/|\/favicon\.svg")/.test(html)) fail(`${SITE}/index.html points at a file that is not in ${SITE}/`);
if (/github\.io/.test(html)) fail(`${SITE}/index.html names a github.io address`);
const pageSha = createHash("sha256").update(page).digest("hex");
const shas = Object.fromEntries(SERVED.map((f) => [f, createHash("sha256").update(readFileSync(join(SITE, f))).digest("hex")]));
console.log(`  ${FILES.join(", ")}; the policies match the page's scripts and the converter; convert.js built from this commit; v${VERSION} stated twice; index.html sha256 ${pageSha.slice(0, 16)}…`);

step("Site check (the page, served here)");
run("node scripts/site-check.mjs out/site-check");

if (DRY) {
  console.log("\nDry run: stopping before the upload.");
  process.exit(0);
}

step("Upload");
const out = sh(`npx --yes ${WRANGLER} deploy`, { stdio: ["ignore", "pipe", "inherit"] });
console.log(out);
const workerVersion = (out.match(/Current Version ID: ([0-9a-f-]+)/) || [])[1] ?? "unknown";

step("Verify");
// A new hostname looked up before the deploy stays in this computer's DNS cache as "no such name" for a while
// (first_audition's first deploy, 2026-12-05). After a few tries, ask Cloudflare's resolver and pin curl to its answer.
let pinned = null;
function viaCloudflareDns(url) {
  const host = new URL(url).hostname;
  try {
    const ip = sh(`dig +short @1.1.1.1 ${host}`).split("\n").find((l) => /^\d+\.\d+\.\d+\.\d+$/.test(l));
    if (ip) pinned = `${host}:${ip}`;
    return ip ? `--resolve ${host}:443:${ip}` : null;
  } catch { return null; }
}
function served(url, pin, file = "") {
  try {
    const body = execSync(`curl -sf ${pin} -H "cache-control: no-cache" ${url}/${file}`, { stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 26 });
    return createHash("sha256").update(body).digest("hex");
  } catch { return null; }
}
async function verify(url) {
  for (let k = 0; k < 36; k++) {
    const pin = k >= 6 ? viaCloudflareDns(url) ?? "" : "";
    // the page is asked for at "/": Cloudflare answers /index.html with a redirect to it
    if (SERVED.every((f) => served(url, pin, f === "index.html" ? "" : f) === shas[f])) return pin ? " (asked through Cloudflare's resolver: this computer's DNS cache is stale)" : "";
    await new Promise((res) => setTimeout(res, 5000));
  }
  fail(`${url} is not serving these files, byte for byte, after 3 minutes: ${SERVED.join(", ")}`);
}
for (const url of [WORKERS_URL, CUSTOM_URL]) console.log(`  ${url} serves ${SERVED.join(", ")}, byte for byte${await verify(url)}`);
let liveCheck = "the live address opened in a browser, dark, light and at a phone's width, the demonstration and a chosen file converted in the page and back, identical, with no console error and no request elsewhere";
try {
  execSync(`node scripts/site-check.mjs out/site-check-live ${CUSTOM_URL}/`, { stdio: "inherit", env: pinned ? { ...process.env, NWB_ROUNDTRIP_PIN: pinned } : process.env });
} catch {
  // The upload is done and both addresses serve it; a stale DNS cache here can still keep the browser from the new name.
  liveCheck = "THE BROWSER CHECK OF THE LIVE ADDRESS FAILED on the deploying computer: run `node scripts/site-check.mjs OUT " + CUSTOM_URL + "/`";
  console.error(`  ${liveCheck}`);
}

step("Record");
const when = new Date().toISOString().slice(0, 16).replace("T", " ");
writeFileSync("DEPLOYED.md", `# Deployed state

Written by \`npm run deploy\`. Do not edit by hand.

| | |
|---|---|
| **Deployed at** | ${when} UTC |
| **Version** | nwb-roundtrip ${VERSION} |
| **Commit** | \`${head}\` (${committed}): ${sh("git log -1 --format=%s")} |
| **Page** | \`site/index.html\`, SHA-256 \`${pageSha}\` |
| **Converter in the page** | \`site/convert.js\`, SHA-256 \`${shas["convert.js"]}\` |
| **Worker version** | \`${workerVersion}\` |
| **Live** | ${CUSTOM_URL} ${WORKERS_URL} |

What is live is the folder \`site/\` of that commit: the page, its icon, its headers, the converter built for the page
from the same commit's source, and the simulated recording it demonstrates on. No real recording.

Verified at deploy time: tests pass, the Content Security Policies match the page's scripts and the converter,
convert.js is what the commit's source makes, the page states the version, the site check clean on the page served
here, both addresses above serving every file byte for byte, and ${liveCheck}.
`);
run("git add DEPLOYED.md");
run(`git commit -q -m "Record the deploy of the page at nwb-roundtrip ${VERSION}" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"`);
try {
  run("git push -q origin HEAD:main");
} catch {
  console.error("  The record is committed here but NOT pushed: git push origin HEAD:main");
}
console.log(`\nDeployed the page of nwb-roundtrip ${VERSION}: ${CUSTOM_URL}`);
if (!existsSync("DEPLOYED.md")) process.exit(1);
