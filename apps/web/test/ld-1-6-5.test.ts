// 1.6.5 (owner, 6 Dec 2026): prices in the visitor's currency on the pricing page, the Housie 1.17.7 / Bingo 1.8.4 pattern. The Pages middleware writes
// <meta name="tb-cur"> from the IP (apps/edge/test/ld-1-6-5.test.ts proves IN -> INR, US -> USD, unknown -> INR); here the real page reads it, shows the
// 8 sizes from TB.PACKS (exactly the Housie table) in that currency, shows "US$" never "USD", hides the GST note next to US$, lets the organizer switch
// (kept in localStorage) and sends the console the chosen currency. Also the refund draft (Moneypenny Credits) and the dispute clause (New Delhi seat only).
// FALSIFIED BY (each tried, then restored): cur.js ignoring the meta; the switch not written to localStorage; console links without ?currency; a US$ figure
// taken from the rupee column; "USD" as the switch label; the GST note shown next to US$; the old "There is no refund after payment" sentence.
import { afterEach, describe, expect, setDefaultTimeout, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { newWorld, openPage, type Page } from "./harness";

setDefaultTimeout(60_000);
const ROOT = join(import.meta.dir, "../../..");
const PUB = join(import.meta.dir, "../public");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const HOUSIE: number[][] = [[100, 2399, 34], [250, 3499, 51], [500, 4699, 67], [750, 5899, 84], [1000, 7099, 101], [2500, 11799, 169], [5000, 17699, 253], [10000, 29499, 421]];
let open: Page[] = [];
afterEach(async () => { for (const p of open) await p.close(); open = []; });

const withMeta = (cur: string | null, saved?: string) => (win: any, f: string) => {
  if (f !== "keep.js") return;
  if (saved) win.localStorage.setItem("tb-cur", saved);
  if (cur) { const m = win.document.createElement("meta"); m.setAttribute("name", "tb-cur"); m.setAttribute("content", cur); win.document.head.appendChild(m); }
};
async function pricing(cur: string | null, saved?: string) {
  const w = newWorld({ PAY_VIA_CONSOLE: "1" });
  const p = await openPage(w.world, { url: "http://localhost/pricing", html: "pricing.html", scripts: ["common.js", "cur.js", "cups.js"], afterLoad: withMeta(cur, saved) });
  open.push(p);
  return p;
}
const figures = (p: Page) => [...p.win.document.querySelectorAll("tr[data-pack]")].map((r: any) => [Number(r.getAttribute("data-pack")), String(r.querySelector(".amt").textContent)]);
const expectFigures = (p: Page, cur: "INR" | "USD") => expect(figures(p)).toEqual(HOUSIE.map((x) => [x[0], cur === "INR" ? "₹" + x[1]!.toLocaleString("en-IN") : "US$" + x[2]!.toLocaleString("en-US")]));
const consoleLinks = (p: Page) => [...p.win.document.querySelectorAll('a[href^="https://console.corporatetambola.com/"]')].map((a: any) => new URL(String(a.getAttribute("href"))));
const shown = (p: Page) => String(p.win.document.body.textContent).replace(/\s+/g, " ");

describe("pricing page currency (1.6.5)", () => {
  test("TB.PACKS is exactly the Housie table (8 sizes, INR and US$)", () => {
    const packs = JSON.parse(/TB\.PACKS = (\[\[[^;]*\]\]);/.exec(readFileSync(join(PUB, "common.js"), "utf8"))![1]!);
    expect(packs).toEqual(HOUSIE);
  });
  test("US visitor (meta USD): 8 sizes in US$, no 'USD' shown, GST note hidden, console links ?currency=USD", async () => {
    const p = await pricing("USD");
    expectFigures(p, "USD");
    expect(p.win.document.documentElement.classList.contains("cur-USD")).toBe(true);
    expect(shown(p)).not.toContain("USD");
    expect(shown(p)).toContain("Price abroad (US$)");
    expect(String(p.win.document.querySelector("style:last-of-type")?.textContent)).toContain(".cur-USD .inr-only{display:none}");
    expect(p.$(".inr-only").textContent).toContain("GST");
    const ls = consoleLinks(p); expect(ls.length).toBeGreaterThan(0);
    for (const u of ls) expect(u.searchParams.get("currency")).toBe("USD");
  });
  test("India visitor (meta INR) and unknown (no meta): rupees, console links ?currency=INR", async () => {
    for (const m of ["INR", null]) {
      const p = await pricing(m);
      expectFigures(p, "INR");
      expect(p.win.document.documentElement.classList.contains("cur-INR")).toBe(true);
      for (const u of consoleLinks(p)) expect(u.searchParams.get("currency")).toBe("INR");
    }
  });
  test("the organizer can switch: labels '₹ INR' / 'US$', the choice is kept and wins over the IP next time", async () => {
    const p = await pricing("INR");
    expect([...p.win.document.querySelectorAll(".tbcur-b")].map((b: any) => b.textContent)).toEqual(["₹ INR", "US$"]);
    p.click("#tbcur-usd");
    expectFigures(p, "USD");
    expect(p.win.localStorage.getItem("tb-cur")).toBe("USD");
    for (const u of consoleLinks(p)) expect(u.searchParams.get("currency")).toBe("USD");
    const q = await pricing("INR", "USD");
    expectFigures(q, "USD");
  });
  test("home page loads cur.js before cups.js; site.js reads TB.currency and sends the console the currency", () => {
    const html = read("apps/web/public/index.html");
    expect(html.indexOf('<script src="/cur.js" defer></script>')).toBeGreaterThan(-1);
    expect(html.indexOf("/cur.js")).toBeLessThan(html.indexOf("/cups.js"));
    const site = read("apps/web/public/site.js");
    expect(site).toContain("cur: TB.currency()");
    expect(site).toContain("location.href = TB.consolePayUrl(CONSOLE, S.cur)");
  });
  test("TB.consolePayUrl sets one currency parameter", async () => {
    const p = await pricing("INR");
    expect(p.win.TB.consolePayUrl("https://console.corporatetambola.com/", "USD")).toBe("https://console.corporatetambola.com/?currency=USD");
    expect(p.win.TB.consolePayUrl("https://console.corporatetambola.com/?from=x&currency=INR", "USD")).toBe("https://console.corporatetambola.com/?from=x&currency=USD");
  });
});

describe("legal drafts (1.6.5)", () => {
  const refund = read("tools/legal/refund-policy.frag.html");
  test("refund draft: no 'no refund after payment'; Moneypenny Credits, same currency, 365 days", () => {
    expect(refund).not.toMatch(/no refund after payment/i);
    expect(refund).not.toMatch(/no refund is given/i);
    expect(refund).toContain("Moneypenny Credits, in the same currency");
    expect(refund).toContain("valid within 365 days");
    expect(read("tools/make-legal-pages.mjs")).not.toMatch(/there is no refund after payment/i);
    for (const f of ["refund-policy", "terms", "privacy", "legal-position"]) expect(read(`tools/legal/${f}.frag.html`)).not.toMatch(/no refund/i);
    // fix round (audit A step 4): every public page and script, the consent text the server keeps, and the invoice terms
    const pub = (d: string): string[] => readdirSync(join(ROOT, d), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? pub(d + "/" + e.name) : /\.(js|html)$/.test(e.name) ? [d + "/" + e.name] : []);
    const files = [...pub("apps/web/public"), "apps/edge/src/consent-text.json", "packages/billing/src/index.ts"];
    expect(files.length).toBeGreaterThan(40);
    const blunt = /no refunds?|there are no refunds|not refundable|non-refundable/i;
    const hits = files.filter((f) => f !== "packages/billing/src/index.ts" ? blunt.test(read(f)) : blunt.test(read(f).replace(/^\s*(\/\/|\/\*\*?|\*).*$/gm, "")));
    expect(hits).toEqual([]);
    const terms = read("packages/billing/src/index.ts").match(/INVOICE_TERMS[\s\S]*?\];/)![0];
    expect(terms).toContain("US dollars (US$)"); expect(terms).not.toContain("(USD)"); expect(read("apps/edge/src/price-adjust.ts")).toContain('["USD", "US$"]');
    expect(read("apps/web/public/consent.js")).toContain("Moneypenny Credits in the same currency, usable within 365 days.");
    expect(read("apps/edge/src/consent-text.json")).toContain("Moneypenny Credits in the same currency, usable within 365 days.");
    expect(read("tools/legal/terms.frag.html")).toContain("the payment comes back as Moneypenny Credits in the same currency, usable within 365 days.");
  });
  test("dispute clause (documents.ts) names New Delhi as the only seat and courts, with no address", () => {
    const law = /sub\("law", "Law and disputes",\s*"([^"]+)"/.exec(read("vendor/game-core/packages/wording/src/documents.ts"))![1]!;
    expect(law).toContain("The seat of the arbitration is New Delhi, India.");
    expect(law).toContain("The courts at New Delhi, India have exclusive jurisdiction.");
    expect(law).not.toMatch(/Ghaziabad|Noida|Gurgaon|Mumbai|Uttar Pradesh|PIN|\b\d{6}\b|Sector|Road/i);
  });
  test("drafted legal texts speak in the third person and name the payee", () => {
    for (const f of ["refund-policy", "terms", "privacy", "legal-position"]) {
      const t = read(`tools/legal/${f}.frag.html`).replace(/<[^>]*>/g, " ");
      expect(t.match(/\b([Ww]e|[Oo]urs?|us)\b/g) ?? []).toEqual([]);
    }
    expect(refund).toContain("IT Services by Rajat Agarwal");
  });
});

