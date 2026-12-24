// 1.6.2 (owner rule, 5 Dec 2026): every game goes only through console -> Moneypenny -> IT Services by Rajat Agarwal -> Razorpay; Corporate Lucky Draw never takes money itself.
// Refund = Moneypenny Credits, one sentence. The console's go-live gate (conref docs/CONSOLE_DECISIONS.md, audit 047-A H2): a cancelled game paid through the console is never moved back, whatever the flag.
// Evidence this answers: ops-register LIVE-PAY-RECHECK-2026-12-05 (G2 no viaConsole, G4 Razorpay loader) and REGISTER-AUDIT-A-2026-12-05 rows A-NEW-1001, S0575, S0527, S0594.
// FALSIFIED BY: a status answer with no viaConsole; the wrangler switch not "1"; a console-paid cancelled game that can be reopened (flag 1, 0 or unset); an own order route that is not a polite 410
// (also for a signed-in organizer of an unpaid draft for more than 10 people); an old pay page not sent to the console; common.js loading checkout.razorpay.com; an old refund sentence on a customer path.
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { handle } from "./with-terms";
import type { PayEnv } from "../src/pay";
import { makeD1 } from "./d1-sqlite";
import { makeKeyPair, signAssertion, type Payload } from "../src/console-bridge/assertion";
import { CONSOLE_CREDIT_REOPEN, MONEYPENNY_CREDIT_LINE, PAY_IN_CONSOLE } from "../src/console-words";

