// WO-17 (Lucky Draw 1.7.3, 24 Dec 2026): owner answers A on D-02, D-15 and D-24 of the 23 Dec 2026 decision pack.
// AUD-LKD-02: every daily counter that holds a hash of a visitor's network address is auto-deleted after 2 days, and docs/RETENTION.md says so.
//   Before 1.7.3 the write-limit counters (wlim/), the test sign-in counters (tlg/) and the demo-game counters (demo/) were never deleted.
// REG-S0466: the timers are the D-15 table (participants within 24 hours of the game, winners and the who-played record 365 days, billing kept),
//   and docs/RETENTION.md names the same hours as the code (it said 23 hours; the code deletes at 20).
// AUD-LKD-05 (D-24 A, no tick box): each consent row stores the version, the points, the time and the sha256 of the ONE line the screen shows;
//   consent.ts and docs/KNOWLEDGE.md say exactly that (they spoke of ticking boxes, of "the exact wording hashed with every row" and of "erased").
// REG-S0442: no customer text of this game says erase, erased, erasing or erasure (a timer says "auto-deleted", a person's action "deleted").
// FALSIFIED BY: taking wlim/, tlg/ or demo/ out of retentionSweep, putting "23 hours" back in RETENTION.md, the old consent.ts header or the old
//   KNOWLEDGE line back, hashing anything but NOTICE_TEXT, or any customer sentence with an erase word (each makes a test below fail).
import { beforeEach, describe, expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import * as ts from "typescript";
import { retentionSweep, writeCharge, WRITE_PER_IP_DAY, RETENTION_DAYS, type Env } from "../src/worker";
import { PURGE_AFTER_MS, REPORT_LINK_MS, fullDeleteAt, personalDeleteAt } from "../src/lifecycle";
import { CONSENT_TEXT, CONSENT_VERSION, consentMissing, recordConsent, wordingHash, type ConsentKind } from "../src/consent";
import { NOTICE_TEXT } from "../../../vendor/game-core/packages/wording/src/consent";
import { makeD1 } from "./d1-sqlite";

const read = (p: string) => readFileSync(new URL("../../../" + p, import.meta.url), "utf8");
const DAY = 86_400_000, HOUR = 3_600_000;
const T = Date.UTC(2026, 11, 24, 10, 0, 0);
const day = (n: number) => new Date(T - n * DAY).toISOString().slice(0, 10);
let env: Env; let raw: ReturnType<typeof makeD1>["raw"];
beforeEach(() => { const d = makeD1(); raw = d.raw; env = { DB: d.db, ORGANIZER_SECRET: "plat" } as unknown as Env; });
const kv = (k: string) => raw.prepare("INSERT OR REPLACE INTO kv(k,v) VALUES(?,?)").run(k, "1");
const has = (k: string) => !!raw.prepare("SELECT 1 FROM kv WHERE k=?").get(k);
const keysLike = (p: string) => (raw.prepare("SELECT k FROM kv WHERE k LIKE ?").all(p) as { k: string }[]).map((r) => r.k);

describe("AUD-LKD-02: network-address counters are auto-deleted after 2 days", () => {
  test("write-limit, test sign-in and demo-game counters older than 2 days go; the last 2 days stay", async () => {
    const old = [...Object.keys(WRITE_PER_IP_DAY).map((r, i) => `wlim/${r}/${day(3 + i)}/aaaa`), `tlg/${day(3)}/bbbb`, `demo/${day(4)}/ip/cccc`, `demo/${day(5)}/org/o1`];
    const fresh = [...Object.keys(WRITE_PER_IP_DAY).map((r) => `wlim/${r}/${day(0)}/dddd`), `wlim/claims/${day(2)}/eeee`, `tlg/${day(1)}/ffff`, `demo/${day(2)}/ip/gggg`, `demo/${day(0)}/org/o2`];
    for (const k of [...old, ...fresh]) kv(k);
    await retentionSweep(env, T);
    for (const k of old) expect([k, has(k)]).toEqual([k, false]);
    for (const k of fresh) expect([k, has(k)]).toEqual([k, true]);
  });
  test("a counter written by the real write limit (writeCharge) is gone 3 days later", async () => {
    const req = new Request("https://luckydraw.example/api/z/X/claims", { headers: { "cf-connecting-ip": "203.0.113.7" } });
    await writeCharge(env, req, T - 3 * DAY, "claims");
    expect(keysLike("wlim/%").length).toBe(1);
    await retentionSweep(env, T);
    expect(keysLike("wlim/%")).toEqual([]);
  });
  test("more than 2000 fresh counters do not keep an old one alive (one range delete per prefix, no row cap)", async () => {
    for (let i = 0; i < 2100; i++) kv(`wlim/stats/${day(0)}/${String(i).padStart(6, "0")}`);
    kv(`wlim/stats/${day(5)}/old0`);
    await retentionSweep(env, T);
    expect(has(`wlim/stats/${day(5)}/old0`)).toBe(false);
    expect(keysLike("wlim/stats/%").length).toBe(2100);
  });
  test("docs/RETENTION.md lists the three counters in the 2-day row, with the word auto-deleted", () => {
    const row = read("docs/RETENTION.md").split("\n").find((l) => l.startsWith("| Network-address hashes")) ?? "";
    for (const p of ["start/", "linkfail/", "plim/", "jlim/", "jbm/", "wlim/", "tlg/", "demo/"]) expect([p, row.includes(p)]).toEqual([p, true]);
    expect(row).toMatch(/\| 2 days \| Auto-deleted by the sweep/);
    // the sweep's own note
    expect(read("apps/edge/src/worker.ts")).toMatch(/wlim\/, the test sign-in counters tlg\/ and the demo-game counters demo\/\): 2 days/);
  });
});

