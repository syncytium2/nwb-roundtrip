# ADR 2026-12-18-07c1: The page is served at nwb-roundtrip.tonydefazio.com by the estate's deploy method, not by GitHub Pages

Status: Accepted, 2026-12-18

Decided by Tony DeFazio, 2026-12-18: "the estate uses tonydefazio.com", then "yes, set up the estate deploy and turn
off github pages".

## Context

The page was first put up with GitHub Pages, from the folder `docs/` of `main`, at an address under github.io. That
was the quick option, and it was proposed and accepted inside a list of other steps. It was the wrong default. Tony's
public sites (cerebro, first_audition, gaba_excites, tonydefazio.com itself) each have an address under
tonydefazio.com and are deployed one way: a Cloudflare Worker that only serves files, the hostname declared in
`wrangler.jsonc`, and a deploy script that tests, checks, uploads, verifies and records. cerebro's record of that
method is its ADR f828.

GitHub Pages from `docs/` also served everything in that folder (the decision records, the list of candidate
taglines), not only the page.

## Decision

The page lives in `site/` (`index.html`, `favicon.svg`, `_headers`) and is served at
https://nwb-roundtrip.tonydefazio.com by a Cloudflare Worker with no script of its own (`wrangler.jsonc`). GitHub
Pages is turned off once that address is verified.

`npm run deploy` (`scripts/deploy.mjs`) is the only way it is deployed, and only on Tony's go-ahead, each deploy its
own. It deploys the commit `origin/main` points at, with no uncommitted change, and in order:

1. runs the tests;
2. checks that `site/` holds exactly its three files, that the page states the converter's version twice, that it
   points at no file outside `site/`, and that its Content Security Policy is the one its scripts need;
3. opens the page, served on this computer, in a headless browser (`scripts/site-check.mjs`): dark, light and at a
   phone's width, failing on a console error, a request to another address, a missing policy or version, a theme
   button that does nothing, or a page wider than the window;
4. uploads;
5. fetches both addresses until each returns the page byte for byte (SHA-256), then runs the browser check on the
   live address;
6. writes `DEPLOYED.md` (time, version, commit, the page's SHA-256, the Worker version), commits and pushes it.

The page carries its Content Security Policy as a `meta` element: nothing loads from another address, and the only
scripts that run are the two written in the page, named by their SHA-256 (`src/pagePolicy.ts`). A test fails when the
policy and the scripts disagree.

## Consequences

- One address, in the estate's name, and one way to change what it shows. `DEPLOYED.md` says what is live.
- Changing a script in the page changes its hash; the test then gives the policy the page must carry.
- The deploy needs a computer that is signed in to Tony's Cloudflare account and has a Chromium the browser library
  can start. `playwright-core` is a development dependency for that check only.
- The page still links to the repository on GitHub for the source, the license and the records. Those links leave
  the site when a person follows them; the page itself asks nothing of another address.
- An icon for the page on tonydefazio.com is a change in that site's own repository, made separately.
- Recordings do not go in `site/`. Putting a recording on a public address is its own decision each time.
