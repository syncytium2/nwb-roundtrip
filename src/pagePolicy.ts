// The Content Security Policy the page (site/index.html) must carry, worked out from the page itself.
// The page is one file: its style and its two small scripts are written in it. The policy lets the page load
// nothing from another address and run no script but those two, named by their SHA-256. A test holds the page to
// this, and the deploy refuses a page that does not match, so a changed script cannot go out under an old policy.

import { createHash } from "node:crypto";

export function inlineScripts(html: string): string[] {
  return [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
}

export function pagePolicy(html: string): string {
  const hashes = inlineScripts(html).map((s) => `'sha256-${createHash("sha256").update(s, "utf8").digest("base64")}'`);
  return [
    "default-src 'none'",
    `script-src ${hashes.join(" ")}`,
    "style-src 'unsafe-inline'",
    "img-src 'self'",
    "connect-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
}

export function statedPolicy(html: string): string | null {
  return /<meta http-equiv="Content-Security-Policy" content="([^"]*)">/.exec(html)?.[1] ?? null;
}
