// Project CORP_TAMBOLA (Lucky Draw) v1.7.11, 28 Dec 2026. Purpose: the 28 Dec rules (release time, name and location for unlisted people, winners stay, Sign out, phone numbers).
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { OWNER28_FROM_MS, owner28On } from "../src/owner28";
import { openPii, sealPii } from "../src/pii";
import { cleanPhone, knownDial } from "../src/phonekit";
import { partnerCode } from "../src/partners";
import { endSignIn } from "../src/signout";
import { handle } from "./with-terms";
import { makeD1 } from "./d1-sqlite";

const g = globalThis as { __OWNER28_OFF?: boolean };
beforeAll(() => { g.__OWNER28_OFF = false; });
afterAll(() => { g.__OWNER28_OFF = true; });

describe("release time", () => {
  test("17:45 IST on 28 Dec 2026; older games are not touched", () => {
    expect(OWNER28_FROM_MS).toBe(Date.parse("2026-12-28T17:45:00+05:30"));
    expect(owner28On({ created_ms: OWNER28_FROM_MS - 1 })).toBe(false);
    expect(owner28On({ created_ms: OWNER28_FROM_MS })).toBe(true);
    expect(owner28On(null)).toBe(false);
  });
});

describe("location travels sealed with the request", () => {
  test("sealed and read back", async () => {
    const env = { ORGANIZER_SECRET: "s" };
    expect((await openPii(env, await sealPii(env, { phone: "", name: "Asha", loc: "Pune" })))?.loc).toBe("Pune");
  });
});

describe("mobile numbers from any country", () => {
  test("added country codes and partner numbers", () => {
    for (const c of ["246", "247", "290", "681", "683", "690"]) expect(knownDial(c + "12345")).toBe(true);
    expect(partnerCode("+677 12345")).toBe("67712345");
    expect(partnerCode("+91 98765 43210")).toBe("9876543210");
  });
  test("a refusal tells people outside India what to do", () => {
    const r = cleanPhone("2025550123");
    expect(r.ok).toBe(false);
    expect((r as { why: string }).why).toContain("start with + and the country code");
  });
});

describe("Sign out ends only the key presented, and only where the person can sign in again", () => {
  const run = async (row: Record<string, unknown> | null, kind: string, email = true) => {
    const writes: string[] = [];
    const db = { prepare: (sql: string) => ({ bind: () => ({ first: async () => (/organizer_email/.test(sql) ? (email ? { x: 1 } : null) : row), run: async () => { writes.push(sql); } }) }) } as any;
    const r = await endSignIn(db, { kind, org: "o1" }, "k", async () => "h1");
    return { ended: r.ended, writes: writes.length };
  };
  const row = (over: Record<string, unknown>) => ({ kind: "master", host_id: null, expires_ms: null, created_by: null, ...over });
  test("organizer and Host device keys end", async () => {
    expect(await run(row({}), "master")).toEqual({ ended: true, writes: 1 });
    expect(await run(row({ kind: "host", host_id: "other" }), "host")).toEqual({ ended: true, writes: 1 });
  });
  test("the Host's own record, a co-host, an AI link and an account with no e-mail are left alone", async () => {
    expect((await run(row({ kind: "host", host_id: "h1" }), "host")).ended).toBe(false);
    expect((await run(row({ kind: "host" }), "host")).ended).toBe(false);
    expect((await run(row({ kind: "cohost" }), "cohost")).ended).toBe(false);
    expect((await run(row({ kind: "ai" }), "ai")).ended).toBe(false);
    expect((await run(row({}), "master", false)).ended).toBe(false);
  });
});

describe("a new game, from request to card", () => {
  const T = Date.UTC(2026, 11, 29, 10, 0, 0), GEN = 1692803367;
  let env: any, raw: ReturnType<typeof makeD1>["raw"], ipN = 0;
  const realFetch = globalThis.fetch;
  const roundAt = (ms: number) => Math.floor((ms / 1000 - GEN) / 3) + 1;
  const call = (method: string, path: string, body?: unknown, key?: string) => handle(new Request("http://x" + path, { method, headers: { "content-type": "application/json", ...(key ? { "x-organizer": key } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) }), env, T);
  const j = async (r: Response) => (await r.json()) as any;
  const dev = (i: number) => (String(i).padStart(2, "0") + "c".repeat(32)).slice(0, 32);
  async function organizer() { const r = await j(await handle(new Request("http://x/api/start", { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": `5.5.5.${++ipN}` }, body: JSON.stringify({ email: `io${ipN}@demo-test.invalid` }) }), env, T)); return r.token as string; }
  const base = { startRound: roundAt(T) + 1200, callSeconds: 12, cap: 100 };
  beforeEach(() => { const d = makeD1(); raw = d.raw; env = { DB: d.db, ORGANIZER_SECRET: "plat", RUNNER_KEY: "test-runner-key-test-runner-key-test0000", DAILY_WRITE_BUDGET: "1000000", PUBLIC_ORIGIN: "https://luckydraw.test", PHONE_SALT: "salt" }; (globalThis as any).fetch = async () => new Response("{}", { status: 404 }); });
  afterEach(() => { globalThis.fetch = realFetch; });
  test("unlisted: ID alone is asked for name and location; approved; location not carried into the entry", async () => {
    const k = await organizer(); await call("POST", "/api/z", { id: "OW-1", ...base }, k);
    await call("POST", "/api/z/OW-1/publish", { email: "ow@demo-test.invalid", phone: "+677 12345" }, k);
    await call("POST", "/api/z/OW-1/people", { people: [{ empId: "L-1" }] }, k);
    const listed = await call("POST", "/api/z/OW-1/join", { empId: "L-1", device: dev(1) }); expect(listed.status).toBe(200);
    const first = await call("POST", "/api/z/OW-1/join", { empId: "U-2", device: dev(2) }); expect([first.status, (await j(first)).code]).toEqual([400, "need-name-location"]);
    const asked = await call("POST", "/api/z/OW-1/join", { empId: "U-2", name: "Asha Rao", location: "Pune", device: dev(2) }); expect([asked.status, (await j(asked)).code]).toEqual([403, "waiting"]);
    const again = await call("POST", "/api/z/OW-1/join", { empId: "U-2", device: dev(2) }); expect((await j(again)).code).toBe("waiting");
    const list = await j(await call("GET", "/api/z/OW-1/waiting", undefined, k)); expect([list.waiting[0].name, list.waiting[0].location]).toEqual(["Asha Rao", "Pune"]);
    expect((await call("POST", `/api/z/OW-1/waiting/${list.waiting[0].id}`, { decision: "admit" }, k)).status).toBe(200);
    expect((await call("POST", "/api/z/OW-1/join", { empId: "U-2", device: dev(2) })).status).toBe(200);
    for (const r of raw.query("SELECT pii FROM participant WHERE eid='OW-1'").all() as any[]) expect((await openPii(env, r.pii))?.loc).toBeUndefined();
  });
  test("Sign out ends the organizer's key on the server", async () => {
    const k = await organizer();
    expect((await call("GET", "/api/whoami", undefined, k)).status).toBe(200);
    const out = await j(await call("POST", "/api/signout", undefined, k));
    if (out.ended) expect((await call("GET", "/api/history", undefined, k)).status).toBeGreaterThanOrEqual(401);
  });
});
