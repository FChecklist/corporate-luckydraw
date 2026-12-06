// Owner ruling, 3 Dec 2026: the existing price table (packages/shared/src/pricing.ts) is the ONLY price source. The pricing page and the home page show three cups (100, 250, 500 people,
// 250 "Most chosen") and a "See all sizes" list of every other size; the pay screen (common.js TB.PACKS, read by pay.js and cups.js) and the server charge from the same table.
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PACKS, price } from "../../../packages/shared/src/pricing";

const ROOT = join(import.meta.dir, "../../..");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const TABLE: number[][] = [[100, 2399, 34], [250, 3499, 51], [500, 4699, 67], [750, 5899, 84], [1000, 7099, 101], [2500, 11799, 169], [5000, 17699, 253], [10000, 29499, 421]];
const CUPS = [100, 250, 500];
const nums = (t: string) => Number(t.replace(/[^\d]/g, ""));

/** Rows [participants, rupees] of the cups table and of the size list of a page (the printed, no-script text). */
const rowsOf = (html: string, attr: "data-cups" | "data-sizes"): number[][] => {
  const t = new RegExp(`<table[^>]*${attr}="1"[\\s\\S]*?</table>`).exec(html)?.[0] ?? "";
  return [...t.matchAll(/<tr data-pack="(\d+)">[\s\S]*?<td class="amt">&#8377;([\d,]+)<\/td><\/tr>/g)].map((m) => [Number(m[1]), nums(m[2]!)]);
};
const payPacks = (): number[][] => JSON.parse(/TB\.PACKS = (\[\[[\d, \[\]]*\]\])/.exec(read("apps/web/public/common.js"))![1]!);

describe("cups, size list, pay screen and server show identical table amounts", () => {
  test("the server table is exactly the owner's table and the pay screen's list equals it, rupees and dollars", () => {
    expect(PACKS.map((p) => [...p])).toEqual(TABLE);
    expect(payPacks()).toEqual(TABLE);
    for (const [n, inr, usd] of TABLE) { expect(price(n!, "INR").total).toBe(inr!); expect(price(n!, "USD").total).toBe(usd!); }
  });
  test.each(["apps/web/public/pricing.html", "apps/web/public/index.html"])("%s: three cups 100/250/500 at table prices, the rest in See all sizes at table prices", (f) => {
    const html = read(f);
    expect(rowsOf(html, "data-cups")).toEqual(TABLE.filter((r) => CUPS.includes(r[0]!)).map((r) => [r[0]!, r[1]!]));
    expect(rowsOf(html, "data-sizes")).toEqual(TABLE.filter((r) => !CUPS.includes(r[0]!)).map((r) => [r[0]!, r[1]!]));
    expect(html).toMatch(/<tr data-pack="250"><td>Medium <b>\(Most chosen\)<\/b>/); expect((html.match(/Most chosen/g) ?? []).length).toBe(1);
    expect(html).toContain("<summary>See all sizes</summary>");
  });
  test("more than 10,000 people: a gentle get-in-touch line with no we, our or us; no size above 10,000 is listed", () => {
    for (const f of ["apps/web/public/pricing.html", "apps/web/public/index.html"]) {
      const html = read(f); const line = /<p class="note">(A game for more than 10,000 people[^<]*(?:<a[^>]*>[^<]*<\/a>)?[^<]*)<\/p>/.exec(html)?.[1] ?? "";
      expect(line).toMatch(/get in touch/); expect(line).not.toMatch(/\b(we|our|ours|us)\b/i);
    }
    expect(Math.max(...PACKS.map((p) => p[0]))).toBe(10000);
  });
  test("the page script reads the amounts from TB.PACKS (it holds none), and visitors outside India get the US dollar column", () => {
    const js = read("apps/web/public/cups.js"); expect(js).not.toMatch(/\b(2399|3499|4699|5899|7099|11799|17699|29499)\b/);
    // run it against a fake page for a visitor outside India and one in India
    for (const [tz, want] of [["Asia/Dubai", "usd"], ["Asia/Kolkata", "inr"]] as const) {
      const cells: Record<number, { textContent: string }> = {}; const rows = [...TABLE.map((r) => r[0]!)].map((n) => { const c = { textContent: "" }; cells[n] = c; return { getAttribute: () => String(n), querySelector: () => c }; });
      const heads = [{ textContent: "Price in India (₹)" }];
      const doc = { querySelectorAll: (q: string) => (q.includes("tr[data-pack]") ? rows : heads), addEventListener: () => {} };
      const TB = { PACKS: payPacks() }, TBCUR = { now: () => (tz === "Asia/Kolkata" ? "INR" : "USD") }; // 1.6.5: the currency comes from cur.js (IP or the switch)
      new Function("window", "document", js)({ TB, TBCUR }, doc);
      for (const [n, inr, usd] of TABLE) expect(nums(cells[n!]!.textContent)).toBe(want === "usd" ? usd! : inr!);
      expect(cells[100]!.textContent).toBe(want === "usd" ? "US$34" : "₹" + (2399).toLocaleString("en-IN"));
      expect(heads[0]!.textContent).toBe(want === "usd" ? "Price abroad (US$)" : "Price in India (₹)");
    }
    expect(read("apps/web/public/pricing.html")).toMatch(/common\.js[\s\S]*cups\.js/); expect(read("apps/web/public/index.html")).toContain("/cups.js");
  });
  test("the pay screen offers every table size and sends a game above 10,000 to get in touch, gently", () => {
    const pay = read("apps/web/public/pay.js"); const m = /head\("A custom arrangement is needed", "([^"]+)"\)/.exec(pay)![1]!;
    expect(m).toMatch(/more than 10,000/); expect(m).toMatch(/get in touch/); expect(m).not.toMatch(/\b(we|our|ours|us)\b/i);
  });
  test("the three-price list (2,872 / 4,872 / 7,882) is gone everywhere", () => {
    for (const f of ["apps/web/public/pricing.html", "apps/web/public/index.html", "apps/web/public/common.js", "apps/web/public/site.js", "apps/web/tools/brochure-print.html", "apps/web/tools/make_site.py", "packages/shared/src/pricing.ts", "apps/web/public/partner.html"]) expect([f, /2,?872|4,?872|7,?882/.test(read(f))]).toEqual([f, false]);
  });
});

// Owner ruling 3 Dec 2026: sizes are offered only up to 10,000.
describe("the console offers no size above 10,000", () => {
  const zc = read("apps/web/public/zc.js");
  const LIMITS: number[] = JSON.parse(/const LIMITS = (\[[\d, ]*\])/.exec(zc)![1]!);
  const MAX = Number(/const MAX_SIZE = (\d+)/.exec(zc)![1]);
  test("every chip, as the console writes it, is 10,000 or less", () => {
    expect(LIMITS.map((n) => n.toLocaleString("en-IN"))).toEqual(["10", "50", "100", "500", "1,000", "5,000", "10,000"]);
    expect(Math.max(...LIMITS)).toBe(10000); expect(MAX).toBe(10000);
    for (const bad of ["1,00,000", "100,000", "100000"]) expect([bad, zc.includes(bad)]).toEqual([bad, false]);
  });
  // 1.6.1 (owner rule 5 Dec 2026: a wrong entry is never changed silently): a typed size above the same number is no longer clamped; Save refuses it with
  // "Please recheck" on the size question and sends nothing. The page test is in question-marks.test.ts ("10001 and 99999 ... nothing is saved").
  test("a typed size above the same number is refused at Save, before anything is sent", () => {
    expect(zc).toContain('maxlength="5"');
    expect(zc).toMatch(/else if \(Number\(f\.cap\) > MAX_SIZE\) bad\.push\(\["cap", "Please choose 10,000 people or fewer\. " \+ BIGGER\]\)/);
    const save = zc.slice(zc.indexOf("async function save()"), zc.indexOf("async function save()") + 4000);
    expect(save.indexOf("if (bad.length) throw")).toBeGreaterThan(0);
    expect(save.indexOf("if (bad.length) throw")).toBeLessThan(save.indexOf("await api(")); // refused before any call
    expect(zc).not.toMatch(/Math\.min\(MAX_SIZE/); // no silent clamp left anywhere
  });
  test("a larger group is invited to get in touch, gently, with no we, our or us", () => {
    const line = /const BIGGER = "([^"]+)"/.exec(zc)![1]!;
    expect(line).toMatch(/more than 10,000 people/); expect(line).toMatch(/get in touch/i); expect(line).not.toMatch(/\b(we|our|ours|us)\b/i);
    expect(zc).toContain("${BIGGER}");
  });
});

// Owner word rule: "INR" is written only inside PDFs. No shown page may print it (scripts, comments and attribute values are not shown text; the cups header says "Price in India (₹)").
describe("no shown page prints INR", () => {
  test("every public .html page, once scripts, styles and comments are removed, has no INR", () => {
    const dir = join(ROOT, "apps/web/public");
    const hits: string[] = [];
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".html"))) {
      const shown = readFileSync(join(dir, f), "utf8").replace(/<!--[\s\S]*?-->/g, " ").replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ");
      if (/\bINR\b/.test(shown)) hits.push(f);
    }
    expect(hits).toEqual([]);
  });
});
