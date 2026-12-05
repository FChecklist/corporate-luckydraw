// 1.6.3 (audit LD162-B2 step 6): the pages a customer opens never speak as "we", "our" or "us"; "US" (the country) is allowed.
// 1.6.4 (owner, 6 Dec): tools/legal/*.frag.html (the drafted Terms, Privacy, Refund and Legal position texts) are in this check too, though not served today.
// FALSIFIED BY: any whole word we / our / us / ours (any case but the exact "US") in apps/web/public/*.html, apps/web/tools/brochure-print.html or tools/legal/*.frag.html.
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const PUB = join(import.meta.dir, "../public");
const LEGAL = join(import.meta.dir, "../../../tools/legal");
const FILES = [...readdirSync(PUB).filter((f) => f.endsWith(".html")).map((f) => join(PUB, f)), join(import.meta.dir, "../tools/brochure-print.html"), ...readdirSync(LEGAL).filter((f) => f.endsWith(".frag.html")).map((f) => join(LEGAL, f))];
describe("no we / our / us on customer pages", () => {
  test("every served page, the brochure print page and the drafted legal texts", () => {
    expect(FILES.filter((f) => f.endsWith(".frag.html")).length).toBe(4);
    const hits: string[] = [];
    for (const f of FILES) readFileSync(f, "utf8").split(/\r?\n/).forEach((t, i) => { for (const m of t.matchAll(/\b(we|our|us|ours|ourselves)\b/gi)) if (m[0] !== "US") hits.push(`${f.split(/[\\/]/).pop()}:${i + 1}:${m[0]}`); });
    expect(hits).toEqual([]);
  });
});
