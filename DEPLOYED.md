# Deployed state

Written by `npm run deploy`. Do not edit by hand.

| | |
|---|---|
| **Deployed at** | 2027-01-02 01:31 UTC |
| **Version** | nwb-roundtrip 0.8.0 |
| **Commit** | `739f7143fccacc27b97a02888dd5952e46757471` (2027-01-01): Merge pull request #9 from syncytium2/page-rewrite |
| **Page** | `site/index.html`, SHA-256 `62468f0e414732985561e0e84c758bdf39790f7bf3f0d4e3c162bcb844994444` |
| **Converter in the page** | `site/convert.js`, SHA-256 `ffb5cb6a87b4c0e6204fd132774fbb653435bc60651dd127bc209a23cdb16e7d` |
| **Worker version** | `04fd457c-6244-4e5b-b9db-f27eaf01e85a` |
| **Live** | https://nwb-roundtrip.tonydefazio.com https://nwb-roundtrip.tonydefazio.workers.dev |

What is live is the folder `site/` of that commit: the page, its icon, its headers, the converter built for the page
from the same commit's source, and the simulated recording it demonstrates on. No real recording.

Verified at deploy time: tests pass, the Content Security Policies match the page's scripts and the converter,
convert.js is what the commit's source makes, the page states the version, the site check clean on the page served
here, both addresses above serving every file byte for byte, and the live address opened in a browser, dark, light and at a phone's width, the demonstration and a chosen file converted in the page and back, identical, with no console error and no request elsewhere.
