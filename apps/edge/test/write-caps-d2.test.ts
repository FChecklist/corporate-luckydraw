// P05 Lucky Draw 1.6.10 (change CHG-P05-20261213-D2, route review D2 of 12 Dec 2026): the open writes claims, over, the funnel events (/stats/e) and the master console bridge
// had only the shared daily write budget, so one script could use the whole budget up and block joins. Now each network has its own daily allowance per route
// (an IPv6 address is counted by its /64, as for joins), and a refusal is the same calm "busy" answer that a join gets. A network under its allowance is not affected.
import { beforeEach, describe, expect, test } from "bun:test";
import { type Env, WRITE_PER_IP_DAY } from "../src/worker";
import { handle } from "./with-terms";
import type { PayEnv } from "../src/pay";
import { makeD1 } from "./d1-sqlite";

const T = Date.UTC(2026, 9, 1, 10, 0, 0);
const DEFAULT_CAPS = { ...WRITE_PER_IP_DAY };
let env: PayEnv;
const call = (method: string, path: string, body?: unknown, headers: Record<string, string> = {}, now = T) =>
  handle(new Request("http://x" + path, { method, headers: { "content-type": "application/json", ...headers }, body: body === undefined ? undefined : JSON.stringify(body) }), env as Env, now);
const j = async (r: Response) => (await r.json()) as any;
const roundAt = (ms: number) => Math.floor((ms / 1000 - 1692803367) / 3) + 1;

// A published game that is not yet locked, so the writes below reach their own checks.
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
  env = { DB: d.db, TEST_OPEN_JOIN: "1", ORGANIZER_SECRET: "plat", RUNNER_KEY: "test-runner-key-test-runner-key-test0000", DAILY_WRITE_BUDGET: "1000000", PUBLIC_ORIGIN: "https://luckydraw.test", DATA_KEY: "k" } as PayEnv;
});

describe("claims: one network has its own daily allowance", () => {
  test("a network over its allowance gets the calm busy answer; another network is not affected", async () => {
    WRITE_PER_IP_DAY.claims = 2;
    await published("WRC-1");
    const post = (ip: string) => call("POST", "/api/z/WRC-1/claims", { pid: "nobody", claims: [] }, { "cf-connecting-ip": ip });
    expect((await post("5.5.5.5")).status).toBe(403); // not a participant: the request got past the allowance
    expect((await post("5.5.5.5")).status).toBe(403);
    const r = await post("5.5.5.5");
    expect(r.status).toBe(429);
    expect((await j(r)).code).toBe("busy");
    expect((await post("6.6.6.6")).status).toBe(403);
  });

  test("an IPv6 address is counted by its /64: a new address in the same /64 does not get a fresh allowance", async () => {
    WRITE_PER_IP_DAY.claims = 1;
    await published("WRC-3");
    const post = (ip: string) => call("POST", "/api/z/WRC-3/claims", { pid: "nobody", claims: [] }, { "cf-connecting-ip": ip });
    expect((await post("2001:db8:1:2:aaaa::1")).status).toBe(403);
    expect((await post("2001:db8:1:2:bbbb::2")).status).toBe(429);
  });
});

describe("over: one network has its own daily allowance", () => {
  test("the second try from the same network is refused calmly; the first is not", async () => {
    WRITE_PER_IP_DAY.over = 1;
    await published("WRC-2");
    const post = (ip: string) => call("POST", "/api/z/WRC-2/over", { pid: "nobody" }, { "cf-connecting-ip": ip });
    expect((await post("7.7.7.7")).status).not.toBe(429);
    const r = await post("7.7.7.7");
    expect(r.status).toBe(429);
    expect((await j(r)).code).toBe("busy");
  });
});

describe("funnel events (/stats/e): always the same empty answer, even when a network is over its allowance", () => {
  test("with the funnel switched on, a flood from one network still gets 204 and nothing breaks", async () => {
    (env as any).FUNNEL = "1";
    WRITE_PER_IP_DAY.stats = 1;
    for (let i = 0; i < 3; i++) {
      const r = await call("POST", "/stats/e", { event: "x", at: T, visit: "v" }, { "cf-connecting-ip": "8.8.8.8" });
      expect(r.status).toBe(204);
    }
  });
});

describe("the master console bridge: one network has its own daily allowance", () => {
  test("a request over the console allowance gets the calm busy answer; one under it is not refused by the allowance", async () => {
    WRITE_PER_IP_DAY.console = 1;
    const post = (ip: string) => call("POST", "/api/console/ping", {}, { "cf-connecting-ip": ip });
    expect((await post("3.3.3.3")).status).not.toBe(429); // under the allowance: the request goes on to the bridge
    const r = await post("3.3.3.3");
    expect(r.status).toBe(429);
    expect((await j(r)).code).toBe("busy");
    expect((await post("4.4.4.4")).status).not.toBe(429); // another network is not affected
  });
});
