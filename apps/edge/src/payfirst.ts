// What is left of the Razorpay-first flow (its order routes were removed, WO-26): payments taken before then may still be confirmed by Razorpay's notice and invoiced.
import type { D1 } from "./worker";

/** What a payment's e-mail holds between the order and the capture: nobody's address, and never the same for two payments (so no two payers can ever be taken for one organizer). */
const PENDING_DOMAIN = "payer.invalid";
export const pendingEmail = (paymentId: string): string => `${paymentId}@${PENDING_DOMAIN}`;
export const isPendingEmail = (e: unknown): boolean => typeof e === "string" && e.toLowerCase().endsWith("@" + PENDING_DOMAIN);

/** A tax invoice is issued by itself this long after the capture when the payer closed the page without sending or skipping. */
export const INVOICE_AFTER_MS = 15 * 60_000;

const stamp = (now: number) => new Date(now).toISOString().replace(/[-:T]/g, "").slice(0, 10); // yyyymmddhh

/** Forgets the counters of earlier days (run by the scheduled tick). */
export async function purgePaytestCounters(db: D1, now: number): Promise<void> {
  try {
    const old = stamp(now - 2 * 86_400_000);
    await db.prepare("DELETE FROM kv WHERE (k>='ptl/h/' AND k<?) OR (k>='ptl/d/' AND k<?)").bind(`ptl/h/${old}`, `ptl/d/${old.slice(0, 8)}`).run();
  } catch { /* the next tick tries again */ }
}
