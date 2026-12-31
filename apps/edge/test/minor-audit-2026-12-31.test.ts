// Project CORP_TAMBOLA (Lucky Draw), audit LKD-13, 31 Dec 2026. Purpose: games that are not paid for must not take the places of a draw that is due.
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { drawTiming } from "../src/lifecycle";
import { DRAW_SCHEMA, drawTick, saveDrawSettings } from "../src/draw";
import { HOUR, W, create, reset, restore, roundMs, startIn, uid } from "./param-harness";

beforeEach(() => reset());
afterEach(restore);

describe("the scheduled draw run", () => {
  test("ten older unpaid games are not picked, so the run looks only at games that can be drawn", async () => {
    for (const s of DRAW_SCHEMA) await W.env.DB.prepare(s).run();
    const ids: string[] = [];
    for (let i = 0; i < 11; i++) {
      const id = uid("LDM");
      expect((await create(undefined, id, { startRound: startIn(-HOUR) + i, callSeconds: 6, cap: 5000 })).status).toBe(200);
      await saveDrawSettings(W.env.DB, id, { winners: 1, prizes: ["Hamper"], mode: "auto", ref: "0" }, roundMs(startIn(-2 * HOUR)));
      // the first ten are unpaid (pack 0); only the last one is paid
      await W.env.DB.prepare("UPDATE engagement SET pack=? WHERE id=?").bind(i < 10 ? 0 : 5000, id).run();
      ids.push(id);
    }
    const seen: string[] = [];
    const now = roundMs(startIn(0)) + 60_000;
    await drawTick(W.env as any, now, async (e) => { seen.push(e.id); return { ...(await drawTiming(W.env as any, e, now)), paused: true }; }); // paused: nothing is drawn, no beacon is fetched
    expect(seen).toEqual([ids[10]!]);
  });
});
