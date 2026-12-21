// The converter for the page: src/page.ts and everything it uses, built into one file, site/convert.js, which the page
// runs as a Web Worker. src/platform.browser.ts takes the place of src/platform.ts (Node's files and crypto), and
// what the NWB file carries from schema/ and spec/ is built in. The build is not minified, so what is served can be
// read; test/page.test.ts fails when site/convert.js is not what this script makes from the source.
//
//   node scripts/build-page.mjs          writes site/convert.js
//   node scripts/build-page.mjs --check  writes nothing; fails when site/convert.js is out of date

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const OUT = join(ROOT, "site", "convert.js");

const browser = {
  name: "browser",
  setup(b) {
    b.onResolve({ filter: /\/platform\.ts$/ }, (a) => ({ path: join(a.resolveDir, "platform.browser.ts") }));
    // a built-in file is named by its path in the repository, so the build is the same wherever the checkout is
    // and no one's folders are written into the page
    b.onResolve({ filter: /\?text$/ }, (a) => ({ path: relative(ROOT, join(a.resolveDir, a.path.replace(/\?text$/, ""))), namespace: "text" }));
    b.onLoad({ filter: /.*/, namespace: "text" }, (a) => ({ contents: readFileSync(join(ROOT, a.path), "utf8"), loader: "text" }));
  },
};

/** The worker's text, as the source makes it now. */
export async function convertJs() {
  const r = await build({
    entryPoints: [join(ROOT, "src", "page.ts")], bundle: true, write: false, format: "esm", platform: "browser",
    target: "es2022", absWorkingDir: ROOT, plugins: [browser], logLevel: "silent", legalComments: "inline", charset: "utf8",
    preserveSymlinks: true, // a linked node_modules must not put another folder's name in the build
    banner: { js: "// nwb-roundtrip's converter, built for the page by scripts/build-page.mjs from https://github.com/syncytium2/nwb-roundtrip (src/page.ts). Runs on your computer; nothing is uploaded." },
  });
  return r.outputFiles[0].text;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = await convertJs();
  if (process.argv.includes("--check")) {
    const now = readFileSync(OUT, "utf8");
    if (now !== text) { console.error("site/convert.js is out of date: node scripts/build-page.mjs"); process.exit(1); }
    console.log("site/convert.js is what the source makes");
  } else {
    writeFileSync(OUT, text);
    console.log(`site/convert.js: ${(Buffer.byteLength(text) / 1e6).toFixed(2)} MB`);
  }
}
