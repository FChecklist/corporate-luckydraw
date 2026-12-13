// P05 Lucky Draw 1.6.10 (change CHG-P05-20261213-D2, route review D2 of 12 Dec 2026): the open writes claims, over and the funnel events (/stats/e) had only the shared daily write budget.
// Now each network has its own daily allowance per route (the join limit's network key: an IPv6 address is cut to its /64, net-key.ts), and a refusal is a calm 429 "busy".
// A request is charged only after it passed its own checks, so junk posts never use an office's allowance. The master console bridge is not capped (server to server, keyed).
import { beforeEach, describe, expect, test } from "bun:test";
import { deviceOf, withDevice } from "./device";
import { type Env, WRITE_PER_IP_DAY, writeOverLimit, writeOverFull, writeCharge } from "../src/worker";
import { handle } from "./with-terms";
import type { PayEnv } from "../src/pay";
import { makeD1 } from "./d1-sqlite";

const T = Date.UTC(2026, 9, 1, 10, 0, 0);
const H = 3_600_000;
const DAY = 86_400_000;
const DEFAULT_CAPS = { ...WRITE_PER_IP_DAY };
let env: PayEnv;
let raw: ReturnType<typeof makeD1>["raw"];
const call = (method: string, path: string, body?: unknown, headers: Record<string, string> = {}, now = T) =>
  handle(new Request("http://x" + path, { method, headers: { "content-type": "application/json", ...headers }, body: withDevice(method, path, body) }), env as Env, now);
const j = async (r: Response) => (await r.json()) as any;
const roundAt = (ms: number) => Math.floor((ms / 1000 - 1692803367) / 3) + 1;
const req = (ip: string) => new Request("http://x/", { headers: { "cf-connecting-ip": ip } });
const BUSY = { error: "It is busy right now. Please try again in a few minutes.", code: "busy" };

// A published game that is not yet locked (it starts an hour after T), so the joins below reach their own checks.
async function published(id: string) {
  const x = await j(await call("POST", "/api/start", { email: "boss" + id + "@acme.com" }, { "cf-connecting-ip": "10.1.0." + id.length }));
  const h = { "x-organizer": x.token as string };
  await call("POST", "/api/z", { id, startRound: roundAt(T) + 1200, callSeconds: 6, cap: 500 }, h);
  await call("POST", "/api/z/" + id + "/publish", { email: "boss" + id + "@acme.com", phone: "98765 43210" }, h);
  return h;
}

beforeEach(() => {
  Object.assign(WRITE_PER_IP_DAY, DEFAULT_CAPS); // every test starts from the real figures
  const d = makeD1();
  raw = d.raw;
  env = { DB: d.db, TEST_OPEN_JOIN: "1", ORGANIZER_SECRET: "plat", RUNNER_KEY: "test-runner-key-test-runner-key-test0000", DAILY_WRITE_BUDGET: "1000000", PUBLIC_ORIGIN: "https://luckydraw.test", DATA_KEY: "k" } as PayEnv;
});

describe("claims: a 503 from the shared budget charges the rows stored before it", () => {
  test("the shared budget runs out after 3 of 7 new rows: 503 with stored 3, and the counter goes up by 3", async () => {
    WRITE_PER_IP_DAY.claims = 100;
    await published("WRC-6");
    const dev = deviceOf("9877777777");
    const pid = (await j(await call("POST", "/api/z/WRC-6/join", { phone: "9877777777", name: "Kiran", device: dev }, { "cf-connecting-ip": "7.7.7.7" }))).pid as string;
    expect(typeof pid).toBe("string");
    const used = Number((raw.query("SELECT COALESCE(SUM(writes),0) AS w FROM usage").get() as any).w);
    env.DAILY_WRITE_BUDGET = String(used + 3); // three rows fit in the shared budget, the fourth does not
    const pats = ["line", "twolines", "corners", "plus", "x", "frame", "stamp"];
    const r = await call("POST", "/api/z/WRC-6/claims", { pid, device: dev, claims: pats.map((p) => ({ pattern: p, idx: 3 })) }, { "cf-connecting-ip": "7.7.7.7" });
    expect(r.status).toBe(503);
    expect(await j(r)).toMatchObject({ stored: 3 });
    expect(raw.query("SELECT v FROM kv WHERE k LIKE 'wlim/claims/%'").all()).toEqual([{ v: "3" }]); // the counter went up by the 3 rows stored
  });
});

