// The Corporate Games bar: every PUBLIC page loads gamesbar.js (not the play, console, pay or report pages); the bar lists every game, Bingo is marked as the current one.
// The files themselves are pinned to the canonical copy in brand-site.test.ts.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { Window } from "happy-dom";

const pub = (f: string) => readFileSync(new URL("../public/" + f, import.meta.url), "utf8");
const PUBLIC = ["index", "how-it-works", "guide", "brochure", "about", "contact", "legal", "terms", "refund-policy", "dpa", "subprocessors", "partner", "partner-terms", "helpdesk", "pricing", "privacy", "legal-position", "404"];
const WORK_PAGES = ["z", "zc", "pay", "paylink", "paytest", "report", "signin", "owner-visits", "ai-link"];
const GAMES: [string, string][] = [["tambola", "https://housie.corporatetambola.com/"], ["bingo", "https://luckydraw.corporatetambola.com/"], ["tictactoe", "https://tictactoe.corporatetambola.com/"], ["snakes", "https://snakes.corporatetambola.com/"], ["luck", "https://luck.corporatetambola.com/"], ["draw", "https://home.corporatetambola.com/contact"]];

const load = (w: any) => new Function("window", "document", "location", "String", "Array", "Object", "Math", "Date", "JSON", "RegExp", "Number", "Error", "URL", "setTimeout", "clearTimeout", pub("gamesbar.js"))
  .call(w, w, w.document, w.location, String, Array, Object, Math, Date, JSON, RegExp, Number, Error, URL, setTimeout, clearTimeout); // the page's script, run inside the fake window (it needs the usual built-ins)
describe("the Corporate Games bar", () => {
  test("every public page loads it, no play / console / pay page does, and the build ships it", () => {
    for (const p of PUBLIC) expect([p, /<script src="\/gamesbar\.js\?v=\d+" defer><\/script>/.test(pub(p + ".html"))]).toEqual([p, true]);
    for (const p of WORK_PAGES) expect([p, pub(p + ".html").includes("gamesbar")]).toEqual([p, false]);
    const b = readFileSync(new URL("../../../pages/build.mjs", import.meta.url), "utf8"); expect(b).toContain('"gamesbar.js"'); expect(b).toContain('"gamesbar.css"');
  });
  test("Bingo, Tambola and Lucky Draw entries lead to the console (from=luckydraw); Lucky Draw is this site and is not 'coming soon'; the other games keep their own sites", () => {
    const w = new Window({ url: "https://luckydraw.corporatetambola.com/" }); const d = w.document;
    d.head.innerHTML = ""; d.body.innerHTML = '<main id="main">page</main>';
    load(w);
    const bar = d.querySelector(".cgb")!; expect(bar).toBeTruthy();
    const links = [...bar.querySelectorAll("a[data-game]")] as any[];
    expect([...new Map(links.map((a) => [a.getAttribute("data-game"), a.href])).entries()]).toEqual([
      ["tambola", "https://console.corporatetambola.com/?from=luckydraw&visit=first&demo=tambola"],
      ["bingo", "https://console.corporatetambola.com/?from=luckydraw&visit=first&demo=bingo"],
      ["tictactoe", "https://tictactoe.corporatetambola.com/"], ["snakes", "https://snakes.corporatetambola.com/"], ["luck", "https://luck.corporatetambola.com/"],
      ["draw", "https://luckydraw.corporatetambola.com/"]]);
    expect(bar.querySelector(".cgb-soon")).toBeNull(); expect(bar.textContent).not.toMatch(/coming soon/i);
    const cur = [...bar.querySelectorAll("[aria-current]")] as any[]; expect(cur.length).toBeGreaterThan(0); for (const a of cur) expect(a.getAttribute("data-game")).toBe("draw");
  });
  test("it never says the banned word and never links the old hub", () => {
    const banned = new RegExp(["pri", "vate"].join(""), "i");
    for (const f of ["gamesbar.js", "gamesbar.css"]) { expect(banned.test(pub(f))).toBe(false); expect(pub(f)).not.toContain("games.corporatetambola.com"); }
  });
});
