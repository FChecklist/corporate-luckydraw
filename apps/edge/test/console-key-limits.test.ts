// Limits on the console routes: only a key the console itself made counts there, and with payment switched off nothing is payable.
// FALSIFIED BY: authOfKey accepting any organizer key; trusting the label alone; markPaid or payInfo ignoring PAY_VIA_CONSOLE.
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { handle } from "./with-terms";
import { makeD1 } from "./d1-sqlite";
import { makeKeyPair, signAssertion, type Payload } from "../src/console-bridge/assertion";
import { consoleAdapter, payInfo } from "../src/console-adapter";

const T = Date.UTC(2026, 10, 20, 10, 0, 0), ORIGIN = "https://luckydraw.test", EMAIL = "demo5@demo-test.invalid";
const roundAt = (ms: number) => Math.floor((ms / 1000 - 1692803367) / 3) + 1;
const realFetch = globalThis.fetch;
const sha = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))), (b) => b.toString(16).padStart(2, "0")).join("");
let env: any; let raw: ReturnType<typeof makeD1>["raw"]; let kp: Awaited<ReturnType<typeof makeKeyPair>>; let jti = 0;
beforeEach(async () => {
  const d = makeD1(); raw = d.raw; kp = await makeKeyPair();
  env = { DB: d.db, ORGANIZER_SECRET: "plat", DAILY_WRITE_BUDGET: "1000000", PUBLIC_ORIGIN: ORIGIN, PHONE_SALT: "salt", CONSOLE_PUBKEYS: "k1:" + kp.publicB64u, PAY_VIA_CONSOLE: "0" };
  (globalThis as any).fetch = async () => new Response("{}", { status: 404 });
});
afterEach(() => { globalThis.fetch = realFetch; });

const call = async (method: string, path: string, body?: unknown, key?: string) => {
  const r = await handle(new Request(ORIGIN + path, { method, headers: { "content-type": "application/json", "cf-connecting-ip": "4.4.4.9", ...(key ? { "x-organizer": key } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) }), env, T);
  return { status: r.status, j: (await r.json().catch(() => null)) as any };
};
const assertion = async (act: "session" | "payable" | "paid", eid?: string) => {
  const iat = Math.floor(T / 1000);
  return signAssertion({ v: 1, kid: "k1", aud: ORIGIN, sub: await sha("email|" + EMAIL), act, ...(eid ? { eid } : {}), jti: "lim-" + String(++jti).padStart(16, "0"), iat, exp: iat + 60, ...(act === "session" ? { em: EMAIL } : {}) } as Payload, kp.privateKey);
};
async function world() {
  const s = await call("POST", "/api/console/session", { assertion: await assertion("session"), create: true });
  const key = s.j.organizer.key as string;
  expect((await call("POST", "/api/z", { id: "LIM-1", startRound: roundAt(T) + 1200, callSeconds: 12, cap: 100, whoCanJoin: "list", verify: "id", idKind: "emp" }, key)).status).toBe(200);
  const org = (raw.prepare("SELECT org FROM engagement WHERE id='LIM-1'").get() as any).org as string;
  return { key, org };
}
/** a master key as other parts of the game make it: any label, any creator */
async function otherKey(org: string, label: string | null, createdBy: string | null) {
  const key = "cbk_" + Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, "0")).join("");
  raw.prepare("INSERT INTO organizer_key(hash,org,kind,revoked,created_ms,expires_ms,is_test,label,created_by) VALUES(?,?,'master',0,?,?,0,?,?)").run(await sha("key|" + key), org, T, T + 30 * 60_000, label, createdBy);
  return key;
}

describe("hand-off is for keys the console made", () => {
  test("every other master key is refused, for a game and for a new game; no link row is written", async () => {
    const w = await world();
    for (const [label, by] of [[null, null], ["Publish approval", "dp"], ["console", null], ["console", "dp"], ["console", "o"], ["console", "c:" + w.org], ["Office laptop", "c:" + "a".repeat(64)]] as const) {
      const k = await otherKey(w.org, label, by);
      for (const body of [{ target: "new" }, { eid: "LIM-1", target: "organizer" }]) {
        const r = await call("POST", "/api/console/handoff", body, k);
        expect([label, by, r.status === 200]).toEqual([label, by, false]);
      }
    }
    expect((raw.prepare("SELECT COUNT(*) AS c FROM console_handoff").get() as any).c).toBe(0);
  });
  test("the console's own key works, and so does the key made by its hand-off", async () => {
    const w = await world();
    const h = await call("POST", "/api/console/handoff", { eid: "LIM-1", target: "organizer" }, w.key);
    expect(h.status).toBe(200);
    const r = await call("POST", "/api/console/handoff/redeem", { t: new URL(h.j.url).searchParams.get("t") });
    expect(r.status).toBe(200);
    expect((await call("GET", "/api/z/LIM-1/summary", undefined, r.j.key)).status).toBe(200);
    expect((await call("POST", "/api/console/handoff", { eid: "LIM-1", target: "publish" }, r.j.key)).status).toBe(200);
  });
});

describe("payment switched off: nothing is payable and no paid notice is taken", () => {
  // 1.7.4 (WO-32, bridge build 3, D-23): with the switch off the bridge closes both routes before the game is asked (the ordinary 404);
  // before 1.7.4 the routes answered and the game refused (payable 200 with no item, paid 409 game_refused). The game's own refusals are still checked below.
  test("payable and the paid notice answer the ordinary 404, the game stays unpaid", async () => {
    await world();
    const p = await call("POST", "/api/console/payable", { eid: "LIM-1", assertion: await assertion("payable", "LIM-1") });
    expect([p.status, p.j.error]).toEqual([404, "not_found"]);
    const r = await call("POST", "/api/console/paid", { eid: "LIM-1", item: "100", orderRef: "ord-lim-0001", assertion: await assertion("paid", "LIM-1") });
    expect([r.status, r.j.error]).toEqual([404, "not_found"]);
    expect((raw.prepare("SELECT pack FROM engagement WHERE id='LIM-1'").get() as any).pack).toBe(0);
    const sub = await sha("email|" + EMAIL);
    for (const flag of ["0", "", "true"]) {
      expect((await payInfo({ ...env, PAY_VIA_CONSOLE: flag }, { eid: "LIM-1", sub })).item).toBeNull();
      await expect(consoleAdapter(T).markPaid!({ ...env, PAY_VIA_CONSOLE: flag }, { eid: "LIM-1", sub, item: "100", orderRef: "ord-lim-0002", nowMs: T })).rejects.toThrow("not switched on");
    }
    expect((await payInfo({ ...env, PAY_VIA_CONSOLE: "1" }, { eid: "LIM-1", sub })).item).toBe("100");
  });
});
