// WO-32 (24 Dec 2026), CORP_TAMBOLA group, Corporate Lucky Draw 1.7.4. Owner answer A on D-23 (role invitation mail limits), point_ids REG-S0920, REG-S0967, REG-S1019, REG-S1158.
// Purpose: pin the re-vendored console bridge (build 3, console commit 6a8fb89ca8e7c6a20fd3da179ad2d56730299ae9) and what this game must do with it:
//   1. the copied files are the console's bytes (the hashes below are the console's own, made by its tools/vendor-bridge.mjs);
//   2. sendRoleInvite follows rule 8(e) of docs/CONTRACT_V1.md: it may throw only when no mail left. This game's function sends nothing and never throws,
//      so through the bridge an invitation is recorded and counted but no mail leaves (pinned here as it is; the owner question is in the pull request);
//   3. the game's own erase step (erasePersonal) calls eraseRoles, so the Host and Co-host invitation rows (sealed e-mail addresses) go with the game's personal data;
//   4. the D-23 pay gate: /api/console/payable and /api/console/paid answer only when PAY_VIA_CONSOLE is exactly "1" (owner answer on audit Med1 of PR 38);
//   5. audit M1 of PR 38: a failing eraseRoles never stops the participants' delete, leaves a retry mark, and the tick retries it until it works.
// FALSIFIED BY: one changed byte in apps/edge/src/console-bridge; a sendRoleInvite that sends or throws; erasePersonal without eraseRoles; eraseRoles before the participants' batch
// or unguarded; no retry mark or no retry in the tick; payFlag "1" for anything but exactly "1".
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { handle } from "./with-terms";
import { makeD1 } from "./d1-sqlite";
import { makeKeyPair, signAssertion, type Payload } from "../src/console-bridge/assertion";
import { BRIDGE_SCHEMA_NUMBER, INVITE_LIMITS, eraseRoles } from "../src/console-bridge/bridge";
import { consoleAdapter } from "../src/console-adapter";
import { eraseEverything, erasePersonal, lifecycleTick, roleErasePass, ROLE_ERASE_MARK } from "../src/lifecycle";

const T = Date.UTC(2026, 10, 20, 10, 0, 0), ORIGIN = "https://luckydraw.test", EMAIL = "demo5@demo-test.invalid", GUEST = "demo7@demo-test.invalid";
const roundAt = (ms: number) => Math.floor((ms / 1000 - 1692803367) / 3) + 1;
const realFetch = globalThis.fetch;
const sha = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))), (b) => b.toString(16).padStart(2, "0")).join("");
let env: any; let raw: ReturnType<typeof makeD1>["raw"]; let kp: Awaited<ReturnType<typeof makeKeyPair>>; let jti = 0; let outbound: string[] = [];
/** while true, every statement on a bridge table (game_role, console_*) fails: a lasting fault in the bridge part of the database */
let bridgeFault = false;
const failing = (): any => ({ bind: () => failing(), run: async () => { throw new Error("bridge table fault"); }, all: async () => { throw new Error("bridge table fault"); }, first: async () => { throw new Error("bridge table fault"); } });
beforeEach(async () => {
  const d = makeD1(); raw = d.raw; kp = await makeKeyPair(); outbound = []; bridgeFault = false;
  const db = { prepare: (q: string) => (bridgeFault && /\b(game_role|console_\w+)\b/.test(q) ? failing() : d.db.prepare(q)), batch: (xs: any[]) => d.db.batch(xs) };
  env = { DB: db, ORGANIZER_SECRET: "plat", DAILY_WRITE_BUDGET: "1000000", PUBLIC_ORIGIN: ORIGIN, PHONE_SALT: "salt", CONSOLE_PUBKEYS: "k1:" + kp.publicB64u };
  // every outbound call (a mail provider included) is written down, so a test can prove that nothing left
  (globalThis as any).fetch = async (u: any) => { outbound.push(String(u)); return new Response("{}", { status: 404 }); };
});
afterEach(() => { globalThis.fetch = realFetch; });

