// Step 12 (audit of 31 Dec 2026): the server answers 403, not 401, for an ended sign-in. The page must say the
// sign-in has run out then, and must not say so for a genuine "your role may not do this".
import { afterEach, expect, setDefaultTimeout, test } from "bun:test";
import { newWorld, openPage, roundAt, T, type Page } from "./harness";

setDefaultTimeout(60_000);
const RUN_OUT = /Your sign-in has run out/;
let open: Page[] = [];
afterEach(async () => { for (const p of open) await p.close(); open = []; });

async function organizer() {
  const w = newWorld();
  const s = await w.json(await w.api("POST", "/api/start", { email: "boss@acme.com" }));
  await w.api("POST", "/api/z", { id: "EXP-1", startRound: roundAt(T) + 1200, callSeconds: 12, cap: 100 }, s.aiKey);
  return { ...w, token: s.token as string };
}
async function page(w: { env: any; now: number }, url: string, key: string) {
  const p = await openPage(w, { url: "http://localhost" + url, html: "zc.html", scripts: ["zgame.js", "control.js", "zc.js"], session: { "cbz-org": key, "cbz-email": "boss@acme.com" } });
  open.push(p); return p;
}

test("an ended key on opening the page: the sign-in screen says why", async () => {
  const o = await organizer();
  const p = await page(o, "/zc.html?e=EXP-1", "cbo_" + "0".repeat(48));
  await p.waitFor((t) => RUN_OUT.test(t));
});

test("the key ends while the page is open: the next action says so, not Not allowed", async () => {
  const o = await organizer();
  const p = await page(o, "/zc.html?e=EXP-1", o.token);
  await p.waitFor((t) => /Name of the draw/.test(t));
  const real = p.win.fetch;
  p.win.fetch = (input: any, init?: any) => real(input, { ...init, headers: { ...(init?.headers ?? {}), "x-organizer": "cbo_" + "0".repeat(48) } });
  p.click("#next");
  await p.waitFor((t) => RUN_OUT.test(t));
  expect(p.text()).not.toContain("Not allowed.");
  expect(p.$("#again")).toBeTruthy();
});

test("a genuine permission refusal does not claim the sign-in ran out", async () => {
  const o = await organizer();
  const p = await page(o, "/zc.html?e=EXP-1", o.token);
  await p.waitFor((t) => /Name of the draw/.test(t));
  const real = p.win.fetch;
  p.win.fetch = async (input: any, init?: any) => (init?.method && init.method !== "GET" ? new Response(JSON.stringify({ error: "Not allowed." }), { status: 403, headers: { "content-type": "application/json" } }) : real(input, init));
  p.click("#next");
  await p.waitFor((t) => /Not allowed\./.test(t));
  expect(p.text()).not.toMatch(RUN_OUT);
});
