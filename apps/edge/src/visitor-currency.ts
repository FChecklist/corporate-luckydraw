// 1.6.5 (owner, 6 Dec 2026): copied from Corporate Housie 1.17.7 (apps/edge/src/visitor-currency.ts), same rules. The home page and the pricing page show
// prices in the visitor's currency, picked by IP: India -> INR, the rest of the world -> US$ (unknown -> INR). The visitor can switch; the choice is kept
// in this browser (cur.js). The only price list stays packages/shared/src/pricing.ts / TB.PACKS (the Housie table). /pay is not decorated: it goes to the console.
// A per-request nonce is added to these pages' CSP so Cloudflare's injected JavaScript Detections script is not blocked; no inline script of our own is added.

export type Cur = "INR" | "USD";

/** IN -> INR; any real country -> USD; unknown, XX (none) or T1 (Tor) -> INR. 1.6.6 (UAT): a code that is not two letters, such as "A1", is unknown -> INR, the same as the console (functions/_lib/pay-core.ts) and Housie. */
export function currencyByCountry(country: string | null | undefined): Cur {
  const c = String(country || "").trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(c) || c === "XX" || c === "T1") return "INR";
  return c === "IN" ? "INR" : "USD";
}

/** request.cf.country first (Cloudflare's own field), else the CF-IPCountry header. */
export function countryOf(req: Request): string {
  const cf = (req as unknown as { cf?: { country?: unknown } }).cf;
  if (cf && typeof cf.country === "string" && cf.country) return cf.country;
  return req.headers.get("CF-IPCountry") || "";
}

/** The pages that show prices and get the currency meta + nonce: /, /index(.html), /pricing(.html). */
export const PRICE_PAGE = /^\/((index|pricing)(\.html)?)?$/;

/** Adds 'nonce-<n>' to script-src (and to default-src's place if script-src is missing). Nothing else in the policy changes. */
export function cspWithNonce(csp: string, nonce: string): string {
  const tok = `'nonce-${nonce}'`;
  if (/(^|;)\s*script-src\s/.test(csp)) return csp.replace(/((?:^|;)\s*script-src\s+)/, `$1${tok} `);
  return csp.replace(/;?\s*$/, `; script-src 'self' ${tok}`);
}

/** Puts <meta name="tb-cur" content="INR|USD"> right after <head ...>. */
export function withCurrencyMeta(html: string, cur: Cur): string {
  const meta = `<meta name="tb-cur" content="${cur}">`;
  return /<head\b[^>]*>/i.test(html) ? html.replace(/<head\b[^>]*>/i, (m) => m + meta) : meta + html;
}

/** The middleware step for the home and pricing pages: same page, the visitor's currency in a meta tag, a per-request nonce in the CSP, never cached. */
export async function decoratePricePage(req: Request, res: Response, nonce: string): Promise<Response> {
  const url = new URL(req.url);
  if (req.method !== "GET" || !PRICE_PAGE.test(url.pathname) || res.status !== 200 || !/text\/html/i.test(res.headers.get("content-type") || "")) return res;
  const html = withCurrencyMeta(await res.text(), currencyByCountry(countryOf(req)));
  const out = new Response(html, { status: res.status, statusText: res.statusText, headers: res.headers });
  const csp = out.headers.get("Content-Security-Policy");
  if (csp) out.headers.set("Content-Security-Policy", cspWithNonce(csp, nonce));
  out.headers.set("Cache-Control", "no-store");
  out.headers.delete("ETag");
  out.headers.append("Vary", "CF-IPCountry");
  return out;
}

export const newNonce = (): string => { const b = new Uint8Array(16); crypto.getRandomValues(b); return btoa(String.fromCharCode(...b)).replace(/[^A-Za-z0-9]/g, ""); };
