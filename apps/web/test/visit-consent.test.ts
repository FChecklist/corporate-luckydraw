// REG-S0521: nothing is stored or sent before OK; Do Not Track is not asked and gets no visitor code.
import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Window } from "happy-dom";

const CODE = readFileSync(join(import.meta.dir, "../public/v.js"), "utf8");
function open(dnt: boolean) {
  const win: any = new Window({ url: "https://example.test/", settings: { disableJavaScriptFileLoading: true } });
  const sent: string[] = [];
  Object.defineProperty(win.navigator, "sendBeacon", { configurable: true, value: (u: string) => { sent.push(u); return true; } });
  if (dnt) Object.defineProperty(win.navigator, "doNotTrack", { configurable: true, value: "1" });
  new Function("window", "document", "location", "navigator", "localStorage", "sessionStorage", "IntersectionObserver", "innerHeight", "innerWidth", "addEventListener", "setInterval", "setTimeout", CODE)(win, win.document, win.location, win.navigator, win.localStorage, win.sessionStorage, class { observe() {} disconnect() {} unobserve() {} }, 800, 400, () => {}, () => 0, () => 0);
  return { win, sent };
}

test("before OK nothing is stored or sent, and the question is on the page", () => {
  const { win, sent } = open(false);
  expect(win.localStorage.length).toBe(0);
  expect(win.document.cookie).toBe("");
  expect(sent).toEqual([]);
  expect(win.document.getElementById("tb-visit-ask").textContent).toContain("Navigation data is collected to improve the games.");
  win.document.querySelector('[data-visit="no"]').click();
  expect(win.document.getElementById("tb-visit-ask")).toBeNull();
  expect(win.localStorage.getItem("tb-visit-choice")).toBe("no");
});

test("with Do Not Track nothing is asked and no visitor code is stored", () => {
  const { win } = open(true);
  expect(win.document.getElementById("tb-visit-ask")).toBeNull();
  expect(win.localStorage.length).toBe(0);
  expect(win.document.cookie).toBe("");
});

// Phone check, 2 Jan 2027: at 360 px the fixed "Notify me" button (pwa.js) sat over "No, thanks". It is hidden while the question is open.
test("the Notify me button never covers the question: hidden until it is answered, on every page that has both", () => {
  const PUB = join(import.meta.dir, "../public"), read = (f: string) => readFileSync(join(PUB, f), "utf8");
  const pages = readdirSync(PUB).filter((f) => f.endsWith(".html") && read(f).includes('src="/pwa.js"') && read(f).includes('src="/v.js"'));
  expect(pages.length).toBeGreaterThan(10);
  for (const f of pages) expect([f, read(f).includes('href="/draw-site.css')]).toEqual([f, true]);
  expect(read("draw-site.css")).toContain("body:has(#tb-visit-ask) #cb-notify{display:none}");
});
