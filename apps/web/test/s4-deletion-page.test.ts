// Project CORP_TAMBOLA, Lucky Draw. Change CHG-CORP_TAMBOLA-20261230-S4ERASE (30 Dec 2026).
// The Organizer's page has "Delete all participant data"; it asks first, and an AI assistant's request shows there with its own confirm button.
// FALSIFIED BY: no button, a delete sent without a yes, or a request that cannot be confirmed on the page.
import { afterEach, describe, expect, setDefaultTimeout, test } from "bun:test";
import { newWorld, openPage, roundAt, T, type Page } from "./harness";

setDefaultTimeout(60_000);
let open: Page[] = [];
afterEach(async () => { for (const p of open) await p.close(); open = []; });
const pause = () => new Promise((r) => setTimeout(r, 400));

async function gameDay() {
  const w = newWorld();
  const s = await w.json(await w.api("POST", "/api/start", { email: "boss@acme.com" }));
  expect((await w.api("POST", "/api/z", { id: "DEL-1", startRound: roundAt(T + 3 * 3_600_000), callSeconds: 12, cap: 30 }, s.token)).status).toBe(200);
  expect((await w.api("POST", "/api/z/DEL-1/publish", { email: "boss@acme.com", phone: "9876543210" }, s.token)).status).toBe(200);
  const open_ = async () => { const p = await openPage(w.world, { url: "http://localhost/zc.html?e=DEL-1", html: "zc.html", scripts: ["control.js", "zc.js"], session: { "cbz-org": s.token } }); open.push(p); return p; };
  const purged = () => (w.world.raw.prepare("SELECT purged_ms FROM life WHERE eid='DEL-1'").get() as any)?.purged_ms ?? null;
  return { ...w, s, openIt: open_, purged };
}

describe("Delete all participant data", () => {
  test("nothing is deleted on No; on Yes the data is deleted", async () => {
    const g = await gameDay(), p = await g.openIt();
    await p.waitFor((t) => /Delete all participant data/.test(t));
    const asked: string[] = [];
    p.win.confirm = (m: string) => { asked.push(m); return false; };
    p.click("#delall"); await pause();
    expect(asked[0]).toContain("Delete all participant data now? This cannot be undone.");
    expect(g.purged()).toBeNull();
    p.win.confirm = () => true;
    p.click("#delall");
    await p.waitFor((t) => /participants deleted/.test(t));
    expect(g.purged()).not.toBeNull();
  });
  test("an AI assistant's request shows a confirm button", async () => {
    const g = await gameDay();
    expect((await g.api("POST", "/api/z/DEL-1/control/request", { action: "erase" }, g.s.aiKey)).status).toBe(200);
    const p = await g.openIt();
    await p.waitFor((t) => /Your AI assistant is asking/.test(t));
    p.win.confirm = () => true;
    p.click("#reqok");
    await p.waitFor((t) => /participants deleted/.test(t));
    expect(g.purged()).not.toBeNull();
    expect((g.world.raw.prepare("SELECT COUNT(*) AS c FROM cbl_request WHERE eid='DEL-1' AND open=1").get() as any).c).toBe(0);
  });
});
