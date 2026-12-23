// Project: corporate-luckydraw (Corporate Lucky Draw). Version 1.7.1. Change: owner decision of 23 Dec 2026 (answer A), branch
// feat/no-tickbox-confirmations-2026-12-23-luckydraw. Date: 23 Dec 2026.
// Purpose: owner rule "No tick boxes or agree buttons anywhere; only a Terms link", applied to the confirmations in the
// console and the join flow. This guard reads every product script and page under apps/web/public (a vendor folder,
// if one is ever added, is left out: it is not our code) and fails when it finds
//   1. a tick box that asks someone to agree or confirm (a checkbox marked as an agreement box, a required checkbox,
//      or a checkbox whose line talks about agreeing, consent or confirming), or
//   2. agree wording: "I agree", "I accept", "I understand", "I confirm", "I have read and agree", "tick the box",
//      "tick the agreement", "Allow to agree", "agree to join", or a button labelled Accept / Agree / I understand.
// A tick box that is a CHOICE ("Prize given" in the run bar) is not a confirmation and is not
// flagged; whether those choices should also become buttons is an owner question (see the pull request).
// The allow-list below is explicit. Each entry names the file, the exact words, and why they may stay. An entry that
// no longer matches anything fails too, so the list cannot go stale.
// FALSIFIED BY: a tick box or "I agree" line put back in any product file (the checker tests below prove it is caught).
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const PUB = join(import.meta.dir, "../public");
const SKIP_DIRS = new Set(["vendor"]); // third-party code, not product code
const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? (SKIP_DIRS.has(e.name) ? [] : walk(join(d, e.name))) : /\.(js|mjs|html)$/.test(e.name) ? [join(d, e.name)] : []);

/** Agree wording the owner rule forbids on screen. */
const AGREE = [
  /\bI (agree|accept|understand|confirm)\b/i,
  /\bI have read and agree\b/i,
  /\btick (the|this) box\b/i,
  /\btick to (agree|confirm|continue|join)\b/i,
  /\b(un)?ticked agreements?\b|\btick the agreements?\b/i,
  /\bbox ticked\b/i,
  /\bAllow to agree\b|\bagree to join\b/i,
  />\s*(Accept|I agree|Agree|I understand|OK, I understand)\b[^<]{0,40}</,
];
/** A tick box that is a confirmation, not a choice. */
const CONFIRM_BOX = (line: string) =>
  /checkbox/i.test(line) && /data-box|\brequired\b|agree|consent|confirm|understand|\baccept\b/i.test(line);

type Allowed = { file: string; words: string; kind: "payment-consent" | "consent-record-owner-decision"; why: string };
/** The explicit allow-list. Payment consent is the one permanent entry; the rest wait for the owner's answer. */
const ALLOW: Allowed[] = [
  { file: "consent.js", words: 'A: "I am happy for my ID to be used for this game alone, and I know it is deleted within 24 hours of the draw. I understand', kind: "consent-record-owner-decision",
    why: "K4 record wording (the participant notice). Not shown on screen (the screen shows the Terms link line); it must equal apps/edge/src/consent-text.json (apps/edge/test/consent.test.ts). OWNER-DECISION OD-TB-1." },
];
// Payment consent (K3) needs no entry here: in Lucky Draw it reads "You agree to the Terms and the Refund Policy ...", which is
// not agree wording in the first person. It stays exactly as it is (apps/edge/src/pay.ts; owner order: do not touch).

type Hit = { file: string; line: number; text: string; why: "agree-wording" | "confirmation-tick-box" };
/** Every forbidden hit in one file's text. */
export const scan = (file: string, src: string): Hit[] => {
  const out: Hit[] = [];
  src.split(/\r?\n/).forEach((text, i) => {
    if (CONFIRM_BOX(text)) out.push({ file, line: i + 1, text, why: "confirmation-tick-box" });
    else if (AGREE.some((re) => re.test(text))) out.push({ file, line: i + 1, text, why: "agree-wording" });
  });
  return out;
};
const allowedBy = (h: Hit) => ALLOW.find((a) => a.file === h.file && h.why === "agree-wording" && h.text.includes(a.words));

