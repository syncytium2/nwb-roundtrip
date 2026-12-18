# Deployed state

Written by `npm run deploy`. Do not edit by hand.

| | |
|---|---|
| **Deployed at** | 2026-12-18 20:39 UTC |
| **Version** | nwb-roundtrip 0.6.2 |
| **Commit** | `4546ec4d9e1c5e2d4669995fde1b0c71573398e0` (2026-12-18): The page is served at nwb-roundtrip.tonydefazio.com by the estate's deploy method, not by GitHub Pages (Tony, 2026-12-18; an ADR): the page moves to site/ with an icon, headers and a Content Security Policy that names its two scripts; npm run deploy tests, checks, opens the page in a headless browser, uploads, compares both addresses byte for byte and writes DEPLOYED.md |
| **Page** | `site/index.html`, SHA-256 `ba2a92fa11784223506f524f7bf03fcb15aa31787b77ac0c76d98f14b48e9526` |
| **Worker version** | `02f00628-cd4e-4fe3-abe3-1b0c352dfa65` |
| **Live** | https://nwb-roundtrip.tonydefazio.com https://nwb-roundtrip.tonydefazio.workers.dev |

What is live is the folder `site/` of that commit: the page, its icon and its headers. No recording and no program.

Verified at deploy time: tests pass, the page's Content Security Policy matches its scripts, the page states the
version, the site check clean on the page served here, both addresses above serving the page byte for byte, and
THE BROWSER CHECK OF THE LIVE ADDRESS FAILED on the deploying computer: run `node scripts/site-check.mjs OUT https://nwb-roundtrip.tonydefazio.com/`.