describe("claims: a POST is charged by the rows it stores", () => {
  test("a POST of 7 new claims stores 7 and adds 7 to the counter; the next new claim from that network is refused calmly", async () => {
    WRITE_PER_IP_DAY.claims = 7;
    await published("WRC-5");
    const dev = deviceOf("9866666666");
    const pid = (await j(await call("POST", "/api/z/WRC-5/join", { phone: "9866666666", name: "Meena", device: dev }, { "cf-connecting-ip": "6.6.6.6" }))).pid as string;
    expect(typeof pid).toBe("string");
    const pats = ["line", "twolines", "corners", "plus", "x", "frame", "stamp"];
    const seven = await call("POST", "/api/z/WRC-5/claims", { pid, device: dev, claims: pats.map((p) => ({ pattern: p, idx: 3 })) }, { "cf-connecting-ip": "6.6.6.6" });
    expect(seven.status).toBe(200);
    expect(await j(seven)).toMatchObject({ ok: true, stored: 7 });
    expect(raw.query("SELECT v FROM kv WHERE k LIKE 'wlim/claims/%'").all()).toEqual([{ v: "7" }]); // the counter went up by the 7 stored rows
    const r = await call("POST", "/api/z/WRC-5/claims", { pid, device: dev, claims: [{ pattern: "blackout", idx: 3 }] }, { "cf-connecting-ip": "6.6.6.6" });
    expect(r.status).toBe(429);
    expect(await j(r)).toEqual({ error: "Busy day. Your claim is kept on your phone and will be sent again.", code: "busy" });
  });
});


describe("the counter: the office floor, no count on a refusal, the day rollover, fail-open", () => {
  test("a paid office's floor raises the allowance: with a floor of 3 the fourth call in a day is refused", async () => {
    WRITE_PER_IP_DAY.claims = 1;
    const results: boolean[] = [];
    for (let i = 0; i < 4; i++) results.push(await writeOverLimit(env, req("5.5.5.5"), T, "claims", 3));
    expect(results).toEqual([false, false, false, true]);
  });

  test("a refused call is not counted: the stored count stops at the allowance", async () => {
    WRITE_PER_IP_DAY.claims = 3;
    for (let i = 0; i < 6; i++) await writeOverLimit(env, req("5.5.5.5"), T, "claims");
    expect(raw.query("SELECT v FROM kv WHERE k LIKE 'wlim/claims/%'").get()).toEqual({ v: "3" });
    expect(await writeOverFull(env, req("5.5.5.5"), T, "claims")).toBe(true);
  });

  test("the allowance starts again on a new day", async () => {
    WRITE_PER_IP_DAY.claims = 1;
    expect(await writeOverLimit(env, req("6.6.6.6"), T, "claims")).toBe(false);
    expect(await writeOverLimit(env, req("6.6.6.6"), T, "claims")).toBe(true);
    expect(await writeOverLimit(env, req("6.6.6.6"), T + DAY, "claims")).toBe(false);
  });

  test("fail-open: a counter that cannot be read or written never blocks a person", async () => {
    const broken = { DB: { prepare: () => { throw new Error("database down"); } } } as any;
    expect(await writeOverFull(broken, req("7.7.7.7"), T, "claims")).toBe(false);
    expect(await writeOverLimit(broken, req("7.7.7.7"), T, "claims")).toBe(false);
    await writeCharge(broken, req("7.7.7.7"), T, "claims"); // must not throw
  });

  test("the network key: an IPv6 address is counted by its /64, so a new address in the same /64 does not get a fresh allowance", async () => {
    WRITE_PER_IP_DAY.claims = 1;
    expect(await writeOverLimit(env, req("2001:db8:1:2:aaaa::1"), T, "claims")).toBe(false);
    expect(await writeOverLimit(env, req("2001:db8:1:2:bbbb::2"), T, "claims")).toBe(true);
  });
});