const call = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}, extraEnv: Record<string, unknown> = {}) => {
  const r = await handle(new Request(ORIGIN + path, { method, headers: { "content-type": "application/json", "cf-connecting-ip": "4.4.4.32", ...headers }, body: body === undefined ? undefined : JSON.stringify(body) }), { ...env, ...extraEnv }, T);
  return { status: r.status, j: (await r.json().catch(() => null)) as any };
};
const assertion = async (act: Payload["act"], o: { eid?: string; sa?: string } = {}) => {
  const iat = Math.floor(T / 1000);
  const pl = { v: 1, kid: "k1", aud: ORIGIN, sub: await sha("email|" + EMAIL), act, ...(o.eid ? { eid: o.eid } : {}), ...(o.sa ? { sa: o.sa } : {}), jti: "w32-" + String(++jti).padStart(16, "0"), iat, exp: iat + 60, ...(act === "session" ? { em: EMAIL } : {}) } as Payload;
  return signAssertion(pl, kp.privateKey);
};
/** an Organizer signed in through the console, with one game of up to 100 people */
async function world(eid: string) {
  const s = await call("POST", "/api/console/session", { assertion: await assertion("session"), create: true });
  const key = s.j.organizer.key as string;
  expect((await call("POST", "/api/z", { id: eid, startRound: roundAt(T) + 1200, callSeconds: 12, cap: 100, whoCanJoin: "list", verify: "id", idKind: "emp" }, { "x-organizer": key })).status).toBe(200);
  return { key, org: (raw.prepare("SELECT org FROM engagement WHERE id=?").get(eid) as any).org as string };
}
/** the console's invitation of a Host or Co-host: the Organizer's key plus a fresh step-up proof for "role-add" */
const invite = async (key: string, eid: string, role: "host" | "cohost", email: string) =>
  call("POST", "/api/console/role", { op: "invite", eid, role, email }, { "x-organizer": key, "x-console-step": await assertion("stepup", { eid, sa: "role-add" }) });
const count = (sql: string, ...v: unknown[]) => Number((raw.prepare(sql).get(...(v as any[])) as any).c);

// The console's own hashes of packages/bridge/src at commit 6a8fb89ca8e7c6a20fd3da179ad2d56730299ae9 (sha256 of the text with Unix line ends, as tools/vendor-bridge.mjs makes them).
const CONSOLE_COMMIT = "6a8fb89ca8e7c6a20fd3da179ad2d56730299ae9";
const CONSOLE_HASHES: Record<string, string> = {
  "assertion.ts": "324b2ea362bb5d3e22177343b27c4d2cdc20751fff4470b4923fe5d7b613430c",
  "bridge.ts": "80e7b2bc36edd4ee7b76270fee2d17d6fc642f49a0ca75f2823a81b881060b36",
  "d1.ts": "e3da85a6a478cecfab79793ef46161866b4412b61c3ae2b159bd0363abe09238",
  "email.ts": "6c4b7b719b9dfbfcc30857a36dc33f409ba2cd302faeca4179cd9a1b7eb87898",
  "schema.ts": "4dc6a6b499fe8b74d858c4de443e143946df926409275025aa76ea5b61446978",
};
const BRIDGE_DIR = join(import.meta.dir, "../src/console-bridge");
const hashOf = (f: string) => createHash("sha256").update(readFileSync(join(BRIDGE_DIR, f), "utf8").replace(/\r\n/g, "\n")).digest("hex");

describe("the vendored bridge is the console's build 3, byte for byte (no edit in this game)", () => {
  test(`every file under apps/edge/src/console-bridge has the console's hash at ${CONSOLE_COMMIT.slice(0, 7)}, and the manifest says the same`, () => {
    const files = readdirSync(BRIDGE_DIR).filter((f) => f !== "MANIFEST.json").sort();
    expect(files).toEqual(Object.keys(CONSOLE_HASHES).sort());
    for (const f of files) expect([f, hashOf(f)]).toEqual([f, CONSOLE_HASHES[f]!]);
    const manifest = JSON.parse(readFileSync(join(BRIDGE_DIR, "MANIFEST.json"), "utf8"));
    expect(manifest.files).toEqual(CONSOLE_HASHES);
  });
  test("it is build 3 with the D-23 allowances and eraseRoles", () => {
    expect(BRIDGE_SCHEMA_NUMBER).toBe(3);
    expect({ ...INVITE_LIMITS }).toEqual({ activePerRole: 5, perGame: 20, perOrganizerDay: 30, perRecipientDay: 3 });
    expect(typeof eraseRoles).toBe("function");
  });
});

