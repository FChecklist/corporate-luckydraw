// 1.6.6 (7 Dec 2026, UAT bug-fix batch on the 1.6.5 base): /cur.js and /cups.js are shipped (they answered 404), the AI size list says US$ not USD,
// country code A1 (unknown) gives INR, the retention table wraps on a 360 px phone.
// FALSIFIED BY (each tried, then restored): cur.js / cups.js removed from the build list; "US$" back to "USD" in ai-link.ts; regex back to [A-Z][A-Z0-9]; retention rule removed from site.css.
import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { currencyByCountry } from "../src/visitor-currency";

const ROOT = join(import.meta.dir, "../../..");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

describe("1.6.6", () => {
  test("after a build, every local script that index.html and pricing.html load exists in pages/public (cur.js and cups.js were missing)", () => {
    const r = Bun.spawnSync([process.execPath, "pages/build.mjs"], { cwd: ROOT, stdout: "pipe", stderr: "pipe" });
    expect(r.exitCode).toBe(0);
    for (const f of ["cur.js", "cups.js"]) expect([f, existsSync(join(ROOT, "pages/public", f))]).toEqual([f, true]);
    for (const page of ["index.html", "pricing.html"]) {
      const h = read("pages/public/" + page);
      for (const m of h.matchAll(/<script[^>]+src="\/([^"?]+\.js)/g)) expect([page, m[1], existsSync(join(ROOT, "pages/public", m[1]!))]).toEqual([page, m[1], true]);
    }
  }, 60000);
  test("the AI size list says US$, not the letters USD (the price code still asks for USD)", () => {
    const l = read("apps/edge/src/ai-link.ts");
    expect(l).toContain("no GST is added / US$): ");
    expect(l).toContain('/ US$ ${price(n, "USD").total}');
    expect(l).not.toMatch(/\/ USD[ )]/);
  });
  test("country A1 (and other letter-digit codes) is unknown, so INR; real countries as before", () => {
    for (const c of ["A1", "a1", "B2", "1A", "T1", "XX", "", "garbage"]) expect([c, currencyByCountry(c)]).toEqual([c, "INR"]);
    expect(currencyByCountry("IN")).toBe("INR"); expect(currencyByCountry("US")).toBe("USD"); expect(currencyByCountry("AE")).toBe("USD");
  });
  test("the retention table has fixed columns and wraps long words (no sideways scroll at 360 px)", () => {
    const css = read("apps/web/public/site.css"); // document.css is linked by no page, so the live rule is in site.css (UAT replica proved it)
    expect(css).toMatch(/\.legal-doc table\.retention\{[^}]*table-layout:fixed/); expect(css).toMatch(/table\.retention td\{[^}]*overflow-wrap:anywhere/);
  });
});
