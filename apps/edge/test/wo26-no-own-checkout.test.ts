// WO-26 (1.7.5): the game has no checkout of its own. Payment goes only through the console. Runs the REAL Worker (not the with-terms helper, which holds a test fixture).
// FALSIFIED BY: one of the removed routes answering anything but 404 (switch not complete) or the console refusal / redirect (switch complete); an order opened at Razorpay
// or the central service; a removed page or script back in the repository or the build list; a "pay here" link that is not the console's; Razorpay's notice refused.
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { handle, type Env } from "../src/worker";
import { consolePayUrl } from "../src/console-origin";
import { makeD1 } from "./d1-sqlite";

const ROOT = join(import.meta.dir, "../../..");
const T = Date.UTC(2026, 11, 24, 10, 0, 0);
const ID = "WO26-1";
const ROUTES: [string, string][] = [
  ["POST", "/api/checkout"], ["POST", "/api/proforma"], ["POST", "/api/payments/test"], ["POST", "/api/payments/paytest"], ["POST", "/api/payments/verify"], ["GET", "/api/payments/where"],
  ["GET", "/api/payments/paytest/pay_0000000000000000"], ["GET", "/api/payments/pay_0000000000000000/receipt"], ["POST", "/api/payments/pay_0000000000000000/invoice"],
  ["POST", `/api/z/${ID}/paylink`], ["POST", `/api/z/${ID}/pay-with-credit`], ["GET", "/api/paylink/" + "a".repeat(48)], ["POST", "/api/paylink/" + "a".repeat(48) + "/checkout"],
];
const GONE_FILES = ["pay.html", "pay.js", "paylink.html", "paylink.js", "paytest.html", "paytest.js", "paykit.js", "paykit.css", "payfields.js"];

let env: any, raw: ReturnType<typeof makeD1>["raw"], outbound: string[] = [];
const realFetch = globalThis.fetch;
const call = (method: string, path: string, body: unknown, key: string | undefined, extra: Record<string, string> = {}) =>
  handle(new Request("http://x" + path, { method, headers: { "content-type": "application/json", ...(key ? { "x-organizer": key } : {}) }, body: method === "GET" ? undefined : JSON.stringify(body) }), { ...env, ...extra } as Env, T);

beforeEach(() => {
  const d = makeD1(); raw = d.raw; outbound = [];
  env = { DB: d.db, ORGANIZER_SECRET: "plat", RUNNER_KEY: "test-runner-key-test-runner-key-test0000", DAILY_WRITE_BUDGET: "1000000", PUBLIC_ORIGIN: "https://luckydraw.test", PHONE_SALT: "salt",
    RAZORPAY_KEY_ID: "rzp_test_x", RAZORPAY_KEY_SECRET: "s", RAZORPAY_WEBHOOK_SECRET: "w", RAZORPAY_BASE_URL: "https://rzp.test", PAY_SERVICE_KEY: "k", PAY_SERVICE_URL: "https://central.test" };
  (globalThis as any).fetch = async (u: any) => { outbound.push(String(u)); return new Response("{}", { status: 404 }); };
});
afterEach(() => { globalThis.fetch = realFetch; });

describe("the removed routes are gone, whatever the switch says", () => {
  for (const flag of [undefined, "0", "1"]) {
    test(`switch ${flag ?? "unset"} without the console keys: every own pay route answers 404 (or a plain refusal), nothing is ordered`, async () => {
      for (const [m, p] of ROUTES) {
        const r = await call(m, p, { eid: ID, pack: 100, country: "IN", email: "a@b.co" }, "plat", flag === undefined ? {} : { PAY_VIA_CONSOLE: flag });
        expect([p, [401, 403, 404].includes(r.status)]).toEqual([p, true]);
      }
      expect(outbound).toEqual([]);
      expect(raw.prepare("SELECT COUNT(*) AS c FROM payment").get()).toEqual({ c: 0 });
    });
  }
  test("payment status says the console takes the payment", async () => {
    for (const flag of ["0", "1"]) {
      const s = (await (await call("GET", "/api/payments/status", undefined, undefined, { PAY_VIA_CONSOLE: flag })).json()) as any;
      expect(s).toMatchObject({ viaConsole: true, consoleOrigin: "https://console.corporatetambola.com" });
    }
  });
  test("with the go-live complete an old mailed address still lands on the console", async () => {
    const on = { PAY_VIA_CONSOLE: "1", CONSOLE_PUBKEYS: "k1:abc" };
    const page = await call("GET", "/pay.html?e=" + ID, undefined, undefined, on);
    expect([page.status, page.headers.get("location")]).toEqual([302, "https://console.corporatetambola.com/?game=luckydraw&eid=WO26-1&currency=INR"]);
    expect((await call("POST", "/api/checkout", {}, undefined, on)).status).toBe(410);
  });
  test("Razorpay's notice for money already paid is still received (a bad signature is refused as a signature, not as a missing route)", async () => {
    const r = await call("POST", "/api/payments/webhook", { event: "x" }, undefined, { PAY_VIA_CONSOLE: "1", CONSOLE_PUBKEYS: "k1:abc" });
    expect([r.status, ((await r.json()) as any).error]).toEqual([400, "Bad signature."]);
  });
});

describe("no own checkout in the files", () => {
  test("the payment pages and their scripts are gone, and the build does not list them", () => {
    const build = readFileSync(join(ROOT, "pages/build.mjs"), "utf8");
    for (const f of GONE_FILES) expect([f, existsSync(join(ROOT, "apps/web/public", f)), build.includes(`"${f}"`)]).toEqual([f, false, false]);
  });
  test("no page script or header rule reaches a payment provider or an own order route", () => {
    for (const f of ["apps/web/public/common.js", "apps/web/public/site.js", "apps/web/public/zc.js", "apps/web/public/_headers", "pages/build.mjs"]) {
      expect([f, /razorpay\.com|\/api\/checkout|\/api\/payments\/(verify|test|paytest)|pay-with-credit|\/paylink/i.exec(readFileSync(join(ROOT, f), "utf8"))?.[0] ?? null]).toEqual([f, null]);
    }
  });
  test("the server holds no code that opens a payment order", () => {
    for (const f of ["pay.ts", "worker.ts", "credit.ts", "paylink.ts", "payfirst.ts"]) {
      expect([f, /createOrder|\/api\/pay\/order|placeOrder|createPayLink|applyCreditToGame/.exec(readFileSync(join(ROOT, "apps/edge/src", f), "utf8"))?.[0] ?? null]).toEqual([f, null]);
    }
  });
  test("the 'pay here' link the game hands out is the console's, for that game", () => {
    expect(consolePayUrl(ID)).toBe("https://console.corporatetambola.com/?game=luckydraw&eid=WO26-1");
    expect(readFileSync(join(ROOT, "apps/edge/src/worker.ts"), "utf8")).not.toContain("/pay.html");
  });
});
