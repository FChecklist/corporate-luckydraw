// Owner order, 1 Nov 2026: no street, city, state or pin code anywhere in what ships. Only "India".
import { expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
const ROOT = join(import.meta.dir, "../../..");
const DIRS = ["apps/web/public", "apps/edge/src", "packages", "tools/legal", "apps/web/tools", "config"];
// The place words are built from pieces on purpose: the plain words must not appear anywhere in the repo, even in this test.
const PIECES = [["Gh", "aziabad"], ["Utt", "ar\\s+Prad", "esh"], ["Indira", "puram"], ["Shi", "pra"], ["Krish", "na\\s+Vista"], ["2010", "14"], ["B-", "1105"], ["Sec", "tor\\s+14"], ["Guru", "gram"], ["Gur", "gaon"], ["Gau", "tam\\s+Buddh"], ["Vasun", "dhara"], ["Del", "hi"]];
const BANNED = new RegExp(PIECES.map((p) => p.join("")).join("|"), "i");
const SAMPLES = [["B-", "1105, Shi", "pra Krish", "na Vista"], ["Indira", "puram, Gh", "aziabad"], ["Utt", "ar Prad", "esh, 2010", "14"], ["Guru", "gram, Gur", "gaon, Sec", "tor 14"]].map((p) => p.join(""));
// Owner ruling 3 Dec 2026: the arbitration seat and courts are "New Delhi, India". That is the ONE allowed city mention, only in the terms dispute clause (apps/web/public/terms.html, section 1.5).
const SEAT = ["The seat of the arbitration is New ", "Delhi, India. The courts at New ", "Delhi, India have exclusive jurisdiction."].join("");
const ALLOWED_FILE = "apps/web/public/terms.html";
// The terms source fragment (clause 20.2) carries the same seat and courts in its own words. Allowed only there, only this exact sentence.
const FRAG_SEAT = ["seated in New ", "Delhi, India, in English. Subject to this, the courts at New ", "Delhi, India have exclusive jurisdiction."].join("");
const FRAG_FILE = "tools/legal/terms.frag.html";
const clean = (rel: string, text: string) => (rel === ALLOWED_FILE ? text.split(SEAT).join("") : rel === FRAG_FILE ? text.split(FRAG_SEAT).join("") : text);
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return n === "node_modules" || n === "__pycache__" ? [] : statSync(p).isDirectory() ? walk(p) : /\.(html|js|ts|py|json|md|txt|svg|xml|webmanifest)$/.test(n) ? [p] : []; });
test("no address, city, state or pin code appears in shipped pages, scripts, mail and pdf code, or legal sources", () => {
  const rel = (f: string) => f.slice(ROOT.length + 1).split("\\").join("/");
  const hits = DIRS.flatMap((d) => walk(join(ROOT, d))).filter((f) => BANNED.test(clean(rel(f), readFileSync(f, "utf8"))));
  expect(hits.map((h) => rel(h))).toEqual([]);
}, 60000);
test("the checker itself catches an address", () => {
  for (const s of SAMPLES) expect(BANNED.test(s)).toBe(true);
  expect(BANNED.test("Made in India")).toBe(false);
});
test("the site footer says only India", () => {
  expect(readFileSync(join(ROOT, "apps/web/public/index.html"), "utf8")).toContain("a sole proprietorship in India. GST is not charged.");
});
test("the one allowed city mention is exactly the terms dispute clause, once, and nowhere else", () => {
  const terms = readFileSync(join(ROOT, ALLOWED_FILE), "utf8");
  expect(terms.split(SEAT).length - 1).toBe(1);
  expect(terms).toContain('<section id="terms-law"><h3>1.5 Law and disputes</h3>');
  expect(BANNED.test(clean(ALLOWED_FILE, terms))).toBe(false);
  // planted forms: the same words in any other file, or a second mention in terms.html, are caught
  expect(BANNED.test(clean("apps/web/public/about.html", SEAT))).toBe(true);
  expect(BANNED.test(clean(ALLOWED_FILE, terms + " Based in New " + "Delhi."))).toBe(true);
  expect(BANNED.test("Made in India")).toBe(false);
});
test("the terms fragment may carry the seat only in clause 20.2, once", () => {
  const frag = readFileSync(join(ROOT, FRAG_FILE), "utf8");
  expect(frag.split(FRAG_SEAT).length - 1).toBe(1);
  expect(frag).toContain("20.2 Disputes shall first be raised with the Grievance Officer.");
  expect(BANNED.test(clean(FRAG_FILE, frag))).toBe(false);
  // planted forms: the fragment wording in any other file, or a second mention in the fragment, are caught
  expect(BANNED.test(clean("tools/legal/privacy.frag.html", FRAG_SEAT))).toBe(true);
  expect(BANNED.test(clean(ALLOWED_FILE, FRAG_SEAT))).toBe(true);
  expect(BANNED.test(clean(FRAG_FILE, frag + " Office in New " + "Delhi."))).toBe(true);
});
