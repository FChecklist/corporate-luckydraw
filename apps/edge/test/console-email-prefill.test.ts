// 1.7.0 OD-6 (owner, 23 Dec 2026, option A): the e-mail at "Check and publish" is prefilled from the console sign-in; the mobile number stays typed.
// What is stored: an account made through the console (POST /api/console/session, create: true) keeps the address the console proved, sealed, as
// `kv consolemail/<org>`. What reads it: only GET /api/whoami (for that organizer's own key), and only when no other address is known; the organizer
// page (zc.js formFromSum) fills the e-mail field with it. What does NOT read it: the result, credit and reminder mails and the pay link; they read
// `orgmail/` and the address typed at publish, exactly as before 1.7.0. Where it is deleted: the console's erase (purge-email), closing the account,
// and the test-data cleaner. Audit of PR 34 (M1, D1): the erase also removes `orgmail/` when the account itself is removed.
// FALSIFIED BY: console-adapter.ts before 1.7.0 (no address kept: whoami had none); the PR 34 head d5d3d04 (address kept as orgmail/, so mails and
// the pay link used it, and purge-email left it behind).
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { handle } from "./with-terms";
import { makeD1 } from "./d1-sqlite";
import { makeKeyPair, signAssertion, type Payload } from "../src/console-bridge/assertion";
import { teamEmails } from "../src/credit";
import { gameSummary } from "../src/paysummary";
import { sealText } from "../src/pii";
import { maskEmail } from "../src/hostsetup";

const T = Date.UTC(2026, 11, 23, 10, 0, 0), ORIGIN = "https://luckydraw.test", EMAIL = "od6@demo-test.invalid", TYPED = "typed-at-publish@demo-test.invalid";
const roundAt = (ms: number) => Math.floor((ms / 1000 - 1692803367) / 3) + 1;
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
const assertion = async (act: "session" | "purge", em: string) => {
  const iat = Math.floor(T / 1000);
  return signAssertion({ v: 1, kid: "k1", aud: ORIGIN, sub: await sha("email|" + em.toLowerCase()), act, jti: "od6-" + String(++jti).padStart(16, "0"), iat, exp: iat + 60, ...(act === "session" ? { em } : {}) } as Payload, kp.privateKey);
};
const session = async (em: string) => call("POST", "/api/console/session", { assertion: await assertion("session", em), create: true });
const purge = async (em: string) => call("POST", "/api/console/purge-email", { assertion: await assertion("purge", em) });
const kv = (like: string) => raw.prepare("SELECT k, v FROM kv WHERE k LIKE ?").all(like) as { k: string; v: string }[];
const orgOf = async (em: string) => (raw.prepare("SELECT org FROM organizer_email WHERE email_hash=?").get(await sha("email|" + em)) as any)?.org as string | undefined;
/** a draft made with the console key, then published with an address typed at publish */
async function publishedDraft(key: string, id: string, typed: string) {
  expect((await call("POST", "/api/z", { id, startRound: roundAt(T) + 1200, callSeconds: 12, cap: 10, whoCanJoin: "list", verify: "id", idKind: "emp" }, key)).status).toBe(200);
  expect((await call("POST", `/api/z/${id}/drawset`, { winners: 1, prizes: [], mode: "manual" }, key)).status).toBe(200);
  expect((await call("POST", `/api/z/${id}/publish`, { email: typed, phone: "98765 43210" }, key)).status).toBe(200);
}

