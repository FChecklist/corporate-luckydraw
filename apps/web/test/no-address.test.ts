// Owner order, 1 Nov 2026: no street, city, state or pin code anywhere in what ships. Only "India".
import { expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
const ROOT = join(import.meta.dir, "../../..");
const DIRS = ["apps/web/public", "apps/edge/src", "packages", "tools/legal", "apps/web/tools", "config"];
// The place words are built from pieces on purpose: the plain words must not appear anywhere in the repo, even in this test.
const PIECES = [["Gh", "aziabad"], ["Utt", "ar\\s+Prad", "esh"], ["Indira", "puram"], ["Shi", "pra"], ["Krish", "na\\s+Vista"], ["2010", "14"], ["B-", "1105"], ["Sec", "tor\\s+14"], ["Guru", "gram"], ["Gur", "gaon"], ["Gau", "tam\\s+Buddh"], ["Vasun", "dhara"]];
const BANNED = new RegExp(PIECES.map((p) => p.join("")).join("|"), "i");
const SAMPLES = [["B-", "1105, Shi", "pra Krish", "na Vista"], ["Indira", "puram, Gh", "aziabad"], ["Utt", "ar Prad", "esh, 2010", "14"], ["Guru", "gram, Gur", "gaon, Sec", "tor 14"]].map((p) => p.join(""));
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return n === "node_modules" || n === "__pycache__" ? [] : statSync(p).isDirectory() ? walk(p) : /\.(html|js|ts|py|json|md|txt|svg|xml|webmanifest)$/.test(n) ? [p] : []; });
test("no address, city, state or pin code appears in shipped pages, scripts, mail and pdf code, or legal sources", () => {
  const hits = DIRS.flatMap((d) => walk(join(ROOT, d))).filter((f) => BANNED.test(readFileSync(f, "utf8")));
  expect(hits.map((h) => h.replace(ROOT, ""))).toEqual([]);
}, 60000);
test("the checker itself catches an address", () => {
  for (const s of SAMPLES) expect(BANNED.test(s)).toBe(true);
  expect(BANNED.test("Made in India")).toBe(false);
});
test("the site footer says only India", () => {
  expect(readFileSync(join(ROOT, "apps/web/public/index.html"), "utf8")).toContain("a sole proprietorship in India. GST is not charged.");
});
