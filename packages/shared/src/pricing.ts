/**
 * The three cups (owner ruling 3 Dec 2026): Small up to 100 participants, Medium up to 500, Large up to 1,000.
 * [participants, INR price the customer pays, USD price]. No GST is charged (the seller is not registered); GST_ON is the one switch (add GST on top only after reviewing the prices).
 * The pricing page, the pay screen (apps/web/public/common.js TB.PACKS) and this table show the same amounts (test: apps/web/test/cups-same-amounts.test.ts).
 * A game for more than 1,000 participants has no cup price: the pay step asks the organizer to write to the seller.
 */
export const PACKS: ReadonlyArray<readonly [number, number, number]> = [
  [100, 2872, 34], [500, 4872, 67], [1000, 7882, 101],
];
export const GST_ON = false;
export const GST = 0.18;
export type Currency = "INR" | "USD";
const r2 = (x: number) => Math.round(x * 100) / 100;

export function price(pack: number, currency: Currency): { total: number; base: number; tax: number } {
  const p = PACKS.find((x) => x[0] === pack);
  if (!p) throw new RangeError(`unknown pack ${pack}`);
  if (currency === "INR") {
    const tax = GST_ON ? r2(p[1] * GST) : 0;
    return { total: r2(p[1] + tax), base: p[1], tax };
  }
  return { total: p[2], base: p[2], tax: 0 };
}

/** Where brand breaks go by default: near-equal intervals over the 75 calls. */
export function proposeBreakPositions(count: number): number[] {
  if (count <= 0) return [];
  if (count > 3) throw new RangeError("at most 3 brand breaks");
  return ({ 1: [38], 2: [25, 50], 3: [19, 38, 56] } as Record<number, number[]>)[count]!;
}
