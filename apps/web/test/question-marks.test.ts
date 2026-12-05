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

// Audit A round 1 (5 Dec 2026): a wrong or incomplete entry never saves silently and never shows a false Completed. Each probe failed on 53da43b.
const mark = (p: Page, k: string) => { const m = p.$(`[data-qm="${k}"]`); return m ? (m.className.includes("zc-qm-bad") ? "bad" : "ok") : "none"; };
const dayPlus = (days: number) => { const d = new Date(T + days * 86400000 + 5.5 * 3600000); return d.toISOString().slice(0, 10); };
async function toStep(p: Page, n: number, words: RegExp) { p.click(`[data-step="${n}"]`); await p.waitFor((t) => words.test(t)); }
async function saveAndWait(p: Page, cond: () => boolean) { p.click("#next"); await until(cond); }

describe("audit A round 1: no false Completed, no silent change", () => {
  test("1: a brand colour with no company name is never Completed; picking one asks for the name", async () => {
    const o = await organizer(); await draft(o, "QA-1");
    const p = await consolePage(o, "/zc.html?e=QA-1"); await p.waitFor((t) => /Name of the draw/.test(t));
    await toStep(p, 5, /Brand colour/);
    await saveAndWait(p, () => /Your e-mail/.test(p.text()));
    await toStep(p, 5, /Brand colour/);
    expect(mark(p, "brandColor")).toBe("none"); // nothing was saved for the colour: no Completed
    p.click('[data-color="#B3261E"]');
    await saveAndWait(p, () => !!p.$("#qbad-brandColor"));
    expect(mark(p, "brandColor")).toBe("bad");
    expect(p.$("#qbad-brandColor").textContent).toBe("Add the company name to use this colour.");
  });

  test("2: a size of -5, abc, 0 or empty is marked Please recheck on the size question", async () => {
    const o = await organizer(); await draft(o, "QA-2");
    const p = await consolePage(o, "/zc.html?e=QA-2"); await p.waitFor((t) => /Name of the draw/.test(t));
    for (const v of ["-5", "abc", "0", ""]) {
      await toStep(p, 2, /How many people can register/);
      type(p, "#f-cap", v);
      await saveAndWait(p, () => !!p.$("#qbad-cap"));
      expect([v, mark(p, "cap")]).toEqual([v, "bad"]);
      expect(p.$("#qbad-cap").textContent).toContain("whole number, 1 or more");
      expect(p.$("#f-cap").value).toBe(v.trim()); // their own entry stays
      expect(p.$("#f-cap").getAttribute("aria-invalid")).toBe("true");
      expect(p.$("#f-cap").getAttribute("aria-describedby")).toBe("qbad-cap");
    }
  });

  test("3: a new draw whose first Save is refused keeps the typed answers and marks the right one; brand and message typed before the first Save are saved", async () => {
    const o = await organizer();
    const p = await consolePage(o, "/zc.html?new=1"); await p.waitFor((t) => /Name of the draw/.test(t));
    await toStep(p, 4, /Number of winners/);
    type(p, "#f-winners", "200"); type(p, "#f-prizes", "Watch");
    await saveAndWait(p, () => !!p.$("#qbad-winners"));
    expect(p.$("#f-winners").value).toBe("200");
    expect(p.$("#f-prizes").value).toBe("Watch");
    expect(mark(p, "winners")).toBe("bad");
    type(p, "#f-winners", "1");
    await toStep(p, 5, /Brand colour/);
    type(p, "#f-bn", "Acme"); type(p, "#f-msg", "Welcome all");
    await saveAndWait(p, () => /Your e-mail/.test(p.text()));
    await toStep(p, 5, /Brand colour/);
    expect(p.$("#f-bn").value).toBe("Acme"); expect(p.$("#f-msg").value).toBe("Welcome all");
    expect(mark(p, "brandName")).toBe("ok"); expect(mark(p, "message")).toBe("ok");
  });

  test("4: a date more than 30 days ahead is marked on the date question; a new draw does not stay on Loading", async () => {
    const o = await organizer(); await draft(o, "QA-4");
    const p = await consolePage(o, "/zc.html?e=QA-4"); await p.waitFor((t) => /Name of the draw/.test(t));
    await toStep(p, 3, /How does the game start/);
    type(p, "#f-day", dayPlus(45)); type(p, "#f-time", "18:00");
    await toStep(p, 4, /Number of winners/);
    await saveAndWait(p, () => !!p.$("#qbad-day"));
    expect(p.text()).toContain("How does the game start");
    expect(p.$("#qbad-day").textContent).toContain("at most 30 days ahead");
    const q = await consolePage(o, "/zc.html?new=1"); await q.waitFor((t) => /Name of the draw/.test(t));
    await toStep(q, 3, /How does the game start/);
    type(q, "#f-day", dayPlus(45)); type(q, "#f-time", "18:00");
    q.click("#next"); await until(() => !!q.$("#qbad-day"));
    expect(q.text()).not.toContain("Loading");
    expect(mark(q, "day")).toBe("bad");
  });

  test("5: a brand name of only signs and a one-letter message are marked on their questions", async () => {
    const o = await organizer(); await draft(o, "QA-5");
    const p = await consolePage(o, "/zc.html?e=QA-5"); await p.waitFor((t) => /Name of the draw/.test(t));
    await toStep(p, 5, /Brand colour/);
    type(p, "#f-bn", "&&&");
    await saveAndWait(p, () => !!p.$("#qbad-brandName"));
    expect(mark(p, "brandName")).toBe("bad");
    type(p, "#f-bn", "Acme"); type(p, "#f-msg", "A");
    await saveAndWait(p, () => !!p.$("#qbad-message"));
    expect(mark(p, "message")).toBe("bad");
    expect(mark(p, "brandName")).toBe("none"); // not marked wrong any more
  });

  test("6: winners empty, 0 or abc is marked Please recheck, never saved as 1", async () => {
    const o = await organizer(); await draft(o, "QA-6");
    const p = await consolePage(o, "/zc.html?e=QA-6"); await p.waitFor((t) => /Name of the draw/.test(t));
    for (const v of ["", "0", "abc"]) {
      await toStep(p, 4, /Number of winners/);
      type(p, "#f-winners", v);
      await saveAndWait(p, () => !!p.$("#qbad-winners"));
      expect([v, mark(p, "winners")]).toEqual([v, "bad"]);
      expect(p.$("#f-winners").value).toBe(v);
    }
  });

  test("7: text the server changed shows what was saved, with a calm note under the question", async () => {
    const o = await organizer(); await draft(o, "QA-7");
    const p = await consolePage(o, "/zc.html?e=QA-7"); await p.waitFor((t) => /Name of the draw/.test(t));
    await toStep(p, 5, /Brand colour/);
    type(p, "#f-bn", "AT&T");
    await saveAndWait(p, () => /Your e-mail/.test(p.text()));
    await toStep(p, 5, /Brand colour/);
    expect(p.$("#f-bn").value).toBe("ATT");
    expect(p.$("#qnote-brandName").textContent).toContain("Saved as “ATT”");
    expect(mark(p, "brandName")).toBe("ok"); // Completed on what is really saved, which the field now shows
    await toStep(p, 1, /Name of the draw/);
    type(p, "#f-name", "<<>>");
    await saveAndWait(p, () => /How many people can register/.test(p.text()));
    await toStep(p, 1, /Name of the draw/);
    expect(p.$("#f-name").value).toBe("");
    expect(p.$("#qnote-name").textContent).toContain("Not saved");
    expect(mark(p, "name")).toBe("none");
  });

  test("8: a cross fixed on another question goes at the next Save", async () => {
    const o = await organizer(); await draft(o, "QA-8");
    const p = await consolePage(o, "/zc.html?e=QA-8"); await p.waitFor((t) => /Name of the draw/.test(t));
    await toStep(p, 4, /Number of winners/);
    type(p, "#f-winners", "200");
    await saveAndWait(p, () => !!p.$("#qbad-winners"));
    await toStep(p, 2, /How many people can register/);
    p.click('[data-cap="500"]');
    await saveAndWait(p, () => !p.$('[data-step="4"] .zc-qm-head'));
    expect(p.$(".zc-qm-bad")).toBeNull();
  });
});
