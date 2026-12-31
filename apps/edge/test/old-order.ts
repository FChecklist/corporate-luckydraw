// TEST FIXTURE ONLY. The game has no checkout of its own (WO-26). Money paid through the old checkout can still be confirmed by Razorpay, invoiced, credited and reported,
// so those tests need a payment that was made before the removal. This writes the payment row the old checkout wrote, and for a confirmation runs the Worker's own `fulfil`.
// It answers no product route: apps/edge/test/wo26-no-own-checkout.test.ts proves with the REAL Worker that these addresses are gone.
import { createHash, createHmac } from "node:crypto";
import { toMinor, type RazorpayConfig } from "../../../packages/billing/src";

/** TEST ONLY: the order call the old checkout made (production code no longer has it), so that the webhook for money paid before the removal stays tested. */
async function createOrder(c: RazorpayConfig, o: { amountMinor: number; currency: string; receipt: string; notes: Record<string, string> }): Promise<{ id: string }> {
  const r = await fetch(`${c.baseUrl ?? "https://api.razorpay.com/v1"}/orders`, { method: "POST", headers: { authorization: "Basic " + Buffer.from(`${c.keyId}:${c.keySecret}`).toString("base64"), "content-type": "application/json" }, body: JSON.stringify({ amount: o.amountMinor, currency: o.currency, receipt: o.receipt.slice(0, 40), notes: o.notes }) });
  const data: any = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data?.error?.description ?? `Razorpay refused the order (${r.status})`);
  return data;
}
import { PACKS, price } from "../../../packages/shared/src/pricing";
import { accountEmail } from "../src/emailkey";
import { helperRefFor } from "../src/helpdesk";
import { ledgerFields, siteOf } from "../src/ledger";
import { txnIdOf } from "../src/ledgerc";
import { testFlag } from "../src/mode";
import { partnerCode, phoneHashFor, refCode } from "../src/partners";
import { PAYER, fulfil, type PayEnv } from "../src/pay";
import { pendingEmail } from "../src/payfirst";

const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });
const spend = async () => true;

export async function oldOrder(req: Request, env: PayEnv, now = Date.now()): Promise<Response | null> {
  const url = new URL(req.url), p = url.pathname;
  if (req.method !== "POST" || (p !== "/api/checkout" && p !== "/api/payments/test" && p !== "/api/payments/verify")) return null;
  const db = env.DB, b: any = await req.json();
  if (p === "/api/payments/verify") {
    if (createHmac("sha256", env.RAZORPAY_KEY_SECRET!).update(`${b.razorpay_order_id}|${b.razorpay_payment_id}`).digest("hex") !== b.razorpay_signature) return json({ error: "bad signature" }, 400);
    await db.prepare("UPDATE payment SET rzp_payment_id=COALESCE(rzp_payment_id,?) WHERE id=?").bind(b.razorpay_payment_id, b.paymentId).run();
    const f = await fulfil(env, b.paymentId, now, spend);
    return "result" in f ? json(f.result) : json({ error: f.error }, f.status);
  }
  let orgId: string | null = null, eid: string | null = null, paidBy: string | null = null, pack = Number(b.pack);
  const key = (req.headers.get("x-organizer") ?? "").trim();
  if (key && typeof b.eid === "string") {
    const k = await db.prepare("SELECT org, kind FROM organizer_key WHERE hash=?").bind(createHash("sha256").update("key|" + key).digest("hex")).first<{ org: string; kind: string }>();
    const g = await db.prepare("SELECT cap FROM engagement WHERE id=?").bind(b.eid).first<{ cap: number }>();
    if (!k || !g) return json({ error: "No such game." }, 404);
    orgId = k.org; eid = b.eid; paidBy = PAYER[k.kind]!; pack = PACKS.find((x) => x[0] >= g.cap)![0];
  }
  const cur = b.currency === "USD" ? "USD" : "INR", pr = price(pack, cur), id = "pay_" + createHash("sha256").update(String(Math.random())).digest("hex").slice(0, 16);
  const first = !b.email && !b.name && !b.org;
  const meta = { org: b.org ?? "", name: b.name || b.org || "", ...(first ? { deferInvoice: true } : {}), country: b.country ?? "IN", taxId: b.taxId ?? "", origin: env.PUBLIC_ORIGIN ?? url.origin, ...(orgId ? { orgId, eid, gameId: eid, paidBy } : {}) };
  const test = (await testFlag(env)) === 1;
  const rzp = !test && env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET ? { keyId: env.RAZORPAY_KEY_ID, keySecret: env.RAZORPAY_KEY_SECRET, baseUrl: env.RAZORPAY_BASE_URL } : null;
  const order = rzp ? await createOrder(rzp, { amountMinor: toMinor(pr.total), currency: cur, receipt: id, notes: { payment_ref: id, txn_id: txnIdOf(id), ...(eid ? { game_id: eid } : {}) } }) : null;
  const ref = (await helperRefFor(db, eid)) ?? refCode(b.ref), bph = partnerCode(b.phone), lf = ledgerFields(siteOf(meta.origin), "game_pack", `pack_${pack}`, orgId);
  await db.prepare("INSERT INTO payment(id,org,email,pack,currency,amount,tax,rzp_order_id,status,created_ms,meta,ref,buyer_phone_hash,is_test,eid,site,product,product_type,product_ref,payer_user,txn_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
    .bind(id, null, first ? pendingEmail(id) : accountEmail(b.email), pack, cur, pr.total, pr.tax, order?.id ?? null, "created", now, JSON.stringify(meta), ref, bph ? await phoneHashFor(env, bph) : null, test ? 1 : 0, eid, lf.site, lf.product, lf.productType, lf.productRef, lf.payerUser, txnIdOf(id)).run();
  if (!order) { const f = await fulfil(env, id, now, spend); return "result" in f ? json({ mode: "test", paymentId: id, result: f.result }) : json({ error: f.error }, f.status); }
  return json({ mode: "razorpay", paymentId: id, razorpay: { keyId: rzp!.keyId, orderId: order.id, amount: toMinor(pr.total), currency: cur } });
}
