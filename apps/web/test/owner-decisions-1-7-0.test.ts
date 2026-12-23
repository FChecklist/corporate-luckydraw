// 1.7.0 (owner, 23 Dec 2026, option A of the UX review): the decisions built for Lucky Draw, each tested on the real page against the real Worker.
//   OD-1 (row G1): a new draw opens on Quick start. One answer (how many people), everything else filled by the system, one tap to "Check and publish"
//         with every step open to change. "Set up step by step instead" keeps the six steps (row G2).
//   OD-5: prizes are one row per winner: a dropdown of usual prizes plus "Other" (typed only then). What is stored keeps its shape (a list of words in place order).
// FALSIFIED BY: zc.js before 1.7.0 (no Quick start: ?new=1 opened on "Name of the draw"; prizes were one text box #f-prizes).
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
const summary = async (o: O, id: string) => o.json(await o.api("GET", `/api/z/${id}/summary`, undefined, o.token));
const until = async (cond: () => boolean, ms = 8000) => { const t0 = Date.now(); while (!cond()) { if (Date.now() - t0 > ms) throw new Error("timed out"); await new Promise((r) => setTimeout(r, 40)); } };
const type = (p: Page, sel: string, v: string) => { const el = p.$(sel); el.value = v; el.dispatchEvent(new p.win.Event("input", { bubbles: true })); };
const choose = (p: Page, sel: string, v: string) => { const el = p.$(sel); el.value = v; el.dispatchEvent(new p.win.Event("change", { bubbles: true })); };
const eidOf = (p: Page) => new URL(p.win.location.href).searchParams.get("e") as string;

describe("OD-1: Quick start is the first screen of a new draw", () => {
  test("?new=1 opens on Quick start: only the people question, no typing; the step-by-step path is offered on the same screen", async () => {
    const o = await organizer();
    const p = await consolePage(o, "/zc.html?new=1"); await p.waitFor((t) => /Quick start/.test(t));
    expect(p.text()).not.toContain("Name of the draw"); // the six steps are not the first screen any more
    expect(p.$('[data-cap="100"]').getAttribute("aria-pressed")).toBe("true"); // prefilled: 100 people
    expect(p.$("#quick").querySelectorAll("input,textarea").length).toBe(0); // no typed field on Quick start
    expect(p.$("#qs-go").textContent).toBe("Continue to Check and publish");
    expect(p.$("#qs-steps").textContent).toBe("Set up step by step instead");
    for (const b of [p.$("#qs-go"), p.$("#qs-steps"), p.$('[data-cap="500"]')]) expect(b.getAttribute("style")).toMatch(/min-height:4[48]px/); // finger-sized
    expect(p.errors).toEqual([]);
  });

  test("one tap on a size and one on Continue: the draft is saved with every other step filled, and Check and publish opens with every step open to edit", async () => {
    const o = await organizer();
    const p = await consolePage(o, "/zc.html?new=1"); await p.waitFor((t) => /Quick start/.test(t));
    p.click('[data-cap="500"]'); expect(p.$('[data-cap="500"]').getAttribute("aria-pressed")).toBe("true");
    p.click("#qs-go"); await p.waitFor((t) => /6 Check and publish/.test(t) && /Your e-mail/.test(t));
    const id = eidOf(p); expect(id).toMatch(/^LD-/);
    const s = await summary(o, id);
    expect([s.status, s.limit, s.name, s.whoCanJoin, s.draw.winners, s.draw.mode]).toEqual(["draft", 500, "Lucky Draw", "list", 1, "auto"]);
    expect(s.startMs - T).toBeGreaterThan(2.9 * 86400000); // the date three days ahead, as before
    expect(p.text()).toContain("up to 500 people");
    expect(p.$("#qs-note").textContent).toContain("Tap any step above to change it");
    expect(p.$("#f-email").value).toBe("boss@acme.com"); // the sign-in e-mail is prefilled; the mobile stays typed
    expect(p.$("#f-phone").value).toBe("");
    for (let n = 1; n <= 6; n++) expect(!!p.$(`[data-step="${n}"]`)).toBe(true); // every step is open
    p.click('[data-step="1"]'); await p.waitFor((t) => /Name of the draw/.test(t));
    expect(p.$("#f-name").value).toBe("Lucky Draw");
    p.click('[data-step="6"]'); await p.waitFor((t) => /Your e-mail/.test(t));
    type(p, "#f-phone", "9876543210");
    p.click("#pub"); await p.waitFor((t) => /Share this link/.test(t), 15000); // publish is the last step
    expect(p.errors).toEqual([]);
  });

  test("\"Set up step by step instead\" keeps the six steps as they were (the customized path)", async () => {
    const o = await organizer();
    const p = await consolePage(o, "/zc.html?new=1"); await p.waitFor((t) => /Quick start/.test(t));
    p.click("#qs-steps"); await p.waitFor((t) => /Name of the draw/.test(t));
    expect(p.$("#f-name").value).toBe(""); // as before: nothing filled in on this path
    expect(p.text()).toContain("Save and continue");
    expect(p.$("#quick")).toBeNull();
  });

  test("\"Make a new draw\" on the list of draws opens Quick start too; a free demo (demo=1) is unchanged", async () => {
    const o = await organizer();
    const p = await consolePage(o, "/zc.html"); await p.waitFor((t) => /Your Lucky Draws/.test(t));
    p.click("#new"); await p.waitFor((t) => /Quick start/.test(t));
    const d = await consolePage(o, "/zc.html?new=1&demo=1"); await d.waitFor((t) => /Name of the draw/.test(t)); // demo switched off here: the six steps with 10 people, as before
    expect(d.$("#quick")).toBeNull();
  });
});