describe("OD-6: the e-mail from the console sign-in (prefill only)", () => {
  test("an account made through the console gets its own e-mail back from whoami (what the organizer page prefills); it is kept sealed as consolemail/, not orgmail/", async () => {
    const s = await session(EMAIL);
    expect(s.status).toBe(200); expect(s.j.created).toBe(true);
    const who = await call("GET", "/api/whoami", undefined, s.j.organizer.key);
    expect(who.status).toBe(200);
    expect(who.j).toMatchObject({ kind: "master", email: EMAIL });
    const rows = kv("consolemail/%");
    expect(rows.length).toBe(1);
    expect(rows[0]!.v).not.toContain(EMAIL); expect(rows[0]!.v.startsWith("v1.")).toBe(true); // sealed, never plain text
    expect(kv("orgmail/%")).toEqual([]); // not the mail address: no mail reads it
  });

  test("a second console sign-in does not replace the kept address", async () => {
    await session(EMAIL); const v0 = kv("consolemail/%").map((r) => r.v);
    const s2 = await session(EMAIL);
    expect(s2.j.created).toBe(false);
    expect(kv("consolemail/%").map((r) => r.v)).toEqual(v0);
    expect((await call("GET", "/api/whoami", undefined, s2.j.organizer.key)).j.email).toBe(EMAIL);
  });

  test("mails and the pay link do not use it: before publish no address is known to them; after publish the address typed at publish wins", async () => {
    const s = await session(EMAIL), org = (await orgOf(EMAIL))!;
    expect(org).toBeTruthy();
    expect((await teamEmails(env, org, null)).organizer).toBeNull(); // credit and result mails: nothing before publish, as before 1.7.0 (so no reminder mail for an unpublished draft either)
    await publishedDraft(s.j.organizer.key, "OD6-MAIL", TYPED);
    expect((await teamEmails(env, org, "OD6-MAIL")).organizer).toBe(TYPED); // the result and credit mails go to the typed address
    expect((await gameSummary(env, "OD6-MAIL"))!.organizer.email).toBe(maskEmail(TYPED)); // the pay link shows the typed address (masked), not the console one
    expect(maskEmail(TYPED)).not.toBe(maskEmail(EMAIL));
  });
});

describe("audit M1: the console's erase removes the kept addresses", () => {
  test("an account made through the console in 1.7.0, with no game: purge-email leaves no consolemail/ and no orgmail/ row", async () => {
    await session(EMAIL);
    expect(kv("consolemail/%").length).toBe(1);
    const p = await purge(EMAIL);
    expect(p.status).toBe(200);
    expect(kv("consolemail/%")).toEqual([]); expect(kv("orgmail/%")).toEqual([]);
    expect(await orgOf(EMAIL)).toBeUndefined();
  });

  test("an account made through the console before 1.7.0 that later signed in at the game (orgmail/ kept): purge-email removes the address with the account", async () => {
    const h = await sha("email|" + EMAIL);
    raw.prepare("INSERT INTO organizer_email(email_hash,org) VALUES(?,?)").run(h, "old0000000000001"); // what the console adapter wrote before 1.7.0: the hash only
    expect((await session(EMAIL)).j.created).toBe(false); // the account exists: nothing new is kept for it
    expect(kv("consolemail/%")).toEqual([]);
    raw.prepare("INSERT INTO kv(k,v) VALUES(?,?)").run("orgmail/old0000000000001", await sealText(env, EMAIL)); // the game's own sign-in writes this
    const p = await purge(EMAIL);
    expect(p.status).toBe(200);
    expect(kv("orgmail/%")).toEqual([]); expect(kv("consolemail/%")).toEqual([]);
    expect(await orgOf(EMAIL)).toBeUndefined();
  });

  test("an account made through the console before 1.7.0 with nothing kept: purge-email still works and leaves nothing", async () => {
    raw.prepare("INSERT INTO organizer_email(email_hash,org) VALUES(?,?)").run(await sha("email|" + EMAIL), "old0000000000002");
    const p = await purge(EMAIL);
    expect(p.status).toBe(200); expect(p.j.removed).toBe(1);
    expect(kv("orgmail/%")).toEqual([]); expect(kv("consolemail/%")).toEqual([]);
  });

  test("closing the account (POST /api/org/close) deletes the prefill copy too", async () => {
    const s = await session(EMAIL);
    expect(kv("consolemail/%").length).toBe(1);
    const c = await call("POST", "/api/org/close", { confirm: true }, s.j.organizer.key);
    expect(c.status).toBe(200);
    expect(kv("consolemail/%")).toEqual([]); expect(kv("orgmail/%")).toEqual([]);
  });

  test("an account that still has a game: the prefill copy goes; the mail address and the account stay for that game's mails, as before", async () => {
    const s = await session(EMAIL), org = (await orgOf(EMAIL))!;
    await publishedDraft(s.j.organizer.key, "OD6-KEEP", TYPED);
    raw.prepare("INSERT INTO kv(k,v) VALUES(?,?)").run(`orgmail/${org}`, await sealText(env, EMAIL));
    const p = await purge(EMAIL);
    expect(p.status).toBe(200);
    expect(kv("consolemail/%")).toEqual([]);
    expect(kv("orgmail/%").length).toBe(1);
    expect(await orgOf(EMAIL)).toBe(org);
  });
});
