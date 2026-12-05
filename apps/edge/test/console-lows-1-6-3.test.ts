// 1.6.3 (audits LD162-A-L1, LD162-A-L2): game-held credit is closed whenever the console takes the payment, also with the console keys missing,
// and PAY_VIA_CONSOLE is read one way (apps/edge/src/pay-flag.ts): only the exact text "1" is on, "0" or unset is off, and any odd value keeps every own pay path closed.
// FALSIFIED BY: POST /api/z/<id>/pay-with-credit answered 200 while PAY_VIA_CONSOLE is "1" and CONSOLE_PUBKEYS is missing; an own checkout opened for "true" or "1 ".
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { handle } from "./with-terms";
import type { PayEnv } from "../src/pay";
import { makeD1 } from "./d1-sqlite";
import { PAY_IN_CONSOLE } from "../src/console-words";
import { isOne, ownPayClosed } from "../src/pay-flag";
import { goLiveState } from "../src/console-origin";

const T = Date.UTC(2026, 11, 5, 10, 0, 0), GEN = 1692803367;
const roundAt = (ms: number) => Math.floor((ms / 1000 - GEN) / 3) + 1;
let env: PayEnv; let raw: ReturnType<typeof makeD1>["raw"]; let ipN = 0; let outbound: string[] = [];
const realFetch = globalThis.fetch;
const call = (method: string, path: string, body: unknown, key: string | undefined, extraEnv: Record<string, string | undefined>) =>
  handle(new Request("http://x" + path, { method, headers: { "content-type": "application/json", ...(key ? { "x-organizer": key } : {}) }, body: JSON.stringify(body) }), { ...(env as any), ...extraEnv }, T);
const j = async (r: Response) => (await r.json()) as any;
async function draft(email: string, id: string) {
  const st = await j(await handle(new Request("http://x/api/start", { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": `9.9.8.${++ipN}` }, body: JSON.stringify({ email }) }), env as any, T));
  const key = st.token as string;
  expect((await call("POST", "/api/z", { id, startRound: roundAt(T) + 1200, callSeconds: 12, cap: 100, whoCanJoin: "list", verify: "id", idKind: "emp" }, key, {})).status).toBe(200);
  return key;
}
beforeEach(() => {
  const d = makeD1(); raw = d.raw; outbound = [];
  env = { DB: d.db, ORGANIZER_SECRET: "plat", RUNNER_KEY: "test-runner-key-test-runner-key-test0000", DAILY_WRITE_BUDGET: "1000000", PUBLIC_ORIGIN: "https://luckydraw.test", PHONE_SALT: "salt",
    RAZORPAY_KEY_ID: "rzp_test_x", RAZORPAY_KEY_SECRET: "s", RAZORPAY_BASE_URL: "https://rzp.test" } as any; // no CONSOLE_PUBKEYS: the half switch
  (globalThis as any).fetch = async (u: any) => { outbound.push(String(u)); return new Response("{}", { status: 404 }); };
});
afterEach(() => { globalThis.fetch = realFetch; });

describe("fix 1 (LD162-A-L1): pay-with-credit fails closed when the console keys are missing", () => {
  test("PAY_VIA_CONSOLE=1 with no CONSOLE_PUBKEYS: 410 with the console line, the game stays unpaid", async () => {
    expect(goLiveState({ PAY_VIA_CONSOLE: "1" }).ready).toBe(false); // the half switch: legacyPayGate does not fire, so the credit route must refuse by itself
    const key = await draft("half@acme.com", "HALF-1");
    const r = await call("POST", "/api/z/HALF-1/pay-with-credit", {}, key, { PAY_VIA_CONSOLE: "1" });
    expect(r.status).toBe(410);
    expect(await j(r)).toEqual({ error: PAY_IN_CONSOLE, code: "pay-in-console", console: "https://console.corporatetambola.com/" });
    expect((raw.prepare("SELECT pack FROM engagement WHERE id='HALF-1'").get() as any).pack).toBe(0);
  });
  test("PAY_VIA_CONSOLE unset (the switch off): the credit route still answers as before (not the console refusal)", async () => {
    const key = await draft("off@acme.com", "OFF-1");
    const r = await call("POST", "/api/z/OFF-1/pay-with-credit", {}, key, {});
    expect((await j(r)).code).not.toBe("pay-in-console");
  });
});

describe("fix 2 (LD162-A-L2): one reading of the switch, odd values fail closed", () => {
  test("isOne is true only for the exact text 1", () => {
    expect(isOne("1")).toBe(true);
    for (const v of ["1 ", " 1", "true", "yes", "01", 1, true, undefined, "0", ""]) expect([v, isOne(v)]).toEqual([v, false]);
  });
  test("own pay paths stay open only for unset or exactly 0", () => {
    expect(ownPayClosed({})).toBe(false); expect(ownPayClosed({ PAY_VIA_CONSOLE: "0" })).toBe(false);
    for (const v of ["1", "1 ", "true", "yes", "on"]) expect([v, ownPayClosed({ PAY_VIA_CONSOLE: v })]).toEqual([v, true]);
  });
  for (const v of ["true", "1 ", "yes"]) {
    test(`PAY_VIA_CONSOLE="${v}": own checkout and pay-with-credit answer 410, nothing is ordered, and the go-live does not count as complete`, async () => {
      const key = await draft(`odd${ipN}@acme.com`, "ODD-" + ipN);
      const id = (raw.prepare("SELECT id FROM engagement ORDER BY rowid DESC LIMIT 1").get() as any).id;
      for (const p of ["/api/checkout", "/api/payments/test", `/api/z/${id}/pay-with-credit`]) {
        const r = await call("POST", p, { eid: id, pack: 100, country: "IN", currency: "INR", consent: {} }, key, { PAY_VIA_CONSOLE: v });
        expect([p, r.status, (await j(r)).code]).toEqual([p, 410, "pay-in-console"]);
      }
      expect(raw.prepare("SELECT COUNT(*) AS c FROM payment").get()).toEqual({ c: 0 });
      expect(outbound.filter((u) => /razorpay|rzp\.test|\/api\/pay\/order/i.test(u))).toEqual([]);
      expect(goLiveState({ PAY_VIA_CONSOLE: v, CONSOLE_PUBKEYS: "k1:abc" }).ready).toBe(false);
    });
  }
});