describe("claims: a calm refusal on the real route, charged only when a claim is really stored", () => {
  test("junk posts use none; a repeat of a stored claim is a no-op; a second network's new claims are stored and charged; the next new claim from the first network is refused calmly", async () => {
    WRITE_PER_IP_DAY.claims = 2;
    await published("WRC-1");
    const dev = deviceOf("9811111111");
    const pid = (await j(await call("POST", "/api/z/WRC-1/join", { phone: "9811111111", name: "Asha", device: dev }, { "cf-connecting-ip": "1.1.1.1" }))).pid as string;
    expect(typeof pid).toBe("string");
    const counts = () => raw.query("SELECT v FROM kv WHERE k LIKE 'wlim/claims/%' ORDER BY v").all();
    const junk = () => call("POST", "/api/z/WRC-1/claims", { pid: "nobody", device: dev, claims: [{ pattern: "line", idx: 3 }] }, { "cf-connecting-ip": "2.2.2.2" });
    for (let i = 0; i < 3; i++) expect((await junk()).status).toBe(403); // never 429: junk is not charged
    expect(counts()).toEqual([]);
    const post = (ip: string, pattern: string, idx: number) => call("POST", "/api/z/WRC-1/claims", { pid, device: dev, claims: [{ pattern, idx }] }, { "cf-connecting-ip": ip });
    expect(await j(await post("2.2.2.2", "line", 3))).toEqual({ ok: true, stored: 1 }); // a new claim: stored and charged once
    expect(counts()).toEqual([{ v: "1" }]);
    for (let i = 0; i < 5; i++) expect(await j(await post("2.2.2.2", "line", 3))).toEqual({ ok: true, stored: 0 }); // the same claim again: a no-op, not charged
    expect(counts()).toEqual([{ v: "1" }]);
    expect(await j(await post("3.3.3.3", "twolines", 3))).toEqual({ ok: true, stored: 1 }); // a new claim from another network: stored, charged to that network
    expect(counts()).toEqual([{ v: "1" }, { v: "1" }]);
    expect(await j(await post("2.2.2.2", "corners", 3))).toEqual({ ok: true, stored: 1 }); // the first network's second new claim: charged, its allowance of 2 is used up
    expect(counts()).toEqual([{ v: "1" }, { v: "2" }]);
    expect(await writeOverFull(env, req("2.2.2.2"), T, "claims")).toBe(true); // the first network holds its 2 charges: full
    expect(await writeOverFull(env, req("3.3.3.3"), T, "claims")).toBe(false); // the second network holds 1 charge: not full
    const r = await post("2.2.2.2", "plus", 3); // a third new claim from the first network: refused calmly
    expect(r.status).toBe(429);
    expect(await j(r)).toEqual({ error: "Busy day. Your claim is kept on your phone and will be sent again.", code: "busy" });
  });
});

describe("claims: an empty list or only invalid entries is a no-op and is not charged", () => {
  test("a post with claims [] or only invalid entries stores nothing and uses none of the allowance; a real claim is still counted once", async () => {
    WRITE_PER_IP_DAY.claims = 1;
    await published("WRC-4");
    const dev = deviceOf("9855555555");
    const pid = (await j(await call("POST", "/api/z/WRC-4/join", { phone: "9855555555", name: "Deepa", device: dev }, { "cf-connecting-ip": "5.5.5.5" }))).pid as string;
    expect(typeof pid).toBe("string");
    const post = (claims: unknown[]) => call("POST", "/api/z/WRC-4/claims", { pid, device: dev, claims }, { "cf-connecting-ip": "5.5.5.5" });
    for (let i = 0; i < 4; i++) { const r = await post([]); expect(r.status).toBe(200); expect((await j(r)).stored).toBe(0); }
    for (let i = 0; i < 4; i++) { const r = await post([{ pattern: "nope", idx: 999 }]); expect(r.status).toBe(200); expect((await j(r)).stored).toBe(0); }
    expect(raw.query("SELECT v FROM kv WHERE k LIKE 'wlim/claims/%'").get()).toBe(null);
    const real = await post([{ pattern: "line", idx: 3 }]);
    expect((await j(real)).stored).toBe(1);
    expect(raw.query("SELECT v FROM kv WHERE k LIKE 'wlim/claims/%'").get()).toEqual({ v: "1" });
  });
});