describe("OD-5: one row per winner, a dropdown of usual prizes plus Other", () => {
  test("one row per winner with the usual prizes; the box to write a prize shows only for Other; the text box is gone", async () => {
    const o = await organizer(); await draft(o, "OD5-1");
    const p = await consolePage(o, "/zc.html?e=OD5-1"); await p.waitFor((t) => /Name of the draw/.test(t));
    p.click('[data-step="4"]'); await p.waitFor((t) => /Number of winners/.test(t));
    expect(p.$("textarea#f-prizes")).toBeNull();
    expect(p.win.document.querySelectorAll("select[data-pz]").length).toBe(1);
    type(p, "#f-winners", "3"); // the rows follow the number of winners at once, and the cursor stays in the number
    expect(p.win.document.querySelectorAll("select[data-pz]").length).toBe(3);
    expect(p.$('label[for="f-pz-2"]').textContent).toBe("3rd place");
    const opts = Array.from(p.$("#f-pz-0").querySelectorAll("option")).map((x: any) => x.textContent);
    expect(opts[0]).toBe("No prize"); expect(opts[opts.length - 1]).toBe("Other");
    expect(opts.slice(1, -1)).toEqual(["Gift card", "Gift hamper", "Smartphone", "Smart watch", "Earbuds or headphones", "Tablet or laptop", "Holiday or weekend stay", "Restaurant gift card", "Movie tickets", "Extra day off"]); // the Bingo labels, word for word
    expect(p.$("#f-pz-0").getAttribute("style")).toContain("min-height:44px");
    expect(p.$("#f-po-0").hidden).toBe(true); // typed only for Other
    choose(p, "#f-pz-2", "__other"); expect(p.$("#f-po-2").hidden).toBe(false);
    choose(p, "#f-pz-0", "Smart watch"); type(p, "#f-po-2", "Team trophy");
    p.click("#next"); await p.waitFor((t) => /Brand colour/.test(t));
    expect((await summary(o, "OD5-1")).draw.prizes).toEqual(["Smart watch", "", "Team trophy"]); // the same shape: words in place order, "" is No prize
    p.click('[data-step="4"]'); await p.waitFor((t) => /Number of winners/.test(t));
    expect(p.$('[data-qm="prizes"]').className).toContain("zc-qm-ok"); // Completed: what is on screen is what was saved
    const q = await consolePage(o, "/zc.html?e=OD5-1"); await q.waitFor((t) => /Name of the draw/.test(t));
    q.click('[data-step="4"]'); await q.waitFor((t) => /Number of winners/.test(t));
    expect([q.$("#f-pz-0").value, q.$("#f-pz-1").value, q.$("#f-pz-2").value, q.$("#f-po-2").value]).toEqual(["Smart watch", "", "__other", "Team trophy"]);
    expect(p.errors).toEqual([]);
  });

  test("an older draw whose prizes were typed loads every word: a usual prize is chosen, any other word opens as Other with its words", async () => {
    const o = await organizer(); await draft(o, "OD5-2");
    expect((await o.api("POST", "/api/z/OD5-2/drawset", { winners: 2, prizes: ["Coffee mug", "Gift card"], mode: "auto" }, o.token)).status).toBe(200);
    const p = await consolePage(o, "/zc.html?e=OD5-2"); await p.waitFor((t) => /Name of the draw/.test(t));
    p.click('[data-step="4"]'); await p.waitFor((t) => /Number of winners/.test(t));
    expect([p.$("#f-pz-0").value, p.$("#f-po-0").value, p.$("#f-pz-1").value, p.$("#f-po-1").hidden]).toEqual(["__other", "Coffee mug", "Gift card", true]);
    p.click("#next"); await p.waitFor((t) => /Brand colour/.test(t));
    expect((await summary(o, "OD5-2")).draw.prizes).toEqual(["Coffee mug", "Gift card"]); // saved again unchanged
  });

  test("Other chosen with nothing written is marked Please recheck and nothing is sent", async () => {
    const o = await organizer(); await draft(o, "OD5-3");
    const p = await consolePage(o, "/zc.html?e=OD5-3"); await p.waitFor((t) => /Name of the draw/.test(t));
    p.click('[data-step="4"]'); await p.waitFor((t) => /Number of winners/.test(t));
    choose(p, "#f-pz-0", "__other");
    p.click("#next"); await until(() => !!p.$("#qbad-prizes"));
    expect(p.$("#qbad-prizes").textContent).toBe("Please write the prize where Other is chosen, or choose a prize from the list.");
    expect(p.win.document.activeElement.id).toBe("f-po-0");
    expect((await summary(o, "OD5-3")).draw?.prizes ?? []).toEqual([]);
    type(p, "#f-po-0", "Team trophy"); expect(p.$("#qbad-prizes")).toBeNull(); // writing it clears the mark at once
  });
});
