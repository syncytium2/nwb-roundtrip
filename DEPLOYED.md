# Deployed state

Written by `npm run deploy`. Do not edit by hand.

| | |
|---|---|
| **Deployed at** | 2026-12-21 18:27 UTC |
| **Version** | nwb-roundtrip 0.7.1 |
| **Commit** | `cd7ac95d4c5d377d6ff0f2259ba8b8c3407f5e05` (2026-12-21): Merge pull request #6 from syncytium2/murderboard-review |
| **Page** | `site/index.html`, SHA-256 `a80de6fdb592b2ad62fe95e4225353bc86d781c768354dc78428f854e5f4a62b` |
| **Converter in the page** | `site/convert.js`, SHA-256 `a89c430502391b25903fb3f2eee20f0ec4abe5072e3f88895a1026b2da8eeaed` |
| **Worker version** | `f432024a-0c08-4d17-af3c-69a48ad5202b` |
| **Live** | https://nwb-roundtrip.tonydefazio.com https://nwb-roundtrip.tonydefazio.workers.dev |

What is live is the folder `site/` of that commit: the page, its icon, its headers, the converter built for the page
from the same commit's source, and the simulated recording it demonstrates on. No real recording.

Verified at deploy time: tests pass, the Content Security Policies match the page's scripts and the converter,
convert.js is what the commit's source makes, the page states the version, the site check clean on the page served
here, both addresses above serving every file byte for byte, and the live address opened in a browser, dark, light and at a phone's width, the demonstration and a chosen file converted in the page and back, identical, with no console error and no request elsewhere.
