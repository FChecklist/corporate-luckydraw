// Round 4 fixes: the e-mail sender carries the product name; the old product name is in no shown text of the player or the bar; the time-zone choices show UTC offsets, not city names.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ZONES } from "../../edge/src/ai-go";

const ROOT = join(import.meta.dir, "../../..");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

describe("sender name", () => {
  test("MAIL_FROM (edge, launch script, code default) is Corporate Lucky Draw and no other game", () => {
    const toml = /^MAIL_FROM = "([^"]+)"/m.exec(read("apps/edge/wrangler.toml"))![1]!;
    const launch = /"MAIL_FROM": "([^"]+)"/.exec(read("pages/launch.py"))![1]!;
    const dflt = /from: env\.MAIL_FROM \?\? "([^"]+)"/.exec(read("apps/edge/src/pay.ts"))![1]!;
    for (const v of [toml, launch, dflt]) { expect(v).toMatch(/^Corporate Lucky Draw </); expect(v.split("<")[0]).not.toMatch(/bingo|tambola|housie/i); }
  });
});
describe("old name", () => {
  test("'Corporate Tambola' is in no page script, style or source comment of this game", () => {
    for (const f of ["apps/web/public/autoupdate.js", "apps/web/public/keep.js", "apps/web/public/z.js", "apps/web/public/gamesbar.js", "apps/edge/src/checkin.ts", "apps/edge/src/worker.ts", "packages/shared/src/audio.ts", "tools/legal/legal-position.frag.html"]) expect([f, /corporate\s+tambola/i.test(read(f))]).toEqual([f, false]);
  });
});
describe("time zones", () => {
  const CITY = /Kolkata|Calcutta|Dubai|London|New[ _]York|Chicago|Denver|Los[ _]Angeles|Delhi|Mumbai|Asia\/|America\/|Europe\//i;
  test("every zone label is a zone name with its UTC offset, never a city", () => {
    for (const z of Object.values(ZONES)) { expect(z.label).not.toMatch(CITY); expect(z.label).toMatch(/UTC/); }
    expect(ZONES.gulf!.label).toBe("Gulf time (UTC+4)");
  });
  test("the console's time label shows an offset, not an IANA city name", () => {
    const zc = read("apps/web/public/zc.js"); expect(zc).not.toMatch(/resolvedOptions\(\)\.timeZone/); expect(zc).toContain("getTimezoneOffset");
  });
  test("'New Delhi, India' appears only in the terms dispute clause among the shown pages", () => {
    for (const f of ["pricing.html", "index.html", "contact.html", "about.html", "privacy.html", "refund-policy.html", "guide.html"]) expect([f, /New Delhi/.test(read("apps/web/public/" + f))]).toEqual([f, false]);
    expect(read("apps/web/public/terms.html")).toContain("New Delhi, India");
  });
});
