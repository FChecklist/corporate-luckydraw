// The thin file that connects this game to the master console (bridge contract v1, docs/CONTRACT_V1.md; the spec of the paid notice is docs/PAY_STEP.md).
// The bridge itself (console-bridge/, copied byte for byte from the console repo) never reads this game's tables: everything game-specific is answered here.
// DARK BY DEFAULT: with no CONSOLE_PUBKEYS setting every /api/console/* route answers the game's normal 404 (the bridge hands the request back).
// What the console may ask this game to do is only what the owner rules allow: the SIGNED "paid" notice (one use of the assertion, and one use of the order id) and the read-only lists.
// 1.7.4 (WO-32, 24 Dec 2026, CORP_TAMBOLA / Lucky Draw): the bridge is build 3 from console commit 6a8fb89 (console 0.5.6); this file adds payFlag (the D-23 pay gate, exactly "1" only) and the sendRoleInvite rule note.
// GAPS (listed in docs/STATE.md): Host and Co-host keys through the console are not wired yet (mintKey refuses them, features.roles is false); upgrade, game log and the participant's screen view are not offered.
import { consolePayOff, isOne } from "./pay-flag";
import { PACKS, price } from "../../../packages/shared/src/pricing";
import { DEMO_CAP, GRACE_ROUNDS } from "../../../packages/beacon/src/config";
import { LATE_PAY_LEAD_ROUNDS } from "./pay";
import type { Adapter, KeyAuth, KeyKind } from "./console-bridge/bridge";
import { normEmail } from "./console-bridge/email";
import { drawRow } from "./draw";
import { sealText, openText } from "./pii";
import releases from "./releases.json";
import { BRAND } from "./brand";
import { roundMs } from "./lifecycle";
import type { Env } from "./worker";

const GEN = 1692803367; // the same late-payment rule as pay.ts: the draw comes 2 minutes after a late payment is confirmed
const enc = new TextEncoder();
const sha = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s))), (b) => b.toString(16).padStart(2, "0")).join("");
const hex = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, "0")).join("");
const refuse = (m: string) => Object.assign(new Error(m), { definite: true as const });

/** The size (pack) a game is paid for: the smallest listed pack that holds its people limit. A game for up to DEMO_CAP people is free and never needs a payment. */
export const sizeOf = (cap: number): number | null => (cap <= DEMO_CAP ? null : PACKS.find((p) => p[0] >= cap)?.[0] ?? null);

/** What a game's status is, in the contract's seven words. */
async function statusOf(env: Env, e: any, now: number): Promise<{ status: string; paid: boolean; published: boolean; drawn: boolean }> {
  const d = await drawRow(env.DB, e.id);
  const published = !!(await env.DB.prepare("SELECT 1 AS x FROM kv WHERE k=?").bind(`pub/${e.id}`).first()) || (e.pack ?? 0) > 0;
  const paid = (e.pack ?? 0) > 0, drawn = !!d?.drawn_ms;
  const status = e.cancelled_ms ? "cancelled" : e.unplayed_ms ? "not_started" : drawn ? "finished" : !published ? "draft" : !paid ? "waiting_payment" : roundMs(e.start_round) <= now ? "playing" : "ready";
  return { status, paid, published, drawn };
}
const nameOf = (e: any): string => { try { const j = e.config ? JSON.parse(e.config) : {}; return String(j.name || e.id).slice(0, 80); } catch { return String(e.id).slice(0, 80); } };


/** Payment through the console is switched off when PAY_VIA_CONSOLE is written and is not "1" (the free-only setting; `pages/wrangler.toml` has "1"): then nothing is payable and no paid notice is taken. */
const payOff = (env: Env): boolean => consolePayOff(env); // 1.6.5: the one shared reader (pay-flag.ts)

/** Who owns the game and what size it is, read only. `owner` is true only when the game exists and belongs to the account `sub` names; to anybody else the answer is the same as for a game that does not exist. */
export async function payInfo(env: Env, o: { eid: string; sub: string }): Promise<{ owner: boolean; item: string | null; paid: boolean }> {
  const e = await env.DB.prepare("SELECT id, org, cap, pack FROM engagement WHERE id=?").bind(o.eid).first<any>();
  const who = await env.DB.prepare("SELECT org FROM organizer_email WHERE email_hash=?").bind(o.sub).first<{ org: string }>();
  if (!e || !who || who.org !== e.org) return { owner: false, item: null, paid: false };
  const size = sizeOf(e.cap);
  return { owner: true, item: size === null || payOff(env) ? null : String(size), paid: (e.pack ?? 0) > 0 };
}

