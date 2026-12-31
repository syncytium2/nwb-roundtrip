# Deployed state

Written by `npm run deploy`. Do not edit by hand.

| | |
|---|---|
| **Deployed at** | 2026-12-31 23:36 UTC |
| **Version** | nwb-roundtrip 0.7.2 |
| **Commit** | `a871279e6e2c71e1becd416ac38cd90df8594903` (2026-12-31): Merge pull request #8 from syncytium2/clock-reference |
| **Page** | `site/index.html`, SHA-256 `c23b43ce7a4be044de35ef9f7754b0d63306659af50c53f5f14ae9bed3efaa1f` |
| **Converter in the page** | `site/convert.js`, SHA-256 `4467e09a7ff9bc253323b5f879e972372f19b3661cab5b93a77b49235316aed2` |
| **Worker version** | `de52e6b2-9879-4a93-bef0-3ac8773192e6` |
| **Live** | https://nwb-roundtrip.tonydefazio.com https://nwb-roundtrip.tonydefazio.workers.dev |

What is live is the folder `site/` of that commit: the page, its icon, its headers, the converter built for the page
from the same commit's source, and the simulated recording it demonstrates on. No real recording.

Verified at deploy time: tests pass, the Content Security Policies match the page's scripts and the converter,
convert.js is what the commit's source makes, the page states the version, the site check clean on the page served
here, both addresses above serving every file byte for byte, and THE BROWSER CHECK OF THE LIVE ADDRESS FAILED on the deploying computer: run `node scripts/site-check.mjs OUT https://nwb-roundtrip.tonydefazio.com/`.
