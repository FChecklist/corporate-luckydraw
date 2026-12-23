// Written from the release-safety rule (31 Oct 2026), not from the build code:
//   "A page must never run an old cached script against new HTML."
//   1. In every shipped HTML page, every local script and stylesheet address carries ?v=<the commit that was built> (so a release means new addresses).
//   1b. REG-S1472 (23 Dec 2026): every local picture a page names (icons in <link href>, <img src>) carries ?v=<the commit> too, so new art never sits behind an old cached icon.
//   2. _headers keeps its "/*.js" and "/*.css" no-cache rules and stays within the 100-rule limit. (On the custom domain the zone's Browser Cache TTL replaces a no-cache header with 4 hours, which is why rule 1 is the real protection.)
// The test builds the site itself, then reads what would be uploaded.
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = join(import.meta.dir, "../../..");
const OUT = join(ROOT, "pages/public");
const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));

/** every local (starts with "/") script or stylesheet address in a page, as written, with its query */
const localRefs = (html: string): { url: string; query: string }[] => {
  const out: { url: string; query: string }[] = [];
  for (const m of html.matchAll(/<script\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/gi)) out.push({ url: m[1]!, query: "" });
  for (const m of html.matchAll(/<link\b[^>]*?\bhref\s*=\s*["']([^"']+)["']/gi)) if (/\.css(\?|#|$)/i.test(m[1]!)) out.push({ url: m[1]!, query: "" });
  return out.filter((r) => r.url.startsWith("/") && !r.url.startsWith("//")).map((r) => ({ url: r.url, query: r.url.split("?")[1] ?? "" }));
};
const unversioned = (html: string, commit: string) => localRefs(html).filter((r) => !new URLSearchParams(r.query.split("#")[0]).getAll("v").includes(commit)).map((r) => r.url);
/** every local (starts with "/", not "//") picture address a page names: icons in <link href> and pictures in <img src> */
const localPics = (html: string): { url: string; query: string }[] => {
  const out: string[] = [];
  for (const m of html.matchAll(/<link\b[^>]*?\bhref\s*=\s*["']([^"']+)["']/gi)) out.push(m[1]!);
  for (const m of html.matchAll(/<img\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/gi)) out.push(m[1]!);
  return out.filter((u) => u.startsWith("/") && !u.startsWith("//") && /\.(png|svg|ico|webp|jpe?g|gif)(\?|#|$)/i.test(u)).map((u) => ({ url: u, query: u.split("?")[1] ?? "" }));
};
const unversionedPics = (html: string, commit: string) => localPics(html).filter((r) => !new URLSearchParams(r.query.split("#")[0]).getAll("v").includes(commit)).map((r) => r.url);

describe("a returning visitor never runs an old script on a new page", () => {
  test("the checker itself catches an unversioned reference (so a pass means something)", () => {
    const c = "abc123def456";
    expect(unversioned(`<script src="/site.js"></script>`, c)).toEqual(["/site.js"]);
    expect(unversioned(`<link rel="stylesheet" href="/app.css?v=1">`, c)).toEqual(["/app.css?v=1"]);
    expect(unversioned(`<script src='/x.js?a=1'></script>`, c)).toEqual(["/x.js?a=1"]);
    expect(unversioned(`<script src="/site.js?v=${c}"></script><link rel="stylesheet" href="/app.css?v=${c}">`, c)).toEqual([]);
    expect(unversioned(`<script src="https://static.cloudflareinsights.com/beacon.min.js"></script>`, c)).toEqual([]);
    // REG-S1472: the picture checker catches a fixed ?v=3, a missing ?v and an <img>, and leaves other sites alone
    expect(unversionedPics(`<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/icon-192.png?v=3"><img src="/logo-mark.svg" alt="">`, c)).toEqual(["/favicon.svg", "/icon-192.png?v=3", "/logo-mark.svg"]);
    expect(unversionedPics(`<link rel="icon" href="/favicon.ico?v=${c}"><img src="//cdn.example/x.png"><img src="https://x.example/y.png"><link rel="manifest" href="/manifest.webmanifest">`, c)).toEqual([]);
  });

  test("build, then: no page references a local script or stylesheet without ?v=<this commit>", () => {
    const b = Bun.spawnSync(["bun", "run", join(ROOT, "pages/build.mjs")], { cwd: ROOT, stdout: "pipe", stderr: "pipe" });
    expect(b.exitCode, new TextDecoder().decode(b.stderr)).toBe(0);
    const commit = JSON.parse(readFileSync(join(OUT, "version.json"), "utf8")).commit as string;
    expect(commit).toMatch(/^[0-9a-f]{7,40}$/);
    const pages = walk(OUT).filter((f) => f.endsWith(".html"));
    expect(pages.length).toBeGreaterThan(10);
    const bad: string[] = [];
    let refs = 0;
    for (const f of pages) { const html = readFileSync(f, "utf8"); refs += localRefs(html).length; for (const u of unversioned(html, commit)) bad.push(`${relative(OUT, f)}: ${u}`); }
    expect(refs).toBeGreaterThan(50);
    expect(bad).toEqual([]);

    // REG-S1472: the pictures too (built by the test above; the check runs on the same output)
    const badPics: string[] = [];
    let pics = 0;
    for (const f of pages) { const html = readFileSync(f, "utf8"); pics += localPics(html).length; for (const u of unversionedPics(html, commit)) badPics.push(`${relative(OUT, f)}: ${u}`); }
    expect(pics).toBeGreaterThan(20);
    expect(badPics).toEqual([]);
  }, 60_000); // the test builds the whole site: about 5 s, over the default limit when the suite runs in parallel

  test("_headers keeps its no-cache rules for scripts and styles and stays within Cloudflare Pages' limit of 100 rules (more are silently ignored)", () => {
    const text = readFileSync(join(OUT, "_headers"), "utf8").replace(/\r/g, "");
    const rules = text.split("\n").filter((l) => l.startsWith("/"));
    expect(rules.length).toBeLessThanOrEqual(100);
    expect(text).toMatch(/\n\/\*\.js\n\s+Cache-Control: no-cache/);
    expect(text).toMatch(/\n\/\*\.css\n\s+Cache-Control: no-cache/);
    // the zone's Browser Cache TTL can still replace these on the custom domain: that is why the addresses above carry the commit
  });
});
