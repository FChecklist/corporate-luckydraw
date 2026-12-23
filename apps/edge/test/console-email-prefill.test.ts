// 1.7.0 OD-6 (owner, 23 Dec 2026, option A): the e-mail at "Check and publish" is prefilled from the console sign-in; the mobile number stays typed.
// An organizer account made through the console (POST /api/console/session, create: true) now keeps the address the console proved, sealed,
// so GET /api/whoami gives it back to that organizer and the organizer page (zc.js formFromSum) fills the e-mail field with it.
// FALSIFIED BY: console-adapter.ts createOrganizer before 1.7.0 (it kept only the e-mail hash, so whoami had no address and the field started empty).
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { handle } from "./with-terms";
import { makeD1 } from "./d1-sqlite";
import { makeKeyPair, signAssertion, type Payload } from "../src/console-bridge/assertion";

const T = Date.UTC(2026, 11, 23, 10, 0, 0), ORIGIN = "https://luckydraw.test", EMAIL = "od6@demo-test.invalid";
const realFetch = globalThis.fetch;
const sha = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))), (b) => b.toString(16).padStart(2, "0")).join("");
let env: any; let raw: any; let kp: Awaited<ReturnType<typeof makeKeyPair>>; let jti = 0;
beforeEach(async () => {
  const d = makeD1(); raw = d.raw; kp = await makeKeyPair();
  env = { DB: d.db, ORGANIZER_SECRET: "plat", DAILY_WRITE_BUDGET: "1000000", PUBLIC_ORIGIN: ORIGIN, PHONE_SALT: "salt", CONSOLE_PUBKEYS: "k1:" + kp.publicB64u, PAY_VIA_CONSOLE: "0" };
  (globalThis as any).fetch = async () => new Response("{}", { status: 404 });
});
afterEach(() => { globalThis.fetch = realFetch; });

const call = async (method: string, path: string, body?: unknown, key?: string) => {
  const r = await handle(new Request(ORIGIN + path, { method, headers: { "content-type": "application/json", "cf-connecting-ip": "4.4.4.5", ...(key ? { "x-organizer": key } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) }), env, T);
  return { status: r.status, j: (await r.json().catch(() => null)) as any };
};
const session = async (em: string) => {
  const iat = Math.floor(T / 1000);
  const a = await signAssertion({ v: 1, kid: "k1", aud: ORIGIN, sub: await sha("email|" + em.toLowerCase()), act: "session", jti: "od6-" + String(++jti).padStart(16, "0"), iat, exp: iat + 60, em } as Payload, kp.privateKey);
  return call("POST", "/api/console/session", { assertion: a, create: true });
};

describe("OD-6: the e-mail from the console sign-in", () => {
  test("an account made through the console gets its own e-mail back from whoami (what the organizer page prefills)", async () => {
    const s = await session(EMAIL);
    expect(s.status).toBe(200); expect(s.j.created).toBe(true);
    const who = await call("GET", "/api/whoami", undefined, s.j.organizer.key);
    expect(who.status).toBe(200);
    expect(who.j).toMatchObject({ kind: "master", email: EMAIL });
  });

  test("the address is kept sealed (never as plain text) and a second sign-in does not replace it", async () => {
    const s1 = await session(EMAIL);
    const rows = raw.prepare("SELECT k, v FROM kv WHERE k LIKE 'orgmail/%'").all() as { k: string; v: string }[];
    expect(rows.length).toBe(1);
    expect(rows[0]!.v).not.toContain(EMAIL); expect(rows[0]!.v.startsWith("v1.")).toBe(true);
    const s2 = await session(EMAIL);
    expect(s2.j.created).toBe(false);
    expect((raw.prepare("SELECT v FROM kv WHERE k LIKE 'orgmail/%'").all() as any[]).map((r) => r.v)).toEqual([rows[0]!.v]);
    expect((await call("GET", "/api/whoami", undefined, s2.j.organizer.key)).j.email).toBe(EMAIL);
    expect(s1.j.organizer.key).not.toBe(s2.j.organizer.key);
  });
});