describe("fix round 3 (audit A3)", () => {
  test("every page that loads consent.js asks for the 1.6.5 copy (?v=1.6.5), so no cached 1.6.4 copy is used", () => {
    const pages = readdirSync(PUB).filter((f) => f.endsWith(".html")).filter((f) => readFileSync(join(PUB, f), "utf8").includes("/consent.js"));
    expect(pages.length).toBe(9);
    for (const f of pages) expect([f, readFileSync(join(PUB, f), "utf8").match(/<script src="\/consent\.js[^"]*">/g)]).toEqual([f, ['<script src="/consent.js?v=1.6.5">']]);
  });
  test("no 'tick the box' / 'Please tick' text in any public page, page script or server answer; the refresh line is used instead", () => {
    const all = (d: string): string[] => readdirSync(join(ROOT, d), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? all(d + "/" + e.name) : /\.(js|html)$/.test(e.name) ? [d + "/" + e.name] : []);
    const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    const files = [...all("apps/web/public"), "apps/edge/src/consent.ts", "apps/edge/src/worker.ts"];
    expect(files.filter((f) => /please tick|tick the box|tick both boxes|tick the box below/i.test(strip(read(f))))).toEqual([]);
    expect(read("apps/edge/src/consent.ts")).toContain('CONSENT_REFRESH = "Please refresh this page."');
    expect(read("apps/web/public/site.js")).toContain('setErr("Please refresh this page.")');
  });
});
