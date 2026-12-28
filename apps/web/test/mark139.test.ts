// Owner order (25 Nov 2026): the small mark "१३९" sits at the very top centre of every page, once, with the approved look.
// Scans every page source: the static pages, the pages the edge code builds as HTML strings, the generators, and the pictures drawn as text (SVG banners).
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { BRANDS, DEFAULT_COMPANY, renderInvoiceHtml, splitGst } from "../../../packages/billing/src";
import { trustHtml } from "../../edge/src/trust-page";
import { MARK_EMAIL } from "../../edge/src/mark139";
import { headerHtml, pageHtml, plainToHtml } from "../../edge/src/brand";

const CSS = '.mark139{position:absolute;top:0;left:0;right:0;margin:0;padding:1px 0 0;text-align:center;line-height:1;pointer-events:none;user-select:none;z-index:2147483647;font-family:"Noto Sans Devanagari","Mukta","Nirmala UI","Mangal","Kohinoor Devanagari","Devanagari Sangam MN",sans-serif;font-size:6px;font-weight:700;color:#0B2A6B}\n.mark139 span{display:inline-block;border-bottom:.5px solid #7A1010;padding-bottom:.5px;padding-left:3px;padding-right:3px;background:#FFFAF2;border-radius:2px}';
const DIV = '<div class="mark139 notranslate" lang="hi" translate="no" aria-hidden="true"><span>१३९</span></div>';
const ROOT = join(import.meta.dir, "../../..");
const PUB = join(ROOT, "apps/web/public");
const read = (p: string) => readFileSync(p, "utf8").split(String.fromCharCode(13)).join(""); // a Windows checkout has CRLF line ends; the approved text is compared with LF
const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const count = (s: string, needle: string) => s.split(needle).length - 1;