describe("REG-S0466: the timers are the D-15 table", () => {
  test("participants within 24 hours of the game; the engagement with its winners and who-played record at 365 days", () => {
    expect(PURGE_AFTER_MS).toBeLessThanOrEqual(24 * HOUR);
    expect(personalDeleteAt(T) - T).toBe(PURGE_AFTER_MS);
    expect(RETENTION_DAYS).toBe(365);
    expect(fullDeleteAt(T) - T).toBeGreaterThanOrEqual(365 * DAY);
    expect(fullDeleteAt(T) - T).toBeLessThan(366 * DAY);
  });
  test("docs/RETENTION.md names the hours the code uses, carries the owner's table and says auto-deleted for the timers", () => {
    const doc = read("docs/RETENTION.md");
    const rows = doc.split("\n").filter((l) => l.startsWith("| Participant name") || l.startsWith("| A player's request"));
    expect(rows.length).toBe(2);
    for (const r of rows) { expect(r).toContain(`| ${PURGE_AFTER_MS / HOUR} hours after the game ends`); expect(r).toMatch(/\| Auto-deleted \(`erasePersonal`\)/); }
    expect(doc).not.toMatch(/23 hours after the game ends/);
    expect(doc).toContain("participants 24 hours after the game; winners and the who-played record 365 days; payer and invoices as the law requires");
    for (const l of doc.split("\n").filter((x) => x.startsWith("| Winner"))) expect(l).toMatch(/365 days.*\| Auto-deleted with the engagement \|/);
  });
});

// Audit of PR 37 (M1, M2): the retention table must stay ONE Markdown table, and the other privacy docs must say the same hours and the same consent record.
describe("the privacy docs agree with the code (audit M1, M2 of PR 37)", () => {
  test("docs/RETENTION.md: the header, the separator and all 22 data rows are one table (no blank line inside it)", () => {
    const lines = read("docs/RETENTION.md").replace(/\r/g, "").split("\n");
    const first = lines.findIndex((l) => l.startsWith("| Data | Where | Kept | Then |"));
    expect(first).toBeGreaterThanOrEqual(0);
    // the table ends at the first line that is not a row
    let end = first; while (end < lines.length && lines[end]!.startsWith("|")) end++;
    // header + separator + 22 rows, all touching
    expect(end - first).toBe(24);
    // no row left behind after a blank line
    expect(lines.slice(end).some((l) => l.startsWith("| "))).toBe(false);
  });
  test("docs/PRIVACY_AND_LIFECYCLE.md: no tick box, the one shown line is hashed, and the code's hours", () => {
    const doc = read("docs/PRIVACY_AND_LIFECYCLE.md");
    expect(doc).not.toMatch(/two boxes|both are ticked|stays disabled until|hash of the (exact )?wording|To show the boxes/);
    expect(doc).toContain("the sha256 of the one line shown on the screen (`NOTICE_TEXT`");
    expect(doc).not.toMatch(/\b23 h\b|\b23 hours\b|\+ 23 h/);
    expect(doc).toContain(`**Deletion:** ${PURGE_AFTER_MS / HOUR} hours after the end (\`PURGE_AFTER_MS\`)`);
    expect(doc).toContain(`**Report link closes:** ${REPORT_LINK_MS / HOUR} hours after the end (\`REPORT_LINK_MS\`)`);
  });
  test("the other docs that state the deletion hour use the code's value", () => {
    for (const f of ["docs/BREACH_RUNBOOK.md", "docs/GATES.md", "docs/OWNER_DESK.md"]) {
      const t = read(f);
      expect([f, /\b23 h\b|\b23 hours\b|23-hour/.test(t)]).toEqual([f, false]);
      expect([f, t.includes(`${PURGE_AFTER_MS / HOUR}`)]).toEqual([f, true]);
    }
  });
});

