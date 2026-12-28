// 1.7.2 (work order WO-13, 23 Dec 2026; owner answers A on D-02, D-05, D-06, D-12 and D-16 of the decision pack).
// Project CORP_TAMBOLA (Lucky Draw), version 1.7.2, change ID WO-13, 2026-12-23. Each test below fails on 1.7.1 (commit 5a2326f) and passes on 1.7.2.
//   AUD-LKD-04  Terms 2.1 claimed "up to 3 demo games for one Organizer in 24 hours". The code counts demo games per calendar day (UTC),
//               per organizer account AND per network address (worker.ts, DEMO_PER_DAY), so the sentence was not true. The owner's one
//               line "Free up to 10 people" (D-05 A) is what stays, and it is true: a game for up to DEMO_CAP people is never charged.
//   AUD-LKD-07  Partner terms: the refund line is the owner's one refund sentence (D-06 A), word for word.
//   REG-S1000   The organizer console no longer says "Try it first"; a rehearsal is named as such and is offered after payment.
//   REG-S1360   The footer of every page has no mobile number (D-16 A: the mobile number only on the contact page).
// FALSIFIED BY: the old 2.1 sentence or any "24 hours" demo claim in Terms 2.1; a partner-terms refund line other than the owner sentence;
// "Try it first" in zc.js; a mobile number or a wa.me link inside any page footer, the shared footer of the edge pages or the page builder.
import { describe, expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { DEMO_CAP } from "../../../packages/beacon/src/config";

const ROOT = join(import.meta.dir, "../../..");
const PUB = join(ROOT, "apps/web/public");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
/** The visible words of an HTML piece: no tags, entities for the apostrophe and ampersand turned back, spaces squeezed. */
const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&rsquo;/g, "’").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
/** The owner's one refund sentence (decision pack D-06, answer A, 23 Dec 2026). */
const REFUND = "A cancelled payment comes back as Moneypenny Credits, valid for 365 days; a wrong or double charge is refunded in full.";

describe("AUD-LKD-04: Terms 2.1 says only what the code does", () => {
  const terms = read("apps/web/public/terms.html");
  const s21 = /<section id="payments-what">([\s\S]*?)<\/section>/.exec(terms)![1]!;
  test("2.1 has the owner's line 'Free up to 10 people.' and no demo count or 24-hour window the code does not keep", () => {
    expect(s21).toContain("<p>Free up to 10 people.</p>");
    expect(words(s21)).not.toMatch(/24 hours|demo games|3 demo/);
  });
  test("the line is true in the code: a game for up to 10 people is never charged (DEMO_CAP), at publish time", () => {
    expect(DEMO_CAP).toBe(10);
    const w = read("apps/edge/src/worker.ts");
    expect(w).toContain("const free = !ent && (e.cap <= DEMO_CAP"); // publish: a game of DEMO_CAP people or fewer is paid = free
    expect(w).toContain("export const DEMO_PER_DAY = 3"); // the demo count is per day, by account and network address; the Terms no longer name it
  });
});

describe("AUD-LKD-07: the partner terms carry the owner's refund sentence", () => {
  test("partner-terms.html: the sale stays earned, then the refund sentence word for word; no 'does not give refunds'", () => {
    const t = words(read("apps/web/public/partner-terms.html"));
    expect(t).toContain(`A sale stays as earned if the buyer cancels the game. ${REFUND}`);
    expect(t).not.toMatch(/does not give refunds|do not give refunds/i);
  });
  test("the page builder in tools/ holds the same sentence (it is disabled, but its text must not go back)", () => {
    const m = read("tools/make-legal-pages.mjs");
    expect(m).toContain(`"A sale stays as earned if the buyer cancels the game. ${REFUND}"`);
    expect(m).not.toMatch(/do not give refunds/i);
  });
});

describe("REG-S1000: only 'Free up to 10 people'; a rehearsal is not a free try", () => {
  test("the organizer console (zc.js) never says 'Try it first'; the rehearsal is named and comes after payment", () => {
    const z = read("apps/web/public/zc.js");
    expect(z).not.toContain("Try it first");
    expect(z).toContain("After payment you can run a rehearsal: up to 10 people, no prizes.");
    expect(z.split("<h3>Rehearsal</h3>").length - 1).toBe(2);
  });
});

describe("REG-S1360 with D-16 A: no mobile number in any footer; it stays on the contact page", () => {
  const foot = (html: string) => /<footer class="ck-foot"[\s\S]*?<\/footer>/.exec(html)?.[0] ?? "";
  /** Any phone number (a run of 10 or more digits, or digits split by spaces after a country code) or any WhatsApp link. No real number is written in this file. */
  const PHONE = /wa\.me\/|\(\+\d{1,3}\)\s?\d{4,5}\s?\d{4,5}|\+\d{1,3}\s\d{4,5}\s\d{4,5}|\d{10,}/;
  test("every page footer, the shared footer of the edge pages and the page builder have no mobile number and no WhatsApp link", () => {
    const pages = readdirSync(PUB).filter((f) => f.endsWith(".html"));
    const withFooter = pages.filter((f) => foot(readFileSync(join(PUB, f), "utf8")));
    expect(withFooter.length).toBeGreaterThanOrEqual(20);
    const bad = withFooter.filter((f) => PHONE.test(foot(readFileSync(join(PUB, f), "utf8"))));
    expect(bad).toEqual([]);
    const shell = /SHELL_FOOTER = `([\s\S]*?)`;/.exec(read("apps/edge/src/site-shell.gen.ts"))![1]!;
    expect(shell).toContain('<footer class="ck-foot"');
    expect(shell).not.toMatch(PHONE);
    const py = read("apps/web/tools/site_shell.py"), f = py.slice(py.indexOf("def footer():"), py.indexOf("def ", py.indexOf("def footer():") + 5));
    expect(f).toContain("hello@corporatetambola.com");
    expect(f).not.toMatch(PHONE);
  });
  test("the contact page still gives the number, as a WhatsApp link", () => {
    const c = read("apps/web/public/contact.html");
    expect(c.replace(foot(c), "")).toMatch(/<li><b>Phone:<\/b> <a href="https:\/\/wa\.me\/\d{10,}\?text=/);
  });
});
