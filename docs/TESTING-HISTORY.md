# Testing history: corporate-luckydraw (Corporate Lucky Draw)

Last updated 17 Dec 2026.

Product: P05 Games (Lucky Draw, a 75-ball game built from the Bingo code). Repository `FChecklist/corporate-luckydraw`. Default branch `feat/luckydraw-on-engine-2026-10-31`. Live site named in the registry and the README: Cloudflare Pages project `corporate-luckydraw`.

This file is a record only. It does not change any code, test or release. It was written from the sources listed in section 1 and no test suite was run to produce it.

## 1. Scope and sources

- **Window:** 18 Oct 2026 to 17 Dec 2026. GitHub run dates are UTC dates, as in the master collation.
- **Master note (source of truth for this window):** https://github.com/FChecklist/ops-register/blob/docs/testing-60-days-2026-12-17/portfolio/TESTING-COMMON-2026-12-17.md (registry pull request FChecklist/ops-register#286, not merged). Sections used here: 6 (P05 Games), 15 (known failures), 19 (owner steps), 20 (gaps).
- **Registry rows:** `tests.csv` in the ops register, cited as "registry row N" (CSV line N). Where a row cites a file that was not opened for this record (for example `P05 session notes` or `projects/P05/GROUP_C_EVIDENCE.md`), that is said in the row.
- **CI source:** per-repository run data collated 17 Dec 2026 from `gh run list`.
- **Repository's own test commands:** `package.json` scripts, listed in section 7. Not run for this record.

## 2. Dated table of test and check runs

Layers: unit, integration, e2e, browser/UI, API, security, performance, independent audit, live smoke check. The registry records no unit, e2e, security or performance run for this repository in window. Those are listed as "none recorded" in section 6.

| Date | Layer | What | Count or result | Commit | Source |
|---|---|---|---|---|---|
| 2026-12-12 | live smoke check | live version 1.6.7 (`version.json`) and `/terms` reachable. Record only | PASS. Note: clause 2.3 on the Lucky Draw terms differs from the live Housie clause 2.3 (to compare on 12 Dec). Registry marks this as a FAIL-NOTE | 960acd4b5fa9 | registry row 78 (`P05 session notes`, not opened here) |
| 2026-12-12 | live smoke check (after deploy) | version 1.6.8; `/terms` cancel once and stopped sentence once; `/`, `/refund-policy` and `/terms` return 200; `/j/` function answers | PASS. Incident noted: the first static-only Pages deploy (b0bb9cdb) dropped functions for a short window. Fixed by the official build c119ec5f | 123df21 | registry row 84 (`projects/P05` notes, not opened here) |
| 2026-12-12 | CI evidence (P05 Games step 46) | typecheck and each-file jobs (run 48965518302) | success (jobs). Journey coverage not separately evidenced beyond the suite | 123df21 | registry row 87 (`projects/P05/GROUP_C_EVIDENCE.md`); https://github.com/FChecklist/corporate-luckydraw/actions/runs/48965518302 |
| 2026-12-12 | CI evidence (P05 Games step 76, Lucky Draw) | typecheck and build jobs (run 48965518302) | success (jobs), counted in the Games step 76 evidence row | 123df21 | registry row 86 (`projects/P05/GROUP_C_EVIDENCE.md`) |
| 2026-11-02 | CI (`suite`, run 41508016811) | suite workflow, branch ci/luckydraw-ff46a0c | 6 of 6 runs success. Test counts not recorded | c56f310bcd0518beff6d4f5c8ac1056cb6137a5d | https://github.com/FChecklist/corporate-luckydraw/actions/runs/41508016811 (repository run data; master note section 6) |
| 2026-12-13 | CI (`ci`, run 49104239838) | `ci` workflow, latest in window | success. Test counts not recorded | 5c9341741b9c9345b788f5c63e0410448c321855 | https://github.com/FChecklist/corporate-luckydraw/actions/runs/49104239838 (repository run data) |

Notes on this table:

- The registry has no unit, integration or e2e rows for this repository in window. The CI counts in section 3 are the only automated record.
- Registry rows 78 and 84 are live checks of the production site (rows 78 and 84 record counts of 2 and 6). They are recorded here as live smoke checks. The registry gives no further breakdown.

