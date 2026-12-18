// The Content Security Policy the page (site/index.html) must carry, worked out from the page itself.
// The page's style and its two scripts are written in it. The policy lets the page load nothing from another address
// and run no script but those two, named by their SHA-256, and one worker from its own address: the converter,
// site/convert.js, which has its own policy in site/_headers (WORKER_POLICY). A test holds the page to this, and the
// deploy refuses a page that does not match, so a changed script cannot go out under an old policy.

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
    "worker-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
}

export function statedPolicy(html: string): string | null {
  return /<meta http-equiv="Content-Security-Policy" content="([^"]*)">/.exec(html)?.[1] ?? null;
}

/**
 * The converter's own policy, sent with site/convert.js (a worker is not under its page's policy): it may compile its
 * WebAssembly (h5wasm, built into the file) and load nothing.
 */
export const WORKER_POLICY = "default-src 'none'; script-src 'wasm-unsafe-eval'";
