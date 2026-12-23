# Changelog: Corporate Lucky Draw

The newest release is first. The version is kept in four places that must agree (a test checks it): `version.json`, this file, `docs/KNOWLEDGE.md`, and the footer of every page (it is read from `apps/edge/src/releases.json`, which also feeds the owner's version page).
Older releases (1.0.0 to 1.4.0) are listed in `apps/edge/src/releases.json`.


## 1.6.11 - 23 Dec 2026

Not merged and not deployed; the PR holds the status. Built on 1.6.10 (commit 449cebf, the audited base). Fixes for the independent audit of 23 Dec 2026. Point_ids fixed: REG-S1300, REG-S1472.
- REG-S1300 (rules): Lucky Draw has no "Change winner". The winners come only from the draw (same entries + same public beacon value = same winners). `POST /api/z/:id/override`, a leftover of the shared engine, let the Organizer or a Host give a prize to another claimant or to nobody; it now answers 403 `no-override` for everyone, and `GET /api/z/:id/prizes` no longer offers the choice (`canOverride`, `claimants`). `apps/edge/src/worker.ts`; the shared `overridePrize` stays in `winners.ts` for parity, unused. Test: `apps/edge/test/join-gaps.test.ts` ("no Change winner in Lucky Draw").
- REG-S1472 (records/caching): every local picture a page names (icons in `<link href>`, `<img src>`) now gets `?v=<commit>` at build time, as scripts and styles already did. Before, the icons kept a fixed `?v=3` from the Bingo start (or none: `/favicon.svg`, `/favicon.ico`), so new art did not change their addresses and a returning browser could keep an old icon for up to 4 hours. `pages/cache-bust.mjs`. Test: `apps/web/test/cache-versioning.test.ts`.
- Not changed (owner decision or already true; see the PR): REG-S0573 (already true: the 1.6.0 "Notify me when this game begins" of PR 5 is not merged; the pwa.js "Notify me" button is the older news notice), REG-S1464 (100,000 people and an e-mail to every winner need a new pack price and a new field), REG-S1318 (name and location conflict with the ID-only rule of 20 Nov 2026), REG-S1341 (the on-screen privacy line is the owner's 20 Nov 2026 wording).
- The service worker cache moves to cb-game-v39 (zsw.js) because offline.html, which is in the pre-save list, changed its footer.
- Version 1.6.11 in `version.json`, `package.json`, `apps/edge/src/releases.json`, the footer of every page, `apps/edge/src/site-shell.gen.ts` and `docs/KNOWLEDGE.md`.

## 1.6.10 - 13 Dec 2026

Not merged and not deployed; the PR holds the status. Stacked on the 1.6.9 release (live).
- Route review D2 (12 Dec 2026): the open writes `claims`, `over` and the funnel events (`/stats/e`, only when `FUNNEL=1`) had only the shared daily write budget, so one script could use it up and block joins.
- New `writeOverLimit` in `apps/edge/src/worker.ts`, the same counter table and network key as the join limit (an IPv6 address counts by its /64). Base allowance per network per day: claims 2000, over 300, funnel events 3000. A paid game raises the claims floor to pack x 30 and the over floor to pack x 3.
- The master console bridge (`/api/console/`) is NOT capped: its calls come server to server and are authenticated by their own key, so a per-network cap would share one allowance between all customers.
- A refusal is the calm "busy" answer a join gets (HTTP 429, `code: "busy"`); funnel events get the empty 204 they already return, and nothing is counted or logged for a refused event. A counter that cannot be written lets the write through.
- Why these numbers: one claim per POST (the route accepts up to 7 in one POST), and a phone posts only when a pattern is won (about 10 posts a round at most); "over" is sent once per phone; funnel events are a few per visit. The base figures sit well above one phone's real rate.
- A request is charged only when it changed something: a claim only when it stored a new claim, an over only when the report was counted (not before the game ended, not a repeat), a funnel event only when it is a valid event. Junk and repeats never use an office's allowance.
- Charge by rows: a POST is charged by the number of claims it stores (up to 7 per POST), in one atomic statement.
- The cap is soft: the read happens before the store and the charge after it, so concurrent posts from one network can each pass the read before a charge lands; the overshoot is bounded by the concurrent posts. The charge itself is atomic, so no charge is lost.
- A fabricated claim from one joined card (a new pid, pattern, round and idx row) is counted: the server cannot know whether the card won. Accepted; documented.
- The sizing of the claims floor (pack x 30, about 10 posts per round per phone) is not measured.
- The wlim/ rows sit outside the usage table and are never purged (one row per network, route and day).
- Counter scope (documented): the counter is per route, day and network, not per game. A free game on the same office address as a large paid game can hit 429 once the paid game's traffic passes the base; the floor only applies to the game that raises it. Accepted for this release; the fix (a per-network maximum floor across games) is for a later release.
- Funnel (documented): the funnel base of 3000 per network per day has no pack floor, so a very large office can have funnel events dropped once the day passes 3000.
- Per-card bound (not a per-card sub-limit): the claim table's primary key is (eid, pid, pattern, round), so one card can store at most one row per pattern per round, that is at most 9 x rounds rows for the whole game (9 = the 8 claimable houses plus lucky, for Lucky Draw and Bingo). Many cards on one address each use their own rows, about 9 x rounds each; for a free game of up to 10 cards that is far below the base 2000 per network per day.
- Known residual (existed at base; D2 does not make it worse): a duplicate claim, or a repeat over, spends the shared daily write budget before its INSERT OR IGNORE (base e830b3e: worker.ts:1944-1945 (claims), lifecycle.ts:136-137 (acceptOver)). So one card can resend the same request without a 429 and push the shared budget up; the shared 503 is the backstop for everyone. Follow-up: a per-network attempts counter at about 10x the stored allowance, or moving the spend after the insert.
- Funnel (off by default in the repo): Lucky Draw: the /stats/e route returns 204 before any count when FUNNEL !== "1" (worker.ts, /stats/e). The production value is not verifiable from the repo. When it is on, the funnel counter write is a kv upsert and is not counted in the usage table.
- A claim refused by the shared daily write budget (503) counts only the rows stored before the refusal: those rows are charged, and the refused rows are not.
- Tests: `apps/edge/test/write-caps-d2.test.ts` (the office floor, no count on a refusal, the day rollover, fail-open, the real claims and over routes, funnel counter and log).
- The service worker cache moves to cb-game-v38 (zsw.js) because offline.html, which is in the pre-save list, changed its footer.

## 1.6.9 - 12 Dec 2026
A card can only record a claim from its own phone. The device check on the claims route was skipped (the check that depends on check-in is always off in Lucky Draw), so a claim could be stored with only the public card id. The check now always runs, with a test that a wrong device is refused and the card's own device is accepted.
- `apps/edge/src/worker.ts` (route POST /api/z/:id/claims): device check unconditional.
- `apps/edge/test/claims-device.test.ts`: new test (wrong device refused, no device refused, own device accepted).
- Version 1.6.9 in `version.json`, `package.json`, `apps/edge/src/releases.json`, the footer of every page and `apps/edge/src/site-shell.gen.ts`.
- Rollback: Pages Production c119ec5f (1.6.8, commit 123df21).

## 1.6.8 - 12 Dec 2026
Terms, Payment and credit (clause 2.3) now use the Corporate Housie (Tambola) wording, word for word, for the two sentences about a cancelled game and a stopped game. Nothing else on the pages changed.
- `apps/web/public/terms.html`: the cancel sentence now reads: "A paid game can be cancelled until its start time. It then stays with the Organizer as Moneypenny Credits for a new game of the same kind, in the same currency, within the same 365 days from the date of payment. Unused Moneypenny Credits lapse at the end of day 365, and an e-mail is sent before it lapses."
- `vendor/game-core/packages/wording/src/documents.ts` (not used by the live page): only the stopped-game sentence was changed to match; the rest of that file's older text is listed in docs/KNOWN_ISSUES.md.
- DELIBERATE CHANGE FOR CUSTOMERS: a game that is stopped because it is outside the terms (section 8) now keeps its payment as credit: "the payment stays as credit". The earlier Terms text said it keeps no credit.
- The pre-existing first sentence of 2.3 ("Every game is paid only through the console...") is unchanged.
- Version 1.6.8 in `version.json`, `package.json`, `apps/edge/src/releases.json`, the footer of every page and `docs/KNOWLEDGE.md`.
- Rollback for the live 1.6.7: Pages Production c94357ba-da61-45e3-b4b9-e0ed1ec959ba is 1.6.7 (commit 960acd4). The 1.6.6 build is 5200e4d7-5865-4c66-8afc-df946e80d326.

## 1.6.7 - 8 Dec 2026

Not merged and not deployed; the PR holds the status.
- `apps/web/public/brochure.pdf` made again with `tools/make-brochure.mjs`. The PDF now matches the current live pages (the prices and the Moneypenny Credits sentence), which the old PDF did not. The old file was stale, which made CI red (`customer-text-1-6-0.test.ts`).
- `apps/web/tools/brochure-print.html`: spacing and type size tightened (CSS only) so the whole footer, with the operator line, fits on the one A4 page. No wording or price edited.
- New test `apps/web/test/brochure-pdf-text.test.ts`: every text of the print page, footer included, must be in the text of the PDF.
- Footer version stamp 1.6.7 on every page.
- NOT in this release: the one-game limit for console keys (CL-LUCKYDRAW-04). Porting the Corporate Bingo rule as it is would refuse "Add a Host" and "Add a Co-host" on the game screen.

## 1.6.6 - 7 Dec 2026

**Live status (added 7 Dec 2026, docs only):** LIVE on 7 Dec 2026. Cloudflare Pages deploy `5200e4d7-5865-4c66-8afc-df946e80d326`, rollback `fb244556-156c-491f-9046-ebb4306de83c` (1.6.5). Live `/version.json` reads 1.6.6, commit `7a37b0395374` (PR #22, merge `a302c17`). Two independent PASS audits plus a replica re-test PASS. This live 1.6.6 is the UAT bug-fix release built on 1.6.5. It is NOT the older owner-held "1.6.6" plan (Razorpay hosts out of the CSP, partner-terms line 51 refund wording): that plan is unbuilt; gate G8 and UAT U07 stay open.

UAT bug-fix batch (owner order 7 Dec 2026), built on 1.6.5 (live deploy fb244556). The earlier held "1.6.6" content is NOT in this release; the number is the next one by the records.
- `pages/build.mjs`: `cur.js` and `cups.js` are now in the build list. They answered 404 (as text/html) before, so the INR / US$ switch and the cups script never ran on the home and pricing pages.
- `apps/edge/src/ai-link.ts`: the size list says US$ instead of USD (text only; the price code is unchanged).
- `apps/edge/src/visitor-currency.ts`: a country code that is not two letters (for example A1) is unknown and gives INR, the same as the console and Housie.
- `apps/web/public/site.css`: the retention table on the legal pages has fixed columns and wraps long words, so a 360 px phone does not scroll sideways (the UAT report named `document.css`, but no page links that file; the rule is also in document.css at its old place, unchanged).
- The footer of every page and the shared site shell say "Version 1.6.6, released 7 Dec 2026" (`games-standard-1-6-0.test.ts` G-9 keeps footer = version.json).
- No price, payment-flow or game-rule change. Tests: `apps/edge/test/ld-1-6-6.test.ts`.

## 1.6.5 - 6 Dec 2026

**Live status (added 7 Dec 2026, docs only):** LIVE from 6 Dec 2026 08:44 IST to 7 Dec 2026. Deploy `fb244556-156c-491f-9046-ebb4306de83c` (PR #21, `a893c64`), rollback `20b078e1`; superseded live by 1.6.6.

- Prices by country (the Corporate Housie 1.17.7 pattern): `apps/edge/src/visitor-currency.ts` + `pages/functions/_middleware.ts` put `<meta name="tb-cur">` on `/` and `/pricing` from `request.cf.country` (else `CF-IPCountry`): IN gives INR, any other country gives USD, unknown/XX/T1 gives INR. These pages get a per-request CSP nonce and `private, no-store`. `apps/web/public/cur.js` (copied from Housie) is the switch ("₹ INR" / "US$"), kept in localStorage `tb-cur`; `common.js` gains `TB.currency`, `TB.setCurrency`, `TB.consolePayUrl`; `cups.js` and `site.js` follow it. Prices come only from TB.PACKS (= the Housie table, 8 sizes). US$ is shown as "US$", never "USD", and the "No GST" note is hidden next to US$.
- Console links on those pages carry `currency=INR|USD`; the old pay pages' 302 to the console carries it too.
- `console-adapter.ts` reads `PAY_VIA_CONSOLE` through the shared `pay-flag.ts` (`consolePayOff`). Own-order routes still answer 410; no Razorpay host in any CSP.
- `tools/legal/refund-policy.frag.html`: "There is no refund after payment" is replaced by the Moneypenny Credits wording (a paid game cancelled before it starts comes back as Moneypenny Credits, same currency, valid within 365 days).
- The Lucky Draw organizer screens have no prize-currency list of their own, so there was no "USD" label to change there.

## 1.6.4 - 6 Dec 2026

- The drafted legal texts in `tools/legal/*.frag.html` (Terms, Privacy, Refund policy) no longer say we / our / us: they name Corporate Lucky Draw, the service, the organizer or IT Services by Rajat Agarwal. The meaning is unchanged: refund terms, the 365-day credit, the seller, the Grievance Officer and Indian law. The dispute clause of the drafted Terms now names the seat as New Delhi, India, as on the served Terms page (owner ruling 3 Dec).
- The no we / our / us test now also reads `tools/legal/*.frag.html`. The page builder stays switched off; served pages are not generated from these drafts, so no served page changed except the footer version.

## 1.6.3 - 5 Dec 2026

- `POST /api/z/<id>/pay-with-credit` is closed (410, the console line) whenever `PAY_VIA_CONSOLE` is set to anything but "0", also when `CONSOLE_PUBKEYS` is missing (audit LD162-A-L1).
- One reading of `PAY_VIA_CONSOLE` (`apps/edge/src/pay-flag.ts`): only the exact text "1" counts as on; an odd value ("true", "1 ") never opens an own order, game-held credit or a central order (audit LD162-A-L2).
- `gameday-copy`, `rights-pages` and `setup-choices` web tests counted 0 tests (their Bingo cases had been removed, leaving empty blocks); they now check real Lucky Draw wording. Prices, the seller name, the brand and the test switch are not changed.

## 1.6.2 - 5 Dec 2026

- Every game is paid only through the console: the console, then Moneypenny, then IT Services by Rajat Agarwal, then Razorpay (owner rule, 5 Dec 2026). Corporate Lucky Draw takes no money itself. `PAY_VIA_CONSOLE` is now "1" in `pages/wrangler.toml` (with `CONSOLE_PUBKEYS` already set, so the go-live is complete in one step), and `GET /api/payments/status` answers `viaConsole: true` with `consoleOrigin` (audit LIVE-PAY-RECHECK G2).
- The old pay pages answer 302 to the console (to the right game when the address names one). The old pay and order routes answer 410 with: "Payment is made in your console now. Please open your console and press Pay." (`legacyPayGate` in `console-origin.ts`, used by the Worker and the Pages middleware). The pay module also refuses every own-order route by itself while `PAY_VIA_CONSOLE` is "1", even if the console keys were missing, and `placeOrder` opens nothing (audit S0575, A-NEW-1001, S0527, S0594). Razorpay's own notice (`/api/payments/webhook`) still records money already paid.
- `common.js` no longer loads Razorpay's payment window (`checkout.razorpay.com`), and the pay page's security header no longer allows it (audit G4).
- A cancelled game paid through the console can never be moved back to a new date, whatever the switch says (also after a roll back to "0"), because its payment has already come back as Moneypenny Credits. The cancel mail and the cancelled card say so. This is the console's go-live gate (audit 047-A H2), ported from Housie 1.17.4 (E1/E9): `hasConsolePayment` in `cancel.ts`.
- Until the server has said how payment works, the pay page and the pay link page show no pay button and no pay link, only: "The system is still checking how this game is paid. Please try again in a moment." (no answer in 8 seconds also counts as not known).
- One refund sentence everywhere Corporate Lucky Draw states it (home page, Terms 2.3, Trust page, guide, brochure print page, site order sheet, pay page, AI facts, AI link and AI functions, cancel mails, the AI work prompt): "If you cancel a paid game before it starts, your payment comes back as Moneypenny Credits, valid for 365 days. Unused credits end at the end of the 365th day."
- The saved copy of the game files on phones is renewed (`cb-game-v36`). Prices, the seller name, the brand and the test switch are not changed.

## 1.6.1 - 5 Dec 2026

- Every question in the organizer steps shows Completed (dark blue) or Please recheck (maroon) with what to fix (owner order, 5 Dec 2026). In the six organizer steps (`apps/web/public/zc.js`), once a step is saved and the answer is unchanged the question shows a small dark blue "Completed" mark. When Save (or Publish) is refused, the question it is about shows a maroon "Please recheck" mark, one line under it with the same words Save gives, and a maroon outline on the control; its step opens and the page scrolls to it and puts the cursor there. The step button shows "N to recheck" while any question in it is wrong. No mark before Save is pressed; a mark clears as soon as the answer is changed. Words are always shown, not colour only. Audit A round 1: a wrong or incomplete entry never saves silently and never shows a false Completed. Size and winners that are empty, 0, negative or not a whole number are marked, never changed silently; a brand colour with no company name asks for the name; Completed shows only for what the server really kept, and words the server changed (signs it cannot keep) show the saved text with a calm note under the question; a refused first Save of a new draw keeps the typed answers (the draft id is kept only once it exists, so the page never waits on Loading), and the first Save now sends every answer; a date more than 30 days ahead, a brand name and a message are marked on their questions; each Save clears crosses whose cause was fixed elsewhere; a wrong field gets aria-invalid and aria-describedby; the server's mobile-number line no longer ends in "undefined". Audit B and C rounds: the brand colour row always shows what the server will keep. A new draw, or a draw with no saved brand, shows "No colour"; a colour with no company name is always marked "Add the company name to use this colour" (never dropped silently; the cursor goes to the name, and typing the name clears the mark); a name with no colour is marked too; emptying the name of a saved brand (its colour untouched) removes the brand at Save, then the row shows "No colour" and "Brand removed." (erasing a name to retype it keeps the colour). After a Save or Publish that the server refused, the page reads again what the server really keeps (a refused attempt can already have saved part of the answers): name, size, date, time, how the game starts, winners, prizes, brand name, colour and message show Completed only when they match the saved values (e-mail and mobile never show Completed); the typed answers stay as they are, Save stays blocked until that reply is shown, and an older reply never replaces a newer one. A Save the page itself refuses sends nothing and leaves the colour row as it was. "Brand removed." also shows when a refused attempt had already removed the brand, and a brand saved only by a refused Publish can be removed by emptying its name. The note gives every real reason (extra spaces joined, signs left out, cut to its limit, for example 80 characters for a prize); a prize cut at 80 characters shows Completed on what was kept; a prize line of signs alone is marked; the paid-pack size words map to the size question (a paid game shows the game-day page, so this is a safety net); the Co-host start-up words no longer mention a tick box. Test: `apps/web/test/question-marks.test.ts`.

## 1.6.0, audit round 4 (owner rulings of 3 Dec 2026, final)

- **The price table is back, and is the only price source:** 100 = 2,399; 250 = 3,499; 500 = 4,699; 750 = 5,899; 1,000 = 7,099; 2,500 = 11,799; 5,000 = 17,699; 10,000 = 29,499 (US$ 34, 51, 67, 84, 101, 169, 253, 421). The three-price list (2,872 / 4,872 / 7,882) of round 3 is removed everywhere.
- The pricing and home pages show three cups (100, 250 "Most chosen", 500) and a "See all sizes" list of the other sizes. `cups.js` reads the amounts from the pay screen's table (`TB.PACKS`); visitors outside India see the US dollar column. A game of more than 10,000 people is invited to get in touch.
- Time-zone choices show zone names with UTC offsets (for example "Gulf time (UTC+4)"), never city names; the console's time label shows an offset.
- The old name is removed from page scripts and source comments. Test: `apps/web/test/cups-same-amounts.test.ts`, `names-and-zones.test.ts`.

## 1.6.0 - 2 Dec 2026

Corporate Games standard (ops-register G-1, G-2, G-3, G-4, G-8, G-9, G-10, B-F2; BOSS-PROMPT section 12 rulings). Branch `feat/games-standard-1-6-0-2026-12-02`. Not deployed.

- G-1: the agreement line (`consent.js`) links to this game's own `/terms#terms`, `/privacy#privacy` and `/terms#game-rules` (it pointed at the shared home page's terms, `home.corporatetambola.com/terms`, a shorter page that is not this game's own); `terms.html` got anchors for those sections.
- G-3 and B-F2: one free button, **Free up to 10 people**, in the menu, hero, cta bands, brochure and footer; it opens the console (`https://console.corporatetambola.com/?from=luckydraw&visit=first&demo=luckydraw`). The footer "The games" list names Corporate Housie (Tambola), Corporate Bingo and Corporate Lucky Draw through the console. The shared games bar is the canonical v6 (same bytes as Housie and Bingo), loaded with `?v=6`.
- G-4: "up to 100,000 people" is gone from the Terms and from the Trust page and AI facts.
- G-8: no we, our, us, engagement or "Players are 18 or older" on the pages; "not allowed" in the Terms became "outside these terms". The one first-person sentence kept is the owner-approved "Billing data is kept for audit and tax reasons." (round 2 of the audit extends this to the page scripts and the edge messages: see "Audit round 2" below).
- G-10: the home page, pricing page and `llms` show the owner's three cups (Small 2,872, Medium 4,872 Most chosen, Large 7,882); the festive banner text is gone. Round 3 (owner ruling of 3 Dec 2026): the pay screen (`common.js` TB.PACKS, `site.js` price card) and the server table (`packages/shared/src/pricing.ts`) carry the same three cups; the old eight-pack table is gone (see Audit round 3).
- G-9: buttons at least 44 px; `prefers-reduced-motion` guard; the footer version follows `releases.json` (kept by `version-standard.test.ts`).
- Mark 139 (owner order of 25 Nov 2026): markup, CSS and the guard test are taken over from the open PR 6 (`p1/mark-139-2026-11-25`), which this release makes redundant. Every page under `apps/web/public` and every page the worker builds carries the mark once.
- **Mark १३९ is Devanagari only, a static symbol (final owner ruling of 2 Dec 2026, on all products, e-mail and web pages).** Every page, page string, generator and picture carries `<div class="mark139 notranslate" lang="hi" translate="no" aria-hidden="true"><span>१३९</span></div>` as the first element of the body (same CSS); `translate="no"` and `class="notranslate"` keep any translator away from it, and it is in no language or translation file. **Every e-mail** now carries it too: `apps/edge/src/brand.ts` (`pageHtml`, the one wrapper all e-mails go through, including the payment, invoice, report, rights and AI-link mails of `pay.ts`) puts `MARK_EMAIL` (`apps/edge/src/mark139.ts`: small, centred, inline styles, same attributes) first in the body. `mark139.test.ts` now requires the Devanagari form on every page and e-mail template, refuses Latin and any other script's digits in the mark, and fails if the mark is found in a translation or language file. Plants shown to fail, then restored: Latin 139 on one page, Bengali digits on one page, Latin 139 in the e-mail mark, and the mark in a language file. `og-card.png` is a picture file with no mark text; no text-form og image exists.
- **X8 (owner ruling, 2 Dec 2026): only "India" as the place.** Every page, legal page, not-found and offline page, `llms.txt`, the structured data, the Trust page, the AI facts and the e-mail and invoice sources were searched for a street, building, town, state or pin code: none is in the source, but one of the two old compiled-Python cache files (`apps/web/tools/__pycache__/site_shell.cpython-314.pyc`, tracked in the repository) still held the old address text from an earlier build; the other one (`...cpython-313.pyc`) did not. Both are removed and `__pycache__/` and `*.pyc` are ignored now. A test reads every built page and file under `apps/web/public`, the Trust page, `llms.txt`, the edge source, `packages`, the legal sources and the tools, and fails if a place word returns. Audit round 2: the place words are now written in the tests in pieces, so the plain words are not in the repository at all (a repository-wide, case-insensitive search finds none), and the list now also holds a sector number and two further city names; checked: planting those three place words in `about.html` makes both tests fail (shown, then restored). The live site shows the old text until this release is deployed.

### Audit round 3 (two independent audits failed head 884adc9; owner rulings of 3 Dec 2026 applied; version stays 1.6.0)

- **Pricing = the three cups everywhere (ruling 1):** Small 2,872 (up to 100), Medium 4,872 (up to 500), Large 7,882 (up to 1,000). `packages/shared/src/pricing.ts`, `common.js`, the home and pricing pages, the brochure and the AI size list all show them; the old eight-pack table and the festive 50% card are gone. US dollar amounts are the old ones for the same sizes (34, 67, 101): OWNER to confirm. A game for more than 1,000 people has no cup price and the pay step asks the organizer to get in touch. New test `apps/web/test/cups-same-amounts.test.ts` (page, pay and server amounts are identical).
- **Sizes only up to 10,000 (ruling 2):** the console chips stop at 10,000 (100000 / 1,00,000 removed), the typed size is capped at 10,000 (field and save), and a gentle line under the chips invites a larger group to get in touch. The server's own limit is unchanged.
- **Legal seat (ruling 3):** Terms 1.5 now says the seat of the arbitration is New Delhi, India and the courts at New Delhi, India have exclusive jurisdiction. This is the one allowed city mention; `no-address.test.ts` allows exactly that clause in `terms.html` and still fails for the same words anywhere else or a second mention.
- **Brochure:** `apps/web/tools/brochure-print.html` rewritten in the owner's words (Lucky Draw, three cups, mark first), the PDF rebuilt from it (`node tools/make-brochure.mjs`), and the test now checks the source and that the PDF was made from exactly that source (`brochure-pdf.sha256`).
- **Messages people see:** "engagement" is gone from the beacon, console (`control.js` rebuilt), upload and invoice brand line; the owner price panel says Participants; the Bingo "FREE counts" lines say "The middle square counts".
- **Rehearsal e-mails:** the red rehearsal box now goes after the mark, never before it (`rehearsal-mark.test.ts`).
- **Test blind spots closed (each shown to fail by a planted break, then restored):** one-word labels, text inside SQL inserts, packages/beacon, shared and billing, all JSON text in public, inline page scripts, every attribute (`data-tip` etc.), the brochure source and PDF, the console size chips, the rehearsal wrapper.
- **Not changed, for the owner:** the PDF report still draws the rupee sign as "Rs " (Helvetica has no rupee glyph; needs an embedded font); the ledger catalogue note "Rs 1 / US$ 1" lives in an applied migration; "United States" in the guide; the API action name "erase"; the word "guests" in `llms.txt`.

### Audit round 2 (independent audit failed head a65154d8; every point fixed here, version stays 1.6.0)

- **Place words:** see X8 above. `no-address.test.ts` and `games-standard-1-6-0.test.ts` build the words from pieces, so no place word is spelled out anywhere in the repository.
- **No "100,000" anywhere a person reads it:** the old figure is gone from the console size chips (`zc.js`), the AI link and AI function lists and the two size-limit error messages in the worker (they now say "within the size limit for one game"; the limit itself is unchanged). `limits-1nov.test.ts` follows the new sentence and checks the figure is not named.
- **Script-drawn and edge text:** the payment pages (`pay.js`, `paykit.js`, `paylink.js`, `paytest.js`), the rights page (`rights.js`), the organizer console (`zc.js`, `site.js`), the help centre (`guide.js`) and the edge messages, e-mail bodies, report text and AI facts no longer say we, our or us, erase, engagement, Rs with a figure or players. They say you, the game, deleted and participants. Only the owner-approved sentence "Billing data is kept for audit and tax reasons." is first person. No logic, identifier, file name or payment amount changed. Kept on purpose: the API names `erase` / `erasure` (the action and the form value the server expects) and the consent boxes in `consent.js` / `consent-text.json` (the owner's approved, version-stamped legal sentences, stored by hash; they still say "players" and need an owner-approved new version to change).
- **New test `apps/web/test/customer-text-1-6-0.test.ts`:** reads the strings (not the comments) of every page script and every edge source file, and the visible text of every built page, the Trust page and `llms.txt`, and fails on any ruled-out word. Plants shown to fail, then restored: `We could not` in `pay.js`, `erased` in `rights.js`, `up to 100,000` in `zc.js`.
- **Free wording:** the only free wording is now "Free up to 10 people". Gone: "A demo game is free" (Terms 2.1), "Building and publishing are free" (home, how it works, pricing, about, Trust page, `llms.txt`, AI facts, AI link, worker texts, the generator sources), "Start free", "Join free" (partner page), "free demo", "free draft", "Publish (free)", "free of charge" and "free from any claim" in the Terms (now "at no charge" and "holds ... harmless"). The default name of a demo draw is now "Lucky Draw" (shown as "Demo: Lucky Draw") instead of "Free demo draw".
- **Housie:** Terms 9.2, its contents line and the retention table now say Corporate Housie (Tambola) (the anchor `#game-rules-tambola` is unchanged so old links keep working). Tic Tac Toe, Snakes and Ladders and Luck by Chance stay named in the Terms; they are hidden games and the sentences stay true.
- **Participants, not players** on the pages, the page scripts and the edge messages (the legal consent boxes excepted, see above).
- ~~Known: pages show 3 cups while checkout has the old packs~~ Settled in round 3: one price list everywhere.
- Fixed claims in the first write-up of this release: home `/terms` is not a 404 (it is a real but shorter shared page, so the link was changed because it is not this game's own text); only one of the two tracked `.pyc` files held the old address; the "7 failures on the base" figure was measured on a Windows checkout whose line endings were converted: see the test report in the pull request for the real list on an LF checkout.
- Not done: the old sections of the shared Terms that describe other games keep their own words (Bingo, Tic Tac Toe and others by name); the legal consent boxes (see above); the two old `tools/legal/*.frag.html` source fragments (not shipped; the shipped pages are already clean); the brochure PDF (see above); the live site was not checked and nothing is deployed.

## 1.5.6 - 2 Dec 2026

Owner order 1 Dec 2026 (P6): Bingo, Housie and Lucky Draw are reached only through the console. Games strip only; no payment, console or server change. Branch `p6-bar-console`.

- `apps/web/public/gamesbar.js` is now the shared Corporate Games bar version 5: Corporate Bingo and Corporate Tambola open `https://console.corporatetambola.com/?from=luckydraw&visit=first&demo=<bingo|tambola>`; Corporate Lucky Draw (this site) is a normal "you are here" link, no longer "Coming soon". Tic Tac Toe, Snakes and Ladders and Luck by Chance are unchanged.
- Tests: the pinned checksum of `gamesbar.js` in `brand-site.test.ts` is the new one (the CSS is unchanged); `gamesbar.test.ts` has a new test that pins the exact link list.
- Not verified: the bar on the live site (not deployed).

## 1.5.5 - 2 Dec 2026

- The short-lived key used by the one-tap publish approval is now limited to publishing the game it was made for.
- Opening the game from the console is now accepted only with a sign-in that the console itself made.
- While payment through the console is switched off (PAY_VIA_CONSOLE written and not 1), no game is reported as payable and a paid notice is not taken.
- A tab opened from the console keeps that sign-in in the tab only; the sign-in saved on the device is no longer replaced or removed by it.
- Sign-in at the game's own pages, the free path from the console and prices are as before.

## 1.5.4 - 1 Dec 2026 (not deployed)

Settings with this release: `CONSOLE_PUBKEYS` (the console's public key, from its `/auth/pubkey`) and `PAY_VIA_CONSOLE=0` in `pages/wrangler.toml`, so the console can open free draws. Payment through the console stays off. `DEMO_GAME` is not set.

- New declared state: CONSOLE_PUBKEYS set and PAY_VIA_CONSOLE written as 0. The health check accepts it (go_live.free_only), nothing is redirected and no payment is switched. Keys with PAY_VIA_CONSOLE left out are still reported as a half switch.
- Console bridge copied again, byte for byte, from the console repo (adds /api/console/payable and the 30 second mark lease).
- Arriving from the console for a free game: with DEMO_GAME on, the demo draw for 10 is now made (before, the page tried to press a button that was not on the screen); with it off, the six steps open with 10 people already set.
- The console is told a published game for up to 10 people is free, not paid.
- With this release pages/wrangler.toml sets CONSOLE_PUBKEYS and PAY_VIA_CONSOLE=0, so the console routes answer and nothing is redirected; paid orders through the console still depend on the console not sending a paid notice, and its payment switch is off.

## Unreleased (29 Nov 2026, docs only)
Documentation only; the version stays 1.5.3. `docs/KNOWLEDGE.md` gains a section "Draw settings, claim and result", read from `apps/edge/src/draw.ts`. No code, page or footer changed (every page footer already shows "Version 1.5.3, released 22 Nov 2026"). Not deployed.

## 1.5.3 - 22 Nov 2026 (branch `p1/owner-rules-v1-1`, PR #3, live)

Status added 1 Dec 2026: this version is live. The site's /version.json reported 1.5.3, commit 6bd8faeb6ed2, built 28 Nov 2026, 15:33 IST. Wording below that says it is not deployed was written before release.

Plain words: **we merged the live code of 5 Nov into the v1.1 branch.** The live site runs commit `d040396f69f0` (5 Nov 2026). This branch had grown away from it: it was 32 changes ahead and 49 behind, so deploying it would have silently dropped live fixes. Now it holds both.

- **Everything live is in this branch again.** The join retry with a small random wait, the second-round route classes, the end of a draw that can be finished again after a hiccup, the owner's free test packs, the runner key, the owner's private price for one game (database change `0032_price_adjust.sql`), the changes to the page shell and the wrangler settings, the shared payment page, the demo game and the single Terms document.
- **Everything from owner rules v1.1 is still here.** ID-only invitations, the frozen list of entries (a Start press closes the list and waits for a beacon round that does not exist yet), the IPv6 guess limit, the true help text, the ₹ sign, the one privacy line and the one billing sentence.
- **One database file was renumbered.** The frozen-list change was `0032_draw_freeze.sql`, the same number as the live price change. It is now `0033_draw_freeze.sql`. Production has run only up to `0032_price_adjust.sql`, so run `0033_draw_freeze.sql` before this branch is deployed.
- **Where both sides changed the same words,** the v1.1 wording stands. Where only the live side changed, the live change stands (for example: no street address anywhere; a paid game can be cancelled until its start time; a wrong or double charge is refunded).
- **Tests that checked the old behaviour were updated, not deleted:** the demo game is by invitation only; a Start press after a Stop waits for its beacon round; the old Legal, Privacy and Data pages now forward to the one Terms page, so their checks read that page; the old sign-in sheet stays closed because home is the one login.

- **Default branch reconciled (28 Nov 2026).** The repo default branch (the old 1.4.0 line) now contains this 1.5.3 line, so it holds exactly the code that is live (commit `7b9226a`). The only addition is the default-branch version stamp: `/version.json` also carries `version` (from `apps/edge/src/releases.json`). No game, edge or page behaviour changed. Not deployed.

## 1.5.2 - 22 Nov 2026 (branch `p1/owner-rules-v1-1`, PR #3, not deployed)

Fixes for both independent audits of commit `9024db8` (1 High, 3 Medium, several Low). In plain words:

- **The limit on wrong employee IDs could be walked around on IPv6.** The game counts wrong IDs per internet address. A home or office line on IPv6 owns about 18 billion billion addresses and can change the last half of its address on every try, so it was never counted. Now an IPv6 address counts as its first half (the "/64"), so one line is one visitor. IPv4 addresses work as before. The count is also made in one step, so tries sent at the same moment cannot all slip under the limit. Added a second limit: at most 500 wrong IDs on one game in 10 minutes from anywhere. The same grouping now applies to the limit on new seats, so a script cannot flood the waiting room from many neighbouring addresses. Tests: `apps/edge/test/guess-limit.test.ts` (3 of them fail without the grouping).
- **An ID you type is matched to your list. It is not proof that you are that person.** This is the owner's accepted rule (BOSS decision, 22 Nov 2026; see also `docs/ROLES_AND_CONSOLE_SPEC_3.md`: "matched to a list, not proven") and it is now written down where people read it, including the player's help text. Because of it, we do **not** count a right ID and we do **not** limit right IDs per address: a whole office shares one address and must be able to get in. Only wrong IDs are counted. What we changed: the check "is this you?" no longer shows the person's name. It only says whether the ID is on the list. Nothing about the person is shown until you (or a Host) say yes.
- **A draw being made could still be voided in two more ways.** Closing the whole organizer account, and a deletion request sent by e-mail, ignored the frozen list. A person who had already seen the public random number could have removed everybody and killed the draw. Both are now refused until the winners are shown, then work again. The "please wait" message no longer promises "a minute at most": it says the list stays closed until the draw has been made, for example when the public random number cannot be reached. Tests: `apps/edge/test/draw-frozen-guards.test.ts`.
- **The public Legal page still said all player data is deleted in 24 hours.** It now says the one true line, like every other screen: player details are deleted within 24 hours of the draw; the organizer's, hosts' and winners' details are kept for 365 days; invoices as the law requires. Test: `privacy-line.test.ts`.
- **The sign-in help named a button that no longer exists.** The sign-in e-mail's button says "Sign in". The sign-in page, the partner page and its help still said "Sign me in". They now match. Also changed to speak to you: "Create your game", "Back to your game", "Open your game button", "Close your partner account".
- **Older games that asked for a mobile number now ask for an ID.** A game saved by an older version could let a listed mobile number in with any ID. A typed mobile number is now never a way in, and it is not kept.
- **Words made plainer.** The 1.5.1 notes below no longer use developer words.

Not changed, on purpose (each is on the owner's list in `docs/KNOWLEDGE.md`, "Known gaps"): the signature of a payment notice does not cover the item and the order number (a change in the console's repository; the game re-checks size and owner every time); the console's own `*` header; organizer, host and co-host seats can win; the new agreement-box wording needs the owner's read.

Version 1.5.2 in `version.json`, `package.json`, this file, `docs/KNOWLEDGE.md`, `apps/edge/src/releases.json` and every page footer.

## 1.5.1 - 22 Nov 2026 (branch `p1/owner-rules-v1-1`, PR #3, not deployed)

Fixes for the second independent audit of commit `42ae412` (1 High, 2 Medium, 4 Low). In plain words:

- **H-A, a Start pressed early could still be undone.** If the organizer pressed Start long before the start time, the list of entries closed, but "delete one person", "delete everybody", "cancel the game", "un-bind a card" and "send a card link again" still worked, so the organizer could look at the public random number, see who would win and remove that person. Now all five are refused (409) from the moment the list closes until the winners are made; after the draw they work again (the right to delete is kept). Where: `worker.ts` (`entriesFrozen`, `forget`, `erase`, `unbind`), `people.ts` (`resendPerson`), `cancel.ts` (`cancelPreview`). Tests: `apps/edge/test/draw-frozen-guards.test.ts` (5 of them fail without the fix).
- **M-A, a payment notice that stopped half way blocked every repeat.** The copied payment-notice checker answers "in progress" for ever to an order that is stuck. We cannot change that file here (it belongs to the console repository), so the game now forgets a half-done order that is older than 60 seconds before the checker looks. `markPaid` is safe to repeat, and the checker still checks the signature, audience, purpose, 60-second life and one-time id of every repeat. A fresh half-done order (a first try that may still be running) is kept. Where: `console-adapter.ts` (`sweepStaleMarking`), `worker.ts`. Tests: `console-paid.test.ts` (3 new). The console repo's own fix is still wanted, but the money chain no longer depends on it.
- **M-B, the signature does not cover `item` and `orderRef`.** Not fixable here (the checker is the console repository's). The game re-derives the size from the game and the owner from the signed `sub` on every call, so a changed `item` or `orderRef` cannot pay for another size or another person's game. Listed as a known gap.
- **L-1, one dashboard variable could undo "invite only".** `TEST_OPEN_JOIN` now makes the health check fail and names the variable (`console-origin.ts`, `go-live`). Test in `console-paid.test.ts`.
- **L-2, a guard with no test.** The "an unopened card cannot be taken up after the list closed" guard now has a test that fails without it.
- **L-3 and L-4** (the checker's `*` header; organizer, host and co-host seats can be drawn) are not changed: L-3 is the console repository's file and not exploitable (signed assertions, no cookies); L-4 is an owner decision (listed in `docs/KNOWLEDGE.md`).
- **Owner rule: everything the organizer and the Host read speaks to "you".** Zero first person, kept by `apps/edge/test/you-voice.test.ts`. Reworded: "Close my account" (`zc.js`), "Sign me in" (sign-in mail), "Use my credit" (messages), "My people" (message), and the agreement boxes K1, K2, K3, K5 and K6 (`consent-text.json`, `consent.js`, the Terms table). The player's own boxes (K4) stay in the first person on purpose. The exact wording of each box is hashed with every consent row; the owner should read the five new sentences.
- **Fairness sentence is now proved on every path**, including a Start pressed before the start time (`draw-frozen-guards.test.ts`, last test).
- Version 1.5.1 in `version.json`, `package.json`, this file, `docs/KNOWLEDGE.md`, `apps/edge/src/releases.json` and every page footer.

## 1.5.0 - 20 Nov 2026 (branch `p1/owner-rules-v1-1`, PR #3, not deployed)

Fixes for every finding of the independent audit of commit `302d251` (3 High, 4 Medium, 2 Low).

### H1 - the draw is fair even though it runs a little after the draw time
- **The list of entries is frozen** at the draw time (automatic) or at the press of Start (manual). A removal, a leave, a put-back or a late claim after that moment changes nothing. Where: `apps/edge/src/draw.ts` (`entryPids`, `freezeAt`, `registrationClosed`), `apps/edge/src/people.ts` and `rights.ts` (a block now records `seat.blk_ms`), `apps/edge/src/worker.ts` (`listClosedFor`; nobody can be added or put back after the list closes), new migration `apps/edge/migrations/0033_draw_freeze.sql` (`draw.freeze_ms`, `draw.target_round`, `seat.blk_ms`).
- **Manual start uses a beacon round that is published after the press** (`manualRound` = the round public at the press + 2). The press closes the list and stores that round; the winners appear when it is published. An older, already public round is never used. Where: `draw.ts` (`runDraw`).
- **The draw is made without anybody opening a page**: the existing scheduled job (`apps/cron`, every minute, calls `/api/lifecycle/tick` which calls `drawTick`) makes automatic draws and finishes started manual draws. A page that asks does the same lazily, on the same frozen list. No new cron was needed.
- **Fairness text** says only what the code does: "No one knows the result before the draw. The list of entries closes at the draw time and cannot change after that..." (`DRAW_FAIRNESS` in `draw.ts`).
- **Simulation**: `apps/edge/test/draw-rules-sim.test.ts` runs 5,000 draws through the real draw code and checks nine rules against an independent oracle: rule failures 0 of 5,000 (0.00%). The same draws with the old entry list fail 76.5% (the control that proves the simulation sees the fault). The earlier 19.22% simulation was not in the repo, so its exact definition could not be reproduced; this one is the new, written-down definition. Regression tests: `apps/edge/test/draw-fairness.test.ts`.
- Screens: `apps/web/public/zc.js` (Start closes the list and waits for the winners), `z.js`.

### H2 - closed group, invite only, ID only, enforced by the server
- Every new game is made for the ID list; `whoCanJoin: "anyone"`, `closed: false` and any way of asking other than an ID (`verify: mobile|either|both`) are refused with 400. A game stored open is still treated as closed. A join with only a name or a mobile number is refused (`need-id`). An ID that is not on the list waits for the organizer. Where: new `apps/edge/src/invite-only.ts`, `worker.ts` (create, settings, join), `ai-go.ts`, `ai-link.ts`, `ai-functions.ts` (the AI guided path has no open choice), `zc.js` (no "Anyone with the link"). Tests: `apps/edge/test/invite-only.test.ts`.
- `TEST_OPEN_JOIN` exists only so the older engine tests (cards, claims, retention) can still make open games. It is named in no deploy file, no request can set it, and `invite-only.test.ts` proves it.

### H3 - the privacy line is true for winners
- One line everywhere: "Player details are deleted within 24 hours of the draw. The organizer's, hosts' and winners' details are kept for 365 days, and invoices as the law requires." Where: `draw.ts` (`NO_PERSONAL_LINE`), `z.js`, `zc.js`, `ai-link.ts`, `index.html`, `trust-page.ts`, the report PDF (`report-layout.ts`, rebuilt `reportgen.js`) and the report mail (`lifecycle.ts`).
- Consent K4 and K6 speak of IDs, not names and numbers (`consent-text.json`, `consent.js`). Tests: `apps/edge/test/privacy-line.test.ts`.

### M1 - a half-done paid notice can be finished by repeating it
- `markPaid` re-checks owner and size on every call (a wrong one is a `definite` refusal), sets the size, the people limit and the late-payment time in ONE statement, writes the two notes with INSERT OR IGNORE, is a no-op on a paid game of the same order, never moves the draw time on a repeat, and refuses a different order on a paid game. New read-only `payInfo(env,{eid,sub})` returns `{owner,item,paid}`. Where: `apps/edge/src/console-adapter.ts`. The bridge's own stuck `marking` row is fixed in the console repo (the vendored `console-bridge/` is untouched). Tests: `apps/edge/test/console-paid.test.ts`.

### M2 / M3 / M4 / Low
- Going live is one step: the redirects switch on only when BOTH `PAY_VIA_CONSOLE=1` and `CONSOLE_PUBKEYS` are set; `/api/status/health` shows which is missing and fails on a half switch. `/api/start` and `/api/auth/*` go to home when live. The sign-in page lets only the console hand-off through (`t` AND `go=console`); the sign-in page has no Google. Where: `console-origin.ts`, `pages/functions/_middleware.ts`, `admin.ts`, `signin.js`. Tests: `apps/edge/test/go-live.test.ts`.
- CSP of the console page: `frame-src` is the payment window only, `connect-src` allows `https://console.corporatetambola.com`, no wildcard, no Google, no Razorpay (`pages/build.mjs`, `apps/web/public/_headers`). Descriptor `payGame` and `consoleOrigin` in `zc.js`.
- The console's contract fixtures that do not need its fake game (14 of 40) now run against this game: `apps/edge/test/console-contract.test.ts`.
- The 7 whole-suite failures are gone: a stale Bingo big-screen test removed and listed in `docs/STALE_BINGO_TESTS.md`, six slow privacy tests get a 30 s limit, the owner-test date is no longer compared with today.
- New CI: `.github/workflows/ci.yml` (jobs `typecheck` and `each-file`; every test file is its own process, `tools/run-each-file.mjs`).
- Not fixed here (see `docs/KNOWLEDGE.md`, "Known gaps"): the signed assertion does not cover `item` and `orderRef` (the bridge, console repo); the bridge's stuck `marking` row (console repo); `to=pay` and `to=free` in the hand-off are read but the target page is ignored (the contract allows it); 26 of the 40 contract fixtures need the console's fake game.
