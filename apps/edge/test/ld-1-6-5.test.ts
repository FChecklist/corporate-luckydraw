// 1.6.5 (owner, 6 Dec 2026), the Housie 1.17.7 pattern: (a) the visitor's currency by IP for / and /pricing (apps/edge/src/visitor-currency.ts, used by
// pages/functions/_middleware.ts); (b) the per-request CSP nonce; (c) the old pay pages' 302 to the console carries ?currency=; (d) ONE reader of
// PAY_VIA_CONSOLE (pay-flag.ts) also in console-adapter.ts; own-order routes still 410; no Razorpay host in any CSP.
// FALSIFIED BY (each tried, then restored): IN -> USD; unknown -> USD; cf.country ignored; no nonce; meta not written; a non-price page decorated;
// the console redirect without currency; console-adapter reading the flag on its own again.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { currencyByCountry, countryOf, cspWithNonce, decoratePricePage, PRICE_PAGE } from "../src/visitor-currency";
import { consolePayOff } from "../src/pay-flag";
import { legacyPayGate } from "../src/console-origin";
import { onRequest } from "../../../pages/functions/_middleware";

const ROOT = join(import.meta.dir, "../../..");
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'";
const req = (url: string, o: { country?: string; header?: string } = {}) => {
  const r = new Request(url, { headers: o.header ? { "CF-IPCountry": o.header } : {} });
  if (o.country) Object.defineProperty(r, "cf", { value: { country: o.country } });
  return r;
};
const html = () => new Response("<!doctype html><html><head><title>x</title></head><body>hi</body></html>", { status: 200, headers: { "content-type": "text/html; charset=utf-8", "Content-Security-Policy": CSP } });
const LIVE = { PAY_VIA_CONSOLE: "1", CONSOLE_PUBKEYS: "k1:abc" };

describe("currency by IP (1.6.5)", () => {
  test("IN -> INR, any other country -> USD, unknown/XX/T1 -> INR", () => {
    expect(currencyByCountry("IN")).toBe("INR");
    expect(currencyByCountry("US")).toBe("USD");
    expect(currencyByCountry("AE")).toBe("USD");
    for (const c of ["", "XX", "T1", null, undefined, "zzz"]) expect(currencyByCountry(c as any)).toBe("INR");
  });
  test("request.cf.country is read first, then the CF-IPCountry header", () => {
    expect(countryOf(req("https://x/", { country: "US", header: "IN" }))).toBe("US");
    expect(countryOf(req("https://x/", { header: "GB" }))).toBe("GB");
  });
  test("only /, /index(.html) and /pricing(.html) are price pages", () => {
    for (const p of ["/", "/index.html", "/index", "/pricing", "/pricing.html"]) expect(PRICE_PAGE.test(p)).toBe(true);
    for (const p of ["/pay", "/terms", "/z.html", "/api/x"]) expect(PRICE_PAGE.test(p)).toBe(false);
  });
  test("a price page gets the meta, a nonce in script-src, no-store", async () => {
    const out = await decoratePricePage(req("https://luckydraw.corporatetambola.com/pricing", { country: "US" }), html(), "abc123");
    expect(await out.text()).toContain('<meta name="tb-cur" content="USD">');
    expect(out.headers.get("Content-Security-Policy")).toContain("script-src 'nonce-abc123' 'self'");
    expect(out.headers.get("Cache-Control")).toBe("no-store");
    expect(cspWithNonce("default-src 'self'", "n")).toContain("script-src 'self' 'nonce-n'");
  });
  test("the Pages middleware decorates / for India with INR and leaves /terms alone", async () => {
    const env = { PUBLIC_ORIGIN: "https://luckydraw.corporatetambola.com", ...LIVE };
    const home = await onRequest({ request: req("https://luckydraw.corporatetambola.com/", { country: "IN" }), env, next: async () => html() });
    expect(await home.text()).toContain('<meta name="tb-cur" content="INR">');
    const terms = await onRequest({ request: req("https://luckydraw.corporatetambola.com/terms", { country: "US" }), env, next: async () => html() });
    expect(await terms.text()).not.toContain("tb-cur");
  });
});

describe("payment only through the console (1.6.5)", () => {
  test("an old pay page is sent to the console with the visitor's currency", () => {
    const us = legacyPayGate(req("https://luckydraw.corporatetambola.com/pay.html?e=GAME1", { country: "US" }), LIVE)!;
    expect(us.status).toBe(302);
    const to = new URL(us.headers.get("location")!);
    expect(to.origin).toBe("https://console.corporatetambola.com");
    expect(to.searchParams.get("eid")).toBe("GAME1");
    expect(to.searchParams.get("currency")).toBe("USD");
    const ind = legacyPayGate(req("https://luckydraw.corporatetambola.com/pay", { country: "IN" }), LIVE)!;
    expect(new URL(ind.headers.get("location")!).searchParams.get("currency")).toBe("INR");
  });
  test("own-order routes answer 410 with the console line", async () => {
    for (const p of ["/api/checkout", "/api/payments/order", "/api/z/GAME1/pay-with-credit"]) {
      const r = legacyPayGate(new Request("https://luckydraw.corporatetambola.com" + p, { method: "POST" }), LIVE)!;
      expect(r.status).toBe(410);
      expect((await r.json() as any).code).toBe("pay-in-console");
    }
  });
  test("consolePayOff: only exact '1' is on; written odd values or '0' are off; unset is not off", () => {
    expect(consolePayOff({ PAY_VIA_CONSOLE: "1" })).toBe(false);
    for (const v of ["0", "true", "1 ", ""]) expect(consolePayOff({ PAY_VIA_CONSOLE: v })).toBe(true);
    expect(consolePayOff({})).toBe(false);
  });
  test("console-adapter.ts reads the flag only through pay-flag.ts", () => {
    const src = readFileSync(join(ROOT, "apps/edge/src/console-adapter.ts"), "utf8");
    expect(src).toContain("consolePayOff(env)");
    expect(src).not.toMatch(/\.PAY_VIA_CONSOLE\s*;/);
  });
  test("no Razorpay host in any CSP", () => {
    expect(readFileSync(join(ROOT, "apps/web/public/_headers"), "utf8")).not.toMatch(/razorpay/i);
  });
});

