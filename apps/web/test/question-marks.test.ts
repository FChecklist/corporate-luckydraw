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
// 1.7.0 OD-5: prizes are one row per winner (a dropdown plus "Other", typed only then). These tests used to type the prize lines in one text box;
// they now choose Other on that place and write the same words, so every check below still sees the same prize words reach the Worker.
const prize = (p: Page, i: number, v: string) => { const s = p.$("#f-pz-" + i); s.value = "__other"; s.dispatchEvent(new p.win.Event("change", { bubbles: true })); type(p, "#f-po-" + i, v); };
/** 1.7.0 OD-1: a new draw opens on Quick start; these tests are about the step-by-step path, so they take it. */
const stepByStep = async (p: Page) => { await p.waitFor((t) => /Quick start/.test(t)); p.click("#qs-steps"); await p.waitFor((t) => /Name of the draw/.test(t)); };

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
    const p = await consolePage(o, "/zc.html?new=1"); await stepByStep(p);
    await toStep(p, 4, /Number of winners/);
    type(p, "#f-winners", "200"); prize(p, 0, "Watch");
    await saveAndWait(p, () => !!p.$("#qbad-winners"));
    expect(p.$("#f-winners").value).toBe("200");
    expect(p.$("#f-po-0").value).toBe("Watch"); expect(p.$("#f-pz-0").value).toBe("__other");
    expect(mark(p, "winners")).toBe("bad");
    type(p, "#f-winners", "1");
    await toStep(p, 5, /Brand colour/);
    p.click('[data-color="#0B3D91"]'); type(p, "#f-bn", "Acme"); type(p, "#f-msg", "Welcome all");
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
    const q = await consolePage(o, "/zc.html?new=1"); await stepByStep(q);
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
    p.click('[data-color="#0B3D91"]'); type(p, "#f-bn", "&&&");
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
    p.click('[data-color="#0B3D91"]'); type(p, "#f-bn", "AT&T");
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

