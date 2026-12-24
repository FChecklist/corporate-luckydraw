// Where the one console lives, and which of this game's own payment routes are sent there when PAY_VIA_CONSOLE=1 (docs/PAY_STEP.md, item 4 of "what each game must still do").
// The bridge's own list covers /pay.html, /paylink.html, /paytest.html and the /api/z/<id>/(paylink|order|verify|pay|credit|apply-credit) and /api/(order|verify|credit) routes.
// This game's other routes that start or show a payment are added here. Razorpay's own notice to the game (/api/payments/webhook) is NOT in the list: money already paid must still be recorded.
import { legacyPayRedirect } from "./console-bridge/bridge";
import { PAY_IN_CONSOLE } from "./console-words";
import { isOne } from "./pay-flag";
import { countryOf, currencyByCountry } from "./visitor-currency";
export const CONSOLE_ORIGIN = "https://console.corporatetambola.com";
/** Where the organizer pays for one game: the console. Used for every "pay here" link this game hands out (WO-26). */
export const consolePayUrl = (eid: string): string => `${CONSOLE_ORIGIN}/?game=luckydraw&eid=${encodeURIComponent(eid)}`;
export const LEGACY_PAY_EXTRA: RegExp[] = [
  /^\/(pay|paylink|paytest)$/, // the same pages without .html (Cloudflare Pages serves both spellings)
  /^\/paylink\/.+/, /^\/api\/(checkout|proforma)$/, /^\/api\/payments\/(test|paytest|verify|create|order)$/, /^\/api\/z\/[A-Za-z0-9_-]{4,40}\/pay-with-credit$/, /^\/api\/paylink(\/.*)?$/,
];
/**
 * 1.6.2 (owner rule, 5 Dec 2026; audit S0575 / A-NEW-1001): with the go-live complete (effectiveFlag "1") every old pay page AND every old pay or order route of this game is turned away, fail closed.
 * A page is sent (302) to the console, to the right game when the address names one. A program (/api/...) gets a short, gentle refusal it can show (410), never a redirect to an HTML page.
 * Razorpay's own notice (/api/payments/webhook) is not in any list: money already paid must still be recorded. Null = not a pay route, or the go-live is not complete.
 */
