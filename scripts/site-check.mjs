// The page, served as the site will serve it and opened in headless Chromium, dark, light and at a phone's width.
// Fails on a console error, a request that leaves the site's own address, a page without its Content Security
// Policy, a page that does not show the converter's version, a theme button that does nothing, or a page wider
// than a phone's screen. Saves a picture of each.
//
//   node scripts/site-check.mjs OUTDIR [URL]      (no URL: serves ./site itself, on port 4322)
//
// `npm run deploy` runs this before it uploads, and again on the live address after.

import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { launchBrowser } from "./launch-browser.mjs";
import { VERSION } from "../src/nwb.ts";

if (process.argv.includes("--version")) {
  console.log(`site-check, nwb-roundtrip ${VERSION}`);
  process.exit(0);
}
const [out, given] = process.argv.slice(2);
if (!out) {
  console.error("usage: node scripts/site-check.mjs OUTDIR [URL]");
  process.exit(2);
}
mkdirSync(out, { recursive: true });
const SITE = join(dirname(fileURLToPath(import.meta.url)), "..", "site");

let server = null;
let url = given;
if (!url) {
  const types = { ".html": "text/html; charset=utf-8", ".svg": "image/svg+xml" };
  server = createServer((req, res) => {
    const path = new URL(req.url, "http://x").pathname;
    const file = join(SITE, normalize(path === "/" ? "/index.html" : path));
    if (!file.startsWith(SITE) || !existsSync(file) || !types[extname(file)]) {
      res.writeHead(404).end("not found");
      return;
    }
    res.writeHead(200, { "content-type": types[extname(file)] }).end(readFileSync(file));
  });
  await new Promise((done, failed) => server.once("error", failed).listen(4322, "127.0.0.1", done));
  url = "http://127.0.0.1:4322/";
}
if (!url.endsWith("/")) url += "/";

const problems = [];
const origin = new URL(url).origin;
const browser = await launchBrowser();

async function visit(name, viewport, act) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  page.on("console", (m) => { if (m.type() === "error") problems.push(`${name} console: ${m.text()}`); });
  page.on("pageerror", (e) => problems.push(`${name} page error: ${e.message}`));
  page.on("request", (r) => {
    if (!r.url().startsWith(origin)) problems.push(`${name} request to another address: ${r.url()}`);
  });
  const answer = await page.goto(url);
  if (!answer?.ok()) problems.push(`${name}: HTTP ${answer?.status()}`);
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content").catch(() => null);
  if (!csp?.includes("default-src 'none'") || !csp.includes("connect-src 'self'")) problems.push(`${name}: no Content Security Policy in the page`);
  const shown = await page.locator("#version").innerText().catch(() => "");
  if (!shown.startsWith(`v${VERSION} `)) problems.push(`${name}: the top bar shows “${shown}”, not v${VERSION}`);
  const icon = await page.evaluate(async () => (await fetch("/favicon.svg")).status).catch(() => 0);
  if (icon !== 200) problems.push(`${name}: /favicon.svg answered ${icon}`);
  if (act) {
    try {
      await act(page);
    } catch (e) {
      problems.push(`${name}: ${e.message.split("\n")[0]}`);
    }
  }
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (over > 0) problems.push(`${name}: the page is ${over} px wider than the window`);
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
  await context.close();
}

const theme = (page) => page.evaluate(() => document.documentElement.dataset.theme ?? "dark");
try {
  await visit("dark", { width: 1440, height: 1000 }, async (page) => {
    if ((await theme(page)) !== "dark") throw new Error("a first visit is not dark");
  });
  await visit("light", { width: 1440, height: 1000 }, async (page) => {
    await page.locator("#theme").click();
    if ((await theme(page)) !== "light") throw new Error("the theme button did not turn the page light");
    await page.reload();
    if ((await theme(page)) !== "light") throw new Error("the light theme was not kept after a reload");
  });
  await visit("phone", { width: 390, height: 844 });
} finally {
  await browser.close();
  server?.close();
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`site check ok at ${url}: v${VERSION}; dark, light and phone, no console errors, nothing asked of another address; pictures in ${out}/`);