describe("AUD-LKD-05: consent without a tick box, and the record matches what is written about it", () => {
  const hex = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))), (x) => x.toString(16).padStart(2, "0")).join("");
  test("the hash stored for every point is the sha256 of the one line the screen shows, and consent.js shows that very line", async () => {
    const want = await hex(NOTICE_TEXT);
    for (const k of ["K1", "K2", "K3", "K4", "K5", "K6", "K9"] as ConsentKind[]) expect([k, await wordingHash(k)]).toEqual([k, want]);
    const page = read("apps/web/public/consent.js");
    expect(page).toContain(`C.notice = ${JSON.stringify(NOTICE_TEXT)};`);
    expect(page).not.toMatch(/type=["']?checkbox/i);
  });
  test("the payload the page sends (version and every point, no box) is accepted, and the row keeps version, points, hash and time only", async () => {
    const boxes = Object.keys(CONSENT_TEXT.K4);
    expect(consentMissing({ consent: { v: CONSENT_VERSION, boxes, notice: true } }, "K4")).toBeNull();
    // without the record the server refuses, so a script cannot skip it
    expect(consentMissing({}, "K4")?.status).toBe(400);
    await recordConsent(env.DB, { subject: "seat-1", kind: "K4", ref: "LD-1", now: T, version: CONSENT_VERSION });
    const row = raw.prepare("SELECT * FROM consent_log").get() as Record<string, unknown>;
    expect(Object.keys(row).sort()).toEqual(["at_ms", "boxes", "id", "kind", "ref", "subject", "text_hash", "version"]);
    expect([row.version, row.boxes, row.text_hash, row.at_ms]).toEqual([CONSENT_VERSION, boxes.join(","), await hex(NOTICE_TEXT), T]);
  });
  test("consent.ts says no tick box and auto-deleted; docs/KNOWLEDGE.md says the shown line is hashed, not the K texts", () => {
    const src = read("apps/edge/src/consent.ts");
    expect(src).not.toMatch(/ticks a box|every box of that point is ticked|keeps its button disabled/);
    expect(src).not.toMatch(/\berased\b/);
    expect(src).toMatch(/No tick boxes \(owner rule of 1 Nov 2026,\n\/\/ D-24 answer A/);
    const k = read("docs/KNOWLEDGE.md");
    expect(k).not.toContain("the exact wording is hashed with every row");
    expect(k).toContain("the sha256 of the one line shown on the screen below the button, `NOTICE_TEXT`");
  });
});

describe("REG-S0442: no erase words in customer text", () => {
  const ERASE = /\beras(e|ed|es|ing|ure)\b/i;
  /** the readable text of the string literals of a script: plain strings and template parts, with HTML tags taken out; a bare key such as "erase" (no space) is code, not a sentence */
  const sentences = (code: string, name: string): string[] => {
    const out: string[] = [];
    const sf = ts.createSourceFile(name, code, ts.ScriptTarget.Latest, false, name.endsWith(".ts") ? ts.ScriptKind.TS : ts.ScriptKind.JS);
    const walk = (n: ts.Node) => {
      if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) out.push(n.text);
      else if (ts.isTemplateExpression(n)) out.push([n.head.text, ...n.templateSpans.map((s) => s.literal.text)].join(" "));
      ts.forEachChild(n, walk);
    };
    walk(sf);
    return out.map((s) => s.replace(/<[^>]*>/g, " ")).filter((s) => /\S\s+\S/.test(s));
  };
  /** what a visitor reads on an HTML page: the text outside tags, plus the sentences of its inline scripts */
  const pageText = (html: string): string[] => [
    html.replace(/<script\b[\s\S]*?<\/script>/gi, " ").replace(/<style\b[\s\S]*?<\/style>/gi, " ").replace(/<[^>]*>/g, " "),
    ...[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].filter((m) => !/application\/ld\+json/.test(m[0])).flatMap((m) => sentences(m[1]!, "inline.js")),
    ...[...html.matchAll(/<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]!),
  ];
  // the only literals allowed to carry the word: the AI manuals name the API action key `erase` ({action: erase}); an AI reads them, not a person
  const API_KEY = /\{action: [^}]*\berase\b/;
  test("pages, scripts and texts under apps/web/public", () => {
    const dir = "apps/web/public", hits: string[] = [];
    for (const f of readdirSync(new URL("../../../" + dir, import.meta.url))) {
      if (!/\.(html|js|txt|json|webmanifest)$/.test(f)) continue;
      const s = read(`${dir}/${f}`);
      const texts = f.endsWith(".html") ? pageText(s) : f.endsWith(".js") ? sentences(s, f) : [s];
      for (const t of texts) if (ERASE.test(t) && !API_KEY.test(t)) hits.push(`${f}: ${t.trim().slice(0, 120)}`);
    }
    expect(hits).toEqual([]);
  });
  test("mails, answers, reports and pages written by the server (apps/edge/src)", () => {
    const dir = "apps/edge/src", hits: string[] = [];
    for (const f of readdirSync(new URL("../../../" + dir, import.meta.url))) {
      if (f.endsWith(".json")) { if (ERASE.test(read(`${dir}/${f}`))) hits.push(f); continue; }
      if (!f.endsWith(".ts")) continue;
      for (const t of sentences(read(`${dir}/${f}`), f)) if (ERASE.test(t) && !API_KEY.test(t)) hits.push(`${f}: ${t.trim().slice(0, 120)}`);
    }
    expect(hits).toEqual([]);
  });
});
