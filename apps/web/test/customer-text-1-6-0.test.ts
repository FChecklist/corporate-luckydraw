// 1.6.0 (2 Dec 2026), audit round 2: the words the owner has ruled out must not be in any text a person is shown, not only on the static pages.
// This test reads the STRINGS (never the comments) of every page script under apps/web/public and every source file under apps/edge/src (messages, e-mail bodies, report text, AI facts),
// and the visible text of every built page, the Trust page and llms.txt. Owner rules, all binding:
//   no we / our / us (the one approved billing sentence excepted)   no erase / erased / erasing / erasure   no "engagement" (it is a game)   no "Rs" with a figure
//   participants, not players   no "100,000"   the only free wording is "Free up to 10 people"   Housie is named "Corporate Housie (Tambola)"
// Plant checks (each was made, shown to fail, then restored; see CHANGELOG 1.6.0): "We could not" in pay.js, "erased" in rights.js, "up to 100,000" in zc.js.
import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { trustHtml, llmsTxt } from "../../edge/src/trust-page";

const ROOT = join(import.meta.dir, "../../..");
const PUB = join(ROOT, "apps/web/public");
const EDGE = join(ROOT, "apps/edge/src");
// Round 3 (audit gaps): the shared packages that draw text for people (beacon: game and console messages, shared: upload messages, billing: invoice text) are read too.
const PKG_DIRS = ["packages/beacon/src", "packages/shared/src", "packages/billing/src"].map((d) => join(ROOT, d));

/** Every string a file contains, outside comments. A template literal gives its own text parts; code inside ${...} is read as code, so a string inside it is found too. */
export function stringsOf(src: string): { line: number; text: string }[] {
  const out: { line: number; text: string }[] = [];
  let i = 0, line = 1, prevSig = "", prevWord = "";
  const n = src.length;
  const REGEX_AFTER = "(,=:[!&|?{};";
  const lex = (inBrace: boolean): void => {
    let depth = 0;
    while (i < n) {
      const c = src[i]!;
      if (c === "\n") { line++; i++; continue; }
      if (c === "/" && src[i + 1] === "/") { while (i < n && src[i] !== "\n") i++; continue; }
      if (c === "/" && src[i + 1] === "*") { const j = src.indexOf("*/", i + 2); const e = j < 0 ? n : j + 2; for (let k = i; k < e; k++) if (src[k] === "\n") line++; i = e; continue; }
      if (c === '"' || c === "'") {
        const start = line; let j = i + 1; let buf = "";
        while (j < n && src[j] !== c && src[j] !== "\n") { if (src[j] === "\\") { buf += src.slice(j, j + 2); j += 2; } else buf += src[j++]; }
        out.push({ line: start, text: buf }); i = j + 1; prevSig = "s"; prevWord = ""; continue;
      }
      if (c === "`") {
        i++; let buf = ""; let start = line;
        while (i < n && src[i] !== "`") {
          if (src[i] === "\\") { buf += src.slice(i, i + 2); i += 2; continue; }
          if (src[i] === "$" && src[i + 1] === "{") { out.push({ line: start, text: buf }); buf = ""; i += 2; lex(true); start = line; continue; }
          if (src[i] === "\n") line++;
          buf += src[i++];
        }
        out.push({ line: start, text: buf }); i++; prevSig = "s"; prevWord = ""; continue;
      }
      if (c === "/" && (prevSig === "" || REGEX_AFTER.includes(prevSig) || prevWord === "return" || prevWord === "typeof")) {
        let j = i + 1, inClass = false;
        while (j < n && src[j] !== "\n") { const d = src[j]!; if (d === "\\") { j += 2; continue; } if (d === "[") inClass = true; else if (d === "]") inClass = false; else if (d === "/" && !inClass) break; j++; }
        i = j + 1; prevSig = "x"; prevWord = ""; continue;
      }
      if (c === "{") depth++;
      if (c === "}") { if (inBrace && depth === 0) { i++; return; } depth--; }
      if (/[A-Za-z_$]/.test(c)) { let j = i; while (j < n && /[\w$]/.test(src[j]!)) j++; prevWord = src.slice(i, j); prevSig = "w"; i = j; continue; }
      if (!/\s/.test(c)) { prevSig = c; prevWord = ""; }
      i++;
    }
  };
  lex(false);
  return out;
}

