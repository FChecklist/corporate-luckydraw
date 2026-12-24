/* Corporate Lucky Draw public website: pricing, organizer login. Vanilla JS; needs common.js (window.TB). */
(function () {
  /* OWNER RULES v1.1 (20 Nov 2026): login is only at home.corporatetambola.com and payment only in console.corporatetambola.com. There is no checkout on this site (WO-26); the old sign-in sheet stays in this file behind CONSOLE_ONLY. */
  const CONSOLE_ONLY = true, HOME = "https://home.corporatetambola.com/", CONSOLE = "https://console.corporatetambola.com/";
  const $ = TB.$, esc = TB.esc, ic = TB.ic;
  const nf = (n) => Number(n).toLocaleString("en-IN");
  const S = { cur: TB.currency(), pack: 1000 }; // 1.6.5: IP currency (meta tb-cur) or the host's own switch
  const DEMO = "demo"; // the first choice in both size lists: a demo game, a real game for 10 people at ₹0; every other step is the same
  const isDemo = () => S.pack === DEMO;
  const packOptions = (sel) => `<option value="${DEMO}" ${sel === DEMO ? "selected" : ""}>Demo game · 10 people · ₹0</option>` + TB.PACKS.map(([n]) => `<option value="${n}" ${n === sel ? "selected" : ""}>Up to ${nf(n)} participants</option>`).join("");
  const FREE = { on: true, cap: 1e9 }; // the process: sign in, build the engagement, pay only when publishing

  // ---------- price display ----------
  function breakdown(pack, cur) {
    const x = TB.price(pack, cur);
    return cur === "INR"
      ? `<span>Total <b>${TB.money(x.total, "INR")}</b></span>`
      : `<span>Total <b>${TB.money(x.total, "USD")}</b></span><span>No tax added · billed in US dollars</span>`;
  }
  function renderPrices() {
    document.querySelectorAll("[data-cur]").forEach((el) => {
      el.innerHTML = ["INR", "USD"].map((k) => `<button type="button" class="${S.cur === k ? "on" : ""}" aria-pressed="${S.cur === k}" data-c="${k}">${k === "INR" ? "₹ INR" : "US$"}</button>`).join("");
    });
    $("pack").innerHTML = packOptions(S.pack); $("pack").value = String(S.pack);
    { const pb = $("payBtn"), bt = pb && pb.querySelector(".bt"); if (bt) bt.innerHTML = isDemo() ? "Start your demo game" : "Create your Corporate Lucky Draw <small>(closed-group lucky draw)</small>"; }
    if (isDemo()) { // the demo game: the same process (sign in, then the draft), nothing to pay
      if ($("heroBrk")) $("heroBrk").innerHTML = `<span>Total <b>₹0</b></span><span>Demo game · 10 people</span>`;
      $("packs").innerHTML = `<div class="pcard"><div class="pwho"><label for="pack2">How many participants?</label><div class="selwrap"><select id="pack2" aria-label="Number of participants">${packOptions(S.pack)}</select><svg class="ic chev"><use href="#i-chev"/></svg></div></div><div class="pmain"><div class="pamt"><span class="tot"><small>Demo game</small> ₹0</span></div><button type="button" class="btn pcta" data-demo="1" aria-label="Start your demo game">Start your demo game ${ic("arrow")}</button></div><ul class="pperks"><li><span class="tick" aria-hidden="true">&#10003;</span>Up to 10 people, nothing to pay</li><li><span class="tick" aria-hidden="true">&#10003;</span>A real game with every feature</li><li><span class="tick" aria-hidden="true">&#10003;</span>Need more people? Make a new game for the size you need</li></ul></div>`;
      if ($("pack2")) $("pack2").value = String(S.pack);
      $("priceNote").textContent = "A demo game is for up to 10 people and costs ₹0. Sign in with your e-mail and build it the same way as any game."; return;
    }
    if ($("heroBrk")) $("heroBrk").innerHTML = breakdown(S.pack, S.cur);
    { // one price card: the organizer picks the size, then sees the price of the cup (never a list of every pack)
      const n = S.pack, x = TB.price(n, S.cur), shown = S.cur === "INR" ? x.base : x.total;
      const opts = packOptions(n);
      const perks = ["All features included", "A lucky draw for your whole team, wherever they are", "Your message, video or audio between numbers", "Build it first, pay just before the game starts", "Create and change your game before you pay", "Guest names auto-deleted within 24 hours of the game", "One payment per game, no yearly plan"];
      $("packs").innerHTML = `<div class="pcard"><div class="pwho"><label for="pack2">How many participants?</label><div class="selwrap"><select id="pack2" aria-label="Number of participants">${opts}</select><svg class="ic chev"><use href="#i-chev"/></svg></div></div>` +
        `<div class="pmain">` +
        `<div class="pamt">` +
        `<span class="tot"><small>Price</small> ${TB.money(shown, S.cur)}</span></div>` +
        `<button type="button" class="btn pcta" data-buy="${n}" aria-label="Create your game for up to ${nf(n)} participants">Create your game ${ic("arrow")}</button></div>` +
        `<ul class="pperks">${perks.map((t) => `<li><span class="tick" aria-hidden="true">&#10003;</span>${t}</li>`).join("")}</ul></div>`;
    }
    if ($("pack2")) $("pack2").value = String(S.pack);
    if (FREE.on) { $("priceNote").textContent = "You build and publish your game first. It does not begin until it is paid for. A late payment starts the first number 2 minutes after the payment is confirmed. " + (S.cur === "INR" ? "Prices in Indian rupees." : "Prices in US dollars."); return; }
    $("priceNote").textContent = S.cur === "INR" ? "Prices in Indian rupees. Billed in India." : "Prices in US dollars. Billed outside India.";
  }
  document.addEventListener("click", (e) => {
    const c = e.target.closest("[data-c]"); if (c) { S.cur = TB.setCurrency(c.dataset.c); renderPrices(); return; }
    if (e.target.closest("[data-demo]")) { startDemo(); return; }
    const b = e.target.closest("[data-buy]"); if (b) { S.pack = +b.dataset.buy; renderPrices(); openCheckout(); return; }
    if (e.target.closest("[data-close]")) TB.closeSheet();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") TB.closeSheet(); });
  $("pack").addEventListener("change", (e) => { S.pack = e.target.value === DEMO ? DEMO : +e.target.value; renderPrices(); });
  document.addEventListener("change", (e) => { if (e.target && e.target.id === "pack2") { S.pack = e.target.value === DEMO ? DEMO : +e.target.value; renderPrices(); const f = $("pack2"); if (f) f.focus(); } });
  function startDemo() { try { sessionStorage.setItem("cbz-next", "/zc.html?demo=1"); } catch {} const t = (() => { try { return (window.CTK ? CTK.get("cbz-org") : sessionStorage.getItem("cbz-org")); } catch { return null; } })(); if (t) location.href = "/zc.html?demo=1"; else openLogin(""); } // signed in already: straight to the demo draft; otherwise the same sign-in as every game
  $("payBtn").addEventListener("click", () => (isDemo() ? startDemo() : openCheckout()));
  // The Log in link in the top bar is a plain link to the ONE sign-in page (the console); it no longer opens the sheet below.

  // ---------- helpers ----------
  const xbtn = `<button type="button" class="xbtn" data-close aria-label="Close">${ic("x")}</button>`;
  const err = (t) => `<div class="err" role="alert">${ic("alert")}<span>${esc(t)}</span></div>`;
  const setErr = (t) => { $("fErr").innerHTML = t ? err(t) : ""; };
  const focusFirst = (id) => setTimeout(() => { const el = $(id); if (el) el.focus(); }, 60);
  // "Continue with Google": shown above the e-mail way only when the server has a Google client id (google.js); the e-mail code stays the other way
  const gBox = `<div id="gWrap" class="gwrap" hidden></div><p id="gOr" class="gor" hidden>or</p>`;
  const mountGoogle = (intent, consent) => { const w = $("gWrap"); if (!w || !TB.google) return; TB.google.mount(w, { intent, consent, onDone: TB.google.finish, onError: (m) => { const f = $("fErr"); if (f) f.innerHTML = err(m); } }).then((shown) => { const o = $("gOr"); if (o && shown) o.hidden = false; }).catch(() => {}); };
  function busy(btn, on, label) { btn.disabled = on; if (label) btn.dataset.l = btn.dataset.l || btn.innerHTML; btn.innerHTML = on ? label : btn.dataset.l || btn.innerHTML; }

  // ---------- pay: in the console, nowhere else ----------
  function openCheckout() { location.href = TB.consolePayUrl(CONSOLE, S.cur); }
  // ---------- refer & earn: remember who sent this visitor for 30 days (kept in this browser only) ----------
  const REF = (() => {
    try {
      const p = new URLSearchParams(location.search).get("ref"); const d = p && /^[A-Za-z2-9]{8}$/.test(p.trim()) ? p.trim().toUpperCase() : "";
      if (d) localStorage.setItem("cbz-ref", JSON.stringify({ code: d, at: Date.now() }));
      const v = JSON.parse(localStorage.getItem("cbz-ref") || "null");
      if (v && Date.now() - v.at < 30 * 86400000) return v.code;
      localStorage.removeItem("cbz-ref");
    } catch {}
    return "";
  })();
  if (REF) TB.api("GET", "/api/partner/check?code=" + REF).then((r) => { if (!r.valid) { try { localStorage.removeItem("cbz-ref"); } catch {} } }).catch(() => {});
  // ---------- login ----------
  /** Where a signed-in organizer goes next: the page the visit began on (the console, a pay page, or the free demo link) or the console. */
  function nextAfterSignIn() { let nx = "/zc.html"; try { const n = sessionStorage.getItem("cbz-next"); if (n && /^\/(zc|pay)(\.html)?(\?(e=[A-Za-z0-9_-]{4,40}|demo=1|quick=1(&cap=\d{1,5})?))?$/.test(n)) nx = n; sessionStorage.removeItem("cbz-next"); } catch {} return nx; }
  function openLogin(email) {
    if (CONSOLE_ONLY) { location.href = HOME; return; }
    TB.sheet(`${xbtn}<div class="eyebrow">Organizer sign-in</div><h2>Sign in or create your account</h2><p class="muted small">Type your e-mail and press Continue. That is all: there is no password. New here? Your account is made at once. Coming back? Two ways to get in are e-mailed to you; use <b>one</b> of them. Participants never sign in here: they join with your game link.</p>
      ${gBox}<form id="lgForm" novalidate><label class="lb" for="lMail">Your e-mail</label><input class="inp big" id="lMail" data-need="1" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" placeholder="your e-mail" value="${esc(email || "")}"><div id="k2slot"></div><div id="fErr" role="alert"></div>
      <button class="btn block big" style="margin-top:14px" type="submit" id="lgGo">Continue ${ic("arrow")}</button></form>
      <p class="spriv accept">The <a href="/terms.html" target="_blank" rel="noopener">Terms</a> and <a href="/legal.html#privacy" target="_blank" rel="noopener">Privacy &amp; Data Policy</a> are on this site.</p>`);
    let termsShown = false;
    $("lgForm").addEventListener("submit", async (e) => {
      e.preventDefault(); const m = $("lMail").value.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m)) return setErr("Please enter a valid e-mail address.");
      const k2 = $("k2slot"); if (termsShown && !CBConsent.all(k2, "K2")) return setErr("Please refresh this page.");
      const b = $("lgGo"); b.disabled = true; setErr("");
      try { // one door for everyone: an address that already has an account is sent a code; a new address gets an account (after the Terms box) and goes straight in
        const r = await TB.api("POST", "/api/start", termsShown ? { email: m, consent: CBConsent.payload(k2, "K2") } : { email: m });
        if (r.exists) return askCode(m, b);
        try { CTK.set("cbz-org", r.token); sessionStorage.setItem("cbz-aimsg", r.aiMessage); CTK.set("cbz-email", m); } catch {}
        location.href = nextAfterSignIn();
      } catch (x) {
        b.disabled = false;
        if (termsShown && x.code === "consent-required") { setErr(x.message); return; }
        if (!termsShown && x.status === 400 && x.code === "consent-required") { termsShown = true; const k = $("k2slot"); k.innerHTML = `<p class="small muted" style="margin:12px 0 4px"><b>New here?</b> Going ahead below creates your organizer account at once.</p>` + CBConsent.html("K2"); setErr(""); const refresh = CBConsent.gate(k, "K2", $("lgGo")); k.addEventListener("change", refresh); refresh(); const f = k.querySelector("input"); if (f) f.focus(); return; }
        setErr(x.message);
      }
    });
    mountGoogle("signin"); focusFirst("lMail");
  }
  /** A demo link opened in this browser (kept by the console): sent with the e-mail so the server uses it whichever browser finishes the sign-in. */
  const passTok = () => { try { const v = JSON.parse(localStorage.getItem("cbz-pass") || "null"); return v && /^[0-9a-f]{32}$/.test(v.t || "") && Date.now() - (Number(v.at) || 0) < 14 * 86400000 ? v.t : undefined; } catch { return undefined; } };
  async function askCode(email, btn) {
    if (btn) { btn.disabled = true; }
    try {
      const r = await TB.api("POST", "/api/auth/email", { email, ...(passTok() ? { pass: passTok() } : {}) });
      codeView(email, r.devCode); return true;
    } catch (e) { if (btn) btn.disabled = false; const f = $("fErr"); if (f) f.innerHTML = err(e.message); else TB.toast(esc(e.message)); return false; }
  }
  function codeView(email, devCode) {
    const boxes6 = [0, 1, 2, 3, 4, 5].map((i) => `<input class="otpb" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="1" autocomplete="${i === 0 ? "one-time-code" : "off"}" aria-label="Digit ${i + 1} of 6" autocapitalize="off" spellcheck="false">`).join("");
    TB.sheet(`${xbtn}<div class="sheethead"><div class="eyebrow">Step 2 of 2</div><span class="sbrand" role="img" aria-label="Corporate Lucky Draw"><span class="mark"><img src="/logo-mark.svg" alt="" width="26" height="26"></span><span class="word">Corporate Lucky Draw<i>.</i></span></span></div>
      <h2 id="cdTitle">Now open your e-mail</h2>
      <p class="sheetbody">An e-mail was sent to <b class="sendto">${esc(email)}</b>. Pick <b>ONE</b> of these two ways. You do not need both.</p>
      <div class="optbox"><div class="optn">Option 1</div><p class="optt">Go to your e-mail and type the 6-digit number here</p><p class="opts">Open the e-mail. Find the 6 numbers. Type them in the six boxes below and press <b>Submit</b>.</p></div>
      <div class="optbox"><div class="optn">Option 2</div><p class="optt">Go to your e-mail and tap the button</p><p class="opts">Open the e-mail and tap the button <b>Sign in</b>. You are signed in at once. You do not type anything. (You can then close this page.)</p></div>
      ${devCode ? `<div class="note info devcode" role="note"><span>Local test mode: your code is <b>${esc(devCode)}</b></span><button type="button" class="btn sm" id="useCode">Use this code</button></div>` : ""}
      <form id="cdForm" novalidate><label class="lb" id="otpLabel">Option 1: type your 6-digit code here</label>
      <div class="otp" role="group" aria-labelledby="otpLabel">${boxes6}</div>
      <input id="lCode" class="otphid" inputmode="numeric" autocomplete="off" maxlength="6" aria-hidden="true" tabindex="-1">
      <div id="fErr" role="alert"></div>
      <button class="btn block big" style="margin-top:16px" type="submit" id="cdGo">Submit</button></form>
      <button class="btn line block big" style="margin-top:8px" type="button" id="resend">Send a new code</button>
      <p class="sheethelp" id="cdHelp" role="status" aria-live="polite">The e-mail can take a minute. Not there? Look in your spam or junk folder, or press <b>Send a new code</b>. Both options work for 10 minutes.</p>`);
    const boxes = Array.from(document.querySelectorAll(".otpb")), hid = $("lCode");
    const sync = () => { hid.value = boxes.map((b) => b.value).join(""); };
    const spread = (digits) => { const d = digits.replace(/\D/g, "").slice(0, 6); boxes.forEach((b, i) => { b.value = d[i] || ""; }); sync(); const n = Math.min(d.length, 5); boxes[n].focus(); };
    boxes.forEach((b, i) => {
      b.addEventListener("input", () => { const v = b.value.replace(/\D/g, ""); if (v.length > 1) return spread(boxes.slice(0, i).map((x) => x.value).join("") + v); b.value = v; sync(); if (v && i < 5) boxes[i + 1].focus(); });
      b.addEventListener("keydown", (e) => { if (e.key === "Backspace" && !b.value && i > 0) { boxes[i - 1].value = ""; boxes[i - 1].focus(); sync(); e.preventDefault(); } else if (e.key === "ArrowLeft" && i > 0) boxes[i - 1].focus(); else if (e.key === "ArrowRight" && i < 5) boxes[i + 1].focus(); });
      b.addEventListener("paste", (e) => { const txt = (e.clipboardData || window.clipboardData).getData("text") || ""; if (/\d{2,}/.test(txt)) { e.preventDefault(); spread(txt); } });
      b.addEventListener("focus", () => b.select());
    });
    hid.addEventListener("input", () => { const d = hid.value.replace(/\D/g, "").slice(0, 6); boxes.forEach((b, i) => { b.value = d[i] || ""; }); hid.value = d; }); // a test tool or password manager may fill the hidden field: mirror it into the boxes
    const verify = async () => {
      const code = hid.value.replace(/\D/g, "");
      if (code.length !== 6) return setErr("Please enter all 6 digits of the code.");
      const b = $("cdGo"); b.disabled = true; setErr("");
      try {
        const r = await TB.api("POST", "/api/auth/verify", { email, code });
        try { CTK.set("cbz-org", r.token); CTK.set("cbz-email", email); if (r.alt) CTK.set("cbz-alt", JSON.stringify(r.alt)); else CTK.remove("cbz-alt"); } catch {} location.href = nextAfterSignIn();
      } catch (e) { b.disabled = false; setErr(e.message); boxes[0].focus(); }
    };
    $("cdForm").addEventListener("submit", (e) => { e.preventDefault(); verify(); });
    $("resend").addEventListener("click", async () => { if (await askCode(email, $("resend"))) TB.toast("A new code was sent"); });
    const u = $("useCode"); if (u) u.addEventListener("click", () => { spread(devCode); verify(); });
    boxes[0].focus();
  }

  // ---------- init ----------
  renderPrices();
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    let wi = 0; const tick = () => { const L = document.querySelectorAll("#whoL li"); L.forEach((l, i) => l.classList.toggle("on", i === wi % L.length)); wi++; };
    tick(); setInterval(tick, 1300);
    let bb = 0; setInterval(() => { bb = (bb + 2) % 102; const e = $("bbp"); if (e) e.style.setProperty("--p", bb + "%"); }, 200);
  }
  // The one sign-in is the console. A bare #login (an old link, a bookmark, the Guide's Sign in button) goes there; this sheet opens only for a flow that is waiting for it (a demo, a payment or the organizer console asks again and leaves cbz-next or cbz-login-email).
  const CONSOLE_SIGNIN = "https://console.corporatetambola.com/";
  const hashLogin = () => { if (location.hash === "#login") { let em = "", waiting = ""; try { em = sessionStorage.getItem("cbz-login-email") || ""; waiting = sessionStorage.getItem("cbz-next") || ""; sessionStorage.removeItem("cbz-login-email"); } catch {} if (!em && !waiting) { location.replace(CONSOLE_SIGNIN); return; } openLogin(em); } };
  window.addEventListener("hashchange", hashLogin); hashLogin();
  // ---------- who is signed in: the top link says it ("Organizer" or "Host") and goes to the right place ----------
  (async () => {
    let t = ""; try { t = CTK.get("cbz-org") || ""; } catch {}
    const a = $("loginLink"); if (!t || !a) return;
    try {
      const r = await fetch("/api/whoami", { headers: { "x-organizer": t }, cache: "no-store" });
      if (!r.ok) return;
      const k = (await r.json()).kind, who = k === "host" ? "Host" : k === "master" ? "Organizer" : "";
      if (!who) return;
      let both = false; try { both = !!CTK.get("cbz-alt"); } catch {}
      a.textContent = `Signed in as ${who}${both ? " (also " + (who === "Host" ? "Organizer" : "Host") + ")" : ""} · Open your console`;
      a.href = "/zc.html"; a.classList.add("signedin");
      a.addEventListener("click", (e) => e.stopImmediatePropagation(), true);
    } catch { /* offline: the normal link stays */ }
  })();
})();

