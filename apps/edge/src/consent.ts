// The agreement proof for each point (sign-in K2, publish K1, a list of people K6, pay K3, join K4, co-host role K5, data request K9). No tick boxes (owner rule of 1 Nov 2026,
// D-24 answer A of 23 Dec 2026): going ahead (signing in, publishing, paying, joining) is the agreement, and the page shows ONE line below the button,
// NOTICE_TEXT ("By continuing, you agree to ..."), with three links. Nothing on the page is ticked and no button waits for a box.
//   - the request carries   consent: { v: "<consent wording version>", boxes: [...] }; the page fills `boxes` itself with every point the notice covers (consent.js)
//   - without an accepted version and the points the answer is HTTP 400 { error: "Please refresh this page.", code: "consent-required", kind, version }, so a script cannot skip the record
//   - every agreement is one row in consent_log: who (an opaque id), which point, which game or payment, the consent wording version, the points, the sha256 of the line shown
//     on the screen (NOTICE_TEXT, the same line for every point) and the time. No IP address, no browser details and no phone number are ever stored here.
//   - the point texts in consent-text.json (K1 to K9) are recorded by their version but not shown on the screen (owner answer A, 23 Dec 2026: they stay as they are for now).
//   - the rows of a participant (K4) are auto-deleted with the game's other participant data (lifecycle.ts erasePersonal); an organizer's rows are kept as the record of what they agreed to.
import TEXT from "./consent-text.json";
import { NOTICE_TEXT } from "../../../vendor/game-core/packages/wording/src/consent";
import type { D1 } from "./worker";

export type ConsentKind = "K1" | "K2" | "K3" | "K4" | "K5" | "K6" | "K9";
/** 1.6.5: the consent wording version (consent-text.json "version"), bumped when a consent line changes (K3, 6 Dec 2026), so every stored consent record names the exact wording shown. The Terms document keeps its own TERMS_VERSION (brand.ts). */
export const CONSENT_VERSION: string = (TEXT as { version: string }).version;
export const CONSENT_TEXT = TEXT as Record<string, any>;
/** 1.6.5 fix round 3 (audit A3): the versions the server accepts. A browser still holding the 1.6.4 consent.js sends 2026-11-01; it is accepted, and the record
 *  keeps exactly the version the browser sent, so nobody is ever stopped by a version mismatch and a stored record never claims wording that was not shown.
 *  A role or point accepted under either version (K5 co-host role included) is not asked again because of this change. */
export const ACCEPTED_CONSENT_VERSIONS: readonly string[] = ["2026-11-01", "2026-12-06", CONSENT_VERSION];
export const acceptedVersion = (v: unknown): string | null => (typeof v === "string" && ACCEPTED_CONSENT_VERSIONS.includes(v) ? v : null);
/** the gentle line when the agreement did not arrive (owner rule: no checkbox or accept wording anywhere) */
export const CONSENT_REFRESH = "Please refresh this page.";

/** The box ids of a point in order, e.g. K1 -> ["A", "B"]. */
export const boxesOf = (kind: ConsentKind): string[] => Object.keys(CONSENT_TEXT[kind] ?? {});
/** The exact wording of a point's boxes, in order. */
export const wordingOf = (kind: ConsentKind): string[] => boxesOf(kind).map((id) => CONSENT_TEXT[kind][id] as string);

export const CONSENT_SCHEMA: string[] = [
  `CREATE TABLE IF NOT EXISTS consent_log (id TEXT PRIMARY KEY, subject TEXT NOT NULL, kind TEXT NOT NULL, ref TEXT, version TEXT NOT NULL, boxes TEXT NOT NULL, text_hash TEXT NOT NULL, at_ms INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS consent_log_ref ON consent_log (kind, ref)`,
  `CREATE INDEX IF NOT EXISTS consent_log_subject ON consent_log (subject, kind, version)`,
];

const encoder = new TextEncoder();
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
/** The proof of what was shown: sha256 of the one notice line on the screen (NOTICE_TEXT; no tick boxes since 1 Nov 2026: going ahead is the agreement). Same line for every point, so the kind does not change the hash. */
export const wordingHash = async (_kind: ConsentKind): Promise<string> => hex(await crypto.subtle.digest("SHA-256", encoder.encode(NOTICE_TEXT)));

const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

/** null when the request carries the current Terms version and every box of this point; otherwise the answer to send (HTTP 400, code consent-required). */
export function consentMissing(b: any, kind: ConsentKind): Response | null {
  const c = b?.consent, need = boxesOf(kind);
  const given: unknown[] = Array.isArray(c?.boxes) ? c.boxes : [];
  if (c && typeof c === "object" && acceptedVersion(c.v) !== null && need.length > 0 && need.every((id) => given.includes(id))) return null;
  return json({ error: CONSENT_REFRESH, code: "consent-required", kind, version: CONSENT_VERSION }, 400);
}

const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => x.toString(16).padStart(2, "0")).join("");
/** Stores one acceptance. `subject` is an opaque id (the organizer, or the participant's seat), `ref` the game or payment it is about. */
export async function recordConsent(db: D1, o: { subject: string; kind: ConsentKind; ref: string | null; now: number; version?: unknown }): Promise<void> {
  await db.prepare("INSERT INTO consent_log(id,subject,kind,ref,version,boxes,text_hash,at_ms) VALUES(?,?,?,?,?,?,?,?)")
    .bind(newId(), o.subject, o.kind, o.ref, acceptedVersion(o.version) ?? CONSENT_VERSION, boxesOf(o.kind).join(","), await wordingHash(o.kind), o.now).run();
}

/** Has this subject ticked this point under the CURRENT Terms version? (Pass `anyVersion` to ask only whether they ever did.) */
export async function hasConsent(db: D1, subject: string, kind: ConsentKind, anyVersion = false): Promise<boolean> {
  const r = anyVersion
    ? await db.prepare("SELECT 1 AS x FROM consent_log WHERE subject=? AND kind=? LIMIT 1").bind(subject, kind).first()
    : await db.prepare(`SELECT 1 AS x FROM consent_log WHERE subject=? AND kind=? AND version IN (${ACCEPTED_CONSENT_VERSIONS.map(() => "?").join(",")}) LIMIT 1`).bind(subject, kind, ...ACCEPTED_CONSENT_VERSIONS).first();
  return !!r;
}
