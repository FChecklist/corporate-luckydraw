// 1.5.4: what the organizer page does when the console sends someone for a free game (zc.html?new=1&demo=1, as signin.js builds it after the hand-off).
// FALSIFIED BY: going back to clicking the "demo" button (it is not on this screen), or dropping the people limit of 10 when the demo is off.
import { afterEach, describe, expect, setDefaultTimeout, test } from "bun:test";
import { newWorld, openPage, type Page } from "./harness";

setDefaultTimeout(60_000);
let open: Page[] = [];
afterEach(async () => { for (const p of open) await p.close(); open = []; });

async function arrive(extra: Record<string, string>) {
  const w = newWorld(extra);
  const s = await w.json(await w.api("POST", "/api/start", { email: "boss@acme.com" }));
  const p = await openPage(w.world, { url: "http://localhost/zc.html?new=1&demo=1", html: "zc.html", scripts: ["control.js", "zc.js"], session: { "cbz-org": s.token } });
  open.push(p);
  return { ...w, p };
}
const games = (w: Awaited<ReturnType<typeof arrive>>) => w.world.raw.prepare("SELECT * FROM engagement").all() as Record<string, any>[];

describe("arriving from the console for a free game", () => {
  test("demo switched on: the demo draw for 10 is made without a press", async () => {
    const w = await arrive({ DEMO_GAME: "1" });
    const t0 = Date.now(); while (!games(w).length && Date.now() - t0 < 8000) await new Promise((r) => setTimeout(r, 40));
    expect(games(w).length).toBe(1);
    expect(games(w)[0]!.cap).toBe(10);
    expect(JSON.stringify(games(w)[0])).toContain("Free demo draw");
  });
  test("demo off: the six steps open with 10 people already set, and nothing is made by itself", async () => {
    const w = await arrive({});
    const t = await w.p.waitFor((x) => /Name of the draw/.test(x));
    expect(t).toContain("The free demo is not switched on yet. You can still make a draw for up to 10 people free.");
    w.p.click('[data-step="2"]');
    await w.p.waitFor((x) => /How many people can register/.test(x));
    expect([...w.p.win.document.querySelectorAll("input")].map((i: any) => i.value)).toContain("10");
    expect(games(w).length).toBe(0);
  });
});
