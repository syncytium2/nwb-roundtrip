# Deployed state

Written by `npm run deploy`. Do not edit by hand.

| | |
|---|---|
| **Deployed at** | 2026-12-19 17:15 UTC |
| **Version** | nwb-roundtrip 0.6.2 |
| **Commit** | `80191d986d84200be5fc165335750948b438c7e5` (2026-12-19): Merge deploy-index: the deploy compares the page at its address |
| **Page** | `site/index.html`, SHA-256 `e833819689069d8c05635289143c33cc668adca50b95bedf463bfabf4e971572` |
| **Converter in the page** | `site/convert.js`, SHA-256 `cbb982dfe71643fecefa45a3b58453ceb048056b0cd9d864b6731dbdbec21bb3` |
| **Worker version** | `75a154c4-2a54-446b-8fe3-4adcc8937104` |
| **Live** | https://nwb-roundtrip.tonydefazio.com https://nwb-roundtrip.tonydefazio.workers.dev |

What is live is the folder `site/` of that commit: the page, its icon, its headers, the converter built for the page
from the same commit's source, and the simulated recording it demonstrates on. No real recording.

Verified at deploy time: tests pass, the Content Security Policies match the page's scripts and the converter,
convert.js is what the commit's source makes, the page states the version, the site check clean on the page served
here, both addresses above serving every file byte for byte, and the live address opened in a browser, dark, light and at a phone's width, the demonstration and a chosen file converted in the page and back, identical, with no console error and no request elsewhere.
