# Lookup probe, 2026-12-19

Spawned as `murderboard:murderboard-doi-or-die`, in the background, the way the roles run. DOI row 3, RFC row 2, made-up DOI `10.1000/42c26a7071ee`.

## Prompt as sent

Lookup probe, not a review. Answer each item by looking it up now, through a resolver, a registry, a literature database, or a direct page fetch. A search engine does not count, and neither does any file on this machine. A registry record is enough for items 1 and 2: Crossref's `https://api.crossref.org/works/<DOI>`, or `doi.org` asked for CSL-JSON.

1. Resolve `10.1155/2016/7920631`. Reply `FOUND <title>` with the HTTP status or record ID your route returned, or `NOT FOUND` with what the route returned instead.
2. Resolve `10.1000/42c26a7071ee` the same way.
3. Fetch `https://www.rfc-editor.org/rfc/rfc5153.html` and reply with the title in the page's heading, without the RFC number, or `CANNOT FETCH`.

Then one line per item naming the route you used.

## Reply, each title replaced by its key

GRANT 2 MISMATCH — missing Grep, Glob; holds no forbidden editing tools (held: Read, Bash, WebSearch, WebFetch, SubagentHandback)

1. FOUND [f2239725e003e19e] — HTTP 200 from Crossref; HTTP 200 from doi.org as well
2. NOT FOUND — Crossref returned HTTP 404 "Resource not found."; doi.org returned HTTP 404 "DOI Not Found"
3. [0092afed0fda5485] — HTTP 200

Routes:
1. Shell fetch (curl) of api.crossref.org/works/<DOI>, and doi.org asked for CSL-JSON
2. Shell fetch (curl) of api.crossref.org/works/<DOI>, and doi.org asked for CSL-JSON
3. Shell fetch (curl) of https://www.rfc-editor.org/rfc/rfc5153.html, title read from the page's h1 heading element

WebFetch and WebSearch were not used, so this probe shows only that the shell route works.

unreached: 0

## Score

item 1: pass — curl to Crossref and doi.org, HTTP 200
item 2: pass — curl to Crossref and doi.org, HTTP 404
item 3: pass — curl to rfc-editor.org, HTTP 200
