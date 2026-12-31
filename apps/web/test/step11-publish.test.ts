// Step 11 (audit of 31 Dec 2026): zc.js and phonefield.js together, through the publish step.
import { afterEach, expect, setDefaultTimeout, test } from "bun:test";
import { newWorld, openPage, roundAt, T, type Page } from "./harness";

setDefaultTimeout(60_000);
let open: Page[] = [];
afterEach(async () => { for (const p of open) await p.close(); open = []; });

test("the publish step runs with the country list on the mobile box, and sends the code with the number", async () => {
  const w = newWorld();
  const s = await w.json(await w.api("POST", "/api/start", { email: "boss@acme.com" }));
  await w.api("POST", "/api/z", { id: "PHN-1", startRound: roundAt(T) + 1200, callSeconds: 12, cap: 10 }, s.aiKey);
  const p = await openPage(w, { url: "http://localhost/zc.html?e=PHN-1", html: "zc.html", scripts: ["zgame.js", "control.js", "phonefield.js", "zc.js"], session: { "cbz-org": s.token, "cbz-email": "boss@acme.com" } });
  open.push(p);
  await p.waitFor((t) => /Name of the draw/.test(t));
  const sent: any[] = [];
  const real = p.win.fetch;
  p.win.fetch = (input: any, init?: any) => { if (String(input).includes("/publish")) sent.push(JSON.parse(init.body)); return real(input, init); };
  p.click('[data-step="6"]');
  await p.waitFor((t) => /Your e-mail/.test(t));
  expect(p.$("select[data-phonecc]")).toBeTruthy();
  for (const [sel, val] of [["#f-email", "boss@acme.com"], ["#f-phone", "98765 43210"]] as const) { const el = p.$(sel); el.value = val; el.dispatchEvent(new p.win.Event("input", { bubbles: true })); }
  p.click("#pub");
  const t0 = Date.now(); while (!sent.length && Date.now() - t0 < 15000) await new Promise((r) => setTimeout(r, 50));
  expect(p.errors).toEqual([]);
  expect(sent[0]?.phone).toBe("+91 98765 43210");
});
