// Owner ruling, 3 Dec 2026: the price is the three cups (Small 2,872 / Medium 4,872 / Large 7,882) everywhere. The pricing page, the home page, the brochure, the pay screen
// (apps/web/public/common.js TB.PACKS, which pay.js and site.js read) and the server pay table (packages/shared/src/pricing.ts, which every checkout reads) must show identical amounts.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PACKS, price } from "../../../packages/shared/src/pricing";

const ROOT = join(import.meta.dir, "../../..");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const CUPS = [["Small", 100, 2872], ["Medium", 500, 4872], ["Large", 1000, 7882]] as const;

/** The rows of the price table of a page: [name, participants, rupees]. */
const tableOf = (html: string): [string, number, number][] => {
  const t = /<table class="price">[\s\S]*?<\/table>/.exec(html)?.[0] ?? "";
  return [...t.matchAll(/<tr><td>(Small|Medium|Large)[^<]*(?:<b>[^<]*<\/b>)?<\/td><td>Up to ([\d,]+)<\/td><td>&#8377;([\d,]+)<\/td><\/tr>/g)].map((m) => [m[1]!, Number(m[2]!.replace(/,/g, "")), Number(m[3]!.replace(/,/g, ""))]);
};
/** The pay screen's price list: the array literal in common.js (TB.PACKS = [[participants, INR, USD], ...]). */
const payPacks = (): number[][] => JSON.parse(/TB\.PACKS = (\[\[[\d, \[\]]*\]\])/.exec(read("apps/web/public/common.js"))![1]!);

describe("the three cups are the same on the page, on the pay screen and on the server", () => {
  test("the pricing page, the home page and the brochure source list exactly Small 2,872 / Medium 4,872 / Large 7,882", () => {
    const want = CUPS.map((c) => [...c]);
    for (const f of ["apps/web/public/pricing.html", "apps/web/public/index.html", "apps/web/tools/brochure-print.html"]) expect([f, tableOf(read(f))]).toEqual([f, want]);
  });
  test("the server pay table has exactly the three cups, in rupees", () => {
    expect(PACKS.map((p) => [p[0], p[1]])).toEqual(CUPS.map((c) => [c[1], c[2]]));
    for (const [, n, inr] of CUPS) expect(price(n, "INR")).toEqual({ total: inr, base: inr, tax: 0 });
  });
  test("the pay screen's list (common.js) is identical to the server table, rupees and dollars", () => {
    expect(payPacks()).toEqual(PACKS.map((p) => [...p]));
  });
  test("page, pay and server amounts are identical, size by size", () => {
    const page = tableOf(read("apps/web/public/pricing.html")), pay = payPacks();
    expect(page.length).toBe(PACKS.length); expect(pay.length).toBe(PACKS.length);
    PACKS.forEach(([n, inr, usd], i) => {
      expect([page[i]![1], page[i]![2]]).toEqual([n, inr]);
      expect([pay[i]![0], pay[i]![1], pay[i]![2]]).toEqual([n, inr, usd]);
      expect(price(n, "INR").total).toBe(page[i]![2]);
    });
  });
  test("the old eight-pack amounts are in no page, no pay list and no server table", () => {
    const OLD = /2,?399|3,?499|4,?699|5,?899|7,?099|11,?799|17,?699|29,?499/;
    for (const f of ["apps/web/public/pricing.html", "apps/web/public/index.html", "apps/web/public/common.js", "apps/web/public/site.js", "apps/web/tools/brochure-print.html", "packages/shared/src/pricing.ts", "apps/web/public/llms.txt"]) expect([f, OLD.test(read(f))]).toEqual([f, false]);
  });
  test("the structured data on the home page says the same three prices", () => {
    for (const f of ["apps/web/public/index.html"]) {
      const html = read(f);
      expect(html).toContain('"lowPrice":"2872"'); expect(html).toContain('"highPrice":"7882"'); expect(html).toContain('"offerCount":"3"');
    }
  });
});

// Owner ruling 3 Dec 2026: sizes are offered only up to 10,000. The console draws one chip per number in LIMITS with toLocaleString("en-IN") (so 100000 would show as 1,00,000: a number, not a string, which a text test cannot see).
describe("the console offers no size above 10,000", () => {
  const zc = read("apps/web/public/zc.js");
  const LIMITS: number[] = JSON.parse(/const LIMITS = (\[[\d, ]*\])/.exec(zc)![1]!);
  const MAX = Number(/const MAX_SIZE = (\d+)/.exec(zc)![1]);
  test("every chip, as the console writes it, is 10,000 or less, and 1,00,000 and 100,000 appear nowhere in the console script", () => {
    const chips = LIMITS.map((n) => n.toLocaleString("en-IN"));
    expect(chips).toEqual(["10", "50", "100", "500", "1,000", "5,000", "10,000"]);
    expect(Math.max(...LIMITS)).toBe(10000); expect(MAX).toBe(10000);
    for (const bad of ["1,00,000", "100,000", "100000"]) expect([bad, zc.includes(bad)]).toEqual([bad, false]);
  });
  test("the typed size is capped at the same number, in the field and when saving", () => {
    expect(zc).toContain('maxlength="5"'); expect(zc).toContain("Math.min(MAX_SIZE, Math.floor(Number(v(\"f-cap\")))");
    expect(zc.match(/Math\.min\(MAX_SIZE, f\.cap\)/g)!.length).toBe(2); // create and settings
  });
  test("a larger group is invited to get in touch, gently, with no we, our or us", async () => {
    const line = /const BIGGER = "([^"]+)"/.exec(zc)![1]!;
    expect(line).toMatch(/more than 10,000 people/); expect(line).toMatch(/get in touch/i);
    expect(line).not.toMatch(/\b(we|our|ours|us)\b/i);
    expect(zc).toContain("${BIGGER}"); // it is drawn under the chips
  });
});
