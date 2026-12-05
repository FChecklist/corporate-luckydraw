// 1.6.1 (owner, 5 Dec 2026): every question in the organizer's six steps says where it stands, as the organizer sees it in the console:
// no mark before Save; a refused Save puts a maroon "Please recheck" and one line saying what to fix on that question (and "N to recheck" on its step);
// changing the answer clears the mark at once; a Save that goes through shows a dark blue "Completed". The real page scripts run against the real Worker.
import { afterEach, describe, expect, setDefaultTimeout, test } from "bun:test";
import { newWorld, openPage, roundAt, T, type Page } from "./harness";

setDefaultTimeout(60_000);
let open: Page[] = [];
afterEach(async () => { for (const p of open) await p.close(); open = []; });

async function organizer() {
  const w = newWorld();
  const s = await w.json(await w.api("POST", "/api/start", { email: "boss@acme.com" }));
  return { ...w, token: s.token as string };
}
type O = Awaited<ReturnType<typeof organizer>>;
const START = roundAt(T) + 1200;
const draft = (o: O, id: string) => o.api("POST", "/api/z", { id, startRound: START, callSeconds: 12, cap: 100, verify: "id", idKind: "emp", whoCanJoin: "list" }, o.token);
async function consolePage(o: O, url: string) { const p = await openPage(o.world, { url: "http://localhost" + url, html: "zc.html", scripts: ["control.js", "zc.js"], session: { "cbz-org": o.token } }); open.push(p); return p; }
const until = async (cond: () => boolean, ms = 8000) => { const t0 = Date.now(); while (!cond()) { if (Date.now() - t0 > ms) throw new Error("timed out"); await new Promise((r) => setTimeout(r, 40)); } };
const type = (p: Page, sel: string, v: string) => { const el = p.$(sel); el.value = v; el.dispatchEvent(new p.win.Event("input", { bubbles: true })); };

describe("question marks in the organizer steps", () => {
  test("wrong answer + Save -> maroon mark and line on that question; changing it clears the mark; a good Save -> Completed", async () => {
    const o = await organizer(); await draft(o, "QM-1");
    const p = await consolePage(o, "/zc.html?e=QM-1"); await p.waitFor((t) => /Name of the draw/.test(t));
    p.click('[data-step="4"]'); await p.waitFor((t) => /Number of winners/.test(t));
    expect(p.$(".zc-qm")).toBeNull(); // nothing before Save is pressed

    type(p, "#f-winners", "200"); // more winners than the 100 people allowed: the Worker refuses it
    p.click("#next");
    await until(() => !!p.$('[data-qm="winners"]'));
    const bad = p.$('[data-qm="winners"]');
    expect(bad.className).toContain("zc-qm-bad");
    expect(bad.textContent.trim()).toBe("✗ Please recheck");
    expect(p.$("#qbad-winners").textContent).toBe("There cannot be more winners than the number of people you allow.");
    expect(p.$("#f-winners").className).toContain("zc-qctl-bad");
    expect(p.win.document.activeElement.id).toBe("f-winners");
    expect(p.$('[data-step="4"]').textContent).toContain("1 to recheck");
    expect(p.$('[data-qm="prizes"]')).toBeNull(); // only the question that is wrong

    type(p, "#f-winners", "2"); // changing the answer clears the cross at once
    expect(p.$('[data-qm="winners"]')).toBeNull();
    expect(p.$("#qbad-winners")).toBeNull();
    expect(p.$("#f-winners").className).not.toContain("zc-qctl-bad");
    expect(p.$('[data-step="4"]').textContent).not.toContain("to recheck");

    p.click("#next"); await p.waitFor((t) => /Brand colour/.test(t));
    p.click('[data-step="4"]'); await p.waitFor((t) => /Number of winners/.test(t));
    const ok = p.$('[data-qm="winners"]');
    expect(ok.className).toContain("zc-qm-ok");
    expect(ok.textContent.trim()).toBe("✓ Completed");
    expect(p.$(".zc-qm-bad")).toBeNull();
    expect(p.$(".zc-qbad")).toBeNull();
    expect(p.errors).toEqual([]);
  });

  test("a date left empty is marked on the Date question of step 3, even when Save was pressed on another step", async () => {
    const o = await organizer(); await draft(o, "QM-2");
    const p = await consolePage(o, "/zc.html?e=QM-2"); await p.waitFor((t) => /Name of the draw/.test(t));
    p.click('[data-step="3"]'); await p.waitFor((t) => /How does the game start/.test(t));
    type(p, "#f-day", "");
    p.click('[data-step="4"]'); await p.waitFor((t) => /Number of winners/.test(t));
    p.click("#next");
    await until(() => !!p.$("#qbad-day"));
    expect(p.text()).toContain("How does the game start"); // step 3 opened by itself
    expect(p.$("#qbad-day").textContent).toBe("Pick the date and time of the draw.");
    expect(p.$('[data-qm="day"]').textContent.trim()).toBe("✗ Please recheck");
    expect(p.$('[data-qm="time"]')).toBeNull();
  });
});
