# What we keep, and for how long

The owner's table (D-15 answer A, 23 Dec 2026, rule v1.2 of 23 Nov): participants 24 hours after the game; winners and the who-played record 365 days; payer and invoices as the law requires. A timer's deletion is written "auto-deleted"; a person's own action is written "deleted". Tests: `apps/edge/test/wo17-retention-consent-1-7-3.test.ts`.

Everything is kept in one Cloudflare D1 database (table `kv` holds small keyed records). The daily housekeeping (`purgeOld`, run from the first organizer request each UTC day) and the scheduled tick (`lifecycleTick`, every 5 minutes) enforce this schedule; the tick also clears the mail log every hour and retries unsent mail once a day. Tests: `apps/edge/test/retention.test.ts`, `apps/edge/test/privacy.test.ts`.

| Data | Where | Kept | Then |
|---|---|---|---|
| Participant name and mobile number (sealed), seat, invitation record, tickets, votes, claims, working copies of the report | `participant`, `seat`, `claim`, `settled`, `rvote`, `rcand`, `overvote`, `kv seats-base/ rpt*` | 20 hours after the game ends (`PURGE_AFTER_MS` in lifecycle.ts; the promise to players is 24 hours) | Auto-deleted (`erasePersonal`). |
| A player's request to see, correct or delete their data (card id, kind, short note, times: no name, no number) | `data_request` | 20 hours after the game ends, with the participants | Auto-deleted (`erasePersonal`); again with the game at 365 days |
| Winners record (seat, prize, round, time) | `winner` | 365 days after the game ends | Auto-deleted with the engagement |
| Winner's prize hand-over details (name and number as confirmed, change trail, given date), sealed | `prize` | 365 days | Auto-deleted with the engagement |
| Engagement, its settings, the end-of-game clock | `engagement`, `life`, `cbl_request`, `kv control/ contact/ pub/ ann/` | Until 00:00 IST at the end of day 365 after the game ended. An unpublished draft: 30 days | Auto-deleted (`eraseEverything`) |
| Organizer account: sign-in keys, e-mail hash, sealed e-mail for our mails, sealed lasting AI key, terms version accepted, and (1.7.0) the sealed console sign-in address used only to prefill the e-mail at publish | `organizer_key`, `organizer_email`, `kv orgmail/ aikey/ consolemail/`, `organizer_terms` | While the account exists | Deleted by "Close my organizer account" in the console (with every engagement and the AI audit trail). The console's erase (`purge-email`) deletes `consolemail/` always, and `orgmail/` with the e-mail hash when the account has no game |
| E-mailed 24-hour AI keys | `organizer_key` (expires_ms) | Expire after 24 hours; row deleted 7 days later | Auto-deleted by the sweep |
| Retired (revoked) keys | `organizer_key` | 90 days | Auto-deleted by the sweep |
| Sign-in codes and one-click sign-in tokens (hash only) | `login_code` | 10 minutes; row deleted 1 day after it expires | Auto-deleted by the sweep |
| Partner sign-up codes and e-mail deletion confirmation codes (hash only) | `kv penr/ delreq/` | 10 minutes (deletion codes 30 minutes); row deleted after 1 day | Auto-deleted by the sweep |
| Report-link salt | `kv rptsalt/` | Until the engagement is deleted | Deleted with it |
| Network-address hashes for daily limits (sign-up count, bad sign-in tries, partner limits, join limits, and since 1.7.3 the per-route write limits, the test sign-in limit and the demo-game limit) | `kv start/ linkfail/ plim/ jlim/ jbm/` (join limits), `kv wlim/` (write limits), `kv tlg/` (test sign-ins), `kv demo/` (demo games) | 2 days | Auto-deleted by the sweep (`retentionSweep`) |
| "New place" records for AI keys (country, network prefix, program family) and the alert clock | `kv seen/ alert/` | At most 365 days after last seen, also while the key is live | Deleted by the sweep when older than 365 days, or when the key is retired or expired |
| AI audit trail (time, key id, call, status, network address, program, country) | `ai_audit` | 365 days | Auto-deleted |
| Mail outbox (recipient address and subject) | `outbox` | 3 days. A mail that was sent keeps no body. An unsent mail without a key keeps its body until the daily retry | Auto-deleted every hour by the tick (`purgeOutbox`), not only on an organizer's first request of the day |
| Security record of an anonymous visitor (a refused or failed request with no game and no organizer: wrong key, failed payment). The network address is cut to a /24 (IPv4) or /48 (IPv6) before it is sealed | `audit_log` chain `anon`, `audit_pii` | 90 days | Auto-deleted by the daily sweep (`sweepAudit`) |
| Visits to the public pages (source, landing page, device, language, country and city, sections seen with time, choices made, exit page and section, first-party visitor id, shortened network address, keyed hash of the address, funnel step, organizer id once an account is made; never names or mobile numbers) | `visit_session`, `visit_event` | 365 days after the visit began | Rolled into anonymous per-day totals (`visit_agg`, kept), then auto-deleted by the lifecycle tick. With Global Privacy Control or Do Not Track only the totals are kept |
| Daily write counters | `usage` | 90 days | Auto-deleted by the sweep |
| Payments, invoices, entitlements (billing data; the public sentence is "Billing data is kept for audit and tax reasons.") | `payment`, `invoice`, `entitlement` | Kept | No delete or retention path deletes them (TEST-mode clean-up only removes test payments) |
| Organizer's invoice details (name, e-mail, mobile) and who paid (name, organisation, e-mail, mobile, country, GSTIN) | `legal_party` (a copy per paid game, written at payment and again just before the game is deleted), and the payment and invoice rows | Kept | No delete or retention path deletes them |
| Partner account (name, random code, hashes of phone and e-mail, key hash) and commissions | `partner`, `commission` | While the partner is active; commissions as accounting records | Partner row deleted by "Close my partner account"; commission rows stay without any link to a person |
| Ideas from organizers' AI assistants (no names or numbers) | `suggestion`, `suggestion_vote` | Until we remove them | Not deleted by code |

## Open (decisions, not code)

* Partner commission records (kept as accounting records). Payments, invoices, organizer invoice details and payer details are billing data and are kept.
* Whether the one-year log rule in DPDP Rule 6(1)(e) reaches any of the above. A lawyer must decide.

## Error reports (added 2026-10-20)

Error reports hold no names, phone numbers, e-mail addresses, typed text, keys, tokens or visitor addresses (cleaned on the device and again on the server; `apps/web/test/blackbox.test.ts`). They are kept until the error is fixed, then 90 days after it was last seen; up to four full reports per error are kept for 90 days. A report waiting on a phone while it is offline is the only thing stored on the device (key `ctz-bbq`), removed as soon as it is sent.
