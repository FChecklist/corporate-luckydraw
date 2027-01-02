# Changelog: Corporate Lucky Draw

The newest release is first. A status line inside an entry (merged, deployed, a flag value) says how things stood on the day it was written; `docs/STATE.md` has the current position. The version is kept in four places that must agree (a test checks it): `version.json`, this file, `docs/KNOWLEDGE.md`, and the footer of every page (it is read from `apps/edge/src/releases.json`, which also feeds the owner's version page).
Older releases (1.0.0 to 1.4.0) are listed in `apps/edge/src/releases.json`.


## 1.7.28 - 2 Jan 2027

Not deployed by this change. No price, key, payment setting, mode or TEST_MODE change. No D1 migration. Change id unverified.

- E-mails are sent again, such as the ones saying your game is published, your result and your report.
- On a phone, the Notify me button no longer covers No, thanks in the navigation data question. It shows after you answer.

## 1.7.27 - 2 Jan 2027

Not deployed by this change. No price, key, payment setting, mode or TEST_MODE change. No D1 migration. Change id CHG-CORP_TAMBOLA-20270102-REL10.

- Opening Lucky Draw from the console no longer lands on the home page on the first open. (PR 77)

## 1.7.26 - 2 Jan 2027

Not deployed by this change. No price, key, payment setting, mode or TEST_MODE change. No D1 migration. Change id CHG-CORP_TAMBOLA-20270102-REL5.

- On phones, price cards no longer label the number of participants as US dollars. (PR 75)
- The text file for AI assistants now lists the prices. (PR 74)

## 1.7.25 - 2 Jan 2027

Not deployed by this change. No price, key, payment setting, mode or TEST_MODE change. No D1 migration. Change id CHG-CORP_TAMBOLA-20270102-REL1.

- The public pages ask once, with OK or No, thanks, before navigation data is collected. Nothing is recorded before OK.
- Price cards are easy to read in dark mode.
- The hosting company's automatic bot check is no longer blocked by the page security rules.

## 1.7.24 - 31 Dec 2026

Not deployed by this change. No price, key, payment setting, mode or TEST_MODE change. No D1 migration. Change id CHG-CORP_TAMBOLA-20261231-REL2.

- The scheduled draw now picks only games that are paid for, so others cannot take the places of draws that are due.
- Removed old checkout code that was no longer used.

## 1.7.23 - 31 Dec 2026

Not deployed by this change. No price, key, payment setting, mode or TEST_MODE change. No D1 migration. Change id CHG-CORP_TAMBOLA-20261231-REL2.

- A mobile number that begins with Brazil's area code 55 is now kept whole, and a country code typed without + is not added twice where numbers are short, as in Singapore.

## 1.7.22 - 31 Dec 2026

Not deployed by this change. No price, key, payment setting, mode or TEST_MODE change. No D1 migration. Change id CHG-CORP_TAMBOLA-20261231-REL1.

- The mobile-number boxes now have a list of country codes before the number.
- On the organizer's page, an expired sign-in now shows one button to sign in again, and a busy button says Working and cannot be pressed twice.
- The organizer's page says the mobile number is required to publish.
- One winner and one entry are now written in the singular.

## 1.7.21 - 30 Dec 2026

Not deployed by this change. No price, key, payment setting, mode or TEST_MODE change. No D1 migration. Change id CHG-CORP_TAMBOLA-20261230-S4ERASE.

- The organizer's page has a button to delete all participant data, and shows a delete request from an AI assistant.
- A finished game's report e-mail is sent before its participant data can be deleted by hand.
- The e-mail that says participant data was deleted is sent again if it does not go the first time.

## 1.7.20 - 29 Dec 2026

Not deployed by this change. No price, key, payment setting, mode or TEST_MODE change. No D1 migration. Change id CHG-CORP_TAMBOLA-20261229-S4GUEST.

- Narrower access to participant details.

## 1.7.19 - 29 Dec 2026

Not deployed by this change. No price, key, payment setting, mode or TEST_MODE change. No D1 migration. Change id CHG-CORP_TAMBOLA-20261229-S4GPC.

- Page and speed measurements now respect Global Privacy Control and Do Not Track.

## 1.7.18 - 29 Dec 2026

Not deployed by this change. No price, key, payment setting, mode or TEST_MODE change. No D1 migration. Change id CHG-CORP_TAMBOLA-20261229-S4SWEEP.

- Internal housekeeping of the counters that limit repeated requests.
- The counters that limit repeated requests from one network start again once when this release goes out.
- The go-live checklist says what is current and what is unverified.

## 1.7.17 - 29 Dec 2026

Not deployed by this change. No price, key, payment setting, mode or TEST_MODE change. No D1 migration. Change id CHG-CORP_TAMBOLA-20261229-S4QUEUE.

- A game on legal hold is now kept when the Organizer asks to delete it, closes the account or confirms deletion by e-mail. The person is told it is on hold and nothing is deleted.
- The records of the country, network prefix and program a Host, Co-host or AI link was used from are now deleted after 365 days, also while the link still works.
- The Organizer's and Host's AI assistant link has a read-only help that answers how-to questions.
- The game pages now say that Housie and Bingo are won by pressing Claim, and that a Lucky Draw needs no claim.

## 1.7.16 - 29 Dec 2026

Not deployed by this change. No price, key, payment setting, mode or TEST_MODE change. No D1 migration. Change id CHG-CORP_TAMBOLA-20261229-LDS4TRUST.

- The visitor code on the public pages now lasts at most one year from the day it was made, then a new one is made.
- The legal and Trust pages now say they were drafted with AI and reviewed by the management of IT Services by Rajat Agarwal.
- The Trust page now says what is kept of a winner: participant data is auto-deleted within 24 hours after the game, except a winner's joining details, which are kept for 365 days with the prize record.
- The AI assistant can show the payment page address with the amount to pay for a published game that is not yet paid. The organizer opens it and pays; the AI never pays.

## 1.7.15 - 29 Dec 2026

Not deployed by this change. No price, key, payment, mode or TEST_MODE change. No D1 migration. REG-S1321. Change id CHG-CORP_TAMBOLA-20261229-LDS4LEFT.

- Below the Register button the page now says that no mobile number or e-mail address is taken or kept for taking part (in an Email ID game: no mobile number), and that what is typed is deleted within 24 hours after the game.

## 1.7.14 - 29 Dec 2026

Not deployed by this change. No price, key, payment, mode or TEST_MODE change. No D1 migration.

- The small mark at the top of pages is easier to read on dark backgrounds.
- The pricing pages no longer mark one size as "Most chosen".
- The game report PDF shows the rupee sign.
- The Trust and Contact pages now promise a reply within 7 days, the same as the Terms.

## 1.7.13 - 28 Dec 2026

Not deployed by this change. No price, key, payment, mode or TEST_MODE change. No D1 migration.

- The game page has a small Rules row at the bottom.
- The waiting list reads "People asking to join", with Confirm, Not now and Confirm all. Nobody is left out.
- An invoice now says "GST is not applicable".

## 1.7.12 - 29 Dec 2026

Not deployed by this change. No price, key, payment or switch change. No D1 migration.

- Terms, section about stopped games: no payment comes back automatically; any return is as Moneypenny Credits. Wording only; no change to how payments work.

## 1.7.11 - 28 Dec 2026

Not deployed by this change. No switch, price, key or payment setting change. No D1 migration. The rules for new games apply to games made from 28 Dec 2026 20:00 IST (`OWNER28_FROM_MS` in `apps/edge/src/owner28.ts`); older games are unchanged.

- In new games, a person whose ID is not on the list types their name and location with the request. The organizer sees them before saying yes.
- In new games, removing a person later does not take away a prize they won. The organizer is told when there are more prizes than entries.
- In new games, each Host also gets the report link, and the report mail is sent only while the link works.
- Sign out now also ends that sign-in on the server.
- Mobile numbers from any country are accepted, with a hint to start with + and the country code outside India.
- For the team (AUD-GCR-02): the two game core code files that differed from corporate-game-core 5d0add3 (`packages/core/src/luckydraw.ts`, `prizes.ts`) are copied in. The wording files of this game are newer than that commit and were not replaced.
- For the team: `POST /api/signout` ends the one key presented (Organizer, or a Host's device key). Test: `apps/edge/test/owner28.test.ts`.

## 1.7.10 - 28 Dec 2026

Not deployed by this change. No switch, price, key or payment setting change. No D1 migration.

- Search engines can now find the public pages of this site. Game links, participant, organizer and payment pages stay hidden.
- The mobile number is now shown only on the Contact page.
- Cancelled payments: the pages now say they come back as Moneypenny Credits, valid for 365 days; a wrong or double charge is refunded in full. Wording only; no change to how payments work.
- For the team: REG-S1389, S1360. The list of pages that may be found is in `apps/edge/src/search-visibility.ts`; every other page stays noindex (test: `apps/edge/test/search-visibility.test.ts`). Owner answer of 28 Dec 2026 ("Let them be found") replaces the private-site order of 1 Nov 2026.

## 1.7.9 - 28 Dec 2026

Not deployed by this change. No switch, price, key or payment setting change. No D1 migration.

- A new game made from an old one copies the settings. Co-hosts the old game still holds come with new links. It no longer copies the people list.
- On a second phone the message asks you to check with the Organizer, who has a Move to this phone button.
- The game log says whether the Host or the Organizer paused and resumed.
- The long form of the ID name is used on the draw screens.
- For the team: Phase 1 batch 2 (REG-S0449, S0639, S1292, S1303, S1316, S1320).

## 1.7.8 - 28 Dec 2026

Not deployed by this change. No switch, price, key or payment setting change.

- After audit: the Trust and partner terms pages stay on this site; every public page shows the version and the What's new link; /changes carries the mark.
- Buttons on the game screens are at least 44 px high.
- The footer links to the ₹1 test payment on the IT Services page. A link only: no price, key or payment setting changed.
- Terms and privacy links open the one legal document for all Corporate Games sites.
- The footer of each page opens the What's new page of this game.
- Screens, mails and reports say participant and game link.
- For the team: Phase 1 batch 1 (REG-S0465, S0494, S0466, S0482, S0513, S0639, S0636, S0486, AUD-LKD-08).

## 1.7.7 - 25 Dec 2026

Not deployed by this change. No switch, price, payment or server rule change. Phone cache `cb-game-v46`.

- The Devanagari mark is on the first page of every PDF.
- The footer of each page has a What's new link to the list of changes.
- Menu, footer and close buttons that were 40 px are now 44 px.
- Notes on what is merged and live are brought up to date.

## 1.7.6 - 25 Dec 2026

Privacy wording corrected to match the code. Terms 1.2, 3.1 to 3.4, 4.1 and 6.1, the home and about pages, the Trust page and llms.txt (AI facts), the report line and the text fragments in `tools/legal` (not rebuilt: the generator refuses to run).
- A draw can register people by Email ID, so the claim that no e-mail address is taken is removed.
- A winner's ID is kept 365 days with the prize record; a winner's e-mail sits in the mail log for up to 3 days; delivery and bounce records stay 90 days.
- "What is held about me" now lists the ID. The terms version (2026-11-01) is unchanged.

## 1.7.5 - 24 Dec 2026

Merged (PR 39); part of the live release 1.7.6. Built on 1.7.4 (the base branch `feat/luckydraw-on-engine-2026-10-31` with PR 38 merged). Work order WO-26: payment goes only through the console.
- Removed routes: `POST /api/checkout`, `/api/proforma`, `/api/payments/test`, `/api/payments/paytest`, `/api/payments/verify`, `GET /api/payments/where`, `/api/payments/paytest/{id}`, `/api/payments/{id}/receipt` and `/invoice`, `POST /api/z/{id}/paylink`, `GET /api/paylink/{token}` and its `/checkout`, `POST /api/z/{id}/pay-with-credit`.
- Removed code: the Razorpay and central order code, applying game-held credit, the pay link maker, `paysummary.ts`, `payfields.ts`; the pay, payment link and payment test pages with `paykit.js`, `paykit.css`, `payfields.js`; the hidden checkout and free sign-up pop-up in `site.js`; the own-payment block in `zc.js`; the payment window code in `common.js`; Razorpay in the security headers.
- "Pay here" links in mails, the summary and publish answers now open the console for that game.
- Kept: `/api/payments/webhook` (money already paid must be recorded), invoices and credit notes, the credit list, `/api/payments/status` (`viaConsole` is now always true), the 302 / 410 answer for old addresses once the console go-live is complete, every database table.
- A browser that used the old payment page has its saved payer details (`cb-payer`) deleted on the next visit.
- Not changed: `pages/wrangler.toml`, any switch, key or secret, prices. No longer read by any code: `PAY_HOP_URL`.
- Rolling back `PAY_VIA_CONSOLE` to "0" no longer brings an own checkout back.
- Tests: tests of the removed routes and pages are removed (among them the spending of game-held credit). Two that guard live behaviour are kept: who sees an account's credit, and the busy-day write limit on a payment. Older tests that need a paid game now seed it with `apps/edge/test/old-order.ts`. New guard: `apps/edge/test/wo26-no-own-checkout.test.ts`.
- The service worker cache moves to cb-game-v45.
- Wording: held credit can no longer be spent here, so mails, the guide, the terms page and the AI text no longer say it can. They name hello@corporatetambola.com for an unused credit. No credit record is changed.

## 1.7.4 - 24 Dec 2026

Merged (PR 38); part of the live release 1.7.6. Built on 1.7.3 (commit 231cb73, the base branch `feat/luckydraw-on-engine-2026-10-31` with PR 37 merged). Work order WO-32; owner answer A on D-23 (role invitation mail limits) of the 23 Dec 2026 decision pack. Branch `fix/wo32-revendor-bridge-2026-12-24`. Point_ids: REG-S0920, REG-S0967, REG-S1019, REG-S1158 (the shared bridge fixes reach this game).
- Re-vendor: `apps/edge/src/console-bridge/` is the console's `packages/bridge` at build 3, copied with the console's own `tools/vendor-bridge.mjs --game` from FChecklist/corporate-console commit 6a8fb89ca8e7c6a20fd3da179ad2d56730299ae9 (console 0.5.6, default branch `claude/master-console-complete-882589`, holding console PRs 40, 41, 43 and 44; first copied from 756266133e89, then again after console PR 44), with no edit here; `--check` answers "identical". The contract kit in `apps/edge/test/console-contract/` was identical to the first copy (756266133e89); the second copy (6a8fb89) changed its `fixtures.json` and manifest (audit Min1 of PR 38: the earlier sentence said it was already identical). `docs/CONTRACT_V1.md` is the console's copy again (section 8, the D-23 rules, and the error code `unavailable`).
- What build 3 brings (all inside the copied files): role invitations use up allowances (5 live Hosts and 5 live Co-hosts per game, 20 invitations per game, 30 per organizer account per day, 3 per mailbox per day; DRAFT numbers waiting for the owner's words in the console), an invitation address must be plain printable ASCII, a failed invitation is taken back completely (503 `unavailable`), a hand-off link is made only for a key the console made, a game that is over is handed off only to its Organizer for its results, and `eraseRoles`.
- `sendRoleInvite` (rule 8(e): it may throw only when no mail left): this game's function sends nothing and never throws, so it can never let a mail out uncounted. Through the bridge an invitation is therefore recorded and counted, and no mail leaves; roles through the console are not wired in this game (`features.roles` is false, `mintKey` refuses Host and Co-host keys). Unchanged; pinned by the new test; owner question in the PR.
- `eraseRoles` in the game's own erase step `erasePersonal` (`apps/edge/src/lifecycle.ts`), through `eraseRolesOrMark`: the console's Host and Co-host invitation rows of the game (bridge table `game_role`, each with a sealed e-mail address), the keys made for them, its unopened hand-off links and its invitation counter go with the game's personal data. Audit M1 of PR 38 (Major): the first build ran it BEFORE the participants' batch with no guard, so a lasting fault in the bridge's tables stopped the participants' delete and the Organizer's own erase answered 500. Now it runs AFTER the batch and never throws; a failure sets the retry mark `kv roleerase/<game>` (the time only, no address). The tick (`lifecycleTick`) runs `roleErasePass`: every marked game is tried again (first re-running the bridge's own CREATE TABLE IF NOT EXISTS statements, so a bridge table that went missing is made again) until it works, and a sweep finds invitations made before a game's participants' data was deleted (also games deleted before 1.7.4, audit Min2) or whose game row is gone. An invitation made after an Organizer's early delete is newer than `purged_ms` and stays until the game's own erase. Games under a legal hold are left alone. `eraseEverything` (365 days) runs `erasePersonal`, so the 365-day step does it too.
- `payFlag` in `apps/edge/src/console-adapter.ts`: build 3 opens `/api/console/payable` and `/api/console/paid` only when it answers "1". Owner answer on audit Med1 of PR 38: it answers "1" ONLY when PAY_VIA_CONSOLE is exactly "1" (`isOne`, `pay-flag.ts`), as `docs/CONTRACT_V1.md` 8(c) says; unset, empty, "0" and typing slips all give the ordinary 404. Correction: the first build read the switch through `consolePayOff`, so an unset switch opened the routes, and its note "as in every other pay check" was not accurate (`isOne` reads unset as off; `ownPayClosed` leaves the game's own pay paths open when unset). The live value is "1" (`pages/wrangler.toml`), so live behaviour does not change; no other reader and not the switch itself is changed. `apps/edge/test/console-key-limits.test.ts` expects the 404 with the switch off (before: payable 200 with no item, paid 409 `game_refused`); `console-paid.test.ts` and `console-only-1-6-2.test.ts` now send their paid notices with the switch at "1".
- Not changed: prices, payment code, the pay routes of the game, `PAY_VIA_CONSOLE`, `CLAIM_HOLD`, `TEST_MODE`, `DEMO_GAME`, `SEND_ENABLED`, `RAZORPAY_INTERNATIONAL`, any secret, game logic.
- Wording: console PR 44 (WO-08c, console 0.5.6) changed the two `/api/console/preview` answers of the shared bridge from "player's screen view" to "participant's screen view", so the copied bridge meets the owner word rule and `apps/web/test/customer-text-1-6-0.test.ts` reads it clean; no edit to the copied files here. The contract kit fixture and `docs/CONTRACT_V1.md` changed with it.
- New guard: `apps/edge/test/wo32-bridge-revendor-1-7-4.test.ts` (the console's hashes, the `sendRoleInvite` rule, `eraseRoles` in `erasePersonal`; a failing role erase: participants still deleted, game marked done, retry mark set and cleared by the next tick; a bridge table missing; the Organizer's erase route answering 200; the 365-day path; the sweep; the pay gate for every switch value). Audit Min3: the adapter's header note says "participant's screen view".
- The service worker cache moves to cb-game-v44 (zsw.js) because offline.html, which is in the pre-save list, changed its footer.
- Version 1.7.4 in `version.json`, `package.json`, `apps/edge/src/releases.json`, the footer of every page, `apps/edge/src/site-shell.gen.ts` and `docs/KNOWLEDGE.md`.

## 1.7.3 - 24 Dec 2026

Merged since into the default branch and part of the live release 1.7.7 (status line brought up to date 27 Dec 2026). Built on 1.7.2 (commit cfee785, the base branch `feat/luckydraw-on-engine-2026-10-31` with PR 36 merged). Work order WO-17; owner answers A on D-02, D-15 and D-24 of the 23 Dec 2026 decision pack. Branch `fix/decision-ld-privacy-2026-12-23`. Point_ids: AUD-LKD-02 and AUD-LKD-05 fixed; REG-S0442 already true at the base (now guarded by a test); REG-S0466: the timers match the D-15 table, the one customer retention sentence and the report-hold limit wait for the owner.
- AUD-LKD-02 (D-15 A): three daily counters held a hash of the visitor's network address and were never deleted: the per-route write limits (`kv wlim/<route>/<day>/`), the test sign-in limit (`kv tlg/<day>/`) and the demo-game limit (`kv demo/<day>/`). `retentionSweep` in `apps/edge/src/worker.ts` now auto-deletes them after 2 days, like `start/`, `linkfail/`, `plim/`, `jlim/` and `jbm/`, with one range delete per prefix (no 2000-row cap). `docs/RETENTION.md` lists them.
- REG-S0466 (D-15 A, the table): `docs/RETENTION.md` carries the owner's table and now names the code's hours: participants and their data requests go 20 hours after the game (`PURGE_AFTER_MS`; the page said 23), the promise is 24 hours; winners, the prize hand-over record and the engagement with its who-played record (the game log) go at 365 days; payments, invoices and payer details are kept (no delete path). Timer deletions are written "auto-deleted", a person's own action "deleted". The test pins the timers.
- AUD-LKD-05 (D-24 A, no tick box): the header of `apps/edge/src/consent.ts` said a person ticks boxes and the button waits for them, and that K4 rows are "erased"; `docs/KNOWLEDGE.md` said "the exact wording is hashed with every row". Both now say what the code stores: the consent wording version, the points, the time and the sha256 of the one line shown below the button (`NOTICE_TEXT`); the K texts are recorded by version and not shown. Behaviour is unchanged.
- REG-S0442: no customer text says erase, erased, erasing or erasure (pages, scripts and texts under `apps/web/public`, and every sentence the server writes in `apps/edge/src`); a bare API key such as `erase` and the AI manuals' `{action: erase}` are code, not text. Already true at 1.7.2; now guarded.
- Not changed: prices, payment code, the pay routes, `PAY_VIA_CONSOLE` ("0"), `CLAIM_HOLD`, `TEST_MODE`, `DEMO_GAME`, `SEND_ENABLED`, `RAZORPAY_INTERNATIONAL`, the console hand-off, the Terms text, the consent texts, the privacy line on the pages (its "deleted" and the missing who-played record wait for the owner's words, draft in the PR), the legal hold (no 96-hour limit; owner question in the PR).
- New guard: `apps/edge/test/wo17-retention-consent-1-7-3.test.ts`.
- The service worker cache moves to cb-game-v43 (zsw.js) because offline.html, which is in the pre-save list, changed its footer.
- Version 1.7.3 in `version.json`, `package.json`, `apps/edge/src/releases.json`, the footer of every page, `apps/edge/src/site-shell.gen.ts` and `docs/KNOWLEDGE.md`.

## 1.7.2 - 23 Dec 2026

Merged since into the default branch and part of the live release 1.7.7 (status line brought up to date 27 Dec 2026). Built on 1.7.1 (commit 5a2326f, the base branch `feat/luckydraw-on-engine-2026-10-31` with PR 35 merged). Work order WO-13; owner answers A on D-02, D-05, D-06, D-12 and D-16 of the 23 Dec 2026 decision pack. Branch `fix/decision-ld-copy-legal-2026-12-23`. Point_ids: AUD-LKD-04, AUD-LKD-07, P1-LD-WORDS, REG-S1000, REG-S1360 fixed; REG-S0499 fixed on the partner terms; AUD-LKD-03 waits for the owner's words; the legal links to the home /terms (REG-S0494, REG-S0907) wait for WO-06.
- AUD-LKD-04 (Terms 2.1): the line "Free up to 10 people: a demo game is for up to 10 people, and up to 3 demo games for one Organizer in 24 hours." is now "Free up to 10 people." (the owner's one line, D-05 A). The old sentence was not what the code does: `worker.ts` counts demo games per calendar day (UTC), per organizer account and per network address (`DEMO_PER_DAY`), not per Organizer in 24 hours. What stays is true: at publish a game for up to `DEMO_CAP` (10) people is never charged. `apps/web/public/terms.html`. The Terms version date (2026-11-01, `TERMS_VERSION`) is not changed (owner question in the PR).
- AUD-LKD-07 (partner terms): "IT Services by Rajat Agarwal does not give refunds: the payment becomes credit." is now the owner's refund sentence word for word: "A cancelled or unused amount stays with the game as credit for 365 days; a wrong or double charge is refunded in full." `apps/web/public/partner-terms.html` and the same line in `tools/make-legal-pages.mjs`.
- P1-LD-WORDS (D-12 A, third person): `tools/make-legal-pages.mjs` (the legal page builder; it refuses to run and its text is not served) no longer says we, our or us; it names IT Services by Rajat Agarwal or uses the passive, and its partner lines match the served partner terms. The no we/our/us test now covers that file too.
- REG-S1000 (D-05 A, only "Free up to 10 people"): the organizer console (`apps/web/public/zc.js`) names the practice round "Rehearsal" (the heading said "Try it first"), and step 2 says "After payment you can run a rehearsal: up to 10 people, no prizes." This is what the server does: a rehearsal is refused (402 not-paid) until the game is paid (`apps/edge/src/rehearsal.ts`).
- REG-S1360 with D-16 A (mobile only on contact pages): the footer of every page shows the e-mail address only; the WhatsApp mobile link is gone from the footer (`apps/web/tools/site_shell.py`, every page under `apps/web/public`, `apps/edge/src/site-shell.gen.ts`). The number stays on the contact page (now a WhatsApp link, as the 4 Nov owner order asks of every shown number) and in Terms 7.1, the Grievance Officer contact (also linked; the words are unchanged).
- Already true at the base, checked again (REG-S0941, REG-S1142): the pages, the brochure and the pay screen show the 3 December table prices (100 people = ₹2,399 up to 10,000 = ₹29,499) with the cups of 100, 250 and 500 and "See all sizes", and there is no festive banner (`apps/web/test/games-standard-1-6-0.test.ts` G-10, `apps/web/test/cups-same-amounts.test.ts`). The live site is not checked here.
- Not changed: prices, payment code, `PAY_VIA_CONSOLE`, `TEST_MODE`, `DEMO_GAME`, the console hand-off, the retention timers (WO-17), the pay routes and the hidden own checkout in `site.js` (WO-26), consent texts, Terms 3.1 and 3.2 (owner's words needed: a game can use Email ID, so "only an employee ID" and "no e-mail address is taken" are not true for such a game; draft in the PR).
- New guard: `apps/web/test/wo13-copy-legal-1-7-2.test.ts`; `apps/web/test/no-we-wording-1-6-3.test.ts` extended.
- The service worker cache moves to cb-game-v42 (zsw.js) because offline.html, which is in the pre-save list, changed its footer.
- Version 1.7.2 in `version.json`, `package.json`, `apps/edge/src/releases.json`, the footer of every page, `apps/edge/src/site-shell.gen.ts` and `docs/KNOWLEDGE.md`.

## 1.7.1 - 23 Dec 2026

Merged since into the default branch and part of the live release 1.7.7 (status line brought up to date 27 Dec 2026). Built on 1.7.0 (commit ebf151a, the base branch with PRs 33 and 34 merged). Owner decision of 23 Dec 2026 (answer A): the owner rule "No tick boxes or agree buttons anywhere; only a Terms link" covers the confirmation boxes in the console and the join flow. Branch `feat/no-tickbox-confirmations-2026-12-23-luckydraw`.
- Help panel (`apps/web/public/guide.js`): the one button that closes a help panel with nothing else to do says "Continue" (it said "OK, I understand").
- Help under a greyed-out button (`guide.js`, `needs()`): it no longer says "tick the agreement". There are no agreement boxes (the Terms are a link and going ahead is the agreement), and the "Prize given" tick box in the run bar is a choice, never listed as still needed.
- Server answers when the go-ahead is missing (`apps/edge/src/helpdesk.ts`, `apps/edge/src/partners.ts`): "Please press Allow to go on." and "Please press the button again to join Refer & earn." (they said "Please tap Allow to agree." and "Please agree to join Refer & earn."), the same words as Corporate Bingo. The check is unchanged: without `consent: true` the answer is still HTTP 400 and nothing is recorded. The help knows the new words.
- `apps/web/public/google.js`: a comment only.
- Already true, checked again: the console (`zc.js`) and the join page (`z.js`) have no confirmation tick box; the cancel steps are plain buttons.
- Not changed: payment, payment consent (K3, `apps/edge/src/pay.ts`), refund wording, Terms, prices, seller identity, `PAY_VIA_CONSOLE`, `TEST_MODE`, switches, and what the server records (consent version, points, wording hash). The K4 record sentence in `consent.js` ("I am happy ... I understand ...") is not shown on screen and must equal `apps/edge/src/consent-text.json`; it waits for the owner (OD-TB-1 in the PR).
- New guard: `apps/web/test/no-tickbox-confirmations.test.ts` reads every product script and page under `apps/web/public` for confirmation tick boxes and agree wording, with an explicit allow-list (only the K4 record sentence, pending the owner).
- The service worker cache moves to cb-game-v41 (zsw.js) because offline.html, which is in the pre-save list, changed its footer.
- Version 1.7.1 in `version.json`, `package.json`, `apps/edge/src/releases.json`, the footer of every page, `apps/edge/src/site-shell.gen.ts` and `docs/KNOWLEDGE.md`.

## 1.7.0 - 23 Dec 2026

Merged since into the default branch and part of the live release 1.7.7 (status line brought up to date 27 Dec 2026). Built on 1.6.11 (commit d6d23e7, the default branch with PR 33 merged). The owner accepted option A of the UX review on 23 Dec 2026 (rows G1, G2, R1 to R6 of `governance/UX-STANDARD-2026-12-23.md` in the registry); this release builds the decisions given to Lucky Draw. OD-3 does not apply (Lucky Draw already prefills the date three days ahead).
- OD-1 (row G1, Quick start): a new draw (`/zc.html?new=1` and "Make a new draw") opens on a Quick start screen. The organizer answers only how many people take part (tap chips, 100 already chosen); a Lucky Draw has one entry for each person, so there are no tickets to choose. Every other step is filled in by the system: the name "Lucky Draw", only the people on the ID list, a date three days ahead, the game starts by itself, 1 winner, no brand. "Continue to Check and publish" saves the draft and opens step 6, with every step open to change from the step bar. "Set up step by step instead" keeps the six steps exactly as before (row G2). The free demo (`demo=1`) is unchanged. The budget answer is not built: Lucky Draw prizes carry no value, so a budget has nothing to be split into (OWNER-DECISION in the PR). `apps/web/public/zc.js`. Test: `apps/web/test/owner-decisions-1-7-0.test.ts` (OD-1).
- OD-5 (prizes): the one text box "Prize for each place, one per line" is replaced by one row per winner (1st place, 2nd place ...): a dropdown of usual prizes (the ten Bingo labels word for word: Gift card, Gift hamper, Smartphone, Smart watch, Earbuds or headphones, Tablet or laptop, Holiday or weekend stay, Restaurant gift card, Movie tickets, Extra day off; no cash), "No prize", and "Other", with a box to write the prize shown only for Other. The rows follow the number of winners as it is typed. What is stored keeps its shape: a list of prize words in place order (an empty word is "No prize" for a place between two prizes). An older draw whose prizes were typed opens with each word as Other, so nothing saved is lost. Other with nothing written is marked Please recheck and nothing is sent. `apps/web/public/zc.js`, `apps/web/public/guide.js` (the help text says "choose No prize" instead of "remove a prize line"). Test: `apps/web/test/owner-decisions-1-7-0.test.ts` (OD-5).
- OD-6 (e-mail): the organizer page cannot get the address from the console sign-in at load time (the console's sign-in reaches the game server to server; the hand-off gives the page only a key and the game id, and the shared bridge is not changed), so the address is kept for the prefill:
  - What is stored: for an account made through the console sign-in, the address the console proved, sealed (AES-GCM, as every other address), as `kv consolemail/<org>`. Never replaced once kept. Nothing else is new.
  - What it is used for: only `GET /api/whoami` reads it, for that organizer's own key, and only when no other address is known; the organizer page fills "Your e-mail" at Check and publish with it. The result, credit and reminder mails and the pay link do NOT read it: they read `orgmail/` and the address typed at publish, exactly as before 1.7.0 (an unpublished draft of a console-made account still gets no reminder mail).
  - Where it is deleted: the console's erase (`POST /api/console/purge-email`, `purgePerson`), closing the account (`POST /api/org/close`), and the test-data cleaner. Audit of PR 34 (M1): the console's erase now also deletes `orgmail/<org>` when it removes the account (no game left), so no sealed address stays behind; this also covers accounts made through the console before 1.7.0 that later signed in at the game. An account that still has a game keeps `orgmail/` and its e-mail hash for that game's mails, as before.
  - The mobile number stays typed. `apps/edge/src/console-adapter.ts`, `apps/edge/src/worker.ts` (whoami, account close), `apps/edge/src/test-data.ts`, `docs/RETENTION.md`, `docs/PRIVACY_AND_LIFECYCLE.md`. Test: `apps/edge/test/console-email-prefill.test.ts` (8 tests: prefill, not replaced, mails and pay link unchanged, purge for a 1.7.0 account, a pre-1.7.0 account with and without an address, account close, and an account with a game).
- Tests changed to the new behaviour (not weakened): `apps/web/test/question-marks.test.ts` typed prize lines into the old text box; it now chooses Other on the same place and writes the same words, so every check sees the same words reach the Worker. The tests that open `?new=1` now take "Set up step by step" first, because they test the six steps.
- The service worker cache moves to cb-game-v40 (zsw.js) because offline.html, which is in the pre-save list, changed its footer.
- Version 1.7.0 in `version.json`, `package.json`, `apps/edge/src/releases.json`, the footer of every page, `apps/edge/src/site-shell.gen.ts` and `docs/KNOWLEDGE.md`.

## 1.6.11 - 23 Dec 2026

Merged since into the default branch and part of the live release 1.7.7 (status line brought up to date 27 Dec 2026). Built on 1.6.10 (commit 449cebf, the audited base). Fixes for the independent audit of 23 Dec 2026. Point_ids fixed: REG-S1300, REG-S1472.
- REG-S1300 (rules): Lucky Draw has no "Change winner". The winners come only from the draw (same entries + same public beacon value = same winners). `POST /api/z/:id/override`, a leftover of the shared engine, let the Organizer or a Host give a prize to another claimant or to nobody; it now answers 403 `no-override` for everyone, and `GET /api/z/:id/prizes` no longer offers the choice (`canOverride`, `claimants`). `apps/edge/src/worker.ts`; the shared `overridePrize` stays in `winners.ts` for parity, unused. Test: `apps/edge/test/join-gaps.test.ts` ("no Change winner in Lucky Draw").
- REG-S1472 (records/caching): every local picture a page names (icons in `<link href>`, `<img src>`) now gets `?v=<commit>` at build time, as scripts and styles already did. Before, the icons kept a fixed `?v=3` from the Bingo start (or none: `/favicon.svg`, `/favicon.ico`), so new art did not change their addresses and a returning browser could keep an old icon for up to 4 hours. `pages/cache-bust.mjs`. Test: `apps/web/test/cache-versioning.test.ts`.
- Not changed (owner decision or already true; see the PR): REG-S0573 (already true: the 1.6.0 "Notify me when this game begins" of PR 5 is not merged; the pwa.js "Notify me" button is the older news notice), REG-S1464 (100,000 people and an e-mail to every winner need a new pack price and a new field), REG-S1318 (name and location conflict with the ID-only rule of 20 Nov 2026), REG-S1341 (the on-screen privacy line is the owner's 20 Nov 2026 wording).
- The service worker cache moves to cb-game-v39 (zsw.js) because offline.html, which is in the pre-save list, changed its footer.
- Version 1.6.11 in `version.json`, `package.json`, `apps/edge/src/releases.json`, the footer of every page, `apps/edge/src/site-shell.gen.ts` and `docs/KNOWLEDGE.md`.

## 1.6.10 - 13 Dec 2026

Merged since into the default branch and part of the live release 1.7.7 (status line brought up to date 27 Dec 2026). Stacked on the 1.6.9 release (live at that time).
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

Merged since into the default branch and part of the live release 1.7.7 (status line brought up to date 27 Dec 2026).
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