## 3. CI runs per workflow in window

Source: repository run data collated 17 Dec 2026. Counts are GitHub Actions runs, not test cases.

| Workflow | In window | Success | Failure | Cancelled or skipped | Oldest to newest (UTC) |
|---|---|---|---|---|---|
| ci | 135 | 57 | 78 | 0 | 2026-11-20 to 2026-12-13 |
| suite | 6 | 6 | 0 | 0 | 2026-11-02 to 2026-11-02 |
| **Total** | **141** | **63** | **78** | **0** | |

The master note section 6 gives the `ci` figures (57 success, 78 failure in window).

## 4. Latest run per workflow

| Workflow | Date (UTC) | Commit | Branch | Result | Run URL |
|---|---|---|---|---|---|
| ci | 2026-12-13 11:31 | 5c9341741b9c9345b788f5c63e0410448c321855 | feat/luckydraw-on-engine-2026-10-31 | success | https://github.com/FChecklist/corporate-luckydraw/actions/runs/49104239838 |
| suite | 2026-11-02 19:14 | c56f310bcd0518beff6d4f5c8ac1056cb6137a5d | ci/luckydraw-ff46a0c | success | https://github.com/FChecklist/corporate-luckydraw/actions/runs/41508016811 |

The default branch head is commit 5c9341741 (merge of PR 29, 13 Dec 2026 17:01 IST). It matches the latest `ci` run above.

## 5. Known failures and flaky results

**Owner-named failures (master note section 15):** none name this repository.

**Recurring red runs in window (not named by the owner):**

- `ci`: 78 of 135 runs failed in window. The latest run is a success (13 Dec 2026). The cause of the red runs is not recorded in the sources read. Test-case counts for the red runs are `unverified`.

**Flaky results recorded in the registry:** none for this repository.

**Known issues file:** the repository has `KNOWN_ISSUES.md`. It was not read for this record.

## 6. Gaps and open owner steps

**Never tested or not recorded in the registry:**

- Unit and integration test counts for this repository in window: not recorded (only the CI status above).
- End-to-end and browser/UI runs: none recorded in window.
- Security: no SAST, DAST or penetration test is recorded for any product (master note section 20).
- Performance and load: none recorded for this repository (master note section 20 records only a Housie load run and the Bingo load-timeout row).
- Real-device phone test: none recorded (master note sections 6 and 20).
- Clause 2.3 wording: the FAIL-NOTE in registry row 78 says the Lucky Draw clause 2.3 differs from the live Housie clause 2.3. Whether it was reconciled after 12 Dec 2026 is `unverified`.

**Owner items still open (master note sections 19 and 20):**

- None is named for this repository in section 19.
- M1 (real-money tests, commercial line) is open in section 19. The note does not map it to a repository, so whether it covers Lucky Draw is `unverified`.

## 7. How to run each suite

These are the scripts in `package.json`. They are listed here only and were not run for this record. Install dependencies with Bun first (the repository has `bun.lock`; the install step is not written in `package.json`).

| Purpose | Command (from repository root) |
|---|---|
| Unit and integration tests | `bun test packages apps tools/control-worker` (script `test`) |
| Type check | `tsc --noEmit -p tsconfig.json` (script `typecheck`) |
| Simulation smoke | `node tools/sim2/smoke.mjs` (script `sim`) |
| Life simulation | `node tools/sim2/scenarios/life/run.mjs --seed 7` (script `sim:life`) |
| Matrix simulation | `bun tools/sim2/scenarios/matrix/run.ts --seed 7` (script `sim:matrix`) |
| UI simulation | `node tools/sim2/scenarios/ui/run.mjs` (script `sim:ui`) |
| Local dev server (not a test) | `bun run apps/edge/src/local.ts` (script `dev`; script `zlocal` runs the same file) |

The README points to `docs/RUNNING.md` for running on a laptop. That file was not read for this record.

## 8. Master note

Full collation for all products, including this repository: https://github.com/FChecklist/ops-register/blob/docs/testing-60-days-2026-12-17/portfolio/TESTING-COMMON-2026-12-17.md