/** The paid notice (see the adapter). Exported so the tests can call it with a database that fails on purpose. */
export async function markPaid(env: Env, o: { eid: string; sub: string; item: string; orderRef: string; nowMs: number }): Promise<void> {
  if (payOff(env)) throw refuse("Payment through the console is not switched on. Nothing was changed.");
  const e = await env.DB.prepare("SELECT * FROM engagement WHERE id=?").bind(o.eid).first<any>();
  const who = await env.DB.prepare("SELECT org FROM organizer_email WHERE email_hash=?").bind(o.sub).first<{ org: string }>();
  if (!e || !who || who.org !== e.org) throw refuse("This game does not belong to the person who paid.");
  const size = sizeOf(e.cap);
  if (size === null) throw refuse("This game needs no payment.");
  if (String(size) !== o.item) throw refuse("The size paid for is not the size of this game.");
  // X-01 (21 Dec 2026): a game that is already paid answers to ONE order: the order it was paid for.
  // That order is kept in its own row (paidorder/<game>), written in the same batch as the size. A game paid before that row existed answers through its paid-by note.
  // A game with a pack and no record naming this order cannot be told apart from a second payment, so it is refused. A refusal writes nothing, so the credits go back.
  const already = async () => {
    const idRow = (await env.DB.prepare("SELECT v FROM kv WHERE k=?").bind(`paidorder/${e.id}`).first<{ v: string }>())?.v;
    const rec = (await env.DB.prepare("SELECT v FROM kv WHERE k=?").bind(`paidby/${e.id}`).first<{ v: string }>())?.v;
    let noteOrder: string | null = null; try { noteOrder = rec ? (JSON.parse(rec).order ?? null) : null; } catch { noteOrder = null; }
    const paidFor = idRow ?? noteOrder;
    if (paidFor !== o.orderRef) throw refuse("This game is already paid.");
    // the same order again (a repeat, or a call that stopped after the size was saved): finish what is missing; nothing else moves
    await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind(`pub/${e.id}`, String(o.nowMs)).run();
    await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind(`paidorder/${e.id}`, o.orderRef).run();
    await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind(`paidby/${e.id}`, JSON.stringify({ by: "organizer", ms: o.nowMs, via: "console", order: o.orderRef })).run();
  };
  if ((e.pack ?? 0) > 0) return already();
  if (e.cancelled_ms || e.unplayed_ms) throw refuse("This game was cancelled or did not start, so it cannot be paid.");
  if ((await drawRow(env.DB, e.id))?.drawn_ms) throw refuse("The draw is already done.");
  const late = roundMs(e.start_round) <= o.nowMs; // it was held because it was not paid at its start time: the draw now comes 2 minutes after the payment
  const restart = late ? Math.floor((o.nowMs / 1000 - GEN) / 3) + 2 + LATE_PAY_LEAD_ROUNDS - GRACE_ROUNDS : null;
  // The size and its order records go in ONE batch. D1 runs a batch as one transaction, so the size is never saved without them.
  // The records carry the same guard as the size (no pack yet, not cancelled, not started), so they are written only when the size is really set.
  // paidorder/<game> holds the order that paid (the record the refusal above reads); paidby/<game> holds the same order in the readable note.
  const guard = "id=? AND org=? AND pack=0 AND cancelled_ms IS NULL AND unplayed_ms IS NULL";
  const res = await env.DB.batch([
    env.DB.prepare(`INSERT OR IGNORE INTO kv(k,v) SELECT ?, ? FROM engagement WHERE ${guard}`).bind(`pub/${e.id}`, String(o.nowMs), e.id, e.org), // paying also publishes, as with every other way of paying
    env.DB.prepare(`INSERT OR REPLACE INTO kv(k,v) SELECT ?, ? FROM engagement WHERE ${guard}`).bind(`paidorder/${e.id}`, o.orderRef, e.id, e.org),
    env.DB.prepare(`INSERT OR REPLACE INTO kv(k,v) SELECT ?, ? FROM engagement WHERE ${guard}`).bind(`paidby/${e.id}`, JSON.stringify({ by: "organizer", ms: o.nowMs, via: "console", order: o.orderRef }), e.id, e.org),
    env.DB.prepare("UPDATE engagement SET pack=?, cap=MIN(cap, ?), start_round=COALESCE(?, start_round) WHERE id=? AND org=? AND pack=0 AND cancelled_ms IS NULL AND unplayed_ms IS NULL").bind(size, size, restart, e.id, e.org),
  ]);
  if ((res[3]?.meta?.changes ?? 0) < 1) { // somebody else (the same order, called twice at once) got there first: it is paid now, or it was cancelled meanwhile
    const now = await env.DB.prepare("SELECT pack FROM engagement WHERE id=?").bind(e.id).first<{ pack: number }>();
    if ((now?.pack ?? 0) > 0) return already();
    throw refuse("This game could not be marked paid. Nothing was changed.");
  }
}

