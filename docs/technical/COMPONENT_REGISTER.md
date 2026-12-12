# Component register: Corporate Lucky Draw (12 Dec 2026)

Status values: LIVE (served now), BUILT (in repo, not proven live), PARTIAL, NOT APPLICABLE. Paths are real repo paths. Rule: a component is LIVE only if its live behaviour was checked.

| # | Component | Path | Status | Notes |
|---|---|---|---|---|
| 1 | Worker router (all API routes) | apps/edge/src/worker.ts | LIVE | about 125 write-route lines; device check on claims since 1.6.9 |
| 2 | Draw engine | apps/edge/src/draw.ts | LIVE | runs the draw, frozen list rules |
| 3 | Winners and confirmation | apps/edge/src/winners.ts | LIVE | confirm uses device hash (winners.ts 80-82) |
| 4 | Lifecycle and timers | apps/edge/src/lifecycle.ts | LIVE | "over" route at 110-119 is pid-only (D1 open) |
| 5 | Check-in | apps/edge/src/checkin.ts | LIVE | checkinRequired() is hard-coded false |
| 6 | Device binding | apps/edge/src/checkin.ts deviceMatches | LIVE | 1.6.9 uses it on claims |
| 7 | Participants and people | apps/edge/src/people.ts | LIVE | guest branch pid-only (D1 open) |
| 8 | Payments (Razorpay) | apps/edge/src/pay.ts, payfields.ts, payfirst.ts, paylink.ts | LIVE | signed webhook; pay link token |
| 9 | Credit ledger | apps/edge/src/credit.ts, ledger.ts, ledgerc.ts | LIVE | refund sentence is credit.ts NO_REFUND_LINE (Bingo copy is separate) |
| 10 | Cancel | apps/edge/src/cancel.ts | LIVE | cancelled-game mail |
| 11 | Clone and reuse | apps/edge/src/clone.ts | LIVE | |
| 12 | Rehearsal | apps/edge/src/rehearsal.ts, rehearsal-mail.ts | LIVE | |
| 13 | Helpdesk (partners) | apps/edge/src/helpdesk.ts | LIVE | approve tokens single-use |
| 14 | Partners | apps/edge/src/partners.ts | LIVE | enroll and signin rate-capped |
| 15 | Organizer AI | apps/edge/src/ai-link.ts, ai-functions.ts, ai-go.ts, ai-facts.ts | LIVE | |
| 16 | Mail | apps/edge/src/mails.ts, owner-mail.ts, emailkey.ts | LIVE | mail sends are not tested in this review |
| 17 | Audit log | apps/edge/src/audit.ts, gamelog.ts, gamerecord.ts | LIVE | |
| 18 | Privacy, PII and retention | apps/edge/src/pii.ts, rights.ts, transient.ts | LIVE | |
| 19 | Console bridge | apps/edge/src/console-bridge/ | LIVE | signed console assertion |
| 20 | Pages site (static) | apps/web/public/*.html (33 pages) | LIVE | built by pages/build.mjs |
| 21 | Card page scripts | apps/web/public/z.js, zc.js, zsw.js (service worker) | LIVE | zsw.js CACHE cb-game-v37 |
| 22 | Phone runtime (client) | packages/beacon/src/phone-runtime.ts | BUILT | claim call sends device (1.6.9); NOT shown to be served to phones (zgame.js 404 live) |
| 23 | Version and releases | version.json, apps/edge/src/releases.json, site-shell.gen.ts | LIVE | |
| 24 | Pages Functions | pages/functions/ (api, ai, j, blackbox, telemetry) | LIVE | deploy only via pages/build.mjs then pages/public |

Related: docs/KNOWN_ISSUES.md; projects/P05/KNOWN_ISSUES.md (ops-register).