const ROOT = join(import.meta.dir, "../../..");
const OWNER = "If you cancel a paid game before it starts, your payment comes back as Moneypenny Credits, valid for 365 days. Unused credits end at the end of the 365th day.";
const T = Date.UTC(2026, 11, 5, 10, 0, 0), GEN = 1692803367, MIN = 60_000, DAY = 86_400_000;
const roundAt = (ms: number) => Math.floor((ms / 1000 - GEN) / 3) + 1;
const ORIGIN = "https://luckydraw.test";
const sha = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))), (b) => b.toString(16).padStart(2, "0")).join("");
let env: PayEnv; let raw: ReturnType<typeof makeD1>["raw"]; let ipN = 0, jtiN = 0; let kp: Awaited<ReturnType<typeof makeKeyPair>>;
let outbound: string[] = [];
const realFetch = globalThis.fetch;
const call = (now: number, method: string, path: string, body?: unknown, key?: string, extraEnv: Record<string, string | undefined> = {}) =>
  handle(new Request("http://x" + path, { method, headers: { "content-type": "application/json", ...(key ? { "x-organizer": key } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) }), { ...(env as any), ...extraEnv }, now);
const j = async (r: Response) => (await r.json()) as any;
const note = async (sub: string, eid: string) => { const iat = Math.floor(T / 1000); return signAssertion({ v: 1, kid: "k1", aud: ORIGIN, sub, act: "paid", eid, jti: "c162-" + String(++jtiN).padStart(16, "0"), iat, exp: iat + 60 } as Payload, kp.privateKey); };
/** an organizer's draft (100 places, so more than 10: it needs a payment), made while the switch is not set, as on live today */
async function draft(email: string, id: string) {
  const st = await j(await handle(new Request("http://x/api/start", { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": `9.9.9.${++ipN}` }, body: JSON.stringify({ email }) }), env as any, T));
  const key = st.token as string;
  expect((await call(T, "POST", "/api/z", { id, startRound: roundAt(T) + 1200, callSeconds: 12, cap: 100, whoCanJoin: "list", verify: "id", idKind: "emp" }, key)).status).toBe(200);
  expect((await call(T, "POST", `/api/z/${id}/drawset`, { winners: 1, prizes: [], mode: "auto" }, key)).status).toBe(200);
  return { key, sub: await sha("email|" + email), id };
}
/** the draft, paid through the console (the signed paid notice), then cancelled by the Organizer before its start */
async function consolePaidCancelled(email: string, id: string) {
  const g = await draft(email, id);
  // 1.7.4 (WO-32, D-23): the console pay routes answer only when PAY_VIA_CONSOLE is exactly "1", so this paid notice is sent with the switch on
  const r = await call(T, "POST", "/api/console/paid", { assertion: await note(g.sub, id), eid: id, item: "100", orderRef: "ord-" + id }, undefined, { PAY_VIA_CONSOLE: "1" });
  expect(r.status).toBe(200);
  expect((raw.prepare("SELECT pack FROM engagement WHERE id=?").get(id) as any).pack).toBe(100);
  const c = await call(T + 10 * MIN, "POST", `/api/z/${id}/cancel`, { confirmations: 3 }, g.key);
  expect(c.status).toBe(200);
  return g;
}
const eng = (id: string) => raw.prepare("SELECT cancelled_ms, start_round FROM engagement WHERE id=?").get(id) as any;
beforeEach(async () => {
  const d = makeD1(); raw = d.raw; kp = await makeKeyPair(); outbound = [];
  env = { DB: d.db, ORGANIZER_SECRET: "plat", RUNNER_KEY: "test-runner-key-test-runner-key-test0000", DAILY_WRITE_BUDGET: "1000000", PUBLIC_ORIGIN: ORIGIN, PHONE_SALT: "salt", CONSOLE_PUBKEYS: "k1:" + kp.publicB64u,
    RAZORPAY_KEY_ID: "rzp_test_x", RAZORPAY_KEY_SECRET: "s", RAZORPAY_BASE_URL: "https://rzp.test" } as any;
  (globalThis as any).fetch = async (u: any) => { outbound.push(String(u)); return new Response("{}", { status: 404 }); };
});
afterEach(() => { globalThis.fetch = realFetch; });

describe("GET /api/payments/status says how payment is taken (LIVE-PAY-RECHECK G2)", () => {
  test("PAY_VIA_CONSOLE=1 (or, since 1.6.3, any odd value): viaConsole true with the console address; 0 or unset: viaConsole false", async () => {
    const on = await j(await call(T, "GET", "/api/payments/status", undefined, undefined, { PAY_VIA_CONSOLE: "1" }));
    expect(on.viaConsole).toBe(true); expect(on.consoleOrigin).toBe("https://console.corporatetambola.com");
    expect((await j(await call(T, "GET", "/api/payments/status", undefined, undefined, { PAY_VIA_CONSOLE: "yes" }))).viaConsole).toBe(true);
    for (const v of ["0", undefined]) expect((await j(await call(T, "GET", "/api/payments/status", undefined, undefined, { PAY_VIA_CONSOLE: v }))).viaConsole).toBe(false);
  });
  test("the declared switch in pages/wrangler.toml is \"1\" (and the console keys are set, so the go-live is one complete step)", () => {
    const toml = readFileSync(join(ROOT, "pages/wrangler.toml"), "utf8");
    expect(toml).toMatch(/^PAY_VIA_CONSOLE\s*=\s*"1"/m);
    expect(toml).toMatch(/^CONSOLE_PUBKEYS\s*=\s*"k1:[A-Za-z0-9_-]{20,}"/m);
  });
});

describe("a cancelled game paid through the console is never moved back (console go-live gate, Housie 1.17.4 E1/E9)", () => {
  for (const flag of ["1", "0", undefined]) {
    test(`flag ${flag ?? "unset"}: reopen answers 409 console-credit and the game stays cancelled; the preview and the summary say it cannot be moved`, async () => {
      const id = "RV-" + (flag ?? "U"), g = await consolePaidCancelled(`rv${flag ?? "u"}@acme.com`, id);
      const before = eng(id); expect(before.cancelled_ms).toBe(T + 10 * MIN);
      const r = await call(T + 20 * MIN, "POST", `/api/z/${id}/reopen`, { startRound: roundAt(T + 5 * DAY) }, g.key, { PAY_VIA_CONSOLE: flag });
      expect(r.status).toBe(409);
      expect(await j(r)).toEqual({ error: CONSOLE_CREDIT_REOPEN, code: "console-credit" });
      expect(eng(id)).toEqual(before);
      const pv = await j(await call(T + 20 * MIN, "GET", `/api/z/${id}/cancel-preview`, undefined, g.key, { PAY_VIA_CONSOLE: flag }));
      expect(pv).toMatchObject({ cancelled: true, canReschedule: false, consoleCredit: true, creditLine: OWNER, rescheduleReason: CONSOLE_CREDIT_REOPEN });
      const sm = await j(await call(T + 20 * MIN, "GET", `/api/z/${id}/summary`, undefined, g.key, { PAY_VIA_CONSOLE: flag }));
      expect(sm).toMatchObject({ cancelled: true, canReschedule: false, consoleCredit: true, creditLine: OWNER });
    });
  }
  test("the console's own order row alone (no paidby note) is enough to refuse", async () => {
    const g = await consolePaidCancelled("rvrow@acme.com", "RV-ROW");
    raw.prepare("DELETE FROM kv WHERE k='paidby/RV-ROW'").run();
    const r = await call(T + 20 * MIN, "POST", "/api/z/RV-ROW/reopen", { startRound: roundAt(T + 5 * DAY) }, g.key);
    expect(r.status).toBe(409); expect((await j(r)).code).toBe("console-credit");
  });
  test("the cancel mail of a console-paid game carries the owner's sentence", async () => {
    await consolePaidCancelled("rvmail@acme.com", "RV-MAIL");
    const m = (raw.prepare("SELECT body FROM outbox WHERE subject LIKE '%Game cancelled:%'").all() as any[]).map((x) => x.body).join("\n");
    expect(m).toContain(OWNER);
    expect(m).not.toContain("Nothing was paid for this game through this service");
  });
  test("MONEYPENNY_CREDIT_LINE is the owner's sentence, exactly", () => { expect(MONEYPENNY_CREDIT_LINE).toBe(OWNER); });
});

describe("no own order while the console takes the payment, fail closed (S0575, A-NEW-1001, S0527, S0594)", () => {
  const OWN_ROUTES = (id: string) => ["/api/checkout", "/api/payments/test", "/api/payments/paytest", "/api/payments/verify", "/api/proforma", "/api/paylink/" + "a".repeat(48) + "/checkout", `/api/z/${id}/paylink`, `/api/z/${id}/pay-with-credit`];
  test("a signed-in organizer of an unpaid draft for more than 10 people: every own pay and order route answers 410 with the console line, and nothing is ordered", async () => {
    const g = await draft("big@acme.com", "BIG-1");
    for (const p of OWN_ROUTES(g.id)) {
      const r = await call(T, "POST", p, { eid: g.id, pack: 100, country: "IN", currency: "INR", consent: {} }, g.key, { PAY_VIA_CONSOLE: "1" });
      expect([p, r.status]).toEqual([p, 410]);
      expect([p, await j(r)]).toEqual([p, { error: PAY_IN_CONSOLE, code: "pay-in-console", console: "https://console.corporatetambola.com/?" + (p.startsWith("/api/z/") ? "game=luckydraw&eid=BIG-1&" : "") + "currency=INR" }]);
    }
    expect(raw.prepare("SELECT COUNT(*) AS c FROM payment").get()).toEqual({ c: 0 });
    expect(outbound.filter((u) => /razorpay|rzp\.test|\/api\/pay\/order/i.test(u))).toEqual([]);
    expect((raw.prepare("SELECT pack FROM engagement WHERE id='BIG-1'").get() as any).pack).toBe(0);
  });
  test("even with the console keys missing, the pay module itself refuses the own checkout while PAY_VIA_CONSOLE is 1", async () => {
    const g = await draft("nokeys@acme.com", "BIG-2");
    for (const p of ["/api/checkout", "/api/payments/test", "/api/payments/paytest"]) {
      const r = await call(T, "POST", p, { eid: g.id, pack: 100, country: "IN", currency: "INR", consent: {} }, g.key, { PAY_VIA_CONSOLE: "1", CONSOLE_PUBKEYS: "" });
      expect([p, r.status, (await j(r)).code]).toEqual([p, 410, "pay-in-console"]);
    }
    expect(raw.prepare("SELECT COUNT(*) AS c FROM payment").get()).toEqual({ c: 0 });
    expect(outbound.filter((u) => /razorpay|rzp\.test|\/api\/pay\/order/i.test(u))).toEqual([]);
  });
  test("the old pay pages (also at their short addresses) go to the console, to the right game", async () => {
    for (const [p, to] of [["/pay.html?e=BIG-3", "?game=luckydraw&eid=BIG-3&currency=INR"], ["/pay?e=BIG-3", "?game=luckydraw&eid=BIG-3&currency=INR"], ["/paylink.html?t=x", "?currency=INR"], ["/paylink", "?currency=INR"], ["/paytest.html", "?currency=INR"], ["/paytest", "?currency=INR"]] as const) {
      const r = await call(T, "GET", p, undefined, undefined, { PAY_VIA_CONSOLE: "1" });
      expect([p, r.status, r.headers.get("location")]).toEqual([p, 302, "https://console.corporatetambola.com/" + to]);
    }
  });
  test("Razorpay's own notice still reaches the game (money already paid must be recorded)", async () => {
    const r = await call(T, "POST", "/api/payments/webhook", { event: "x" }, undefined, { PAY_VIA_CONSOLE: "1" });
    expect(r.status).not.toBe(410); expect(r.status).not.toBe(302);
  });
  test("roll back: with the switch at 0 the pages are not redirected and the status says viaConsole false", async () => {
    expect((await call(T, "GET", "/pay.html?e=BIG-3", undefined, undefined, { PAY_VIA_CONSOLE: "0" })).status).not.toBe(302);
  });
});

describe("no payment window of the site's own (LIVE-PAY-RECHECK G4)", () => {
  test("common.js never loads Razorpay's checkout script, and the pay page header does not allow it", () => {
    expect(readFileSync(join(ROOT, "apps/web/public/common.js"), "utf8")).not.toContain("checkout.razorpay.com");
    expect(readFileSync(join(ROOT, "apps/web/public/_headers"), "utf8")).not.toContain("razorpay.com");
  });
});

describe("one refund sentence: the owner's", () => {
  const OLD = /stays (with you )?as credit for (your|their|the) next game|becomes credit for (your|the) next game|stays with the game as credit for 365 days|Unused credit lapses at the end of day 365/;
  const files = ["apps/web/public/index.html", "apps/web/public/terms.html", "apps/web/public/trust.html", "apps/web/public/guide.html", "apps/web/public/site.js", "apps/web/public/pay.js", "apps/web/tools/brochure-print.html", "apps/web/tools/make_site.py",
    "apps/edge/src/ai-facts.ts", "apps/edge/src/ai-link.ts", "apps/edge/src/ai-functions.ts", "apps/edge/src/worker.ts", "docs/AI_WORK_PROMPT_ORGANIZER.md"];
  test("credit.ts: the rule line used in every cancel mail (NO_REFUND_LINE) is the owner's sentence", () => {
    expect(readFileSync(join(ROOT, "apps/edge/src/credit.ts"), "utf8")).toContain(`export const NO_REFUND_LINE = "${OWNER.replace("Moneypenny Credits, valid", "Moneypenny Credits in the same currency, valid")}";`); // 1.6.5 (BOSS ruling A2-c): the mail line adds "in the same currency"
  });
  // DEC-P05-010 (1.6.8, owner rule "use similar wording as in housie"): the Terms page (clause 2.3) now states the live Corporate Housie (Tambola) cancel sentence instead of the owner sentence.
  // The other 12 pages keep the owner sentence (recorded as an owner item in docs/KNOWN_ISSUES.md). The test still checks one wording per page.
  const HOUSIE_23_CANCEL = "A paid game can be cancelled until its start time. It then stays with the Organizer as Moneypenny Credits for a new game of the same kind, in the same currency, within the same 365 days from the date of payment. Unused Moneypenny Credits lapse at the end of day 365, and an e-mail is sent before it lapses.";
  for (const f of files) test(f, () => {
    const s = readFileSync(join(ROOT, f), "utf8");
    expect([f, OLD.exec(s)?.[0] ?? null]).toEqual([f, null]);
    if (f === "apps/web/public/terms.html") expect([f, s.includes(HOUSIE_23_CANCEL)]).toEqual([f, true]);
    else expect([f, s.includes(OWNER)]).toEqual([f, true]);
  });
});