/** The adapter for one request (`now` is the request's own clock, so tests can set the time). */
/** Audit M-A. The vendored bridge answers 409 `in_progress` for ever to a repeat of an order whose first try ended "unclear" (its row stays `marking`) and never calls markPaid again. markPaid is safe to repeat,
 *  so a `marking` row older than 60 seconds (more than the life of one notice, so no first try is still running) is dropped before the bridge looks at it and the repeat is done for real.
 *  A `paid` row is never touched. The signature, audience, act, life and one-time id are still checked by the bridge for every repeat. */
export const STALE_MARKING_MS = 60_000;
export async function sweepStaleMarking(db: { prepare: (q: string) => any }, now: number): Promise<void> {
  try { await db.prepare("DELETE FROM console_paid WHERE state='marking' AND at_ms<?").bind(now - STALE_MARKING_MS).run(); } catch { /* the table is made by the bridge on its first use */ }
}
export function consoleAdapter(now: number): Adapter<Env> & { payInfo: typeof payInfo } {
  const ad: Adapter<Env> = {
    game: "luckydraw", gameName: "Corporate Lucky Draw", gameVersion: String((releases as any[])[0]?.version ?? "1.0.0"),
    nowMs: () => now,
    origin: (env) => String((env as any).PUBLIC_ORIGIN ?? BRAND.defaultOrigin).replace(/\/$/, ""),
    pubkeys: (env) => (env as any).CONSOLE_PUBKEYS,
    db: (env) => env.DB as any,
    organizerOf: async (env, h) => { const r = await env.DB.prepare("SELECT org FROM organizer_email WHERE email_hash=?").bind(h).first<{ org: string }>(); return r ? { org: r.org } : null; },
    createOrganizer: async (env, email, h) => {
      const org = hex(8); await env.DB.prepare("INSERT OR IGNORE INTO organizer_email(email_hash,org) VALUES(?,?)").bind(h, org).run(); const r = await env.DB.prepare("SELECT org FROM organizer_email WHERE email_hash=?").bind(h).first<{ org: string }>();
      // 1.7.0 OD-6 (owner, 23 Dec 2026): the e-mail the console just proved is kept sealed as `kv consolemail/<org>`, ONLY so the organizer page can prefill
      // "Your e-mail" at Check and publish (GET /api/whoami gives it back to this organizer alone, and only when nothing else is known). It is NOT `orgmail/`:
      // no mail, reminder or pay link reads it, so the address typed at publish still decides where the result, credit and reminder mails go, exactly as before.
      // It is deleted by the console's purge (purgePerson below) and by closing the account. An address already kept is never replaced. The mobile stays typed.
      try { await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind(`consolemail/${r!.org}`, await sealText(env as any, normEmail(email))).run(); } catch { /* the field is then typed, as before */ }
      return { org: r!.org };
    },
    mintKey: async (env, k: { kind: KeyKind; org: string; eid: string | null; expiresMs: number; createdBy: string }) => {
      if (k.kind !== "master") throw new Error("Host and Co-host keys through the console are not wired in this game yet."); // gap, see docs/STATE.md
      const key = "cbk_" + hex(24);
      await env.DB.prepare("INSERT INTO organizer_key(hash,org,kind,revoked,created_ms,expires_ms,label,eid,created_by) VALUES(?,?,?,0,?,?,?,?,?)").bind(await sha("key|" + key), k.org, "master", now, k.expiresMs, "console", null, k.createdBy).run();
      return key;
    },
    revokeKeys: async (env, by) => { await env.DB.prepare("UPDATE organizer_key SET revoked=1 WHERE created_by=?").bind(by).run(); },
    authOfKey: async (env, key, nowMs): Promise<KeyAuth | null> => {
      if ((env as any).ORGANIZER_SECRET && key === (env as any).ORGANIZER_SECRET) return { org: null, kind: "platform", eid: null }; // the owner's platform key never opens a console route
      const r = await env.DB.prepare("SELECT org, kind, eid, created_by, label FROM organizer_key WHERE hash=? AND revoked=0 AND (expires_ms IS NULL OR expires_ms>?)").bind(await sha("key|" + key), nowMs).first<any>();
      // only a key the console itself made counts here: label "console" AND a creator of "c:<person>" or "r:<role>" (labels can be typed by people, so the label alone proves nothing; "c:<account>" is not a person)
      const by = String(r?.created_by ?? "");
      if (!r || r.label !== "console" || !/^[cr]:./.test(by) || by === "c:" + r.org) return null;
      return { org: r.org, kind: r.kind, eid: r.eid ?? null, createdBy: by };
    },
    engagement: async (env, eid) => {
      const e = await env.DB.prepare("SELECT id, org, config, cancelled_ms, unplayed_ms FROM engagement WHERE id=?").bind(eid).first<any>();
      if (!e) return null;
      const d = await drawRow(env.DB, eid);
      return { org: e.org, name: nameOf(e), ended: !!(e.cancelled_ms || e.unplayed_ms || d?.drawn_ms) };
    },
    listGames: async (env, a) => {
      const off = Number(a.cursor || 0) || 0, games: any[] = [];
      const rows: any[] = a.org ? ((await env.DB.prepare("SELECT * FROM engagement WHERE org=? AND rehearsal_of IS NULL ORDER BY created_ms DESC, id LIMIT ? OFFSET ?").bind(a.org, a.limit + 1, off).all<any>()).results ?? []) : [];
      for (const e of rows.slice(0, a.limit) as any[]) {
        const s = await statusOf(env, e, now), size = sizeOf(e.cap);
        const joined = (await env.DB.prepare("SELECT COUNT(*) AS c FROM participant WHERE eid=?").bind(e.id).first<{ c: number }>())?.c ?? 0;
        games.push({ game: "luckydraw", eid: e.id, role: "organizer", status: s.status, startMs: roundMs(e.start_round), cap: e.cap, pack: e.pack ?? 0, name: nameOf(e), payment: { state: size === null ? "free" : s.paid ? "paid" : s.published ? "waiting" : "none", ...(s.paid && size ? { amountMinor: Math.round(price(size, "INR").total * 100), currency: "INR" } : {}) }, invitedBy: null, liveNow: s.status === "playing", nextAction: s.status === "draft" ? "publish" : s.status === "waiting_payment" ? "pay" : s.status === "ready" ? "share" : s.status === "playing" ? "run" : "none", joined, createdMs: e.created_ms });
      }
      return { games, next: rows.length > a.limit ? String(off + a.limit) : null };
    },
    billing: async () => ({ rows: [], credit: null, next: null }), // billing lives in Moneypenny; this game keeps no wallet
    invitedCards: async () => [], // a Lucky Draw invites by ID: nobody has an e-mail address on a guest list, so there is no card to show
    /* The console erases this person (POST /api/console/purge-email, "Close my account" in the console). 1.7.0 (audit of PR 34, M1): the sealed addresses go too.
       - `consolemail/<org>` (the prefill copy kept since 1.7.0) is always deleted: it is only a convenience, so nothing needs it after an erase.
       - When the account itself is removed (no game left under it), its sealed mail address `orgmail/<org>` is deleted with it, so no address stays behind with
         nothing pointing at it. This also covers accounts made through the console before 1.7.0 that later signed in at the game (that sign-in writes orgmail).
       - An account that still has games keeps `orgmail/` and its e-mail hash, as before: its games' result and invoice mails still need an address.
       The count returned is unchanged (e-mail hash rows removed). */
    purgePerson: async (env, h) => {
      const acct = await env.DB.prepare("SELECT org FROM organizer_email WHERE email_hash=?").bind(h).first<{ org: string }>();
      const n = (await env.DB.prepare("DELETE FROM organizer_email WHERE email_hash=? AND NOT EXISTS (SELECT 1 FROM engagement WHERE org=organizer_email.org)").bind(h).run()).meta?.changes ?? 0;
      if (acct) {
        await env.DB.prepare("DELETE FROM kv WHERE k=?").bind(`consolemail/${acct.org}`).run();
        if (n > 0) await env.DB.prepare("DELETE FROM kv WHERE k=?").bind(`orgmail/${acct.org}`).run();
      }
      return n;
    },
    live: async (env) => {
      const rows = (await env.DB.prepare("SELECT e.id, e.start_round FROM draw d JOIN engagement e ON e.id=d.eid WHERE d.drawn_ms IS NULL AND e.cancelled_ms IS NULL AND e.unplayed_ms IS NULL AND e.pack>0").all<any>()).results ?? [];
      let playing = 0, soon = 0;
      for (const r of rows) { const ms = roundMs(r.start_round); if (ms <= now) playing++; else if (ms - now <= 3600_000) soon++; }
      return { playing, startingWithin60: soon };
    },
    capabilities: async () => ({
      sizes: [{ pack: DEMO_CAP, inrMinor: 0, usdMinor: 0, free: true }, ...PACKS.map((p) => ({ pack: p[0], inrMinor: Math.round(price(p[0], "INR").total * 100), usdMinor: Math.round(price(p[0], "USD").total * 100), free: false }))],
      freeDemoCap: DEMO_CAP, currencies: ["INR", "USD"], features: { roles: false, log: false, upgrade: false, preview: false, trail: false, invited: false }, limits: { drafts: 10 }, options: { startOptions: ["auto", "manual"], idInvite: true },
    }),
    // WO-32 (24 Dec 2026), the rule of bridge build 3 (console docs/CONTRACT_V1.md 8(e)): sendRoleInvite may throw ONLY when no mail left,
    // because after any throw the bridge gives every invitation allowance back. This game's function sends nothing and never throws,
    // so it can never let a mail out uncounted. Host and Co-host roles through the console are not wired in this game yet (features.roles is false,
    // mintKey refuses Host and Co-host keys). Pinned by apps/edge/test/wo32-bridge-revendor-1-7-4.test.ts.
    sendRoleInvite: async () => { /* roles through the console are not wired in this game yet */ },
    seal: async (env, text) => sealText(env as any, text),
    unseal: async (env, sealed) => (await openText(env as any, sealed)) ?? "",
    /** THE PAID NOTICE, safe to repeat. The bridge has already checked the signature, the audience, the purpose, the 60-second life and the one-time id.
     *  Here the game decides from its own tables, EVERY time it is called (a repeat too): the game exists, it belongs to the person who paid, the size paid is its own size.
     *  Wrong owner or wrong size is a `definite` refusal (nothing was changed), so the console can return the credits.
     *  The work is ONE batch (one transaction): the size, the people limit, the new time for a late payment, the order record and the paid-by note. A game with a pack whose record does not name this order is refused (X-01).
     *  The same order again finishes, and an already paid game is never touched again (its time is never moved on a repeat). */
    markPaid: async (env, o) => markPaid(env, o),
    // WO-32 (24 Dec 2026, D-23; owner answer on audit Med1 of PR 38): bridge build 3 opens /api/console/payable and /api/console/paid only when payFlag answers "1".
    // It answers "1" ONLY when PAY_VIA_CONSOLE is exactly "1" (isOne in pay-flag.ts), as docs/CONTRACT_V1.md 8(c) says: unset, empty, "0" and typing slips all keep
    // both routes closed with the ordinary 404. The live value is "1" (pages/wrangler.toml), so live behaviour does not change. No other reader and not the switch itself is changed.
    payFlag: (env) => (isOne((env as { PAY_VIA_CONSOLE?: unknown }).PAY_VIA_CONSOLE) ? "1" : "0"),
  };
  return Object.assign(ad, { payInfo }); // payInfo(env,{eid,sub}): read only, {owner,item,paid}
}
