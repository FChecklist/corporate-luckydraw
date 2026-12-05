// 1.6.2 (owner rule, 5 Dec 2026): every game is paid only through the console. The pages that used to take a payment never show a pay button or a pay link
// while the console takes payment, and none either while it is not known yet (no answer, a bad answer, or none in 8 seconds): fail closed.
// FALSIFIED BY: common.js loading checkout.razorpay.com; the pay page or the pay link page showing #paygo while the status is unknown or viaConsole is true; the service worker still on cb-game-v35.
import { afterEach, describe, expect, setDefaultTimeout, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { openPage, type Page } from "./harness";
import { KIT, draftOnly, linkOf, organizer, type O } from "./pay-helpers";

setDefaultTimeout(60_000);
const PUB = join(import.meta.dir, "../public");
const TRY = "The system is still checking how this game is paid. Please try again in a moment.";
let open: Page[] = [];
afterEach(async () => { for (const p of open) await p.close(); open = []; });
const until = async (cond: () => boolean, ms = 20000) => { const t0 = Date.now(); while (!cond()) { if (Date.now() - t0 > ms) throw new Error("timed out"); await new Promise((r) => setTimeout(r, 50)); } };
const hang = (win: any) => { if (win.__hang) return; win.__hang = 1; win.CB_STATUS_MS = 50; const real = win.fetch; win.fetch = (u: any, i?: any) => (/\/api\/payments\/status/.test(String(u)) ? new Promise(() => {}) : real(u, i)); };
const bad = (win: any) => { if (win.__bad) return; win.__bad = 1; const real = win.fetch; win.fetch = (u: any, i?: any) => (/\/api\/payments\/status/.test(String(u)) ? Promise.resolve(new Response(JSON.stringify({ error: "busy" }), { status: 503 })) : real(u, i)); };

describe("no payment window of the site's own", () => {
  test("common.js never loads Razorpay's checkout script", () => {
    expect(readFileSync(join(PUB, "common.js"), "utf8")).not.toContain("checkout.razorpay.com");
  });
  test("the saved copy of the game files is renewed (cb-game-v36 or later)", () => {
    const m = /const CACHE = "cb-game-v(\d+)"/.exec(readFileSync(join(PUB, "zsw.js"), "utf8"));
    expect(m).not.toBeNull(); expect(Number(m![1])).toBeGreaterThanOrEqual(36);
  });
});

describe("the pay page while the console takes payment, and while it is not known", () => {
  const opn = async (o: O, eid: string, afterLoad?: (win: any, f: string) => void) => {
    const p = await openPage(o.world, { url: `http://localhost/pay.html?e=${eid}`, html: "pay.html", scripts: [...KIT, "pay.js"], session: { "cbz-org": o.token }, afterLoad }); open.push(p); return p;
  };
  test("viaConsole true: only the way to the console, no pay button", async () => {
    const o = await organizer({ PAY_VIA_CONSOLE: "1" }); await draftOnly(o, "LP-VIA1", "Console Night");
    const p = await opn(o, "LP-VIA1"); await until(() => !!p.$("#payconsole"));
    expect(p.$("#paygo")).toBeNull();
    expect(p.$("#payconsolego").getAttribute("href")).toBe("https://console.corporatetambola.com/?game=luckydraw&eid=LP-VIA1");
  });
  test("status hangs: no pay button and no pay link, only the try-again line", async () => {
    const o = await organizer(); await draftOnly(o, "LP-VIA2", "Console Night");
    const p = await opn(o, "LP-VIA2", hang); await until(() => !!p.$("#paycheck"));
    expect(p.$("#paycheck").textContent).toContain(TRY);
    expect(p.$("#paygo")).toBeNull(); expect(p.$("#payconsolego")).toBeNull();
  });
  test("status answers 503: the same calm line", async () => {
    const o = await organizer(); await draftOnly(o, "LP-VIA3", "Console Night");
    const p = await opn(o, "LP-VIA3", bad); await until(() => !!p.$("#paycheck"));
    expect(p.$("#paygo")).toBeNull();
  });
});

describe("the pay link page while the console takes payment, and while it is not known", () => {
  const opn = async (o: O, t: string, afterLoad?: (win: any, f: string) => void) => {
    const p = await openPage(o.world, { url: "http://localhost/paylink.html?t=" + t, html: "paylink.html", scripts: [...KIT, "paylink.js"], session: {}, afterLoad }); open.push(p); return p;
  };
  test("status hangs: no pay button, only the try-again line", async () => {
    const o = await organizer(); await draftOnly(o, "LP-PL1", "Console Night"); const t = await linkOf(o, "LP-PL1");
    const p = await opn(o, t, hang); await p.waitFor((x) => x.includes(TRY));
    expect(p.$("#paygo")).toBeNull();
  });
  test("viaConsole true: no pay button, the organizer pays in the console", async () => {
    const o = await organizer(); await draftOnly(o, "LP-PL2", "Console Night"); const t = await linkOf(o, "LP-PL2");
    (o.world.env as any).PAY_VIA_CONSOLE = "1"; // the switch goes on after the link was made: the old link must not take money
    const p = await opn(o, t); await p.waitFor((x) => /Every game is paid in the console/.test(x));
    expect(p.$("#paygo")).toBeNull();
  });
});
