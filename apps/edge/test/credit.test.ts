import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { createHmac } from "node:crypto";
import { withDevice } from "./device";
import { type Env } from "../src/worker";
import { handle } from "./with-terms";
import { lifecycleTick } from "../src/lifecycle";
import { creditExpiryMs, creditLastDay, creditTick } from "../src/credit";
import type { PayEnv } from "../src/pay";
import { makeD1 } from "./d1-sqlite";

// Spec 6 (docs/ROLES_AND_CONSOLE_SPEC_6.md): NO REFUNDS. A cancelled paid game becomes credit for the account for 365 days; credit pays for a next game (in full, in part with a top-up, or leaving a remainder),
// oldest-expiring first, atomically and once; it lapses at the end of day 365 (India time); the five e-mails go to the Organizer and Hosts only, once each.
const T = Date.UTC(2026, 9, 1, 10, 0, 0);
const H = 3_600_000, DAY = 24 * H;
const roundAt = (ms: number) => Math.floor((ms / 1000 - 1692803367) / 3) + 1;
let env: PayEnv; let raw: ReturnType<typeof makeD1>["raw"];
const realFetch = globalThis.fetch;
let orders: any[]; let payments: Record<string, any>; let razorpayCalls: number; let refundCalls: number;
const call = (method: string, path: string, body?: unknown, key?: string, now = T, ip?: string) =>
  handle(new Request("http://x" + path, { method, headers: { "content-type": "application/json", ...(key ? { "x-organizer": key } : {}), ...(ip ? { "cf-connecting-ip": ip } : {}) }, body: withDevice(method, path, body) }), env as Env, now);
const j = async (r: Response) => (await r.json()) as any;
const mailsTo = (to: string) => raw.prepare("SELECT subject, body FROM outbox WHERE to_addr=? ORDER BY id").all(to) as { subject: string; body: string }[];
const mailsLike = (to: string, re: RegExp) => mailsTo(to).filter((m) => re.test(m.subject));
const ever = new Map<number, { id: number; to_addr: string; subject: string; body: string }>();
/** Like mailsLike, but also counts mails the 3-day mail-log clean-up of the tick has since forgotten (each one is seen at least once: the test looks after every step). */
const mailsEver = (to: string, re: RegExp) => { for (const m of raw.prepare("SELECT id, to_addr, subject, body FROM outbox WHERE to_addr=?").all(to) as any[]) ever.set(m.id, m); return [...ever.values()].filter((m) => m.to_addr === to && re.test(m.subject)).sort((x, y) => x.id - y.id); };

beforeEach(() => {
  const d = makeD1(); raw = d.raw; orders = []; payments = {}; razorpayCalls = 0; refundCalls = 0;
  (globalThis as any).fetch = async (url: string, init?: any) => {
    const u = String(url);
    if (!u.startsWith("https://rzp.test")) return realFetch(url, init);
    razorpayCalls++;
    if (/\/refund$/.test(u)) { refundCalls++; return new Response("{}", { status: 404 }); }
    if (u.startsWith("https://rzp.test/v1/orders")) { const b = JSON.parse(init.body); const o = { id: "order_" + (orders.length + 1), amount: b.amount, currency: b.currency, receipt: b.receipt, status: "created" }; orders.push(o); return new Response(JSON.stringify(o)); }
    const pm = u.match(/\/payments\/([^/]+)(\/capture)?$/);
    if (pm) { const p = payments[pm[1]!]; if (pm[2]) p.status = "captured"; return new Response(JSON.stringify(p)); }
    return new Response("{}", { status: 404 });
  };
  env = { DB: d.db, ORGANIZER_SECRET: "plat", RUNNER_KEY: "test-runner-key-test-runner-key-test0000", DAILY_WRITE_BUDGET: "1000000", RAZORPAY_KEY_ID: "rzp_test_x", RAZORPAY_KEY_SECRET: "sek", RAZORPAY_WEBHOOK_SECRET: "whsec", RAZORPAY_BASE_URL: "https://rzp.test/v1", PUBLIC_ORIGIN: "https://bingo.test", OWNER_EMAIL: "owner@platform.test" };
});
afterEach(() => { globalThis.fetch = realFetch; });