// Audit B round 2 (5 Dec 2026): a colour tapped once never blocks Save or Publish for good; sizes above 10,000 are crossed and nothing is saved;
// the note gives the real reason; a prize of signs alone is crossed; the Co-host start-up words have no tick box. Probes R2-1a..c failed on 89b0689.
const summary = async (o: O, id: string) => o.json(await o.api("GET", `/api/z/${id}/summary`, undefined, o.token));
describe("audit B round 2", () => {
  test("R2-1a: tap a colour, then No colour: Save goes through", async () => {
    const o = await organizer(); await draft(o, "QB-1A");
    const p = await consolePage(o, "/zc.html?e=QB-1A"); await p.waitFor((t) => /Name of the draw/.test(t));
    await toStep(p, 5, /Brand colour/);
    p.click('[data-color="#B3261E"]'); p.click('[data-color=""]');
    await saveAndWait(p, () => /Your e-mail/.test(p.text()));
    expect(p.$(".zc-qm-bad")).toBeNull();
  });

  test("R2-1b: remove a saved brand after tapping a colour: the cross asks first, then No colour removes the brand", async () => {
    const o = await organizer(); await draft(o, "QB-1B");
    expect((await o.api("PATCH", "/api/z/QB-1B/settings", { brand: { name: "Acme", color: "#B3261E" } }, o.token)).status).toBe(200);
    const p = await consolePage(o, "/zc.html?e=QB-1B"); await p.waitFor((t) => /Name of the draw/.test(t));
    await toStep(p, 5, /Brand colour/);
    expect(p.$("#f-bn").value).toBe("Acme");
    p.click('[data-color="#1B7F5C"]'); type(p, "#f-bn", "");
    await saveAndWait(p, () => !!p.$("#qbad-brandColor")); // a colour chosen with no name: never dropped silently
    p.click('[data-color=""]');
    await saveAndWait(p, () => /Your e-mail/.test(p.text()));
    expect((await summary(o, "QB-1B")).brand ?? null).toBeNull();
  });

  test("R2-1c: a new draw with a colour tapped by mistake, then No colour, publishes", async () => {
    const o = await organizer();
    const p = await consolePage(o, "/zc.html?new=1"); await stepByStep(p);
    await toStep(p, 5, /Brand colour/);
    p.click('[data-color="#6A1B9A"]'); p.click('[data-color=""]');
    await toStep(p, 6, /Your e-mail/);
    type(p, "#f-email", "boss@acme.com"); type(p, "#f-phone", "9876543210");
    p.click("#pub"); await p.waitFor((t) => /Share this link/.test(t), 15000);
  });

  test("R2-1d: a colour with an empty name is still refused, with the mark (new draw)", async () => {
    const o = await organizer();
    const p = await consolePage(o, "/zc.html?new=1"); await stepByStep(p);
    await toStep(p, 5, /Brand colour/);
    p.click('[data-color="#6A1B9A"]');
    await saveAndWait(p, () => !!p.$("#qbad-brandColor"));
    expect(mark(p, "brandColor")).toBe("bad");
    expect(p.$("#qbad-brandColor").textContent).toBe("Add the company name to use this colour.");
  });

  test("R2-2: a size of 10001 or 99999 is crossed and nothing is saved", async () => {
    const o = await organizer(); await draft(o, "QB-2");
    const p = await consolePage(o, "/zc.html?e=QB-2"); await p.waitFor((t) => /Name of the draw/.test(t));
    for (const v of ["10001", "99999"]) {
      await toStep(p, 2, /How many people can register/);
      type(p, "#f-cap", v);
      await saveAndWait(p, () => !!p.$("#qbad-cap"));
      expect(p.$("#qbad-cap").textContent).toContain("Please choose 10,000 people or fewer.");
      expect(p.$("#f-cap").value).toBe(v);
      expect((await summary(o, "QB-2")).limit).toBe(100);
    }
  });

  test("R2-3: the note says the real reason; a prize line of signs alone is crossed", async () => {
    const o = await organizer(); await draft(o, "QB-3");
    const p = await consolePage(o, "/zc.html?e=QB-3"); await p.waitFor((t) => /Name of the draw/.test(t));
    await toStep(p, 4, /Number of winners/);
    type(p, "#f-winners", "2"); prize(p, 0, "Watch"); prize(p, 1, "<<>>");
    await saveAndWait(p, () => !!p.$("#qbad-prizes"));
    expect(p.$("#qbad-prizes").textContent).toContain("a line of signs alone cannot be saved");
    prize(p, 0, "Watch"); prize(p, 1, "X".repeat(90));
    await saveAndWait(p, () => /Brand colour/.test(p.text()));
    await toStep(p, 4, /Number of winners/);
    expect(p.$("#qnote-prizes").textContent).toContain("it was cut to 80 characters");
    await toStep(p, 5, /Brand colour/);
    type(p, "#f-msg", "Hi  there");
    await saveAndWait(p, () => /Your e-mail/.test(p.text()));
    await toStep(p, 5, /Brand colour/);
    expect(p.$("#qnote-message").textContent).toBe("Saved as “Hi there”: extra spaces were joined.");
  });

  test("R2-7: the Co-host start-up words have no tick box", () => {
    const w = require("node:fs").readFileSync(require("node:path").join(import.meta.dir, "../../edge/src/worker.ts"), "utf8");
    expect(w).not.toContain("Please tick the box");
    expect(w).toContain('COHOST_ACCEPT_FIRST = "Welcome! Your Co-host role just needs to be accepted first. Once it is, this page opens for you."');
  });
});