const files = walk(PUB).map((p) => ({ file: relative(PUB, p).replace(/\\/g, "/"), src: readFileSync(p, "utf8") }));

describe("the checker itself (so a pass means something)", () => {
  test("it catches a confirmation tick box and agree wording, and lets a choice box and the Terms line through", () => {
    expect(scan("x.js", `<label><input type="checkbox" data-box="A"> Terms</label>`).map((h) => h.why)).toEqual(["confirmation-tick-box"]);
    expect(scan("x.js", `<input type="checkbox" id="ok" required> Tick to confirm`).length).toBe(1);
    expect(scan("x.js", `"I agree to the rules"`).map((h) => h.why)).toEqual(["agree-wording"]);
    expect(scan("x.js", `'<button>OK, I understand</button>'`).length).toBe(1);
    expect(scan("x.js", `<button id="go">Accept and continue</button>`).length).toBe(1);
    expect(scan("x.js", `d: ["Tick the box and press the confirm button at each step."]`).length).toBe(1);
    expect(scan("x.js", `return x.tick ? "tick the agreement" : ""`).length).toBe(1);
    expect(scan("x.js", `<label class="zc-check"><input type="checkbox" data-given="1"> Prize given</label>`)).toEqual([]);
    expect(scan("x.js", `By continuing, you agree to the <a href="/terms">Terms and Conditions</a>`)).toEqual([]);
    expect(scan("x.html", `<h1>Acceptable use and Legal Disclaimer</h1>`)).toEqual([]);
    expect(scan("x.js", `<button type="button" id="go">Continue</button>`)).toEqual([]);
  });
});

describe("no tick-box confirmations and no agree wording in the product (owner decision 23 Dec 2026, answer A)", () => {
  test("it reads the real product files (console, join, guide, consent)", () => {
    const names = files.map((f) => f.file);
    for (const f of ["zc.js", "z.js", "guide.js", "consent.js", "pack/confirm.js", "pack/runbar.js"]) expect(names).toContain(f);
  });
  test("every hit outside the allow-list fails, with its file and line", () => {
    const bad = files.flatMap((f) => scan(f.file, f.src)).filter((h) => !allowedBy(h)).map((h) => `${h.file}:${h.line} ${h.why}: ${h.text.trim().slice(0, 120)}`);
    expect(bad).toEqual([]);
  });
  test("the allow-list is explicit, documented, and every entry still matches (no stale entries)", () => {
    for (const a of ALLOW) {
      expect(a.why.length).toBeGreaterThan(20);
      const f = files.find((x) => x.file === a.file);
      expect([a.words, !!f && f.src.includes(a.words)]).toEqual([a.words, true]);
    }
    expect(ALLOW.filter((a) => a.kind === "payment-consent")).toEqual([]); // the only kind allowed for good is payment consent; Lucky Draw's K3 needs no entry
    expect(files.find((x) => x.file === "consent.js")!.src).toContain('K3: { A: "You agree to the Terms and the Refund Policy.'); // and it is still there, unchanged
  });
  test("the server's answers when the go-ahead is missing say press the button, never agree; the check itself is unchanged", () => {
    const EDGE = join(import.meta.dir, "../../edge/src");
    const hd = readFileSync(join(EDGE, "helpdesk.ts"), "utf8"), pt = readFileSync(join(EDGE, "partners.ts"), "utf8");
    for (const s of [hd, pt]) expect(s).not.toMatch(/Allow to agree|agree to join/i);
    expect(hd).toContain('if (b?.consent !== true) return json({ error: "Please press Allow to go on.", code: "consent-required" }, 400);');
    expect(pt).toContain('if (b.consent !== true) return json({ error: "Please press the button again to join Refer & earn." }, 400);');
  });
  test("the help that explains a greyed-out button never asks anyone to tick an agreement", () => {
    const g = files.find((f) => f.file === "guide.js")!.src;
    expect(g).not.toContain("data-box");
    expect(g).not.toMatch(/tick the agreement/i);
    expect(g).toContain('d: ["Press the confirm button at each step."]');
    expect(g).toContain('(btns ? "Close" : "Continue")'); // the one acknowledge button of the help dialog says Continue
  });
});