describe("sendRoleInvite and rule 8(e): it may throw only when no mail left", () => {
  test("the game's function sends nothing and never throws, even when every outbound call would fail", async () => {
    (globalThis as any).fetch = async (u: any) => { outbound.push(String(u)); throw new Error("network down"); };
    const ad = consoleAdapter(T);
    await expect(ad.sendRoleInvite(env, { to: GUEST, eid: "W32-1", role: "host", gameName: "Year-end draw" })).resolves.toBeUndefined();
    await expect(ad.sendRoleInvite(env, { to: GUEST, eid: "W32-1", role: "cohost", gameName: "Year-end draw" })).resolves.toBeUndefined();
    expect(outbound).toEqual([]);
  });
  test("through the bridge an invitation is recorded and counted, and no mail leaves (as it is today: roles through the console are not wired here)", async () => {
    const w = await world("W32-1");
    const r = await invite(w.key, "W32-1", "host", GUEST);
    expect(r.status).toBe(200); expect(typeof r.j.roleId).toBe("string");
    expect(count("SELECT COUNT(*) c FROM game_role WHERE eid='W32-1' AND state='invited'")).toBe(1);
    expect(count("SELECT n c FROM console_invite_count WHERE k='g/W32-1'")).toBe(1);
    expect(outbound).toEqual([]);
    expect((await consoleAdapter(T).capabilities(env)).features.roles).toBe(false);
  });
});

describe("eraseRoles runs in the game's own erase step (erasePersonal)", () => {
  test("the game's invitation rows, the keys made for them, its unopened hand-off links and its invitation counter go; another game's rows stay", async () => {
    const w = await world("W32-1");
    expect((await call("POST", "/api/z", { id: "W32-2", startRound: roundAt(T) + 1200, callSeconds: 12, cap: 100, whoCanJoin: "list", verify: "id", idKind: "emp" }, { "x-organizer": w.key })).status).toBe(200);
    const a = await invite(w.key, "W32-1", "host", GUEST); expect(a.status).toBe(200);
    const b = await invite(w.key, "W32-2", "cohost", GUEST); expect(b.status).toBe(200);
    // a key the bridge would make when the invitation is accepted (createdBy "r:<role>"), and an unopened hand-off link of the game
    raw.prepare("INSERT INTO organizer_key(hash,org,kind,revoked,created_ms,expires_ms,is_test,label,eid,created_by) VALUES(?,?,'host',0,?,?,0,'console','W32-1',?)").run("h-w32-role-key", w.org, T, T + 3600_000, "r:" + a.j.roleId);
    raw.prepare("INSERT INTO console_handoff(token_hash,eid,kind,org,created_by,expires_ms) VALUES('t-w32',?,'host',?,?,?)").run("W32-1", w.org, "r:" + a.j.roleId, T + 60_000);
    expect(count("SELECT COUNT(*) c FROM game_role WHERE eid='W32-1'")).toBe(1);

    await erasePersonal(env, "W32-1", T + 3600_000, "organizer");

    expect(count("SELECT COUNT(*) c FROM game_role WHERE eid='W32-1'")).toBe(0);
    expect(count("SELECT COUNT(*) c FROM console_handoff WHERE eid='W32-1'")).toBe(0);
    expect(count("SELECT COUNT(*) c FROM console_invite_count WHERE k='g/W32-1'")).toBe(0);
    expect(count("SELECT revoked c FROM organizer_key WHERE hash='h-w32-role-key'")).toBe(1);
    expect(count("SELECT COUNT(*) c FROM game_role WHERE eid='W32-2'")).toBe(1);
    expect(count("SELECT COUNT(*) c FROM console_invite_count WHERE k='g/W32-2'")).toBe(1);
  });
  test("a game with no invitations is erased as before (the bridge tables are made when missing)", async () => {
    await world("W32-3");
    await erasePersonal(env, "W32-3", T + 3600_000, "organizer");
    expect(count("SELECT COUNT(*) c FROM game_role")).toBe(0);
    expect(count("SELECT COUNT(*) c FROM life WHERE eid='W32-3' AND purged_ms IS NOT NULL")).toBe(0); // the game is not over, so the automatic deletion still runs for later registrations
  });
});

