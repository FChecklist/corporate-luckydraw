# File path register: Corporate Lucky Draw (12 Dec 2026)

Top-level areas (real paths):
- apps/edge/src/ : the Worker (server). About 64 TypeScript files plus releases.json and site-shell.gen.ts.
- apps/edge/test/ : server tests (bun test). Run one by one in CI by tools/run-each-file.mjs.
- apps/web/public/ : static site: 33 HTML pages, card scripts (z.js, zc.js, zsw.js), pay.js, site.js, styles.
- apps/web/test/ : page and browser-logic tests.
- apps/web/tools/ : brochure and print helpers (make_site.py, site_shell.py are the page-shell generator: see KNOWN_ISSUES).
- packages/beacon/ : shared client runtime (phone-runtime.ts, zgame-browser.ts, control-browser.ts). zgame.js is NOT built by a script in package.json (see docs).
- packages/billing/ : billing helpers and their test.
- packages/shared/ : shared helpers.
- vendor/game-core/ : vendored shared engine packages (wording documents.ts drift is in KNOWN_ISSUES).
- pages/ : Pages project config (wrangler.toml), build.mjs (official build), functions/ (Pages Functions), public/ (build output, not hand-edited).
- migrations/ : database migrations for the Worker.
- docs/ : product docs (KNOWLEDGE.md, KNOWN_ISSUES.md, DEPLOYS.md, GATES.md, ...).
- tools/ : build and test helpers (run-each-file.mjs, legal and sim tools).

Deploy paths: the Worker is apps/edge/wrangler.toml (name corporate-luckydraw-edge; NOT deployed in this account). The live Pages project is corporate-luckydraw, built by `bun run pages/build.mjs` then deployed from pages/public.
