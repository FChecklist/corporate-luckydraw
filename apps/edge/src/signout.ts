// Project CORP_TAMBOLA (Lucky Draw) v1.7.11, 28 Dec 2026. Purpose: "Sign out" cancels that one sign-in on the server.
// A sign-in made by e-mail has no end date: it lasts until the person signs out, and signing out must stop the key even if a copy of it exists somewhere.
import type { D1 } from "./worker";
/** Marks the presented key as ended. Left alone: the AI link, co-host links, console and one-game keys, a Host's main record, and an Organizer account with no e-mail to sign in again with. */
export async function endSignIn(db: D1, a: { kind: string | null; org: string | null; scopeEid?: string; console?: boolean }, presented: string, sha: (s: string) => Promise<string>): Promise<{ ok: true; ended: boolean }> {
  if (!presented || !a.org || a.scopeEid || a.console || (a.kind !== "master" && a.kind !== "host")) return { ok: true, ended: false };
  const hash = await sha("key|" + presented);
  const row = await db.prepare("SELECT kind, host_id, expires_ms, created_by FROM organizer_key WHERE hash=? AND revoked=0").bind(hash).first<{ kind: string; host_id: string | null; expires_ms: number | null; created_by: string | null }>();
  if (!row || row.expires_ms !== null || row.created_by === "dp") return { ok: true, ended: false };
  if (row.kind === "host" && (!row.host_id || row.host_id === hash)) return { ok: true, ended: false }; // the Host's own record: ending it would remove the Host
  if (row.kind === "master" && !(await db.prepare("SELECT 1 AS x FROM organizer_email WHERE org=?").bind(a.org).first())) return { ok: true, ended: false };
  await db.prepare("UPDATE organizer_key SET revoked=1 WHERE hash=?").bind(hash).run();
  return { ok: true, ended: true };
}