// Audit C round 3 (5 Dec 2026): the colour row always shows what the server will keep. R3-1..R3-5 failed on 435d8f6.
const colourOn = (p: Page) => (p.$('[data-q="brandColor"] .zc-chip.on') as any)?.dataset.color ?? null;
describe("audit C round 3", () => {
  test("R3-1: new draw shows No colour; red tapped, a letter typed and erased, Save -> the cross (not silent), focus on the name; typing the name clears it", async () => {
    const o = await organizer();
    const p = await consolePage(o, "/zc.html?new=1"); await stepByStep(p);
    await toStep(p, 5, /Brand colour/);
    expect(colourOn(p)).toBe("");
    p.click('[data-color="#B3261E"]'); type(p, "#f-bn", "A"); type(p, "#f-bn", "");
    await saveAndWait(p, () => !!p.$("#qbad-brandColor"));
    expect(p.$("#qbad-brandColor").textContent).toBe("Add the company name to use this colour.");
    expect(p.win.document.activeElement.id).toBe("f-bn");
    type(p, "#f-bn", "Acme");
    expect(p.$("#qbad-brandColor")).toBeNull();
  });

  test("R3-2: after a refresh the colour row shows what is saved", async () => {
    const o = await organizer(); await draft(o, "QC-2A"); await draft(o, "QC-2B");
    expect((await o.api("PATCH", "/api/z/QC-2B/settings", { brand: { name: "Acme", color: "#B3261E" } }, o.token)).status).toBe(200);
    const a = await consolePage(o, "/zc.html?e=QC-2A"); await a.waitFor((t) => /Name of the draw/.test(t));
    await toStep(a, 5, /Brand colour/); expect(colourOn(a)).toBe("");
    const b = await consolePage(o, "/zc.html?e=QC-2B"); await b.waitFor((t) => /Name of the draw/.test(t));
    await toStep(b, 5, /Brand colour/); expect(colourOn(b)).toBe("#B3261E");
  });

  test("R3-3: removing a saved brand: the name emptied (colour untouched), Save keeps no brand, shows No colour and says Brand removed.", async () => {
    const o = await organizer(); await draft(o, "QC-3");
    expect((await o.api("PATCH", "/api/z/QC-3/settings", { brand: { name: "Acme", color: "#B3261E" } }, o.token)).status).toBe(200);
    const p = await consolePage(o, "/zc.html?e=QC-3"); await p.waitFor((t) => /Name of the draw/.test(t));
    await toStep(p, 5, /Brand colour/);
    type(p, "#f-bn", "");
    expect(colourOn(p)).toBe("#B3261E"); // erasing to retype keeps the colour (round 4)
    await saveAndWait(p, () => /Your e-mail/.test(p.text()));
    expect((await summary(o, "QC-3")).brand ?? null).toBeNull();
    await toStep(p, 5, /Brand colour/);
    expect(colourOn(p)).toBe("");
    expect(p.$("#qnote-brandColor").textContent).toBe("Brand removed.");
  });

  test("R3-4: a prize cut at 80 characters that ends in a space shows Completed after the first Save", async () => {
    const o = await organizer(); await draft(o, "QC-4");
    const p = await consolePage(o, "/zc.html?e=QC-4"); await p.waitFor((t) => /Name of the draw/.test(t));
    await toStep(p, 4, /Number of winners/);
    prize(p, 0, "A".repeat(79) + " " + "B".repeat(10));
    await saveAndWait(p, () => /Brand colour/.test(p.text()));
    await toStep(p, 4, /Number of winners/);
    expect(mark(p, "prizes")).toBe("ok");
    expect(p.$("#qnote-prizes").textContent).toContain("it was cut to 80 characters");
  });

  test("R3-5: the note lists every reason", async () => {
    const o = await organizer(); await draft(o, "QC-5");
    const p = await consolePage(o, "/zc.html?e=QC-5"); await p.waitFor((t) => /Name of the draw/.test(t));
    await toStep(p, 5, /Brand colour/);
    type(p, "#f-msg", "Hi  <there>");
    await saveAndWait(p, () => /Your e-mail/.test(p.text()));
    await toStep(p, 5, /Brand colour/);
    expect(p.$("#qnote-message").textContent).toBe("Saved as “Hi there”: extra spaces were joined and some signs cannot be used here, so they were left out.");
  });

  test("R3-6: the 30-days comment sits right above TOO_FAR", () => {
    const w: string = require("node:fs").readFileSync(require("node:path").join(import.meta.dir, "../../edge/src/worker.ts"), "utf8");
    expect(w).toMatch(/\/\*\* A game that is not paid for yet can be set at most 30 days ahead[^\n]*\r?\nconst TOO_FAR = /);
  });
});

