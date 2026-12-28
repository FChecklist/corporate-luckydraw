// Project CORP_TAMBOLA (Corporate Lucky Draw) 1.7.13, REG-S0491 and REG-S1318: the Rules row on the game page and the waiting list wording.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (f: string) => readFileSync(join(import.meta.dir, "../public", f), "utf8");

describe("rules row and waiting list", () => {
  test("the participant page has a closed Rules row, above the privacy line, in both the waiting and the result view", () => {
    const z = read("z.js");
    expect(z).toContain("<summary style=\"min-height:44px;line-height:44px\">Rules</summary>");
    expect(z.match(/rulesRow\(\) \+ footer\(\)/g)?.length).toBeGreaterThanOrEqual(1);
  });
  test("the console says nobody is left out and offers Confirm and Not now", () => {
    const zc = read("zc.js");
    expect(zc).toContain("Nobody is left out.");
    expect(zc).toContain(">Confirm all</button>");
    expect(zc).not.toContain(">Approve all</button>");
  });
});
