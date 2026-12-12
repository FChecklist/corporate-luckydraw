# Wiring map: Corporate Lucky Draw, per major feature (12 Dec 2026)

Chain per feature: frontend > input > validation > authorization > API > processing > rules > database > output > notifications > reports > audit. "n/a" where the chain does not apply. Source paths are real.

## Join (guest joins a game)
frontend z.html / zc.js > input name, phone > validation worker.ts join handler > authorization public (rate-capped per IP, worker.ts 1859) > API POST /api/z/:id/join > processing people.ts > rules cap, closed list > database participant, seat (dev hash) > output seat number > notifications mails.ts > reports n/a > audit audit.ts.

## Claim (guest reports a win)
frontend card script (phone-runtime.ts claim call, device sent since 1.6.9) > input pattern, idx, round > validation worker.ts claims handler (pattern and idx) > authorization DEVICE BOUND since 1.6.9 (worker.ts 1936) > API POST /api/z/:id/claims > processing winners.ts > rules tracked games only; large games store nothing > database claim > output stored count > notifications n/a > reports winners report > audit n/a. Open: per-IP cap (D2).

## Confirm prize (winner confirms)
frontend card > input pid, device > validation worker.ts confirm > authorization device hash (winners.ts 80-82) > API POST /api/z/:id/confirm > processing winners.ts > rules > database settled > output > notifications > reports > audit.

## Pay (organizer pays for a game)
frontend pay.html / paylink.html > input pack, group size > validation payfields.ts > authorization pay-link token or organizer key (pay.ts 466-470, 486-501) > API POST /api/checkout > processing pay.ts > rules payment OFF per owner > database payment, invoice > output Razorpay order > notifications invoice mail > reports ledger.ts > audit audit.ts. Webhook: POST /api/payments/webhook (Razorpay signature, pay.ts).

## Cancel and credit
frontend organizer console > input cancel confirm > validation cancel.ts > authorization organizer key > API POST /api/z/:id/cancel > processing credit.ts > rules 365-day credit, refund text (credit.ts NO_REFUND_LINE) > database credit, ledger > output credit note > notifications cancel mail (mailTeam) > reports ledger.ts > audit.

## Draw and results
frontend organizer desk (owner-desk) > input draw settings > validation draw.ts > authorization organizer key > API POST /api/z/:id/drawset, drawnow > processing draw.ts (frozen list rule) > rules winners.ts > database draw, settled > output results > notifications winner mail > reports winners report > audit.

## Helpdesk (partner helpers)
frontend helpdesk.html > input invite, accept > validation helpdesk.ts > authorization partner key or one-time approval token > API POST /api/helpdesk/* > processing helpdesk.ts > rules single-use tokens > database helper rows > output status > notifications approval mail > reports n/a > audit.

Gaps: D1 pid-only writes (over, guest branch of people) are open; console-only signed-in screens not traced here.