/** The one rule for a whole page: exactly one mark element, the approved markup and CSS, mark first in the body, style in the head. */
function checkPage(name: string, html: string): void {
  expect((html.match(/class="mark139[ "]/g) ?? []).length, name + ": exactly one mark element").toBe(1);
  expect(count(html, DIV), name + ": approved markup").toBe(1);
  expect(count(html, CSS), name + ": approved CSS, once").toBe(1);
  expect(html.indexOf(CSS), name + ": CSS in the head").toBeLessThan(html.search(/<body/i));
  expect(html, name + ": mark is the first thing in the body").toMatch(new RegExp("<body[^>]*>" + DIV.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
}

describe("the १३९ mark", () => {
  test("the approved values are what the test says they are", () => {
    for (const v of ["#0B2A6B", "#7A1010", "font-size:6px", "font-weight:700", ".5px solid", "padding-bottom:.5px", "position:absolute", "pointer-events:none", "user-select:none"]) expect(CSS).toContain(v);
    expect(DIV).toContain("१३९");
    expect(DIV).toContain('aria-hidden="true"');
  });

  const pages = walk(PUB).filter((f) => f.endsWith(".html"));
  test("there are static pages to scan", () => { expect(pages.length).toBeGreaterThan(30); });
  for (const f of pages) test("static page " + f.slice(PUB.length + 1), () => checkPage(f, read(f)));

  test("the Trust page the edge code builds", () => checkPage("trustHtml()", trustHtml()));
  test("the invoice page the edge code builds", () => checkPage("renderInvoiceHtml()", renderInvoiceHtml({ number: "CB/2026-27/000001", issuedAt: Date.UTC(2026, 9, 1), brand: BRANDS.corporate_luckydraw, company: DEFAULT_COMPANY, draft: false, buyer: { name: "Acme" }, currency: "INR", lines: [{ description: "Draw", quantity: 1, amount: 100 }], tax: splitGst(100, "INR", "27", undefined, true) })));

  for (const f of ["apps/edge/src/admin.ts", "apps/edge/src/people.ts"]) {
    test("HTML strings in " + f, () => {
      const src = read(join(ROOT, f));
      const pagesInSrc = count(src, "<!doctype html");
      expect(pagesInSrc).toBeGreaterThan(0);
      expect(count(src, "${MARK_DIV}"), f + ": one mark per page string").toBe(pagesInSrc);
      expect(count(src, "${MARK_STYLE}"), f + ": one style per page string").toBe(pagesInSrc);
    });
  }
  test("apps/edge/src/mark139.ts holds the approved text", () => {
    const src = read(join(ROOT, "apps/edge/src/mark139.ts"));
    expect(src).toContain(CSS);
    expect(src).toContain(DIV);
  });
  test("the generator and its generated frame carry the approved text", () => {
    const py = read(join(ROOT, "apps/web/tools/site_shell.py"));
    expect(py).toContain(DIV);
    expect(py).toContain("#0B2A6B");
    expect(py).toContain("#7A1010");
    const gen = read(join(ROOT, "apps/edge/src/site-shell.gen.ts"));
    expect(gen).toContain(CSS);
    expect(gen).toContain(DIV);
  });

  test("SVG pictures drawn as text (banners, share cards) carry the mark; icons, logos and favicons do not", () => {
    for (const f of walk(PUB).filter((x) => x.endsWith(".svg"))) {
      const name = f.slice(PUB.length + 1);
      if (/^(favicon|logo)/.test(name) || name.includes("icon")) { expect(read(f), name).not.toContain("१३९"); continue; }
      expect(count(read(f), "१३९"), name).toBe(1);
    }
  });
  // Owner ruling (2 Dec 2026): the mark is Devanagari on every site. A Latin "139" mark is never accepted, in a page, a page string, a generator or a picture.
  test("the mark is Devanagari on every page and source: a Latin 139 mark is refused", () => {
    const LATIN = /class="mark139"[^>]*>\s*<span>\s*139\s*<\/span>|<span>\s*139\s*<\/span>\s*<\/div>/;
    const sources = [...pages, ...walk(join(ROOT, "apps/edge/src")).filter((f) => f.endsWith(".ts")), join(ROOT, "apps/web/tools/site_shell.py"), join(ROOT, "apps/web/tools/make_site.py"), ...walk(PUB).filter((f) => f.endsWith(".svg"))];
    expect(sources.filter((f) => LATIN.test(read(f))).map((f) => f.slice(ROOT.length + 1))).toEqual([]);
    expect(LATIN.test(DIV.replace("१३९", "139"))).toBe(true);
    expect(LATIN.test(DIV)).toBe(false);
    expect(pages.filter((f) => !read(f).includes(DIV)).map((f) => f.slice(PUB.length + 1))).toEqual([]);
  });

  // FINAL owner ruling (2 Dec 2026): "139" is NOT in Latin or any other language, ONLY in Devanagari, on ALL products, e-mail and web pages. It is a STATIC SYMBOL.
  const MARKS = (html: string) => [...html.matchAll(/<div class="mark139[ "][^>]*>\s*<span[^>]*>([^<]*)<\/span>\s*<\/div>/g)].map((m) => m[1]);
  test("on every page the mark is exactly the Devanagari digits and cannot be translated", () => {
    for (const f of pages) { const h = read(f); expect([f.slice(PUB.length + 1), MARKS(h)]).toEqual([f.slice(PUB.length + 1), ["१३९"]]); expect(h.includes('class="mark139 notranslate" lang="hi" translate="no"')).toBe(true); }
    expect(MARKS(trustHtml())).toEqual(["१३९"]);
  });
  test("a mark in Latin or in any other script's digits is refused (the checker itself)", () => {
    for (const bad of ["139", "१३९ 139", "١٣٩", "১৩৯", "௧௩௯", "一三九", "①③⑨"]) expect([bad, MARKS(`<div class="mark139 notranslate" lang="hi" translate="no" aria-hidden="true"><span>${bad}</span></div>`)]).not.toEqual([bad, ["१३९"]]);
    expect(MARKS(DIV)).toEqual(["१३९"]);
  });
  test("every e-mail template carries the mark once, first in the body, Devanagari only, with inline styles and translate=no", () => {
    expect(MARKS(MARK_EMAIL)).toEqual(["१३९"]);
    expect(MARK_EMAIL).toContain('lang="hi" translate="no"'); expect(MARK_EMAIL).toContain('class="mark139 notranslate"'); expect(MARK_EMAIL).toContain('style="'); expect(MARK_EMAIL).toContain("text-align:center");
    for (const [name, html] of [["plainToHtml", plainToHtml("Subject", "Hello. See https://example.test/x", "https://luckydraw.corporatetambola.com")], ["pageHtml", pageHtml("Title", "<tr><td>Row</td></tr>")]] as const) {
      expect([name, MARKS(html)]).toEqual([name, ["१३९"]]);
      expect([name, html.includes(MARK_EMAIL)]).toEqual([name, true]);
      expect([name, /<body[^>]*>\s*<div class="mark139 notranslate"/.test(html)]).toEqual([name, true]);
    }
    expect(headerHtml()).not.toContain("mark139"); // the mark is in the wrapper once, not in the header row too
    // the only place an e-mail body is wrapped is brand.ts, and it uses MARK_EMAIL
    expect(read(join(ROOT, "apps/edge/src/brand.ts"))).toContain("${MARK_EMAIL}");
    const wrappers = walk(join(ROOT, "apps/edge/src")).filter((f) => f.endsWith(".ts") && /<body style="/.test(read(f)) && !read(f).includes("${MARK_DIV}")).map((f) => f.slice(ROOT.length + 1).replace(/\\/g, "/"));
    expect(wrappers).toEqual(["apps/edge/src/brand.ts"]);
  });
  test("the mark is in no translation or language file", () => {
    const files = [...walk(join(ROOT, "apps")), ...walk(join(ROOT, "packages")), ...walk(join(ROOT, "vendor")), ...walk(join(ROOT, "tools"))].filter((f) => !/node_modules/.test(f.replace(/\\/g, "/")));
    const TRANSLATION = /(^|[\/._-])(i18n|l10n|locales?|translations?|lang|languages?|dictionary|dictionaries|messages\.[a-z]{2}|strings\.[a-z]{2})([\/._-]|$)|[\/](en|hi|bn|ta|te|mr|gu|kn|ml|pa|ur)\.(json|js|ts|po|yml|yaml)$/i;
    const tfiles = files.filter((f) => TRANSLATION.test(f.slice(ROOT.length + 1).replace(/\\/g, "/")) && /\.(json|js|ts|po|yml|yaml|txt|csv|xlf|xliff)$/.test(f));
    expect(tfiles.filter((f) => /१३९|139|mark139/.test(read(f))).map((f) => f.slice(ROOT.length + 1))).toEqual([]);
    expect(TRANSLATION.test("apps/web/public/i18n/hi.json")).toBe(true);
    expect(TRANSLATION.test("packages/x/src/locales/en.ts")).toBe(true);
  });
});
