// A tab opened from the console holds its own short-lived key: the sign-in kept on the device is neither replaced nor erased by it.
// FALSIFIED BY: signin.js storing the hand-off key with CTK.set; keep.js reading the device key in a console tab; signOut or remove clearing the device store there.
import { afterEach, expect, setDefaultTimeout, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newWorld, openPage, type Page } from "./harness";
import { makeKeyPair, signAssertion, type Payload } from "../../edge/src/console-bridge/assertion";

setDefaultTimeout(60_000);
const EMAIL = "demo5@demo-test.invalid", OLD_KEY = "cbk_" + "0".repeat(48);
let open: Page[] = [];
afterEach(async () => { for (const p of open) await p.close(); open = []; });
const sha = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))), (b) => b.toString(16).padStart(2, "0")).join("");

test("the hand-off page keeps its key in this tab only; the device's own sign-in stays", async () => {
  const kp = await makeKeyPair();
  const w = newWorld({ CONSOLE_PUBKEYS: "k1:" + kp.publicB64u, PAY_VIA_CONSOLE: "0", PUBLIC_ORIGIN: "http://localhost" });
  const iat = Math.floor(w.world.now / 1000);
  const a = await signAssertion({ v: 1, kid: "k1", aud: "http://localhost", sub: await sha("email|" + EMAIL), act: "session", jti: "tab-" + "1".repeat(16), iat, exp: iat + 60, em: EMAIL } as Payload, kp.privateKey);
  const key = (await w.json(await w.api("POST", "/api/console/session", { assertion: a, create: true }))).organizer.key as string;
  const u = new URL((await w.json(await w.api("POST", "/api/console/handoff", { target: "new" }, key))).url);
  const p = await openPage(w.world, { url: "http://localhost" + u.pathname + u.search, html: "signin.html", scripts: ["signin.js"], session: {} });
  open.push(p);
  p.win.localStorage.setItem("cbz-org", OLD_KEY);
  p.click("#go");
  const t0 = Date.now(); while (!p.win.sessionStorage.getItem("cbz-org") && Date.now() - t0 < 8000) await new Promise((r) => setTimeout(r, 40));
  expect(p.win.sessionStorage.getItem("cbz-org")).toMatch(/^cbk_[0-9a-f]{48}$/);
  expect(p.win.sessionStorage.getItem("cbz-tab")).toBe("1");
  expect(p.win.localStorage.getItem("cbz-org")).toBe(OLD_KEY);
});

test("keep.js: a console tab reads only its own key; clearing or signing out there leaves the saved key; a new sign-in ends the mark", () => {
  const src = readFileSync(join(import.meta.dir, "../public/keep.js"), "utf8");
  const store = (o: Record<string, string>) => ({ getItem: (k: string) => (k in o ? o[k] : null), setItem: (k: string, v: string) => { o[k] = v; }, removeItem: (k: string) => { delete o[k]; } });
  const boot = (local: Record<string, string>, session: Record<string, string>) => { const win: any = {}; new Function("window", "localStorage", "sessionStorage", src)(win, store(local), store(session)); return win.CTK; };

  let local: Record<string, string> = { "cbz-org": "mine", "cbz-alt": "alt", tb_org_token: "t" }, session: Record<string, string> = { "cbz-org": "console", "cbz-tab": "1" };
  let k = boot(local, session);
  expect([k.get("cbz-org"), k.get("cbz-alt")]).toEqual(["console", null]);
  k.set("cbz-org", ""); // a refused console key is cleared
  expect([k.get("cbz-org"), local["cbz-org"]]).toEqual(["", "mine"]);
  k.set("cbz-org", "typed"); // a real sign-in in this tab is kept on the device, as always
  expect([local["cbz-org"], session["cbz-tab"], k.get("cbz-org")]).toEqual(["typed", undefined, "typed"]);

  local = { "cbz-org": "mine", "cbz-alt": "alt", tb_org_token: "t" }; session = { "cbz-org": "console", "cbz-tab": "1" }; k = boot(local, session);
  k.remove("cbz-alt");
  k.signOut();
  expect(local).toEqual({ "cbz-org": "mine", "cbz-alt": "alt", tb_org_token: "t" });
  expect(session["cbz-org"]).toBeUndefined();
  expect(k.get("cbz-org")).toBeNull(); // this tab stays signed out; it does not pick up the saved key

  local = { "cbz-org": "mine", tb_org_token: "t" }; session = {}; k = boot(local, session); // not a console tab: Sign out as before
  expect(k.get("cbz-org")).toBe("mine");
  k.signOut();
  expect(local).toEqual({});
});