// Audit D round 4 (5 Dec 2026): after a refused Save or Publish that had already saved part of the answers, Completed compares with what the server
// really keeps (the summary is read again; the typed form is left alone). R4-1..R4-5 failed on c27ee9b.
async function viewStep(p: Page, n: number, words: RegExp) { const other = n === 1 ? 2 : 1; await toStep(p, other, other === 1 ? /Name of the draw/ : /How many people can register/); await toStep(p, n, words); }
describe("audit D round 4", () => {
  test("R4-1: name Annual saved, Bonus saved by a refused Publish, typed back to Annual -> no Completed", async () => {
    const o = await organizer(); await draft(o, "QD-1");
    const p = await consolePage(o, "/zc.html?e=QD-1"); await p.waitFor((t) => /Name of the draw/.test(t));
    type(p, "#f-name", "Annual"); await saveAndWait(p, () => /How many people can register/.test(p.text()));
    await toStep(p, 1, /Name of the draw/); expect(mark(p, "name")).toBe("ok");
    type(p, "#f-name", "Bonus");
    await toStep(p, 6, /Your e-mail/); type(p, "#f-email", "nope"); type(p, "#f-phone", "9876543210");
    p.click("#pub"); await until(() => !!p.$("#qbad-email"));
    expect((await summary(o, "QD-1")).name).toBe("Bonus"); // the refused Publish had saved it
    await toStep(p, 1, /Name of the draw/); type(p, "#f-name", "Annual");
    await viewStep(p, 1, /Name of the draw/);
    expect(mark(p, "name")).toBe("none");
  });

  test("R4-2: name changed and a prize-check refusal after the settings were saved, typed back -> no Completed", async () => {
    const o = await organizer(); await draft(o, "QD-2");
    const p = await consolePage(o, "/zc.html?e=QD-2"); await p.waitFor((t) => /Name of the draw/.test(t));
    type(p, "#f-name", "Annual"); await saveAndWait(p, () => /How many people can register/.test(p.text()));
    await toStep(p, 1, /Name of the draw/); type(p, "#f-name", "Bonus");
    await toStep(p, 4, /Number of winners/); type(p, "#f-winners", "2"); prize(p, 0, "Watch"); prize(p, 1, "Mug"); type(p, "#f-winners", "1"); // two prizes kept on screen, one winner
    await saveAndWait(p, () => !!p.$("#qbad-prizes"));
    expect((await summary(o, "QD-2")).name).toBe("Bonus");
    await toStep(p, 1, /Name of the draw/); type(p, "#f-name", "Annual");
    await viewStep(p, 1, /Name of the draw/);
    expect(mark(p, "name")).toBe("none");
  });

  test("R4-3: size 100 saved, 50 saved by a refused Save (winners 80), 100 chosen again -> no Completed", async () => {
    const o = await organizer(); await draft(o, "QD-3");
    const p = await consolePage(o, "/zc.html?e=QD-3"); await p.waitFor((t) => /Name of the draw/.test(t));
    await toStep(p, 2, /How many people can register/); await saveAndWait(p, () => /How does the game start/.test(p.text()));
    await toStep(p, 2, /How many people can register/); expect(mark(p, "cap")).toBe("ok");
    p.click('[data-cap="50"]');
    await toStep(p, 4, /Number of winners/); type(p, "#f-winners", "80");
    await saveAndWait(p, () => !!p.$("#qbad-winners"));
    expect((await summary(o, "QD-3")).limit).toBe(50);
    await toStep(p, 2, /How many people can register/); p.click('[data-cap="100"]');
    expect(mark(p, "cap")).toBe("none");
  });

  test("R4-4: brand Acme saved, Beta saved by a refused Publish, typed back to Acme -> no Completed; removing it then says Brand removed.", async () => {
    const o = await organizer(); await draft(o, "QD-4");
    const p = await consolePage(o, "/zc.html?e=QD-4"); await p.waitFor((t) => /Name of the draw/.test(t));
    await toStep(p, 5, /Brand colour/); p.click('[data-color="#0B3D91"]'); type(p, "#f-bn", "Acme");
    await saveAndWait(p, () => /Your e-mail/.test(p.text()));
    await toStep(p, 5, /Brand colour/); type(p, "#f-bn", "Beta");
    await toStep(p, 6, /Your e-mail/); type(p, "#f-email", "nope"); type(p, "#f-phone", "9876543210");
    p.click("#pub"); await until(() => !!p.$("#qbad-email"));
    expect((await summary(o, "QD-4")).brand.name).toBe("Beta");
    await toStep(p, 5, /Brand colour/); type(p, "#f-bn", "Acme");
    await viewStep(p, 5, /Brand colour/);
    expect(mark(p, "brandName")).toBe("none");
    type(p, "#f-bn", "");
    await saveAndWait(p, () => /Your e-mail/.test(p.text()));
    await toStep(p, 5, /Brand colour/);
    expect(p.$("#qnote-brandColor").textContent).toBe("Brand removed.");
  });

  test("R4-5: a saved brand name erased and typed again keeps its colour; empty name with a colour tapped is still crossed", async () => {
    const o = await organizer(); await draft(o, "QD-5");
    expect((await o.api("PATCH", "/api/z/QD-5/settings", { brand: { name: "Acme", color: "#B3261E" } }, o.token)).status).toBe(200);
    const p = await consolePage(o, "/zc.html?e=QD-5"); await p.waitFor((t) => /Name of the draw/.test(t));
    await toStep(p, 5, /Brand colour/);
    type(p, "#f-bn", ""); type(p, "#f-bn", "Acme");
    expect(colourOn(p)).toBe("#B3261E");
    await saveAndWait(p, () => /Your e-mail/.test(p.text()));
    expect((await summary(o, "QD-5")).brand).toEqual({ name: "Acme", color: "#B3261E" });
    await toStep(p, 5, /Brand colour/);
    type(p, "#f-bn", ""); p.click('[data-color="#B3261E"]');
    await saveAndWait(p, () => !!p.$("#qbad-brandColor"));
    expect(p.$("#qbad-brandColor").textContent).toBe("Add the company name to use this colour.");
  });
});