describe("the D-23 pay gate: the console pay routes answer only when PAY_VIA_CONSOLE is exactly \"1\"", () => {
  test("payFlag is \"1\" only for exactly \"1\"; unset, empty, \"0\" and typing slips are \"0\"", () => {
    const ad = consoleAdapter(T);
    const flag = (v: unknown) => ad.payFlag!({ ...env, PAY_VIA_CONSOLE: v });
    expect([flag("1"), flag(undefined), flag(null), flag("0"), flag(""), flag("true"), flag("1 "), flag(" 1"), flag("yes"), flag(1)]).toEqual(["1", "0", "0", "0", "0", "0", "0", "0", "0", "0"]);
    expect("PAY_VIA_CONSOLE" in env).toBe(false);
    expect(ad.payFlag!(env)).toBe("0");
  });
  test("switched on, payable answers; switched off, both routes give the ordinary 404 and the game stays unpaid", async () => {
    await world("W32-4");
    const on = await call("POST", "/api/console/payable", { eid: "W32-4", assertion: await assertion("payable", { eid: "W32-4" }) }, {}, { PAY_VIA_CONSOLE: "1" });
    expect([on.status, on.j.owner, on.j.item, on.j.paid]).toEqual([200, true, "100", false]);
    const values: (string | undefined)[] = [undefined, "0", "", "true"];
    for (const [i, v] of values.entries()) {
      const p = await call("POST", "/api/console/payable", { eid: "W32-4", assertion: await assertion("payable", { eid: "W32-4" }) }, {}, { PAY_VIA_CONSOLE: v });
      const q = await call("POST", "/api/console/paid", { eid: "W32-4", item: "100", orderRef: "ord-w32-" + i, assertion: await assertion("paid", { eid: "W32-4" }) }, {}, { PAY_VIA_CONSOLE: v });
      expect([v, p.status, p.j.error, q.status, q.j.error]).toEqual([v, 404, "not_found", 404, "not_found"]);
    }
    expect(count("SELECT pack c FROM engagement WHERE id='W32-4'")).toBe(0);
  });
});

