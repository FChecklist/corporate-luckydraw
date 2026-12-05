// 1.6.3 (audit LD162-B2 step 6): the pages a customer opens never speak as "we", "our" or "us"; "US" (the country) is allowed.
// tools/legal/*.frag.html are not served (tools/make-legal-pages.mjs refuses to run), so they are outside this check.
// FALSIFIED BY: any whole word we / our / us / ours (any case but the exact "US") in apps/web/public/*.html or apps/web/tools/brochure-print.html.
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const PUB = join(import.meta.dir, "../public");
const FILES = [...readdirSync(PUB).filter((f) => f.endsWith(".html")).map((f) => join(PUB, f)), join(import.meta.dir, "../tools/brochure-print.html")];
describe("no we / our / us on customer pages", () => {
  test("every served page and the brochure print page", () => {
    const hits: string[] = [];
    for (const f of FILES) readFileSync(f, "utf8").split(/\r?\n/).forEach((t, i) => { for (const m of t.matchAll(/\b(we|our|us|ours|ourselves)\b/gi)) if (m[0] !== "US") hits.push(`${f.split(/[\\/]/).pop()}:${i + 1}:${m[0]}`); });
    expect(hits).toEqual([]);
  });
});