// Audit E round 5 (5 Dec 2026): Date and Time compare with the start the server really keeps after a refused partial save; a refusal elsewhere never
// changes the colour row; "Brand removed." on the side paths. E1, E2, E3, E4, E5 failed on 1b0107d.
describe("audit E round 5", () => {
  test("E1: Date saved, changed, saved by a refused Save (too many winners), typed back -> no Completed", async () => {
    const o = await organizer(); await draft(o, "QE-1");
    const p = await consolePage(o, "/zc.html?e=QE-1"); await p.waitFor((t) => /Name of the draw/.test(t));
    await toStep(p, 3, /How does the game start/); type(p, "#f-day", dayPlus(3)); type(p, "#f-time", "11:00");
    await saveAndWait(p, () => /Number of winners/.test(p.text()));
    await toStep(p, 3, /How does the game start/); expect(mark(p, "day")).toBe("ok"); expect(mark(p, "time")).toBe("ok");
    type(p, "#f-day", dayPlus(5));
    await toStep(p, 4, /Number of winners/); type(p, "#f-winners", "200");
    await saveAndWait(p, () => !!p.$("#qbad-winners"));
    await toStep(p, 3, /How does the game start/); type(p, "#f-day", dayPlus(3));
    await viewStep(p, 3, /How does the game start/);
    expect(mark(p, "day")).toBe("none");
  });

  test("E2: Time saved, changed, saved by a refused Publish (bad e-mail), typed back -> no Completed", async () => {
    const o = await organizer(); await draft(o, "QE-2");
    const p = await consolePage(o, "/zc.html?e=QE-2"); await p.waitFor((t) => /Name of the draw/.test(t));
    await toStep(p, 3, /How does the game start/); type(p, "#f-day", dayPlus(3)); type(p, "#f-time", "11:00");
    await saveAndWait(p, () => /Number of winners/.test(p.text()));
    await toStep(p, 3, /How does the game start/); type(p, "#f-time", "12:00");
    await toStep(p, 6, /Your e-mail/); type(p, "#f-email", "nope"); type(p, "#f-phone", "9876543210");
    p.click("#pub"); await until(() => !!p.$("#qbad-email"));
    await toStep(p, 3, /How does the game start/); type(p, "#f-time", "11:00");
    await viewStep(p, 3, /How does the game start/);
    expect(mark(p, "time")).toBe("none");
  });

  test("E3: a brand saved only by a refused Publish, then the name erased: Save removes it and says Brand removed.", async () => {
    const o = await organizer(); await draft(o, "QE-3");
    const p = await consolePage(o, "/zc.html?e=QE-3"); await p.waitFor((t) => /Name of the draw/.test(t));
    await toStep(p, 5, /Brand colour/); p.click('[data-color="#0B3D91"]'); type(p, "#f-bn", "Acme");
    await toStep(p, 6, /Your e-mail/); type(p, "#f-email", "nope"); type(p, "#f-phone", "9876543210");
    p.click("#pub"); await until(() => !!p.$("#qbad-email"));
    expect((await summary(o, "QE-3")).brand.name).toBe("Acme");
    await toStep(p, 5, /Brand colour/); type(p, "#f-bn", "");
    await saveAndWait(p, () => /Your e-mail/.test(p.text()));
    expect((await summary(o, "QE-3")).brand ?? null).toBeNull();
    await toStep(p, 5, /Brand colour/);
    expect(p.$("#qnote-brandColor").textContent).toBe("Brand removed.");
  });

  test("E4: a Save refused on another question before anything is sent leaves a saved brand's colour as it is", async () => {
    const o = await organizer(); await draft(o, "QE-4");
    expect((await o.api("PATCH", "/api/z/QE-4/settings", { brand: { name: "Acme", color: "#B3261E" } }, o.token)).status).toBe(200);
    const p = await consolePage(o, "/zc.html?e=QE-4"); await p.waitFor((t) => /Name of the draw/.test(t));
    await toStep(p, 5, /Brand colour/); type(p, "#f-bn", "");
    await toStep(p, 4, /Number of winners/); type(p, "#f-winners", "abc");
    await saveAndWait(p, () => !!p.$("#qbad-winners"));
    await toStep(p, 5, /Brand colour/);
    expect(colourOn(p)).toBe("#B3261E");
  });

  test("E5: a brand removed by a partly saved, refused Save says Brand removed.", async () => {
    const o = await organizer(); await draft(o, "QE-5");
    expect((await o.api("PATCH", "/api/z/QE-5/settings", { brand: { name: "Acme", color: "#B3261E" } }, o.token)).status).toBe(200);
    const p = await consolePage(o, "/zc.html?e=QE-5"); await p.waitFor((t) => /Name of the draw/.test(t));
    await toStep(p, 5, /Brand colour/); type(p, "#f-bn", "");
    await toStep(p, 4, /Number of winners/); type(p, "#f-winners", "200");
    await saveAndWait(p, () => !!p.$("#qbad-winners"));
    expect((await summary(o, "QE-5")).brand ?? null).toBeNull();
    await toStep(p, 5, /Brand colour/);
    expect(colourOn(p)).toBe("");
    expect(p.$("#qnote-brandColor").textContent).toBe("Brand removed.");
  });
});
