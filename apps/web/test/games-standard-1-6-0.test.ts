// 1.6.0 (2 Dec 2026): Lucky Draw brought to the Corporate Games standard (ops-register pending.csv G-1, G-2, G-3, G-4, G-8, G-9, G-10, B-F2; BOSS-PROMPT section 12 rulings X1-X8).
// Each test fails on the 1.5.6 files and passes on 1.6.0 (plant-checked: see the 1.6.0 notes in CHANGELOG.md). Static pages only: the organizer and player apps (zc.js, z.js, ...) are drawn by script and are not scanned here.
import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { trustHtml, llmsTxt } from "../../edge/src/trust-page";
import RELEASES from "../../edge/src/releases.json";

const ROOT = join(import.meta.dir, "../../..");
const PUB = join(ROOT, "apps/web/public");
const read = (f: string) => readFileSync(join(PUB, f), "utf8");
const PAGES = ["index", "how-it-works", "guide", "brochure", "organizer-guide", "404", "offline", "about", "contact", "pricing", "legal", "terms", "privacy", "legal-position", "dpa", "subprocessors", "refund-policy", "partner-terms", "partner", "helpdesk", "trust"].map((p) => p + ".html");
/** What a visitor can read: the page without script, style and comments, plus the text of meta tags and labels. */
const visible = (html: string) => {
  const attrs = [...html.matchAll(/(?:content|alt|aria-label|title|placeholder)="([^"]*)"/g)].map((m) => m[1]).join(" ");
  const body = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/<[^>]+>/g, " ");
  return (body + " " + attrs).replace(/&rsquo;|&#8217;/g, "’").replace(/&amp;/g, "&").replace(/&#8377;/g, "₹").replace(/\s+/g, " ");
};
const APPROVED = "Billing data is kept for audit and tax reasons."; // one of the three sentences the owner approved in first person (ruling X1)
const all = PAGES.map((f) => [f, visible(read(f)).split(APPROVED).join("")] as const);
const hits = (re: RegExp) => all.filter(([, t]) => re.test(t)).map(([f]) => f);
const CONSOLE = (g: string) => `https://console.corporatetambola.com/?from=luckydraw&amp;visit=first&amp;demo=${g}`;
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return n === "node_modules" ? [] : statSync(p).isDirectory() ? walk(p) : [p]; });

describe("G-1 legal links: the consent line points at this game's own legal addresses", () => {
  test("consent.js links to luckydraw.corporatetambola.com/terms, /privacy and /terms#game-rules (not the shorter shared home page terms) and the terms page has the anchors", () => {
    const c = read("consent.js");
    expect(c).toContain('const DOC = "https://luckydraw.corporatetambola.com"');
    expect(c).not.toContain("home.corporatetambola.com/terms");
    for (const l of ["${DOC}/terms#terms", "${DOC}/privacy#privacy", "${DOC}/terms#game-rules"]) expect(c).toContain(l);
    const t = read("terms.html");
    for (const id of ["terms", "payments", "privacy", "game-rules"]) expect(t).toContain(`<h2 id="${id}">`);
  });
  test("the legal pages are real pages with their own text (not a link to a missing page)", () => {
    for (const f of ["terms", "privacy", "legal-position", "dpa", "subprocessors", "refund-policy"]) expect([f, visible(read(f + ".html")).length > 1500]).toEqual([f, true]);
  });
});

describe("G-3 free wording: only 'Free up to 10 people', and the buttons lead to the console", () => {
  test("none of the old variants is on any page", () => {
    expect(hits(/Try a free (game|draw)|Free demo|free demo|Try it first|up to 20 people|Rs 0|demo for 10 people|Demo game|Lucky Draw demo|Free game for 10/)).toEqual([]);
  });
  test("the menu entry, the hero button and the footer link say it and go to the console", () => {
    const idx = read("index.html");
    expect(idx).toContain(`<a class="ck-btn main" href="${CONSOLE("luckydraw")}">Free up to 10 people</a>`);
    const buttons = [...idx.matchAll(/<a[^>]*href="([^"]*)"[^>]*>Free up to 10 people<\/a>/g)].map((m) => m[1]); // every such link on the home page, in the menu, the hero, the bands and the footer
    expect(buttons.length).toBeGreaterThanOrEqual(3); expect([...new Set(buttons)]).toEqual([CONSOLE("luckydraw")]);
    for (const f of PAGES.filter((p) => p !== "trust.html" || true)) {
      const h = read(f); if (!h.includes('class="ck-nav"')) continue;
      expect([f, h.includes(`<a href="${CONSOLE("luckydraw")}" class="demo">Free up to 10 people</a>`)]).toEqual([f, true]);
      expect([f, h.includes(`<li><a href="${CONSOLE("luckydraw")}">Free up to 10 people</a></li>`)]).toEqual([f, true]);
    }
  });
});

