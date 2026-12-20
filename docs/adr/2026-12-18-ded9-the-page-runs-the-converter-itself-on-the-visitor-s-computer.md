# ADR 2026-12-18-ded9: The page runs the converter itself, on the visitor's computer, and shows a recording, its NWB file and the file converted back

Status: Accepted, 2026-12-19

Asked for by Tony DeFazio, 2026-12-18: "the page should show the flow. a demo data set on the left (a panel showing
some data from a file and features of what else in there), the nwb version, then the roundtrip version. Boring until
they click "load" and see theirs on the left, nwb version in the middle, and roundtrip on the right". Proposed and
not accepted, because what it changes was not his to see before now: the page gains a build, and `site/` more than the
page.

## Context

The page argued its claim in about 1,500 words and showed nothing. The claim can be shown: a recording, the NWB file
made from it, and the file rebuilt from the NWB file, side by side, with the same trace read from each and the two
SHA-256 values equal. Shown on a visitor's own file, it is a demonstration nobody has to take on trust.

The converter is TypeScript whose only Node needs were in `src/nwb.ts` (Node's crypto, three files read from disk,
h5wasm's Node build) and `src/companions.ts` (a folder listing). h5wasm has a browser build with its WebAssembly
inside the JavaScript, so nothing has to be fetched from elsewhere.

## Decision

- **One converter.** What differs between Node and a browser is in `src/platform.ts` (Node) and
  `src/platform.browser.ts` (browser): h5wasm, SHA-256, the repository files every NWB file carries, where a working
  file goes. Everything else, the scan and its questions included, is the code the command runs. The rule for which
  files are parts of an unbundled PatchMaster recording moved to `src/parts.ts`, so the folder (`src/companions.ts`)
  and the person's choice (the page) apply the same rule.
- **The page converts in a Web Worker**, `site/convert.js`, built from `src/page.ts` by `scripts/build-page.mjs`
  (esbuild, not minified, so what is served can be read). It is committed, and `test/page.test.ts` and the deploy
  both fail when it is not what the source makes. On loading, the page converts the repository's simulated
  recording (`site/demo/simulated-lp.dat`, the fixture byte for byte; the deploy checks it), with UTC as its time
  zone and the page saying that was chosen for a file recorded nowhere. "Load your own recording" takes a `.dat` or
  `.abf`, or a `.dat` with its parts; the scan's questions (time zone, start, pairing) are asked in the left panel
  with nothing chosen, as on the command line.
- **What each panel shows is read from its own file**: the recording's trace from the original's bytes; the NWB
  panel's tree and trace from the NWB file read back with h5wasm; the third panel's trace, byte map and SHA-256 from
  the file rebuilt from the NWB file alone, with every byte compared to the original.
- **Nothing leaves the computer.** The page's policy adds only `worker-src 'self'`; the worker has its own, sent in
  `site/_headers`: `default-src 'none'; script-src 'wasm-unsafe-eval'` (`WORKER_POLICY` in `src/pagePolicy.ts`).
  The site check serves `_headers` as Cloudflare does and fails on any request to another address.
- **The checks cover the flow.** `scripts/site-check.mjs` waits, dark, light and at a phone's width, for the
  demonstration to end in "Identical", then chooses a file as a person would, checks no time zone is preselected,
  answers, and waits for "Identical" again. The deploy compares every served file at both addresses byte for byte.

## Consequences

- The page is no longer one file with no build: `site/` holds the page, its icon, `_headers`, `convert.js` (5.2 MB,
  about 1.1 MB compressed, mostly h5wasm's WebAssembly) and `demo/simulated-lp.dat`. This record amends
  `2026-12-18-07c1-the-page-is-served-at-nwb-roundtrip-tonydefazio-com-by-the-e.md` on "exactly three files". `convert.js` changes in git whenever the converter does.
- "Running in a browser" leaves the page's list of what is not done. The README's table says what was run: Chromium
  (headless, the site check) and Firefox 162 (headless) and Safari 26.6, each once by hand on 2026-12-19, on the simulated file only. A real
  recording in a browser is not tried, and the page says so.
- A browser holds the original, the NWB file and the rebuilt file in memory at once, so the page's practical limit is
  below the command's (about 2 GB). The page refuses more than 2 GB and otherwise lets the browser fail and says so.

## Amendments

- 2026-12-19. The opening says "Proposed and not accepted": that was so when it was written. Tony DeFazio accepted it on
  2026-12-19, as the status says.
- 2026-12-19. Real recordings have since been converted in the page, in headless Chromium: six public PatchMaster files and two
  public ABF files, all identical.