export function legacyPayGate(req: Request, env: { PAY_VIA_CONSOLE?: string; CONSOLE_PUBKEYS?: string } | undefined | null): Response | null {
  const flag = effectiveFlag(env);
  const hit = legacyPayRedirect(req, { flag, consoleOrigin: CONSOLE_ORIGIN, extra: LEGACY_PAY_EXTRA });
  if (!hit) return null;
  const u = new URL(req.url), e = u.searchParams.get("e") || (u.pathname.match(/^\/api\/z\/([^/]+)\//) || [])[1] || "";
  // 1.6.5: the console is told the visitor's currency (India INR, elsewhere USD by IP; shown there as US$), so the host lands on the same currency.
  const cur = currencyByCountry(countryOf(req));
  const to = CONSOLE_ORIGIN + "/?" + (/^[A-Za-z0-9_-]{1,64}$/.test(e) ? "game=luckydraw&eid=" + encodeURIComponent(e) + "&" : "") + "currency=" + cur;
  if (!u.pathname.startsWith("/api/")) return new Response(null, { status: 302, headers: { location: to, "cache-control": "no-store" } });
  return new Response(JSON.stringify({ error: PAY_IN_CONSOLE, code: "pay-in-console", console: to }), { status: 410, headers: { "content-type": "application/json", "cache-control": "no-store" } });
}

// Login is only at home.corporatetambola.com. The old sign-in page is sent there unless it is the console hand-off landing (it carries a one-time ?t= token AND go=console).
export const HOME_ORIGIN = "https://home.corporatetambola.com";

/**
 * GO-LIVE IS ONE STEP (audit M2). Two settings make "the console is the only place to sign in and pay": PAY_VIA_CONSOLE=1 (old pay and login routes go away) and CONSOLE_PUBKEYS (the console's signed notice is accepted).
 * Only one of them set would leave a game that cannot be paid (flag without keys) or that still shows its own pay and sign-in pages (keys without flag). So the redirects use `effectiveFlag`: they switch on only when BOTH are set,
 * and `goLiveState` tells the owner's health check which one is missing (the uptime check fails on a half switch, so it is noticed at once).
 * FREE PATH (1.5.4): keys with PAY_VIA_CONSOLE written as "0" is a declared choice, not a half switch: the console can open free games, nothing is redirected and payment is not switched. Keys with the flag simply left out are still reported.
 */
export function goLiveState(env: { PAY_VIA_CONSOLE?: string; CONSOLE_PUBKEYS?: string; TEST_OPEN_JOIN?: string } | undefined | null): { flag: boolean; keys: boolean; ready: boolean; dark: boolean; freeOnly: boolean; problems: string[] } {
  const flag = isOne(env?.PAY_VIA_CONSOLE), keys = !!(env?.CONSOLE_PUBKEYS && String(env.CONSOLE_PUBKEYS).trim());
  const freeOnly = keys && env?.PAY_VIA_CONSOLE === "0";
  const problems: string[] = [];
  if (flag && !keys) problems.push("PAY_VIA_CONSOLE is on but CONSOLE_PUBKEYS is not set: the console cannot tell this game that a payment was made. Set CONSOLE_PUBKEYS, or switch PAY_VIA_CONSOLE off.");
  if (!flag && keys && !freeOnly) problems.push("CONSOLE_PUBKEYS is set but PAY_VIA_CONSOLE is not 1: this game still shows its own pay and sign-in pages. Set PAY_VIA_CONSOLE=1 (both settings in one step), or PAY_VIA_CONSOLE=0 to open only games for up to 10 people.");
  if (env?.TEST_OPEN_JOIN) problems.push("TEST_OPEN_JOIN is set. It switches off the invitation-only, ID-only rule and is for old tests only. Remove it."); // audit L-1: one dashboard variable must not undo the owner's rule quietly
  return { flag, keys, ready: flag && keys, dark: !flag && !keys, freeOnly, problems };
}
/** The flag value the redirects use: "1" only when the go-live is complete (both settings), otherwise nothing is redirected. */
export const effectiveFlag = (env: { PAY_VIA_CONSOLE?: string; CONSOLE_PUBKEYS?: string } | undefined | null): string | undefined => (goLiveState(env).ready ? "1" : undefined);

/** With the flag on, the old sign-in page goes to home. The hand-off landing keeps working ONLY when it carries the console's one-time token (t = 48 hex letters) AND go=console: any other token belongs to the old e-mail sign-in, which is gone. */
export function signinRedirect(req: Request, flag: string | undefined): Response | null {
  if (flag !== "1") return null;
  const u = new URL(req.url), path = u.pathname.replace(/\/+$/, "");
  if (path !== "/signin.html" && path !== "/signin") return null;
  if (/^[0-9a-f]{48}$/.test(u.searchParams.get("t") ?? "") && u.searchParams.get("go") === "console") return null;
  return new Response(null, { status: 302, headers: { location: HOME_ORIGIN + "/", "cache-control": "no-store" } });
}

/** This game's own sign-in doors: with the flag on every one of them answers 302 to home (nothing is deleted). The console's hand-off (/api/console/*) is not in the list. */
export const LEGACY_LOGIN: RegExp[] = [/^\/api\/start$/, /^\/api\/auth\/(email|google|link|verify|config)$/];
export function legacyLoginRedirect(req: Request, flag: string | undefined): Response | null {
  if (flag !== "1") return null;
  const path = new URL(req.url).pathname.replace(/\/+$/, "");
  if (!LEGACY_LOGIN.some((r) => r.test(path))) return null;
  return new Response(null, { status: 302, headers: { location: HOME_ORIGIN + "/", "cache-control": "no-store" } });
}