let ip = 0, lastAi = "";
const start = async (email: string) => { const r = await j(await handle(new Request("http://x/api/start", { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": `9.9.9.${++ip}` }, body: JSON.stringify({ email }) }), env as Env, T)); lastAi = r.aiKey as string; return r.token as string; };
/** Organizer + a Host (own e-mail) + a Co-host for game GAME-1 (300 places = the 500 pack, Rs 4,699, no GST), starting 3 hours after T. */
const team = async () => {
  const master = await start("boss@acme.com"); const ai = lastAi;
  await game(master, "GAME-1", 300, T + 3 * H);
  const hostR = await j(await call("POST", "/api/org/host", { mobile: "9876500009", label: "Priya", email: "priya@acme.com" }, master));
  const cohostR = await j(await call("POST", "/api/org/cohost", { label: "Ravi", phone: "98765 00001", e: "GAME-1" }, master));
  return { master, ai, host: hostR.hostKey as string, cohost: cohostR.cohostKey as string };
};
const game = async (key: string, id: string, cap: number, startMs: number, now = T) => (await call("POST", "/api/z", { id, startRound: roundAt(startMs), callSeconds: 9, cap }, key, now)).status;
const pay = (key: string, eid: string, now = T) => call("POST", "/api/checkout", { eid, org: "Acme Ltd", name: "Boss", email: "payer@acme.com", country: "IN", taxId: "", currency: "INR" }, key, now);
const sign = (c: any, id: string) => createHmac("sha256", "sek").update(`${c.razorpay.orderId}|${id}`).digest("hex");
const complete = async (c: any, id = "pay_" + (Object.keys(payments).length + 1), now = T, status = "captured") => {
  payments[id] = { id, order_id: c.razorpay.orderId, status, amount: orders.find((o) => o.id === c.razorpay.orderId)!.amount };
  return call("POST", "/api/payments/verify", { paymentId: c.paymentId, razorpay_order_id: c.razorpay.orderId, razorpay_payment_id: id, razorpay_signature: sign(c, id) }, undefined, now);
};
const paidWithMoney = async (key: string, eid: string, now = T) => { const c = await j(await pay(key, eid, now));  const r = await j(await complete(c, undefined, now)); expect(r.published).toBe(true); return c; };
const cancelIt = (key: string, eid: string, now = T) => call("POST", `/api/z/${eid}/cancel`, { confirmations: 3 }, key, now);
const credits = async (key: string, now = T) => j(await call("GET", "/api/org/credit", undefined, key, now));
const paidOf = (cap: number) => ({ 100: 2399, 250: 3499, 300: 4699, 750: 5899 } as Record<number, number>)[cap]!;

describe("cancel: a paid game becomes credit, never a refund", () => {
  test("the invoice goes to the organizer; the Host of the game hears once that it is paid, without buyer details or an invoice link", async () => {
    const t = await team(); await paidWithMoney(t.master, "GAME-1");
    const to = (raw.prepare("SELECT to_addr, subject FROM outbox").all() as any[]).filter((r) => /invoice/i.test(r.subject)).map((r) => String(r.to_addr).toLowerCase());
    expect(to).toContain("boss@acme.com"); expect(to).not.toContain("priya@acme.com"); // the Host gets no invoice, only the news that the game is paid
    expect((raw.prepare("SELECT COUNT(*) c FROM outbox WHERE to_addr='priya@acme.com' AND subject LIKE '%is paid%'").get() as any).c).toBe(1);
    const hostMail = (raw.prepare("SELECT body FROM outbox WHERE to_addr='priya@acme.com' AND subject LIKE '%paid%'").all() as any[])[0]?.body ?? ""; // a Host learns the game is paid but gets no buyer details and no invoice link
    expect(hostMail.length).toBeGreaterThan(0); expect(hostMail).not.toMatch(/api\/invoice/); expect(hostMail).not.toMatch(/INVOICE/);
  });
  test("cancel a paid game before the start: credit of exactly what was paid, valid to the end of day 365 in India time", async () => {
    const t = await team(); await paidWithMoney(t.master, "GAME-1");
    const r = await j(await cancelIt(t.master, "GAME-1"));
    expect(r.ok).toBe(true); expect(r.cancelled).toBe(true);
    expect(r.credit).toEqual({ id: expect.stringMatching(/^cr_/), amountInr: paidOf(300), expiresMs: creditExpiryMs(T) });
    // T = 1 Oct 2026, 15:30 IST: day 365 is 1 Oct 2027, the credit lapses at 00:00 IST on 2 Oct 2027
    expect(new Date(r.credit.expiresMs).toISOString()).toBe("2027-10-01T18:30:00.000Z");
    expect(creditLastDay(r.credit.expiresMs)).toBe("1 Oct 2027");
    const row = raw.prepare("SELECT * FROM credit").get() as any;
    expect(row).toMatchObject({ org: expect.any(String), eid: "GAME-1", kind: "cancel", total_inr: paidOf(300), remaining_inr: paidOf(300), status: "active", currency: "INR" });
    expect(raw.prepare("SELECT COUNT(*) AS c FROM refund").get()).toEqual({ c: 0 });
    expect(refundCalls).toBe(0);
  });
  test("validity counts from the date of the ORIGINAL payment, not from the cancel", async () => {
    const t = await team(); await paidWithMoney(t.master, "GAME-1", T);
    const r = await j(await cancelIt(t.master, "GAME-1", T + 2 * H));
    expect(r.credit.expiresMs).toBe(creditExpiryMs(T));
    expect(creditExpiryMs(Date.UTC(2026, 9, 1, 18, 29, 0))).toBe(Date.UTC(2027, 9, 1, 18, 30, 0)); // 23:59 IST on day 0: same India date
    expect(creditExpiryMs(Date.UTC(2026, 9, 1, 18, 31, 0))).toBe(Date.UTC(2027, 9, 2, 18, 30, 0)); // 00:01 IST the next day: one day later
  });
  test("cancel an UNPAID game: no credit, no money effect; cancel a paid game after the start: refused, no credit", async () => {
    const t = await team();
    const r = await j(await cancelIt(t.master, "GAME-1")); expect(r.credit).toBeNull();
    expect(raw.prepare("SELECT COUNT(*) AS c FROM credit").get()).toEqual({ c: 0 });
    await game(t.master, "GAME-2", 300, T + 3 * H); await paidWithMoney(t.master, "GAME-2");
    const late = await cancelIt(t.master, "GAME-2", T + 4 * H); expect(late.status).toBe(409);
    expect(raw.prepare("SELECT COUNT(*) AS c FROM credit").get()).toEqual({ c: 0 });
  });
});

describe("GET /api/org/credit", () => {
  test("shape, totals and the next expiry; Organizer and Host may read it, a Co-host, an AI key and a stranger may not", async () => {
    const t = await team(); await paidWithMoney(t.master, "GAME-1"); await cancelIt(t.master, "GAME-1");
    for (const key of [t.master, t.host]) {
      const r = await credits(key);
      expect(r.activeTotalInr).toBe(paidOf(300)); expect(r.nextExpiryMs).toBe(creditExpiryMs(T));
      expect(r.credits).toHaveLength(1);
      expect(r.credits[0]).toMatchObject({ id: expect.stringMatching(/^cr_/), amountInr: paidOf(300), remainingInr: paidOf(300), createdMs: T, expiresMs: creditExpiryMs(T), status: "active", sourceGame: "GAME-1", uses: [] });
    }
    await game(t.master, "GAME-9", 100, T + 8 * H); // a live Co-host (the first Co-host's key was retired by the cancel, which would make this check empty)
    const co = (await j(await call("POST", "/api/org/cohost", { label: "Ravi9", phone: "98765 00009", e: "GAME-9" }, t.master))).cohostKey as string;
    expect((await call("GET", "/api/whoami", undefined, co)).status).toBe(200);
    for (const key of [co, t.ai, undefined]) expect((await call("GET", "/api/org/credit", undefined, key as string)).status).toBe(403);
    expect(await credits(t.master)).toEqual(await credits(t.host));
  });
  test("credit is isolated per organization", async () => {
    const t = await team(); await paidWithMoney(t.master, "GAME-1"); await cancelIt(t.master, "GAME-1");
    const other = await start("rival@other.com");
    const r = await credits(other); expect(r.credits).toEqual([]); expect(r.activeTotalInr).toBe(0); expect(r.nextExpiryMs).toBeNull();
    await game(other, "RIV-1", 100, T + 5 * H);
    expect(raw.prepare("SELECT remaining_inr FROM credit").get()).toEqual({ remaining_inr: paidOf(300) });
  });
  test("info and summary carry the caller's active credit; an outside caller and a stranger see none", async () => {
    const t = await team(); await paidWithMoney(t.master, "GAME-1"); await cancelIt(t.master, "GAME-1");
    await game(t.master, "GAME-2", 100, T + 6 * H);
    await call("POST", "/api/z/GAME-2/publish", { email: "boss@acme.com", phone: "9876543210" }, t.master);
    for (const key of [t.master, t.host]) { expect((await j(await call("GET", "/api/z/GAME-2/info", undefined, key))).credit).toBe(paidOf(300)); }
    expect((await j(await call("GET", "/api/z/GAME-2/summary", undefined, t.master))).credit).toBe(paidOf(300));
    expect((await j(await call("GET", "/api/z/GAME-2/info"))).credit).toBeNull();
    expect((await j(await call("GET", "/api/z/GAME-2/info", undefined, t.ai))).credit).toBeNull();
  });
});

describe("payment after a cancel is credit, not a refund", () => {
  test("the buyer had the payment open, the game was cancelled, the payment arrives: it becomes credit for the account and the Organizer and Host are told once", async () => {
    const t = await team();
    const c = await j(await pay(t.master, "GAME-1")); // order created, not yet paid
    await cancelIt(t.master, "GAME-1");
    const done = await complete(c, "pay_late", T + 30 * 60_000); expect(done.status).toBe(200);
    const r = await j(done); expect(r.creditKept).toBe(true); expect(r.published).toBe(false);
    const row = raw.prepare("SELECT * FROM credit").get() as any;
    expect(row).toMatchObject({ kind: "late", total_inr: paidOf(300), remaining_inr: paidOf(300), status: "active", eid: "GAME-1" });
    expect(row.expires_ms).toBe(creditExpiryMs(T + 30 * 60_000));
    expect(raw.prepare("SELECT COUNT(*) AS c FROM entitlement").get()).toEqual({ c: 0 }); // it buys no pack: the money is the credit
    expect(raw.prepare("SELECT pack FROM engagement WHERE id='GAME-1'").get()).toEqual({ pack: 0 });
    for (const to of ["boss@acme.com", "priya@acme.com"]) expect(mailsLike(to, /A payment became credit/)).toHaveLength(1);
    expect(refundCalls).toBe(0); expect(raw.prepare("SELECT COUNT(*) AS c FROM refund").get()).toEqual({ c: 0 });
    expect((await credits(t.master)).activeTotalInr).toBe(paidOf(300));
    // the webhook delivering the same payment again changes nothing
    const again = await complete(c, "pay_late", T + 31 * 60_000); expect(again.status).toBe(200);
    expect(raw.prepare("SELECT COUNT(*) AS c FROM credit").get()).toEqual({ c: 1 });
    expect(mailsLike("boss@acme.com", /A payment became credit/)).toHaveLength(1);
  });
  test("a payment that arrives after the game closed as 'did not start' is kept as credit too", async () => {
    const t = await team();
    await call("POST", "/api/z/GAME-1/publish", { email: "boss@acme.com", phone: "9876543210" }, t.master);
    const c = await j(await pay(t.master, "GAME-1"));
    const closedAt = T + 3 * H + 40 * H;
    await lifecycleTick(env as any, closedAt);
    expect((raw.prepare("SELECT unplayed_ms FROM engagement WHERE id='GAME-1'").get() as any).unplayed_ms).toBe(closedAt);
    const done = await j(await complete(c, "pay_x", closedAt + 1000)); expect(done.creditKept).toBe(true);
    expect(raw.prepare("SELECT kind, total_inr FROM credit").get()).toEqual({ kind: "late", total_inr: paidOf(300) });
    expect((raw.prepare("SELECT pack FROM engagement WHERE id='GAME-1'").get() as any).pack).toBe(0);
  });
});

describe("a credit-paid game that is cancelled gives the credit back with the SAME expiry (cancelling never stretches 365 days)", () => {
});

describe("lapse, expiry and the e-mails", () => {
  const exp = creditExpiryMs(T);
  const setup = async () => { const t = await team(); await paidWithMoney(t.master, "GAME-1"); await cancelIt(t.master, "GAME-1"); return t; };
  test("credit is usable until the last moment of day 365 and lapses at 00:00 IST after it: the tick marks it expired, no refund, no credit note", async () => {
    const t = await setup(); await game(t.master, "GAME-X", 100, exp - 3 * H, exp - 40 * H);
    const lastMoment = exp - 1;
    expect((await credits(t.master, lastMoment)).credits[0].status).toBe("active");
    await lifecycleTick(env as any, lastMoment);
    expect((raw.prepare("SELECT status FROM credit").get() as any).status).toBe("active");
    await lifecycleTick(env as any, exp);
    expect(raw.prepare("SELECT status, remaining_inr, lapsed_inr FROM credit").get()).toEqual({ status: "expired", remaining_inr: 0, lapsed_inr: paidOf(300) });
    const c = await credits(t.master, exp); expect(c.credits[0]).toMatchObject({ status: "expired", remainingInr: 0, lapsedInr: paidOf(300) }); expect(c.activeTotalInr).toBe(0); expect(c.nextExpiryMs).toBeNull();
    expect(raw.prepare("SELECT COUNT(*) AS c FROM refund").get()).toEqual({ c: 0 }); expect(raw.prepare("SELECT COUNT(*) AS c FROM credit_note").get()).toEqual({ c: 0 });
  });
});


// WO-26: this game cannot spend the credit it holds, so no mail, page or AI text may tell a customer to use it.
describe("held credit: no promise that it can be spent here", () => {
  const HELD = "This credit cannot be used to pay for another game here. To ask about an unused credit, write to hello@corporatetambola.com.";
  const UNTRUE = /use it for your next game|for (the organizer's|your) next game\b.{0,20}until|credit for the organizer's next game|credit is offered first|credit from an earlier game is counted|pays for the next game|still yours for a new game/i;
  const bodies = () => mailsTo("boss@acme.com").map((m) => m.body);

  test("cancel mail and 30-day mail say so and keep the credit record", async () => {
    const t = await team(); await paidWithMoney(t.master, "GAME-1"); await cancelIt(t.master, "GAME-1");
    await creditTick(env, creditExpiryMs(T) - 20 * DAY);
    const about = bodies().filter((b) => b.includes(HELD));
    expect(about).toHaveLength(2);
    for (const b of bodies()) { expect(b).not.toMatch(UNTRUE); if (b.includes(HELD)) expect(b).not.toContain("comes back as Moneypenny Credits"); }
    expect(raw.prepare("SELECT status, remaining_inr FROM credit").get()).toEqual({ status: "active", remaining_inr: paidOf(300) });
  });

  test("a payment that arrives after the cancel: both mails say so", async () => {
    const t = await team(); const c = await j(await pay(t.master, "GAME-1")); await cancelIt(t.master, "GAME-1");
    await complete(c, "pay_late", T + 30 * 60_000);
    const all = mailsTo("boss@acme.com").concat(mailsTo("payer@acme.com")).map((m) => m.body);
    expect(all.filter((b) => b.includes(HELD)).length).toBeGreaterThanOrEqual(2);
    for (const b of all) expect(b).not.toMatch(UNTRUE);
  });

  test("source of every mail, page and AI text carries no such promise", async () => {
    for (const f of ["edge/src/credit.ts", "edge/src/cancel.ts", "edge/src/pay.ts", "edge/src/ai-functions.ts", "web/public/guide.html", "web/public/guide.js", "web/public/terms.html"]) {
      const s = (await Bun.file(new URL(`../../${f}`, import.meta.url)).text()).split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
      expect([f, UNTRUE.exec(s)?.[0] ?? null]).toEqual([f, null]);
    }
    const terms = await Bun.file(new URL("../../web/public/terms.html", import.meta.url)).text();
    expect(terms).toContain("Credit that this site itself holds from an earlier payment cannot be used to pay for another game here");
    expect(terms).not.toContain("A test payment is only for trying");
  });
});