describe("fix round 2 (audit A2, BOSS rulings b and c)", () => {
  test("the consent version is bumped to 2026-12-06 in both copies, and the server records and checks that version", async () => {
    const { CONSENT_VERSION } = await import("../src/consent");
    const json = JSON.parse(readFileSync(join(ROOT, "apps/edge/src/consent-text.json"), "utf8"));
    expect(json.version).toBe("2026-12-06");
    expect(CONSENT_VERSION).toBe("2026-12-06");
    expect(readFileSync(join(ROOT, "apps/web/public/consent.js"), "utf8")).toContain('C.version = "2026-12-06";');
  });
  test("the credit e-mail line says the credits come back in the same currency", async () => {
    const { NO_REFUND_LINE } = await import("../src/credit");
    expect(NO_REFUND_LINE).toContain("Moneypenny Credits in the same currency, valid for 365 days.");
    expect(NO_REFUND_LINE).not.toMatch(/no refund/i);
  });
});

describe("fix round 3 (audit A3): no one is stopped by the consent version", () => {
  test("both 2026-11-01 (a cached 1.6.4 consent.js) and 2026-12-06 are accepted; anything else gets the gentle refresh line", async () => {
    const { consentMissing, boxesOf } = await import("../src/consent");
    for (const v of ["2026-11-01", "2026-12-06"]) expect(consentMissing({ consent: { v, boxes: boxesOf("K2") } }, "K2")).toBeNull();
    for (const v of ["2026-11-01", "2026-12-06"]) expect(consentMissing({ consent: { v, boxes: boxesOf("K5") } }, "K5")).toBeNull();
    const r = consentMissing({ consent: { v: "2025-01-01", boxes: boxesOf("K2") } }, "K2")!;
    expect(r.status).toBe(400);
    expect(((await r.json()) as any).error).toBe("Please refresh this page.");
  });
  test("the record keeps exactly the version the browser sent; an earlier acceptance under either version counts (K5 not asked again)", async () => {
    const { recordConsent, hasConsent } = await import("../src/consent");
    const rows: any[] = [];
    const db: any = { prepare: (sql: string) => ({ bind: (...a: any[]) => ({
      run: async () => { rows.push(a); return {}; },
      first: async () => { const vs = sql.includes("version IN") ? a.slice(2) : sql.includes("version=?") ? [a[2]] : null; return rows.find((x) => x[1] === a[0] && x[2] === a[1] && (!vs || vs.includes(x[4]))) ? { x: 1 } : null; },
    }) }) };
    await recordConsent(db, { subject: "h:old", kind: "K5", ref: "g", now: 1, version: "2026-11-01" });
    await recordConsent(db, { subject: "h:new", kind: "K5", ref: "g", now: 1, version: "2026-12-06" });
    await recordConsent(db, { subject: "h:odd", kind: "K5", ref: "g", now: 1, version: "1999-01-01" });
    expect(rows.map((x) => x[4])).toEqual(["2026-11-01", "2026-12-06", "2026-12-06"]);
    expect(await hasConsent(db, "h:old", "K5")).toBe(true);
    expect(await hasConsent(db, "h:new", "K5")).toBe(true);
  });
});

describe("fix round 4 (audit A4): every consent record carries the version the browser sent", () => {
  test("every recordConsent call in apps/edge/src passes the sent version (K1, K2, K3, K4, K5, K6 alike)", async () => {
    const { readdirSync } = await import("node:fs");
    const dir = join(ROOT, "apps/edge/src");
    const calls: string[] = [];
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".ts"))) {
      for (const line of readFileSync(join(dir, f), "utf8").split(/\r?\n/)) {
        if (/recordConsent\(/.test(line) && !/export async function recordConsent/.test(line) && !/^\s*(\/\/|\*|\/\*)/.test(line) && !/^import /.test(line)) calls.push(f + ": " + line.trim());
      }
    }
    expect(calls.length).toBe(10);
    expect(calls.filter((l) => !/version: (b|pb)\?\.consent\?\.v|version: consentV/.test(l))).toEqual([]);
    const w = readFileSync(join(dir, "worker.ts"), "utf8");
    expect(w).toContain('createOrganizer(env, req, email, now, "start", true, b?.consent?.v)');
    expect(w).toContain('createOrganizer(env, req, email, now, "signin-google", true, b?.consent?.v)');
    // audit A5: EVERY createOrganizer call that records a ticked K2 passes the sent version, whatever the sign-up route
    const org = w.split(/\r?\n/).filter((l) => /\bcreateOrganizer\(env, req,/.test(l) && /,\s*true\b/.test(l));
    expect(org.length).toBe(3);
    expect(org.filter((l) => !/true,\s*b\?\.consent\?\.v\)/.test(l))).toEqual([]);
    expect(w).toContain('createOrganizer(env, req, email, now, "host-to-organizer", true, b?.consent?.v)');
  });
});
