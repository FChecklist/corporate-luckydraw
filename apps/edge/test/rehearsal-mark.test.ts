// Audit round 3: the rehearsal box that opens a rehearsal e-mail must never come before the Devanagari mark (owner order: the mark is first on every page and every e-mail).
import { describe, expect, test } from "bun:test";
import { rehearsalMailWrap, markFirst } from "../src/rehearsal-mail";
import { MARK_EMAIL } from "../src/mark139";
import { pageHtml, plainToHtml } from "../src/brand";

const db: any = { prepare: () => ({ bind: () => ({ first: async () => ({ run_no: 2 }) }) }) };
/** What comes first inside the body of a mail (the mark must be it). */
const firstInBody = (html: string) => html.slice(html.search(/<body[^>]*>/i)).replace(/^<body[^>]*>/i, "");

describe("a rehearsal e-mail keeps the mark first", () => {
  test("a full mail page: the doctype and the body come first, the mark is the first thing in the body, the rehearsal box follows it", async () => {
    const html = plainToHtml("Report", "Your report is ready for game GAME-1-R2.");
    const r = await rehearsalMailWrap(db, "Report", "Report for GAME-1-R2", html);
    expect(r.html!.startsWith("<!doctype html>") || r.html!.startsWith("<!DOCTYPE html>") || r.html!.startsWith("<html")).toBe(true);
    expect(firstInBody(r.html!).startsWith(MARK_EMAIL)).toBe(true);
    expect(r.html!.split(MARK_EMAIL).length - 1).toBe(1);
    expect(r.html!.indexOf("REHEARSAL GAME 2")).toBeGreaterThan(r.html!.indexOf(MARK_EMAIL));
    expect(r.subject).toMatch(/^REHEARSAL GAME 2/); expect(r.text.startsWith("Game ID: GAME-1-R2")).toBe(true);
  });
  test("pageHtml too, and a mail that had no mark gets one, first", async () => {
    const r = await rehearsalMailWrap(db, "Hello", "x GAME-1-R2", pageHtml("Hello", "<tr><td>GAME-1-R2</td></tr>"));
    expect(firstInBody(r.html!).startsWith(MARK_EMAIL)).toBe(true);
    expect(markFirst("<p>no mark</p>", "<div>box</div>")).toBe(MARK_EMAIL + "<div>box</div><p>no mark</p>");
  });
  test("the old order (box before everything) would be caught by the same check", () => {
    const html = plainToHtml("T", "x");
    const bad = "<div>REHEARSAL box</div>" + html;
    expect(bad.startsWith("<!doctype") || bad.startsWith("<html")).toBe(false);
    expect(markFirst(html, "<div>b</div>").indexOf("<div>b</div>")).toBeGreaterThan(html.indexOf(MARK_EMAIL));
  });
});
