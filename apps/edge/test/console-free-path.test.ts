// 1.5.4: the FREE path from the console, with payment left switched off (CONSOLE_PUBKEYS set, PAY_VIA_CONSOLE written as "0").
// The console signs in a person, asks for a hand-off for a new free game, the game redeems it, and a draw for up to 10 people is made and published without money.
// FALSIFIED BY: goLiveState calling the declared free-only state a problem; effectiveFlag redirecting in that state; listGames reporting a published free game as "paid".
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { handle } from "./with-terms";
import { makeD1 } from "./d1-sqlite";
import { makeKeyPair, signAssertion, type Payload } from "../src/console-bridge/assertion";
import { goLiveState, effectiveFlag } from "../src/console-origin";
import { onRequest } from "../../../pages/functions/_middleware";

const T = Date.UTC(2026, 10, 20, 10, 0, 0), ORIGIN = "https://luckydraw.test", EMAIL = "demo5@demo-test.invalid";
const roundAt = (ms: number) => Math.floor((ms / 1000 - 1692803367) / 3) + 1;
const realFetch = globalThis.fetch;
const sha = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))), (b) => b.toString(16).padStart(2, "0")).join("");
let env: any; let kp: Awaited<ReturnType<typeof makeKeyPair>>; let jti = 0;
beforeEach(async () => {
  const d = makeD1(); kp = await makeKeyPair();
  env = { DB: d.db, ORGANIZER_SECRET: "plat", DAILY_WRITE_BUDGET: "1000000", PUBLIC_ORIGIN: ORIGIN, PHONE_SALT: "salt", CONSOLE_PUBKEYS: "k1:" + kp.publicB64u, PAY_VIA_CONSOLE: "0" };
  (globalThis as any).fetch = async () => new Response("{}", { status: 404 });
});
afterEach(() => { globalThis.fetch = realFetch; });

const call = async (method: string, path: string, body?: unknown, key?: string) => {
  const r = await handle(new Request(ORIGIN + path, { method, headers: { "content-type": "application/json", "cf-connecting-ip": "4.4.4.4", ...(key ? { "x-organizer": key } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) }), env, T);
  return { status: r.status, j: (await r.json().catch(() => null)) as any };
};
const assertion = async (act: "session" | "games") => {
  const iat = Math.floor(T / 1000);
  return signAssertion({ v: 1, kid: "k1", aud: ORIGIN, sub: await sha("email|" + EMAIL), act, jti: "free-" + String(++jti).padStart(16, "0"), iat, exp: iat + 60, ...(act === "session" ? { em: EMAIL } : {}) } as Payload, kp.privateKey);
};

describe("the free path, payment switched off on purpose", () => {
  test("the health check is satisfied, nothing is redirected, and only the written \"0\" counts", async () => {
    expect(goLiveState(env)).toMatchObject({ flag: false, keys: true, ready: false, dark: false, freeOnly: true, problems: [] });
    expect(effectiveFlag(env)).toBeUndefined();
    expect(goLiveState({ CONSOLE_PUBKEYS: "k1:abc" }).problems.length).toBe(1);
    expect(goLiveState({ CONSOLE_PUBKEYS: "k1:abc", PAY_VIA_CONSOLE: "" }).problems.length).toBe(1);
    expect(goLiveState({ PAY_VIA_CONSOLE: "0" })).toMatchObject({ dark: true, freeOnly: false, problems: [] });
    const h = await call("GET", "/api/status/health");
    expect(h.j.ok).toBe(true); expect(h.j.go_live).toMatchObject({ free_only: true, ready: false, problems: [] });
    let passed = false;
    await onRequest({ request: new Request(ORIGIN + "/pay.html"), env, next: async () => { passed = true; return new Response("ok"); } } as any);
    expect(passed).toBe(true);
    expect((await call("POST", "/api/start", { email: "own@acme.com" })).status).toBe(200); // the game's own door still works
  });

  test("console sign-in, new-game hand-off, a draw for 10 people published without money, and the console is told it is free", async () => {
    const s = await call("POST", "/api/console/session", { assertion: await assertion("session"), create: true });
    expect(s.status).toBe(200);
    const h = await call("POST", "/api/console/handoff", { target: "new", free: true }, s.j.organizer.key);
    expect(h.status).toBe(200);
    const u = new URL(h.j.url);
    expect([u.pathname, u.searchParams.get("e"), u.searchParams.get("free")]).toEqual(["/signin.html", "_new_", "1"]);
    const r = await call("POST", "/api/console/handoff/redeem", { t: u.searchParams.get("t") });
    expect(r.status).toBe(200); expect(r.j.eid).toBe("_new_");
    const key = r.j.key as string;
    expect((await call("POST", "/api/z", { id: "FREE-10", startRound: roundAt(T) + 1200, callSeconds: 12, cap: 10, whoCanJoin: "list", verify: "id", idKind: "emp" }, key)).status).toBe(200);
    expect((await call("POST", "/api/z/FREE-10/drawset", { winners: 1, prizes: [], mode: "manual" }, key)).status).toBe(200);
    const pub = await call("POST", "/api/z/FREE-10/publish", { email: EMAIL, phone: "98765 43210" }, key);
    expect(pub.status).toBe(200);
    const games = await call("POST", "/api/console/games", { assertion: await assertion("games") });
    expect(games.status).toBe(200);
    const g = games.j.games.find((x: any) => x.eid === "FREE-10");
    expect(g.status).toBe("ready");
    expect(g.payment).toEqual({ state: "free" });
  });
});
