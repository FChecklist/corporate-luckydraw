# Requirement traceability matrix: Corporate Lucky Draw (12 Dec 2026)

Links, not copies. Checklist and test evidence stays in the source files named.

| Requirement (plain) | Checklist (ops-register) | Test file(s) in this repo | Status |
|---|---|---|---|
| Clause 2.3 Housie wording on Terms (cancel and stopped game) | CL-LUCKYDRAW (1.6.8) | apps/web/test/ (terms tests); apps/edge/test/console-only-1-6-2.test.ts (Terms expects Housie cancel sentence) | LIVE (1.6.8) |
| Claim must come from the card's own device | CL-LUCKYDRAW (1.6.9) | apps/edge/test/claims-device.test.ts; apps/edge/test/worker.test.ts (claims); packages/beacon/test/houses-runtime.test.ts | LIVE (1.6.9) |
| Device binding on confirm | winners and confirm | apps/edge/test/winners*.test.ts (if present) | BUILT |
| Every write checks permission | group C steps 43 | route review in ops-register projects/P05/GROUP_C_REVIEWS.md | PARTIAL (claims fixed 1.6.9; over and guest branch open) |
| Rate limits on open writes | group C step 74 | route review, same file | PARTIAL |
| Payment only when owner switches it on | payments OFF | apps/edge/test/pay*.test.ts | owner decision |
| Version and footer agree | version standard | apps/web/test/version-standard.test.ts | LIVE |
| Cached phone scripts | service worker | apps/web/test/ (zsw) | BUILT (cb-game-v37) |

Open: D1 (over, guest branch), D2 (per-IP caps), form-error journeys (steps 19, 28, 37, 45) need a CI job.
