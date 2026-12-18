// A headless browser for the site check, as cerebro's scripts/launch-browser.mjs starts one. The installed Chrome
// will not start a second, automated copy while a person has it open, so the Chromium builds the automation library
// keeps (on a Mac ~/Library/Caches/ms-playwright, on Windows %LOCALAPPDATA%/ms-playwright) are tried first, newest
// first, then Chrome and Edge. NWB_ROUNDTRIP_BROWSER=chrome (or msedge) forces one of those.
// NWB_ROUNDTRIP_PIN=HOST:IP makes the browser take HOST to be at IP, for a new hostname this computer's DNS cache
// still holds as "no such name" (the deploy sets it from Cloudflare's resolver).

import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";

export async function launchBrowser() {
  const tried = [];
  const pin = /^([^:]+):([\d.]+)$/.exec(process.env.NWB_ROUNDTRIP_PIN ?? "");
  const args = pin ? [`--host-resolver-rules=MAP ${pin[1]} ${pin[2]}`] : [];
  const forced = process.env.NWB_ROUNDTRIP_BROWSER;
  if (!forced) {
    const mac = process.platform === "darwin";
    const root = mac ? join(homedir(), "Library", "Caches", "ms-playwright") : join(process.env.LOCALAPPDATA ?? "", "ms-playwright");
    const builds = existsSync(root) ? readdirSync(root).filter((n) => /^chromium-\d+$/.test(n)).sort((a, b) => Number(b.slice(9)) - Number(a.slice(9))) : [];
    const app = (sub, name) => join(sub, `${name}.app`, "Contents", "MacOS", name);
    const subs = mac
      ? ["chrome-mac-arm64", "chrome-mac"].flatMap((d) => [app(d, "Google Chrome for Testing"), app(d, "Chromium")])
      : ["chrome-win64", "chrome-win"].map((d) => join(d, "chrome.exe"));
    for (const build of builds) {
      for (const sub of subs) {
        const executablePath = join(root, build, sub);
        if (!existsSync(executablePath)) continue;
        try {
          return await chromium.launch({ executablePath, headless: true, args });
        } catch (e) {
          tried.push(`${build}: ${String(e).split("\n")[0]}`);
        }
      }
    }
  }
  for (const channel of forced ? [forced] : ["chrome", "msedge"]) {
    try {
      return await chromium.launch({ channel, headless: true, args });
    } catch (e) {
      tried.push(`${channel}: ${String(e).split("\n")[0]}`);
    }
  }
  throw new Error(`no browser could be started:\n  ${tried.join("\n  ")}`);
}