const APPROVED = "Billing data is kept for audit and tax reasons."; // the one first-person sentence the owner approved (ruling X1)
const FREE_OK = "Free up to 10 people";                              // the only free wording
const HOUSIE = "Corporate Housie (Tambola)";                         // the only way Housie is named

/** The words that must not be in text a person is shown. Returns what was found ("we", "erase", ...). */
export function badWords(text: string): string[] {
  let t = text.split("Housie and Bingo: you must press Claim to win. Only a claim pressed in time is considered. A completed pattern that nobody claims has no winner. Lucky Draw: no claim is needed. The software draws the winners.").join(" ") /* the owner's claim rule, word for word (29 Dec 2026) */.split(APPROVED).join(" ").split(FREE_OK).join(" ").split(HOUSIE).join(" ");
  // names that are not wording: API action names, a form value and the US as a place
  t = t.replace(/(action: ?['"]?|\|)erase\b['"]?/g, " ").replace(/value="erasure"/g, " ");
  const found: string[] = [];
  const tests: [string, RegExp][] = [
    ["we/our/us", /\b(we|our|ours)\b|\b[Uu]s\b/i],
    ["erase", /\b(erase[sd]?|erasing|erasure)\b/i],
    ["engagement", /\bengagements?\b/i],
    ["Rs figure", /\bRs\.?\s?\d/],
    ["players", /\bplayers?\b/i],
    ["100,000", /100,000/],
    ["free", /\bfree\b/i],
    ["Housie/Tambola on its own", /\b(Tambola|Housie)\b/],
  ];
  for (const [name, re] of tests) { const m = re.exec(name === "we/our/us" ? t.replace(/\bUS\b/g, " ") : t); if (m) found.push(`${name}: "${t.slice(Math.max(0, m.index - 30), m.index + m[0].length + 30).replace(/\s+/g, " ")}"`); }
  return found;
}

const SQL_START = /^\s*(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|PRAGMA|WITH|REPLACE)\b/i;
/** A string a person could read: two words. A single word that is itself a ruled-out word ("Players") is read too (see scriptHits). SQL is not read as a sentence, but the quoted text values inside an INSERT or UPDATE are. */
const isSentence = (s: string) => /[A-Za-z]{2,}\s+[A-Za-z]{2,}/.test(s) && !/^\s*(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|PRAGMA|WITH|REPLACE)\b/i.test(s) && !/\b(FROM|JOIN|INTO)\s+\w+\b[^"]*\b(WHERE|ORDER BY|SET|VALUES|ON)\b/.test(s);
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
/** Built bundles (their source is checked where it lives) and the consent boxes (the owner's approved, version-stamped legal sentences, stored by hash). */
const SKIP = /(^|[\\/])(control|reactions|funnel|reportgen|consent)\.js$/;
const rel = (f: string) => f.slice(ROOT.length + 1).replace(/\\/g, "/");

/** The one internal catalogue note that is kept as it is: it is a row of the owner's payment ledger (apps/edge/src/ledger.ts and the applied migration 0020, which a test keeps equal), never shown to a customer. OWNER may change both together with a new migration. */
const INTERNAL_NOTE = "Rs 1 / US$ 1 test payment that buys nothing";
const ONE_WORD = /^\s*[A-Z][A-Za-z']*\s*:?\s*\d*\s*$/;
export function scriptHits(files: string[]): string[] {
  const out: string[] = [];
  for (const f of files) {
    for (const s of stringsOf(readFileSync(f, "utf8"))) {
      const texts = SQL_START.test(s.text) ? [...s.text.matchAll(/'([^']{3,})'/g)].map((m) => m[1]!).filter((t) => t !== INTERNAL_NOTE).filter((t) => /[A-Za-z]{2,}\s+[A-Za-z]{2,}/.test(t)) : isSentence(s.text) ? [s.text] : [];
      for (const t of texts) for (const w of badWords(t)) out.push(`${rel(f)}:${s.line}: ${w}`);
      // a single word shown as a label ("Players", "Players: 5"): erase and free are also API and value names, so they are not read as one-word labels
      if (!texts.length && ONE_WORD.test(s.text)) for (const w of badWords(s.text)) if (!/^(erase|free)/.test(w)) out.push(`${rel(f)}:${s.line}: ${w}`);
    }
  }
  return out;
}

/** What a visitor can read on a page: the page without script, style and comments, plus the value of every attribute that is not a link, a class or an id (content, alt, aria-label, title, placeholder, data-tip, ...). */
const NOT_TEXT = /^(href|src|srcset|class|id|rel|style|action|for|name|d|viewbox|type|target|charset|lang|role|tabindex|data-href|data-t|data-c)$/i;
const visible = (html: string) => {
  const attrs = [...html.replace(/<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>/gi, " ").matchAll(/\s([A-Za-z][\w:-]*)="([^"]*)"/g)].filter((m) => !NOT_TEXT.test(m[1]!)).map((m) => m[2]).join(" ");
  const body = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/<[^>]+>/g, " ");
  return (body + " " + attrs).replace(/&rsquo;|&#8217;/g, "’").replace(/&amp;/g, "&").replace(/&#8377;/g, "₹").replace(/\s+/g, " ");
};
const jsonLdText = (html: string) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]).join(" ");

const PAGE_SCRIPTS = () => readdirSync(PUB).filter((f) => f.endsWith(".js") && !SKIP.test(f)).map((f) => join(PUB, f));
const EDGE_SOURCES = () => walk(EDGE).filter((f) => f.endsWith(".ts"));
const PKG_SOURCES = () => PKG_DIRS.flatMap((d) => walk(d)).filter((f) => f.endsWith(".ts"));
/** Text values (not keys) of a JSON file, as one string each. */
const jsonTexts = (f: string): string[] => { const out: string[] = []; const go = (v: unknown) => { if (typeof v === "string") out.push(v); else if (Array.isArray(v)) v.forEach(go); else if (v && typeof v === "object") Object.values(v).forEach(go); }; go(JSON.parse(readFileSync(f, "utf8"))); return out; };
/** The code of the inline scripts of a page (not the structured data). */
const inlineScripts = (html: string) => [...html.matchAll(/<script(?![^>]*\b(?:src=|type="application\/ld\+json"))[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]!).join("\n");
/** Same as scriptHits, for code held in a string instead of a file. */
function scriptHitsOfText(code: string): string[] {
  const tmp = join(import.meta.dir, "__tmp_inline.ts");
  try { writeFileSync(tmp, code); return scriptHits([tmp]); } finally { try { unlinkSync(tmp); } catch {} }
}

describe("the checker finds what it must (so an empty result means something)", () => {
  test("each ruled-out word is found in a string, and the allowed sentences are not", () => {
    for (const bad of ["We could not open this game", "Your data was erased", "up to 100,000 people", "Your engagement is live", "Rs 500 for the game", "Players never pay", "A free demo", "Build it free", "Tambola rules", "Please write to us", "our payment"]) expect([bad, badWords(bad).length > 0]).toEqual([bad, true]);
    for (const ok of [APPROVED, FREE_OK, `The game is ${HOUSIE}.`, "Payments in US dollars", "{action: 'erase', note}", "pause|resume|stop|erase", 'value="erasure"', "You pay once.", "Participants never pay."]) expect([ok, badWords(ok)]).toEqual([ok, []]);
  });
  test("the reader sees strings and template parts, not comments, and reads code inside ${...}", () => {
    const src = ['// we in a comment', 'const a = "We in a string";', '/* erased in a comment */', 'const b = `Pay ${head("Your players here")} now, we say`;', 'const r = /["\']we/; const c = \'ok\';'].join("\n");
    expect(stringsOf(src).map((s) => s.text)).toEqual(["We in a string", "Pay ", "Your players here", " now, we say", "ok"]);
  });
});

describe("page scripts: no ruled-out word in any text the scripts draw", () => {
  test("every sentence in apps/web/public/*.js (the Terms consent boxes and the built bundles excepted)", () => {
    const files = PAGE_SCRIPTS(); expect(files.length).toBeGreaterThan(25);
    expect(scriptHits(files)).toEqual([]);
  });
  test("the payment and rights screens, named one by one", () => {
    for (const f of ["common.js", "rights.js", "zc.js", "z.js", "site.js"]) expect([f, scriptHits([join(PUB, f)])]).toEqual([f, []]);
  });
});

describe("edge source: no ruled-out word in a message, an e-mail body, the report text or the AI facts", () => {
  test("every sentence in apps/edge/src/**/*.ts", () => {
    const files = EDGE_SOURCES(); expect(files.length).toBeGreaterThan(40);
    expect(scriptHits(files)).toEqual([]);
  });
  test("the e-mail, payment, rights, lifecycle, report and AI files, named one by one", () => {
    for (const f of ["mails.ts", "pay.ts", "rights.ts", "lifecycle.ts", "report-layout.ts", "ai-facts.ts", "ai-link.ts", "ai-functions.ts", "ai-go.ts", "helpdesk.ts", "trust-page.ts"]) expect([f, scriptHits([join(EDGE, f)])]).toEqual([f, []]);
  });
});

describe("round 3: packages, one-word labels, SQL text, JSON, inline scripts and the brochure", () => {
  test("every sentence in packages/beacon, packages/shared and packages/billing (messages, labels, invoice text)", () => {
    const files = PKG_SOURCES(); expect(files.length).toBeGreaterThan(15);
    expect(scriptHits(files)).toEqual([]);
  });
  test("the checker sees a one-word label, SQL text values, a data- attribute and an inline script", () => {
    const hits = scriptHitsOfText('const a = "Players";\nconst b = "Players: 5";\nconst c = "INSERT INTO t(a) VALUES(\'We keep it for you\')";\nconst d = ["erase", "free"];\nconst e = "Participants";\n').map((h) => h.replace(/^.*?:(\d+): ([a-z/]+).*$/, "$1 $2"));
    expect(hits).toEqual(["1 players", "2 players", "3 we/our/us"]);
    expect(badWords(visible('<p data-tip="Players free">x</p>')).length).toBeGreaterThan(0);
    expect(scriptHitsOfText(inlineScripts('<script>var m = "We start soon";</script>'))).not.toEqual([]);
    expect(inlineScripts('<script type="application/ld+json">{"a":"we"}</script><script src="/x.js"></script>')).toBe("");
  });
  test("manifest, storage registry and other JSON in public: no ruled-out word in any text value", () => {
    const files = [...readdirSync(PUB).filter((f) => /\.(json|webmanifest)$/.test(f)).map((f) => join(PUB, f)), join(ROOT, "apps/web/storage-registry.json")];
    expect(files.length).toBeGreaterThan(1);
    const out: string[] = []; for (const f of files) for (const t of jsonTexts(f).filter((v) => v.includes(" "))) for (const w of badWords(t)) out.push(`${rel(f)}: ${w}`);
    expect(out).toEqual([]);
  });
  test("inline scripts of every page: no ruled-out word in a string", () => {
    const out: string[] = [];
    for (const f of readdirSync(PUB).filter((f) => f.endsWith(".html"))) for (const h of scriptHitsOfText(inlineScripts(readFileSync(join(PUB, f), "utf8")))) out.push(f + " " + h);
    expect(out).toEqual([]);
  });
  test("the brochure source (apps/web/tools/brochure-print.html) is clean and has the mark first, and brochure.pdf was made from exactly that file", () => {
    const src = readFileSync(join(ROOT, "apps/web/tools/brochure-print.html"), "utf8");
    expect(badWords(visible(src))).toEqual([]);
    expect(src).toContain("<span>१३९</span>"); expect(src.indexOf("१३९")).toBeLessThan(src.indexOf("<h1>"));
    expect(/\b139\b/.test(visible(src))).toBe(false);
    const sha = createHash("sha256").update(src.replace(/\r\n/g, "\n")).digest("hex");
    expect(readFileSync(join(ROOT, "apps/web/tools/brochure-pdf.sha256"), "utf8").trim()).toBe(sha); // node tools/make-brochure.mjs writes this next to the PDF
  });
});

describe("built pages, the Trust page and llms.txt: only 'Free up to 10 people', participants, Corporate Housie (Tambola), no 100,000", () => {
  test("every .html page and llms.txt (the text a visitor reads and the structured data)", () => {
    const files = readdirSync(PUB).filter((f) => /\.(html|txt)$/.test(f)); expect(files.length).toBeGreaterThan(30);
    const out: string[] = [];
    for (const f of files) {
      const raw = readFileSync(join(PUB, f), "utf8");
      const text = f.endsWith(".html") ? visible(raw) + " " + jsonLdText(raw) : raw;
      for (const w of badWords(text.replace(/hello@corporatetambola\.com|corporatetambola\.com/g, " "))) out.push(`${f}: ${w}`);
    }
    expect(out).toEqual([]);
  });
  test("the Trust page and llms.txt as the edge code builds them", () => {
    expect(badWords(visible(trustHtml()))).toEqual([]);
    expect(badWords(llmsTxt())).toEqual([]);
  });
});