describe("audit M1 of PR 38: a failing eraseRoles never stops the participants' delete, and it is retried", () => {
  const H = 3600_000;
  /** one participant row (no real name or number: only what the delete must remove) */
  const addParticipant = (eid: string) => raw.prepare("INSERT INTO participant(eid,pid,phone_hash,name,joined_ms) VALUES(?,?,?,?,?)").run(eid, "p-" + eid, "test-hash-" + eid, "Test Person", T);
  const mark = (eid: string) => count("SELECT COUNT(*) c FROM kv WHERE k=?", ROLE_ERASE_MARK + eid);
  const roles = (eid: string) => count("SELECT COUNT(*) c FROM game_role WHERE eid=?", eid);
  const people = (eid: string) => count("SELECT COUNT(*) c FROM participant WHERE eid=?", eid);

  test("eraseRoles throwing: the participants are deleted, the game is marked done, the retry mark is set; the next tick retries and clears it", async () => {
    const w = await world("W32-5");
    expect((await invite(w.key, "W32-5", "host", GUEST)).status).toBe(200);
    addParticipant("W32-5");
    bridgeFault = true;
    await erasePersonal(env, "W32-5", T + H, "auto");
    expect(people("W32-5")).toBe(0);
    expect(count("SELECT COUNT(*) c FROM life WHERE eid='W32-5' AND purged_ms IS NOT NULL")).toBe(1);
    expect(mark("W32-5")).toBe(1);
    expect(roles("W32-5")).toBe(1);
    await lifecycleTick(env, T + 2 * H);
    expect([roles("W32-5"), mark("W32-5")]).toEqual([1, 1]);
    bridgeFault = false;
    await lifecycleTick(env, T + 3 * H);
    expect([roles("W32-5"), mark("W32-5")]).toEqual([0, 0]);
  });

  test("a bridge table missing after this connection already made it: the participants are deleted, and the retry makes the table again and finishes", async () => {
    const w = await world("W32-6");
    expect((await invite(w.key, "W32-6", "cohost", GUEST)).status).toBe(200);
    addParticipant("W32-6");
    raw.run("DROP TABLE console_invite_count");
    await erasePersonal(env, "W32-6", T + H, "auto");
    expect(people("W32-6")).toBe(0);
    expect(mark("W32-6")).toBe(1);
    expect(await roleErasePass(env, T + 2 * H)).toBe(1);
    expect([roles("W32-6"), mark("W32-6")]).toEqual([0, 0]);
    expect(count("SELECT COUNT(*) c FROM sqlite_master WHERE type='table' AND name='console_invite_count'")).toBe(1);
  });

  test("the Organizer's own erase answers 200 when only the role erase fails, and the participants are deleted", async () => {
    const w = await world("W32-7");
    expect((await invite(w.key, "W32-7", "host", GUEST)).status).toBe(200);
    addParticipant("W32-7");
    bridgeFault = true;
    const r = await call("POST", "/api/z/W32-7/erase", {}, { "x-organizer": w.key });
    expect(r.status).toBe(200); expect(r.j.ok).toBe(true);
    expect(people("W32-7")).toBe(0);
    expect(mark("W32-7")).toBe(1);
    bridgeFault = false;
    await roleErasePass(env, T + H);
    expect([roles("W32-7"), mark("W32-7")]).toEqual([0, 0]);
  });

  test("the 365-day step (eraseEverything) runs the role erase too, and a failure there is retried after the game row is gone", async () => {
    const w = await world("W32-8");
    expect((await invite(w.key, "W32-8", "host", GUEST)).status).toBe(200);
    bridgeFault = true;
    await eraseEverything(env, "W32-8", T + H);
    expect(count("SELECT COUNT(*) c FROM engagement WHERE id='W32-8'")).toBe(0);
    expect(mark("W32-8")).toBe(1);
    bridgeFault = false;
    await roleErasePass(env, T + 2 * H);
    expect([roles("W32-8"), mark("W32-8")]).toEqual([0, 0]);
    const w2 = await world("W32-9");
    expect((await invite(w2.key, "W32-9", "host", GUEST)).status).toBe(200);
    await eraseEverything(env, "W32-9", T + H);
    expect([roles("W32-9"), mark("W32-9")]).toEqual([0, 0]);
  });

  test("invitations of a game whose participants' data was deleted earlier (before 1.7.4) are swept; an invitation made after an early delete stays", async () => {
    const w = await world("W32-10");
    expect((await invite(w.key, "W32-10", "host", GUEST)).status).toBe(200);
    raw.prepare("INSERT INTO life(eid,end_ms,end_src,purged_ms) VALUES('W32-10',?,'organizer',?)").run(T, T + 1000);
    expect((await call("POST", "/api/z", { id: "W32-11", startRound: roundAt(T) + 1200, callSeconds: 12, cap: 100, whoCanJoin: "list", verify: "id", idKind: "emp" }, { "x-organizer": w.key })).status).toBe(200);
    raw.prepare("INSERT INTO life(eid,end_ms,end_src,purged_ms) VALUES('W32-11',?,'organizer',?)").run(T, T - 1000);
    expect((await invite(w.key, "W32-11", "cohost", GUEST)).status).toBe(200);
    expect(await roleErasePass(env, T + H)).toBe(1);
    expect([roles("W32-10"), roles("W32-11")]).toEqual([0, 1]);
  });
});
