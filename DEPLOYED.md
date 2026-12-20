# Deployed state

Written by `npm run deploy`. Do not edit by hand.

| | |
|---|---|
| **Deployed at** | 2026-12-20 00:20 UTC |
| **Version** | nwb-roundtrip 0.7.0 |
| **Commit** | `fb5eb7e02caff9b358e4d7792b572b906c7c12fb` (2026-12-19): Merge review-prep: 0.7.0, ready for an outside reviewer |
| **Page** | `site/index.html`, SHA-256 `2173a26d725afaeafe403f626e4627482cb1b0003d8aac6d63008e4d260b6a52` |
| **Converter in the page** | `site/convert.js`, SHA-256 `a5476aa025b69b599b2f8277512844edbf6d06ebfa8f25b935cb3d583b2e997f` |
| **Worker version** | `163e4758-335a-4239-8d53-1ea166d47617` |
| **Live** | https://nwb-roundtrip.tonydefazio.com https://nwb-roundtrip.tonydefazio.workers.dev |

What is live is the folder `site/` of that commit: the page, its icon, its headers, the converter built for the page
from the same commit's source, and the simulated recording it demonstrates on. No real recording.

Verified at deploy time: tests pass, the Content Security Policies match the page's scripts and the converter,
convert.js is what the commit's source makes, the page states the version, the site check clean on the page served
here, both addresses above serving every file byte for byte, and the live address opened in a browser, dark, light and at a phone's width, the demonstration and a chosen file converted in the page and back, identical, with no console error and no request elsewhere.
