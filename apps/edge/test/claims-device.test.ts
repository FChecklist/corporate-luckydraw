// 1.6.9 (review of 1.6.8, Lucky Draw step 43): a claim (POST /api/z/:id/claims) must come from the card's own phone.
// Before 1.6.9 the device check ran only when checkinRequired(e) was true, and that is hard-coded false, so any
// caller who knew a public card id could store claims. Now the device check always runs.
// FALSIFIED BY (planted, to be run in CI): removing the device check from the claims route makes the refusal test fail.
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { handle } from "./with-terms";
import type { PayEnv } from "../src/pay";
import { makeD1 } from "./d1-sqlite";

const T = Date.UTC(2026, 10, 20, 10, 0, 0);
const GEN = 1692803367;
const roundOfMs = (ms: number) => Math.floor((ms / 1000 - GEN) / 3) + 1;
let env: PayEnv; let raw: ReturnType<typeof makeD1>["raw"]; let ipN = 0;
const realFetch = globalThis.fetch;
const call = (now: number, method: string, path: string, body?: unknown, key?: string) =>
  handle(new Request("http://x" + path, { method, headers: { "content-type": "application/json", ...(key ? { "x-organizer": key } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) }), env as any, now);
const dev = (i: number) => (String(i).padStart(2, "0") + "c".repeat(32)).slice(0, 32);
const eidOf = "CLAIM-1";

async function setup() {
  const st = await (await handle(new Request("http://x/api/start", { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": `8.8.8.${++ipN}` }, body: JSON.stringify({ email: `claim${ipN}@demo-test.invalid` }) }), env as any, T)).json() as any;
  const key = st.token as string, start = roundOfMs(T) + 1200;
  expect((await call(T, "POST", "/api/z", { id: eidOf, startRound: start, callSeconds: 12, cap: 100, whoCanJoin: "list", verify: "id", idKind: "emp" }, key)).status).toBe(200);
  expect((await call(T, "POST", `/api/z/${eidOf}/drawset`, { winners: 1, prizes: [], mode: "auto" }, key)).status).toBe(200);
  await call(T, "POST", `/api/z/${eidOf}/publish`, { email: "claim1@demo-test.invalid", phone: "98765 43210" }, key);
  const ids = ["P2001", "P2002"];
  expect((await call(T, "POST", `/api/z/${eidOf}/people`, { people: ids.map((empId) => ({ empId })) }, key)).status).toBe(200);
  for (let i = 0; i < ids.length; i++) expect((await call(T, "POST", `/api/z/${eidOf}/join`, { empId: ids[i], device: dev(i + 1) })).status).toBe(200);
  raw.run("UPDATE engagement SET pack=100 WHERE id=?", [eidOf]); // as draw-frozen-guards.test.ts: the game is paid for, so claims are not refused for an unpaid game
  // the card id the server stores is internal (for example "1001x..."), not the staff id we joined with: read it from the seat table
  const pid = (raw.query("SELECT pid FROM seat WHERE eid=? ORDER BY seq LIMIT 1").get(eidOf) as any).pid as string;
  return { key, pid };
}

beforeEach(() => { const d = makeD1(); raw = d.raw; env = { DB: d.db, ORGANIZER_SECRET: "plat", RUNNER_KEY: "test-runner-key-test-runner-key-test0000", DAILY_WRITE_BUDGET: "1000000", PUBLIC_ORIGIN: "https://luckydraw.test", PHONE_SALT: "salt" } as any; });
afterEach(() => { globalThis.fetch = realFetch; });

describe("a claim must come from the card's own phone (1.6.9)", () => {
  test("a claim with the wrong device is refused (403, other-phone)", async () => {
    const g = await setup();
    const r = await call(T + 60_000, "POST", `/api/z/${eidOf}/claims`, { pid: g.pid, device: dev(9), claims: [] });
    expect(r.status).toBe(403);
    expect(((await r.json()) as any).code).toBe("other-phone");
  });
  test("a claim with no device is refused (403)", async () => {
    const g = await setup();
    const r = await call(T + 60_000, "POST", `/api/z/${eidOf}/claims`, { pid: g.pid, claims: [] });
    expect(r.status).toBe(403);
  });
  test("a claim with the card's own device is accepted (200)", async () => {
    const g = await setup();
    const r = await call(T + 60_000, "POST", `/api/z/${eidOf}/claims`, { pid: g.pid, device: dev(1), claims: [] });
    expect(r.status).toBe(200);
  });
});