describe("over: no-op reports are free; a new counted report uses the allowance; the refusal is calm", () => {
  test("over before the game ended and repeats of a counted report are not charged; a second phone's counted report is; a third phone is refused calmly", async () => {
    WRITE_PER_IP_DAY.over = 2;
    await published("WRC-2");
    const phone = async (p: string) => {
      const dev = deviceOf(p);
      const pid = (await j(await call("POST", "/api/z/WRC-2/join", { phone: p, name: "P" + p.slice(-2), device: dev }, { "cf-connecting-ip": "4.4.4.4" }))).pid as string;
      expect(typeof pid).toBe("string");
      return { pid, dev };
    };
    const one = await phone("9822222222"), two = await phone("9833333333"), three = await phone("9844444444");
    const ov = (who: { pid: string; dev: string }, now: number) => call("POST", "/api/z/WRC-2/over", { pid: who.pid, device: who.dev }, { "cf-connecting-ip": "4.4.4.4" }, now);
    const count = () => raw.query("SELECT v FROM kv WHERE k LIKE 'wlim/over/%'").get();
    for (let i = 0; i < 5; i++) expect(await j(await ov(one, T))).toEqual({ ok: true, counted: false }); // before the game ended: a no-op
    expect(count()).toBe(null);
    const later = T + 2 * H; // the game has started by then
    expect(await j(await ov(one, later))).toEqual({ ok: true, counted: true }); // the first counted report: charged
    expect(count()).toEqual({ v: "1" });
    for (let i = 0; i < 5; i++) expect(await j(await ov(one, later))).toEqual({ ok: true, counted: true }); // repeats: no new row, not charged
    expect(count()).toEqual({ v: "1" });
    expect(await j(await ov(two, later))).toEqual({ ok: true, counted: true }); // a second phone: charged, the allowance of 2 is used up
    expect(count()).toEqual({ v: "2" });
    const r = await ov(three, later);
    expect(r.status).toBe(429);
    expect(await j(r)).toEqual(BUSY);
  });
});

describe("funnel events (/stats/e): one network has its own allowance; a refused event is neither counted nor logged", () => {
  test("under the allowance one event is counted and logged; over it the answer is still 204 with no further count and no log", async () => {
    (env as any).FUNNEL = "1";
    WRITE_PER_IP_DAY.stats = 1;
    const logs: string[] = [];
    const realLog = console.log;
    console.log = (...a: unknown[]) => { logs.push(a.map(String).join(" ")); };
    try {
      for (let i = 0; i < 3; i++) expect((await call("POST", "/stats/e", { event: "viewed", at: T, visit: "v" }, { "cf-connecting-ip": "8.8.8.8" })).status).toBe(204);
    } finally { console.log = realLog; }
    expect(logs.filter((l) => l.startsWith("funnel")).length).toBe(1);
    expect(raw.query("SELECT v FROM kv WHERE k LIKE 'wlim/stats/%'").get()).toEqual({ v: "1" });
  });

  test("a malformed or unknown funnel post is not charged; a valid one is", async () => {
    (env as any).FUNNEL = "1";
    WRITE_PER_IP_DAY.stats = 1;
    for (let i = 0; i < 5; i++) await call("POST", "/stats/e", { event: "not-an-event" }, { "cf-connecting-ip": "9.9.9.9" });
    expect(raw.query("SELECT v FROM kv WHERE k LIKE 'wlim/stats/%'").get()).toBe(null);
    await call("POST", "/stats/e", { event: "viewed", at: T, visit: "v" }, { "cf-connecting-ip": "9.9.9.9" });
    expect(raw.query("SELECT v FROM kv WHERE k LIKE 'wlim/stats/%'").get()).toEqual({ v: "1" });
  });
});