describe("G-4 no size boast", () => {
  test("no '100,000' on any page, in the Trust page or in llms.txt", () => {
    expect(hits(/100,000/)).toEqual([]);
    expect(trustHtml()).not.toContain("100,000"); expect(llmsTxt()).not.toContain("100,000");
  });
});

describe("G-8 words: no we/our/us, no erase, no engagement, no Rs, no age line, no 'not allowed'", () => {
  test("no 'we', 'our' or 'us' on a page or in llms.txt", () => {
    expect(hits(/\b(We|we|Our|our|Us|us|ours|We['’](ll|ve|re))\b/)).toEqual([]);
    expect(llmsTxt().match(/\b(We|we|our|Our|us)\b/g)).toBeNull();
    expect(read("llms.txt").match(/\b(We|we|our|Our|us)\b/g)).toBeNull();
  });
  test("no 'erase' and no 'engage / engagement' on a page", () => {
    expect(hits(/\b[Ee]ras(e|ed|es|ing)\b/)).toEqual([]);
    expect(hits(/\b[Ee]ngag(e|ed|es|ing|ement|ements)\b/)).toEqual([]);
  });
  test("money is written with the rupee sign, never 'Rs'", () => { expect(hits(/\bRs\b/)).toEqual([]); });
  test("the guide says 'Please check the rules of your country or state first' and has no age line; the terms say 'outside these terms'", () => {
    const g = visible(read("guide.html")); expect(g).toContain("Please check the rules of your country or state first."); expect(g).not.toMatch(/You must check|18 or older/);
    expect(visible(read("terms.html"))).not.toMatch(/not allowed/);
  });
});

describe("B-F2 game lists: only Housie (Tambola), Bingo and Lucky Draw, each through the console", () => {
  test("the footer list on every page", () => {
    for (const f of PAGES) {
      const h = read(f); if (!h.includes("<h2>The games</h2>")) continue;
      const foot = /<h2>The games<\/h2><ul>[\s\S]*?<\/ul>/.exec(h)![0];
      for (const g of ["tambola", "bingo", "luckydraw"]) expect([f, foot.includes(CONSOLE(g))]).toEqual([f, true]);
      for (const bad of ["tictactoe.", "snakes.", "luck.corporatetambola", "Tic Tac Toe", "Snakes", "Luck by Chance", "ask for it", "housie.corporatetambola.com"]) expect([f, bad, foot.includes(bad)]).toEqual([f, bad, false]);
      expect(foot).toContain("Corporate Housie (Tambola)");
    }
  });
  test("gamesbar.js is loaded with ?v=6 on every page that has it, and the bar is the shared canonical copy (v6): same bytes as Housie and Bingo", () => {
    for (const f of readdirSync(PUB).filter((x) => x.endsWith(".html"))) { const h = read(f); if (h.includes("gamesbar.js")) expect([f, /<script src="\/gamesbar\.js\?v=6" defer><\/script>/.test(h)]).toEqual([f, true]); }
    const sha = (f: string) => createHash("sha256").update(read(f).split(String.fromCharCode(13)).join("")).digest("hex");
    expect(sha("gamesbar.js")).toBe("bb18b686ffe41feab374b94c472ed1de45790d5de55ce5404ac29114e20cc8a5");
    expect(sha("gamesbar.css")).toBe("d65bc37004de56b0bc1511b21116ccadf36bff27e0fcdb4f0301623d66976355");
  });
});

describe("G-10 prices: the owner's three cups, no old 8-pack, no festive banner", () => {
  test("pricing and home show Small 2,399 / Medium 3,499 / Large 4,699 and no amount outside the table", () => {
    const p = visible(read("pricing.html")); for (const s of ["2,399", "3,499", "4,699", "Most chosen", "See all sizes"]) expect(p).toContain(s);
    const i = visible(read("index.html")); for (const s of ["2,399", "3,499", "4,699"]) expect(i).toContain(s);
    for (const f of ["pricing.html", "index.html", "brochure.html", "partner.html"]) expect([f, /2,872|4,872|7,882/.test(visible(read(f)))]).toEqual([f, false]); // the removed three-price list
    expect(hits(/Festive offer|50% off/)).toEqual([]);
  });
});

describe("G-9 the footer tracks the version, and the buttons and movement are gentle", () => {
  test("the footer of every page says 'Version X, released D Mon YYYY' with X = version.json = the newest release", () => {
    const v = JSON.parse(readFileSync(join(ROOT, "version.json"), "utf8")).version as string;
    expect((RELEASES as any[])[0].version).toBe(v);
    const pages = walk(PUB).filter((f) => f.endsWith(".html"));
    let n = 0;
    for (const f of pages) {
      const m = /<p class="ck-version" id="siteVersion">([^<]*)<\/p>/.exec(readFileSync(f, "utf8")); if (!m) continue; n++;
      expect([f.slice(PUB.length + 1), m[1]!.startsWith(`Version ${v}, released `)]).toEqual([f.slice(PUB.length + 1), true]);
    }
    expect(n).toBeGreaterThan(20);
    expect(trustHtml()).toContain(`Version ${v}, released `);
  });
  test("every button is at least 44 px high and the style sheet respects prefers-reduced-motion", () => {
    const css = read("app.css");
    for (const sel of [".btn{", ".btn.ghost{", ".btn.sm{"]) { const line = css.split("\n").find((l) => l.startsWith(sel)) ?? ""; expect([sel, Number(/min-height:(\d+)px/.exec(line)?.[1] ?? 0) >= 44]).toEqual([sel, true]); }
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\{[^}]*animation:none!important/);
  });
});

describe("X8 the address: only 'India' on every built page, the Trust page and llms.txt", () => {
  // The place words are built from pieces on purpose: the plain words must not appear anywhere in the repo, even in this test.
  const PIECES = [["Gh", "aziabad"], ["Utt", "ar\\s+Prad", "esh"], ["Indira", "puram"], ["Shi", "pra"], ["Krish", "na\\s+Vista"], ["B-", "1105"], ["\\b2010", "14\\b"], ["Gau", "tam\\s+Buddh"], ["Vasun", "dhara"], ["Sec", "tor\\s+14"], ["Guru", "gram"], ["Gur", "gaon"]];
  const BAD = new RegExp(PIECES.map((p) => p.join("")).join("|"), "i");
  const SAMPLES = [["B-", "1105, Shi", "pra Krish", "na Vista"], ["Indira", "puram, Gh", "aziabad"], ["Utt", "ar Prad", "esh, 2010", "14"], ["Guru", "gram, Gur", "gaon, Sec", "tor 14"]].map((p) => p.join(""));
  test("no page, script, style sheet, text file or manifest under apps/web/public names a street, building, town, state or pin code", () => {
    const files = walk(PUB).filter((f) => /\.(html|js|mjs|css|txt|json|webmanifest|svg|xml)$/.test(f));
    expect(files.length).toBeGreaterThan(80);
    expect(files.filter((f) => BAD.test(readFileSync(f, "utf8"))).map((f) => f.slice(PUB.length + 1))).toEqual([]);
  });
  test("the pages the edge code builds (Trust page, llms.txt) and every edge source file are clean; the footer says only India", () => {
    expect(BAD.test(trustHtml())).toBe(false); expect(BAD.test(llmsTxt())).toBe(false);
    const src = walk(join(ROOT, "apps/edge/src")).filter((f) => /\.(ts|json)$/.test(f));
    expect(src.filter((f) => BAD.test(readFileSync(f, "utf8")))).toEqual([]);
    expect(read("index.html")).toContain("a sole proprietorship in India. GST is not charged.");
  });
  test("the checker itself catches an address", () => {
    for (const s of SAMPLES) expect(BAD.test(s)).toBe(true);
  });
});