// ---------- small sticky bar: appears after scrolling; the brand returns to the top, the button jumps to the price card ----------
(function () {
  if (document.getElementById("topbar")) return;
  var bar = document.createElement("div");
  bar.id = "topbar"; bar.setAttribute("role", "navigation"); bar.setAttribute("aria-label", "Quick links"); bar.hidden = true;
  bar.innerHTML = '<button type="button" class="tb-brand" id="tbTop" aria-label="Back to the top"><span class="tb-mark" aria-hidden="true"><img src="/logo-mark.svg" alt="" width="28" height="28"></span><b>Corporate Lucky Draw</b><span class="tb-up" aria-hidden="true">&#8593; Top</span></button>' +
    '<a class="tb-cta" id="tbBuy" href="#pricing">Create your game</a>';
  document.body.appendChild(bar);
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches, shown = false, tick = 0;
  function onScroll() {
    if (tick) return; tick = requestAnimationFrame(function () {
      tick = 0; var show = (window.scrollY || document.documentElement.scrollTop || 0) > 360;
      if (show !== shown) { shown = show; bar.hidden = !show; bar.classList.toggle("on", show); }
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  document.getElementById("tbTop").addEventListener("click", function () { window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); });
  document.getElementById("tbBuy").addEventListener("click", function (e) {
    var t = document.getElementById("pricing"); if (!t) return; e.preventDefault();
    t.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  });
})();
