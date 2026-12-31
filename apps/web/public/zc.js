/* Corporate Lucky Draw, the organizer console. The six steps of every Corporate Games organizer flow:
   1 Game, 2 People, 3 Time, 4 Prizes, 5 Brand and Breaks, 6 Check and publish. After publishing the same page is the game-day page.
   Roles: Organizer (everything), Host (Draw, Pause, Resume), Co-host (helps with people). Choices are tap chips. English only. */
(function () {
  const $app = document.getElementById("app");
  const q = new URLSearchParams(location.search);
  const BASE = (q.get("api") || "").replace(/\/$/, "");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ss = { get: (k) => (window.CTK ? window.CTK.get(k) : (() => { try { return sessionStorage.getItem(k); } catch (e) { return null; } })()), set: (k, v) => { if (window.CTK) window.CTK.set(k, v); else try { sessionStorage.setItem(k, v); } catch (e) { /* kept for this page only */ } } };
  const PRIVACY = "Participant details are deleted within 24 hours of the draw. The organizer's, hosts' and winners' details are kept for 365 days, and invoices as the law requires.";
  /* OWNER RULES v1.1 (20 Nov 2026): login is only at home, payment is only in the console. The old own-payment block stays in the file behind this flag (nothing is deleted). */
  const HOME = "https://home.corporatetambola.com", CONSOLE = "https://console.corporatetambola.com";
  window.ZFLOW_GAME = Object.assign(window.ZFLOW_GAME || {}, { game: "luckydraw", payGame: "luckydraw", consoleOrigin: CONSOLE }); // the descriptor the console's shared pay step reads: which game this is and where the console lives
  /* The owner's invite text, word for word. */
  const INVITE = { h: "Invite people with just an ID", p1: "No names or personal details are needed.", p2: "Just upload or paste the IDs of the people you want to invite: employee ID, associate ID, vendor ID or customer ID, whichever you use.", p3: "Your invitee opens the game link and enters their ID. If it is on your list, they join and play. If it is not, you get a request to approve or decline.", p4: "The list and all IDs are deleted within 24 hours after the game ends." };
  const FAMILY = 4;
  const STEPS = ["Game", "People", "Time", "Prizes", "Brand and Breaks", "Check and publish"];
  const COLORS = ["#0B3D91", "#1B7F5C", "#B3261E", "#6A1B9A", "#C26A00", "#00798C", "#37474F", "#AD1457"];
  const LIMITS = [10, 50, 100, 500, 1000, 5000, 10000]; // the largest size offered is 10,000; a bigger group is invited to get in touch (see MAX_SIZE and the line under the chips)
  const GEN = 1692803367;
  const MAX_SIZE = 10000; // owner ruling 3 Dec 2026: no size above 10,000 is offered; a larger group is invited to get in touch
  const BIGGER = "Planning a group of more than 10,000 people? Please get in touch at hello@corporatetambola.com and a size can be arranged for you.";
  /* 1.7.0 OD-5 (owner, 23 Dec 2026): one row per winner, a dropdown of usual prizes plus "Other" (typed only then). The list is the same one the other
     Corporate Games offer (no cash). What is stored does not change: a list of prize words, one per place, in place order; an empty word is "No prize". */
  const GIFTS = ["Gift card", "Gift hamper", "Smartphone", "Smart watch", "Earbuds or headphones", "Tablet or laptop", "Holiday or weekend stay", "Restaurant gift card", "Movie tickets", "Extra day off"]; // word for word the Bingo labels (corporate-bingo zc.js PT)
  const OTHER = "__other"; // the dropdown value of "Other": the prize is then typed in the box under it
  const MAX_WINNERS = 1000; // the server's own limit (apps/edge/src/draw.ts): never more rows than that
  const wholeN = (x) => /^\d+$/.test(String(x).trim()) && Number(x) >= 1;
  const placeName = (i) => { const n = i + 1, t = n % 100; return n + (t >= 11 && t <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"); }; // 1st, 2nd, 3rd, 4th ... 11th, 21st
  let secret = ss.get("cbz-org") || "";
  { const m = location.hash.match(/^#(?:host|cohost)=(cb[hc]_[0-9a-f]{48})$/); if (m) { secret = m[1]; ss.set("cbz-org", secret); history.replaceState(null, "", location.pathname + location.search); } }
  { const k = q.get("k"); if (k && /^cb[hca]_[0-9a-f]{48}$/.test(k)) { secret = k; ss.set("cbz-org", secret); q.delete("k"); history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q.toString() : "")); } }
  let eid = q.get("e") || "";
  const S = { who: null, sum: null, step: 1, f: null, note: "", err: "", busy: false, list: null, k1: {}, k6: {}, hostLink: "", ctl: null, ctlErr: "", pp: null, ids: "", bad: {}, done: {}, fBase: null, qnote: {} };
  const api = async (method, path, body) => {
    let r;
    try { r = await fetch(BASE + path, { method, headers: { "content-type": "application/json", "x-organizer": secret }, body: body === undefined ? undefined : JSON.stringify(body) }); }
    catch (e) { throw Object.assign(new Error("The service could not be reached. Check your internet and try again."), { status: 0 }); }
    const j = await r.json().catch(() => ({}));
    // step 12: an ended sign-in is said plainly, with one button. The server answers 403 both for an ended key and for
    // "your role may not do this", so on a 403 we ask whoami: only when that is refused too has the sign-in ended.
    if (r.status === 401 && secret) S.expired = true;
    if (r.status === 403 && secret && !j.code && path !== "/api/whoami") {
      try { const w = await fetch(BASE + "/api/whoami", { headers: { "x-organizer": secret } }); if (w.status === 401 || w.status === 403) S.expired = true; } catch (e) { /* offline: say what the server said */ }
    }
    if (!r.ok) { const err = Object.assign(new Error(j.error || "Something went wrong. Please try again."), { status: r.status, code: j.code, body: j }); if (window.CTG && method !== "GET") { try { CTG.wrap(err, { what: method + " " + path.split("?")[0].replace(/\/[A-Za-z0-9_-]{6,}(?=\/|$)/g, "/...") }); } catch (e2) { /* the guide is a help */ } } throw err; }
    return j;
  };
  const roleOf = () => (S.who && S.who.kind === "cohost" ? "cohost" : S.who && S.who.kind === "host" ? "host" : "organizer");
  const isOrg = () => roleOf() === "organizer";
  const canRun = () => roleOf() !== "cohost";
  const roundOf = (ms) => Math.ceil((ms / 1000 - GEN) / 3) + 1;
  // The time zone is shown as its offset from UTC (no city names): "UTC+5:30", "UTC-4".
  const tz = (() => { const m = -new Date().getTimezoneOffset(), a = Math.abs(m); return m === 0 ? "UTC" : "UTC" + (m < 0 ? "-" : "+") + Math.floor(a / 60) + (a % 60 ? ":" + String(a % 60).padStart(2, "0") : ""); })();
  const fmt = (ms) => new Date(ms).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const two = (n) => String(n).padStart(2, "0");
  const rid = () => "LD-" + Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join("");
  const chip = (on, attr, label) => `<button type="button" class="zc-chip${on ? " on" : ""}" ${attr} aria-pressed="${on ? "true" : "false"}" style="min-height:44px">${label}</button>`;
  const bar = () => `<header class="zc-bar"><span class="zc-brand"><img src="/icon-192.png" alt="" width="36" height="36"> <b class="zc-name"><i>Corporate</i> <span>Lucky Draw</span></b></span>${S.who ? `<span class="zc-pill zc-pill-role">${esc(({ organizer: "Organizer", host: "Host", cohost: "Co-host" })[roleOf()])}</span>` : ""}</header>`;
  const isDemo = () => !!(S.sum && (S.sum.demo || /^Demo: /.test(S.sum.name || "")));
  const frame = (inner) => `<div class="zc-frame">${bar()}<div class="zc-main">${isDemo() ? `<div class="zc-alert" role="status"><p><b>Demo.</b> Up to 10 people. No payment. Everything is deleted within 24 hours.</p></div>` : ""}${S.note ? `<div class="zc-alert" role="status"><p>${esc(S.note)}</p></div>` : ""}${S.expired ? `<div class="zc-alert zc-alert-bad" role="alert" id="expired"><p><b>Your sign-in has run out.</b> Sign in again to carry on.</p><button type="button" class="zc-btn" id="again" style="min-height:48px">Sign in again</button></div>` : ""}${S.err && !S.expired ? `<div class="zc-alert zc-alert-bad" role="alert"><p>${esc(S.err)}</p></div>` : ""}${inner}<p class="zc-small">${PRIVACY}</p></div></div>`;
  const fail = (e) => { S.err = e && e.message ? e.message : "Something went wrong. Please try again."; S.busy = false; if (eid && !S.sum) load().then(paint, paint); else paint(); };
  /** A Save or Publish was refused: the question it is about gets the maroon mark and the line, its step opens, and the page goes to it. */
  const failSave = (e) => {
    S.bad = {}; S.qnote = {}; // a Save marks only what it finds now: a cross whose cause was fixed on another question goes
    const all = e && e.all ? e.all : (() => { const k0 = qField(e); return k0 ? [[k0, e.message]] : []; })();
    if (S.f) for (const [kk, m] of all) S.bad[kk] = m;
    const k = S.f && all.length ? all[0][0] : "";
    if (k) S.step = QSTEP[k];
    S.err = e && e.message ? e.message : "Something went wrong. Please try again.";
    const after = () => { S.busy = false; paint(); if (k) qFocus(k); }; // Save stays blocked until the re-read below is in and the page shows it
    const hadBrand = !!(S.sum && S.sum.brand);
    // a refused Save or Publish may already have saved part of the answers (settings go before the prize check, Save before Publish):
    // read again what the server really keeps, so Completed compares with that. The form the person typed is left as it is.
    const fresh = async () => {
      if (!eid) return; if (!S.sum) return load(); if (e && e.all) return; // nothing was sent: nothing to read again
      const seq = (S.sumSeq = (S.sumSeq || 0) + 1);
      let sum; try { sum = await api("GET", `/api/z/${eid}/summary`); } catch (x) { return; /* the next load reads it */ }
      if (seq !== S.sumSeq) return; // an older reply arriving late never replaces a newer one
      S.sum = sum;
      const f = S.f; if (!f) return;
      if (sum.brand && f.brandColor === sum.brand.color) f.colourTouch = false; // the colour shown is the saved one (a refused Publish can have saved it)
      if (hadBrand && !sum.brand) { f.brandColor = ""; S.qnote.brandColor = "Brand removed."; S.brandGone = true; } // a partly saved attempt removed the brand
    };
    fresh().then(after, after);
  };
  /** A Save went through: every answer it sent is the saved one now; the steps up to this one are done. */
  const qSaved = (n, hadBrand) => {
    for (let i = 1; i <= n; i++) S.done[i] = 1; S.bad = {}; S.qnote = {}; if (S.f) S.f.colourTouch = false;
    const f = S.f; if (!f) return;
    // Words the server changed (signs it cannot keep): the field now shows what was really saved, with a calm note under the question.
    for (const k of ["name", "brandName", "message", "prizes"]) {
      const kept = keptOf(k); if (kept === undefined) continue;
      const typed = qNorm(k, f[k]);
      if (typed !== kept) { f[k] = kept; if (typed) S.qnote[k] = kept ? `Saved as “${k === "prizes" ? kept.split("\n").join(", ") : kept}”: ${qReason(k, typed, kept)}.` : "Not saved: signs alone cannot be used here. Please use letters or numbers."; }
    }
    if ((hadBrand || S.brandGone) && !(S.sum && S.sum.brand)) { f.brandColor = ""; S.qnote.brandColor = "Brand removed."; }
    S.brandGone = false; // the saved brand is gone: the colour row says so
    S.fBase = JSON.parse(JSON.stringify(f));
  };

  /* ---------------- sign in ---------------- */
  function signinView() {
    if (!S.su) { S.su = 1; if (window.CBFunnel) CBFunnel.report("signup_started"); }
    return frame(`<div class="zc-block"><h3>Sign in to make a Lucky Draw</h3><p>You sign in once, at home. Then you open your console and choose this game. You build and publish first. The game starts only after you have paid in your console.</p><a class="zc-btn" id="si" href="${HOME}/" style="min-height:48px">Go to sign-in</a><p class="zc-small zc-muted" id="toConsole">Organizers can also sign in on the <a href="https://console.corporatetambola.com/">console</a>, where all their games sit together.</p></div>`);
  }

  /* ---------------- home: your draws ---------------- */
  function homeView() {
    const rows = (S.list || []).map((g) => `<div class="zc-block"><h3>${esc(g.id)}</h3><p class="zc-small">${g.draft ? "Draft" : "Published"} · ${esc(g.startsAtIST || "")} · ${esc(g.participants)} registered</p><div class="zc-chips"><a class="zc-btn zc-btn-s" href="/zc.html?e=${encodeURIComponent(g.id)}" style="min-height:44px">Open</a><button class="zc-btn zc-btn-s zc-btn-alt" data-clone="${esc(g.id)}" style="min-height:44px">New draw like this one</button></div></div>`).join("");
    const out = window.CTK ? `<p class="zc-small"><button type="button" class="zc-btn zc-btn-s zc-btn-alt" id="signout" style="min-height:44px">Sign out</button></p>` : "";
    return frame(`<div class="zc-block"><h3>Your Lucky Draws</h3><div class="zc-chips"><button class="zc-btn" id="new" style="min-height:48px">Make a new draw</button>${S.demoOn ? `<button class="zc-btn zc-btn-alt" id="demo" style="min-height:48px">Free up to 10 people</button>` : ""}</div></div>${rows || `<p class="zc-small">No draws yet.</p>`}${isOrg() ? `<div class="zc-block"><h3>Your account</h3><button class="zc-btn zc-btn-s zc-btn-alt" id="closeacct" style="min-height:44px">Close your account</button><p class="zc-small">Deletes your sign-in and your details. Please let a running draw finish first.</p></div>` : ""}${out}`);
  }

  /* ---------------- 1.7.0 OD-1 (owner, 23 Dec 2026, row G1): Quick start, the first screen of a new draw ----------------
     The organizer answers only how many people take part (a Lucky Draw has one entry for each person, so there are no tickets to choose).
     Everything else is filled in by the system: the name "Lucky Draw", only the people on the ID list, a date three days ahead, the game starts by itself,
     1 winner, no brand. One tap saves the draft and lands on "Check and publish", where every step stays open to change. "Set up step by step"
     keeps today's six steps (the customized path, row G2). Nothing new is stored: the draft is the same as one made step by step. */
  function quickView() {
    const f = S.f;
    return frame(`<div class="zc-block" id="quick"><h3>Quick start</h3><p class="zc-small">One answer, and everything else is filled in for you. You can change any step before you publish.</p>
      <span class="zc-lbl">How many people will take part?</span><div class="zc-chips" data-q="cap" role="group" aria-label="How many people will take part?">${LIMITS.map((n) => chip(f.cap === n, `data-cap="${n}"`, n.toLocaleString("en-IN"))).join("")}</div><p class="zc-small">${BIGGER}</p>
      <p class="zc-small">Each person gets one entry, so there are no tickets to choose.</p>
      <div class="zc-chips" style="margin-top:10px"><button type="button" class="zc-btn" id="qs-go" style="min-height:48px">Continue to Check and publish</button><button type="button" class="zc-btn zc-btn-alt" id="qs-steps" style="min-height:48px">Set up step by step instead</button></div></div>`);
  }
  async function quickGo() {
    if (S.busy) return; S.busy = true; S.err = "";
    const f = S.f; if (!f.name) f.name = "Lucky Draw"; // the system fills the name; it can be changed in step 1
    S.quick = false; S.step = 6;
    try { await save(); S.note = "Saved."; S.quickDone = true; await load(); qSaved(5, false); } // steps 1 to 5 are saved as filled in; Check and publish is next
    catch (e) { return failSave(e); }
    S.busy = false; paint();
  }

  /* ---------------- the six steps ---------------- */
  function formFromSum(s) {
    const d = s.draw || {};
    const t = d.drawMs || s.startMs || Date.now() + 3 * 86400000;
    const dt = new Date(t);
    return {
      name: s.name || "", idKind: s.idKind === "email" ? "email" : "emp", cap: s.limit || 100, who: "list", family: !!(s.invites && s.invites.on),
      day: `${dt.getFullYear()}-${two(dt.getMonth() + 1)}-${two(dt.getDate())}`, time: `${two(dt.getHours())}:${two(dt.getMinutes())}`,
      winners: d.winners || 1, prizes: (d.prizes || []).join("\n"), mode: d.mode || "auto",
      brandName: (s.brand && s.brand.name) || "", brandColor: (s.brand && s.brand.color) || "", /* 1.6.1: no saved brand shows "No colour" (the row always shows what the server keeps) */ message: (s.opening && s.opening[0] && s.opening[0].title) || "",
      email: (S.who && S.who.email) || "", phone: "",
    };
  }
  /* 1.6.1 (owner, 5 Dec 2026): every question in the six steps says where it stands. A dark blue "Completed" once its step is saved and the answer is unchanged;
     a maroon "Please recheck" with one line saying what to fix, only after a Save found it wrong (never before the person has tried). Changing the answer clears it. */
  const QSTEP = { name: 1, cap: 2, day: 3, time: 3, mode: 3, winners: 4, prizes: 4, brandName: 5, brandColor: 5, message: 5, email: 6, phone: 6 };
  const QID = { "f-name": "name", "f-day": "day", "f-time": "time", "f-winners": "winners", "f-prizes": "prizes", "f-bn": "brandName", "f-msg": "message", "f-email": "email", "f-phone": "phone" };
  const ADD_NAME = "Add the company name to use this colour.";
  const fieldErr = (field, msg) => Object.assign(new Error(msg), { field });
  /** Which question a refused Save is about: the field the page named, else read from the words of the answer. */
  const qField = (e) => {
    if (!e) return "";
    if (e.field && QSTEP[e.field]) return e.field;
    const m = String(e.message || "");
    if (/brand name/i.test(m)) return "brandName";
    if (/brand moment|short message or title/i.test(m)) return "message";
    if (/prize/i.test(m)) return "prizes";
    if (/winner/i.test(m)) return "winners";
    if (/starts by itself/i.test(m)) return "mode";
    if (/valid email address/i.test(m)) return "email";
    if (/valid mobile number/i.test(m)) return "phone";
    if (/days ahead|within 365 days of the payment/i.test(m)) return "day";
    if (/number of people|people already on the list|demo game is for up to|pack allows up to/i.test(m)) return "cap";
    if (/start time|day and time|date and time/i.test(m)) { const f = S.f || {}, today = (() => { const d = new Date(); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; })(); return !f.day || f.day < today ? "day" : "time"; }
    return "";
  };
  /** The real reason the server changed a text: spaces joined, cut to its length, or signs left out (prizes: line by line). */
  const qReason = (k, typed, kept) => {
    const LIM = { prizes: 80, message: 80, brandName: 40, name: 60 }; // the server's own lengths (draw.ts cleanPrize, config.ts)
    const one = (t, kk) => { // every reason that happened: spaces joined, signs left out, cut to its length
      const why = [], sp = t.replace(/\s+/g, " ").trim(); if (sp !== t.trim()) why.push("extra spaces were joined");
      let a = 0, b = 0, skipped = false; while (a < sp.length && b < kk.length) { if (sp[a] === kk[b]) { a++; b++; } else { skipped = true; a++; } }
      const tail = sp.slice(a), cut = b >= kk.length && /[\p{L}\p{N}]/u.test(tail);
      if (skipped || b < kk.length || (tail && !cut)) why.push("some signs cannot be used here, so they were left out");
      if (cut) why.push(`it was cut to ${LIM[k] || kk.length} characters`);
      return why;
    };
    const list = (w) => (w.length ? w.join(" and ") : "some signs cannot be used here, so they were left out");
    if (k !== "prizes") return list(one(typed, kept));
    const a = typed.split("\n"), b = kept.split("\n"), why = [];
    a.forEach((t, i) => { if (b[i] !== undefined && t !== b[i]) { for (const w of one(t, b[i])) if (!why.includes(w)) why.push(w); } });
    return list(why);
  };
  const qLines = (t) => String(t || "").split("\n").map((x) => x.trim()).filter(Boolean);
  /** 1.7.0 OD-5: the prizes in place order. A "No prize" place between two prizes stays empty (so the 3rd prize stays with the 3rd place); empty places at the end are dropped. */
  const qPlaces = (t) => { const a = String(t || "").split("\n").map((x) => x.trim()); while (a.length && !a[a.length - 1]) a.pop(); return a; };
  const qNorm = (k, v) => (k === "prizes" ? qPlaces(v).join("\n") : typeof v === "string" ? v.trim() : v);
  /** What the server really kept for a question (undefined: the summary does not say, so only the saved form is compared). */
  const keptOf = (k) => {
    const s = S.sum; if (!s) return undefined; const d = s.draw || {};
    if (k === "name") return s.name || ""; if (k === "brandName") return (s.brand && s.brand.name) || ""; if (k === "brandColor") return s.brand ? s.brand.color : null;
    if (k === "message") return (s.opening && s.opening[0] && s.opening[0].title) || ""; if (k === "prizes") return qPlaces((d.prizes || []).map((x) => String(x)).join("\n")).join("\n");
    if (k === "cap") return s.limit; if (k === "winners") return d.winners; if (k === "mode") return d.mode;
    if (k === "day" || k === "time") { const t = d.drawMs || s.startMs; if (!t) return undefined; const dt = new Date(t); return k === "day" ? `${dt.getFullYear()}-${two(dt.getMonth() + 1)}-${two(dt.getDate())}` : `${two(dt.getHours())}:${two(dt.getMinutes())}`; } // the saved start, as the form shows it
    return undefined;
  };
  /** Completed: the step was saved, the answer is unchanged since, and it is what the server really kept. */
  const qDone = (k) => { const n = QSTEP[k]; if (!n || !S.f || !S.fBase || !S.done[n]) return false; const v = S.f[k]; if (v === undefined || v === null || v === "") return false; if (JSON.stringify(v) !== JSON.stringify(S.fBase[k])) return false; const kept = keptOf(k); return kept === undefined || JSON.stringify(qNorm(k, v)) === JSON.stringify(kept); };
  const qMark = (k) => (S.bad[k] ? `<span class="zc-qm zc-qm-bad" data-qm="${k}"><span aria-hidden="true">&#10007;</span> Please recheck</span>` : qDone(k) ? `<span class="zc-qm zc-qm-ok" data-qm="${k}"><span aria-hidden="true">&#10003;</span> Completed</span>` : "");
  const qWhy = (k) => (S.bad[k] ? `<span class="zc-qbad" id="qbad-${k}" role="alert">${esc(S.bad[k])}</span>` : S.qnote && S.qnote[k] ? `<span class="zc-qnote" id="qnote-${k}" role="status">${esc(S.qnote[k])}</span>` : "");
  const qBadCls = (k) => (S.bad[k] ? " zc-qctl-bad" : "");
  const qAria = (k) => (S.bad[k] ? ` aria-invalid="true" aria-describedby="qbad-${k}"` : S.qnote && S.qnote[k] ? ` aria-describedby="qnote-${k}"` : "");
  const badIn = (n) => Object.keys(S.bad).filter((k) => QSTEP[k] === n).length;
  const qHead = (n) => { const c = badIn(n); return c ? ` <span class="zc-qm zc-qm-bad zc-qm-head" data-qn="${n}"><span aria-hidden="true">&#10007;</span> ${c} to recheck</span>` : ""; };
  /** The label of a question with its mark beside it and, when Save found it wrong, the line saying what to fix. */
  const qLabel = (k, label, forId) => `<span class="zc-lblrow">${forId ? `<label class="zc-lbl" for="${forId}">${label}</label>` : `<span class="zc-lbl">${label}</span>`}${qMark(k)}</span>${qWhy(k)}`;
  /** The person changed this answer: the cross (and an old Completed) goes at once, without redrawing what they are typing. */
  const qClear = (k) => {
    if (!k) return;
    const had = !!S.bad[k]; delete S.bad[k]; if (S.qnote) delete S.qnote[k];
    document.querySelectorAll(`[data-qm="${k}"]`).forEach((x) => x.remove());
    for (const id of ["qbad-" + k, "qnote-" + k]) { const w = document.getElementById(id); if (w) w.remove(); }
    document.querySelectorAll(`[data-q="${k}"]`).forEach((x) => { x.classList.remove("zc-qctl-bad"); x.removeAttribute("aria-invalid"); x.removeAttribute("aria-describedby"); });
    if (had) { const n = QSTEP[k], h = document.querySelector(`[data-qn="${n}"]`); if (h) { const c = badIn(n); if (c) h.lastChild.textContent = ` ${c} to recheck`; else h.remove(); } }
  };
  /** After a refused Save: scroll to the question and put the cursor in it. */
  const qFocus = (k) => {
    const w = document.getElementById("qbad-" + k); if (!w) return;
    try { if (w.scrollIntoView) w.scrollIntoView({ block: "center", behavior: "auto" }); } catch (e) { /* not every browser */ }
    const t = k === "brandColor" ? (S.bad.brandColor === ADD_NAME ? document.getElementById("f-bn") : document.querySelector('[data-q="brandColor"] button[data-color]:not([data-color=""])')) // the control that fixes it: the name, or a colour
      : k === "prizes" ? document.querySelector("input[data-po]:not([hidden])") || document.querySelector("select[data-pz]") // a typed Other prize, else the first place
      : document.querySelector(`input[data-q="${k}"],textarea[data-q="${k}"]`) || document.querySelector(`[data-q="${k}"] button`);
    if (t && t.focus) { try { t.focus(); } catch (e) { /* not focusable here */ } }
  };
  const stepNav = () => `<nav class="zc-chips" aria-label="Steps">${STEPS.map((n, i) => chip(S.step === i + 1, `data-step="${i + 1}"`, `${i + 1} ${n}${qHead(i + 1)}`)).join("")}</nav>`;
  const field = (id, label, val, attrs) => { const k = QID[id]; return k ? `${qLabel(k, label, id)}<input class="zc-in${qBadCls(k)}" id="${id}" data-q="${k}"${qAria(k)} value="${esc(val)}" ${attrs || ""}>` : `<label class="zc-lbl" for="${id}">${label}</label><input class="zc-in" id="${id}" value="${esc(val)}" ${attrs || ""}>`; };
  /** 1.7.0 OD-5: one row per winner (1st place, 2nd place ...). Each row is a dropdown of usual prizes, "No prize" and "Other"; the box to write a prize shows only for Other.
      A saved prize that is not in the list (older draws typed every prize) opens as Other with its words in the box, so nothing saved is lost. */
  function prizeRows(f) {
    const lines = String(f.prizes || "").split("\n").map((x) => x.trim()), pick = f.pzSel || [];
    let last = 0; lines.forEach((l, i) => { if (l) last = i + 1; }); // a saved prize is never hidden, even when the number of winners went down
    const n = Math.max(wholeN(f.winners) ? Math.min(Number(f.winners), MAX_WINNERS) : 1, last, 1);
    let h = "";
    for (let i = 0; i < n; i++) {
      const v = lines[i] || "", sel = v ? (GIFTS.includes(v) ? v : OTHER) : pick[i] === OTHER ? OTHER : "", pl = placeName(i);
      h += `<div class="zc-prow" style="margin:6px 0"><label class="zc-lbl" for="f-pz-${i}">${pl} place</label><select class="zc-in" id="f-pz-${i}" data-pz="${i}" data-v="${esc(sel)}" data-q="prizes" style="min-height:44px"><option value=""${sel ? "" : " selected"}>No prize</option>${GIFTS.map((g) => `<option value="${esc(g)}"${sel === g ? " selected" : ""}>${esc(g)}</option>`).join("")}<option value="${OTHER}"${sel === OTHER ? " selected" : ""}>Other</option></select>`
        + `<input class="zc-in" id="f-po-${i}" data-po="${i}" data-q="prizes" maxlength="80" aria-label="Write the ${pl} place prize" placeholder="Write the prize" value="${esc(sel === OTHER ? v : "")}"${sel === OTHER ? "" : " hidden"} style="min-height:44px;margin-top:6px${sel === OTHER ? "" : ";display:none"}"></div>`;
    }
    return h;
  }
  /** Reads the prize rows on the screen into the form: the chosen prize, or the words typed under Other, for each place in order. */
  function readPrizes() {
    const sels = document.querySelectorAll("select[data-pz]"); if (!sels.length) return;
    const lines = [], pick = [];
    sels.forEach((s) => { const i = Number(s.dataset.pz), o = document.getElementById("f-po-" + i); pick[i] = s.value; lines[i] = s.value === OTHER ? (o ? o.value : "") : s.value; });
    S.f.pzSel = pick; S.f.prizes = lines.join("\n");
  }
  /** The prize rows react at once: Other shows its box (and puts the cursor in it); any change clears the mark on the question. */
  function wirePrizes() {
    document.querySelectorAll("select[data-pz]").forEach((s) => { s.value = s.dataset.v || ""; }); // the row shows the prize drawn for it (also where "selected" in the markup is not read)
    document.querySelectorAll("select[data-pz]").forEach((s) => (s.onchange = () => {
      const o = document.getElementById("f-po-" + s.dataset.pz);
      if (o) { const show = s.value === OTHER; o.hidden = !show; o.style.display = show ? "" : "none"; if (show && o.focus) { try { o.focus(); } catch (e) { /* not focusable here */ } } }
      qClear("prizes");
    }));
    document.querySelectorAll("input[data-po]").forEach((o) => (o.oninput = () => qClear("prizes")));
  }
  function stepBody() {
    const f = S.f;
    if (S.step === 1) return `<h3>1 Game</h3>${field("f-name", "Name of the draw", f.name, 'maxlength="60" placeholder="Annual day lucky draw"')}<p class="zc-small">${f.idKind === "email" ? "People register with their Email ID. Winners are told by e-mail." : "People register with just an ID: employee ID, associate ID, vendor ID or customer ID, whichever you use. No names or personal details are needed."} Each person gets one entry. Winners see the result on the page.</p>`;
    if (S.step === 2) return `<h3>2 People</h3>${qLabel("cap", "How many people can register?")}<div class="zc-chips${qBadCls("cap")}" data-q="cap" role="group"${qAria("cap")}>${LIMITS.map((n) => chip(f.cap === n, `data-cap="${n}"`, n.toLocaleString("en-IN"))).join("")}</div><label class="zc-lbl" for="f-cap">Or type a number</label><input class="zc-in${qBadCls("cap")}" id="f-cap" data-q="cap"${qAria("cap")} value="${esc(f.cap)}" inputmode="numeric" maxlength="5"><p class="zc-small">${BIGGER}</p><span class="zc-lbl">Who can register?</span><p class="zc-small"><b>Only the people on your ID list.</b> This game is by invitation. Each person registers once with just an ID. The list of entries closes at the time the game starts. After payment you can run a rehearsal: up to 10 people, no prizes.</p>${linkBlock()}${inviteBlock()}${hostsBlock()}`;
    if (S.step === 3) return `<h3>3 Time</h3><div class="zc-row">${field("f-day", "Date", f.day, 'type="date"')}${field("f-time", "Time (" + esc(tz.replace(/_/g, " ")) + ")", f.time, 'type="time"')}</div>${qLabel("mode", "How does the game start?")}<div class="zc-chips${qBadCls("mode")}" data-q="mode" role="group"${qAria("mode")}>${chip(f.mode === "auto", 'data-dmode="auto"', "The game starts by itself")}${chip(f.mode === "manual", 'data-dmode="manual"', "You start the game")}</div><p class="zc-small">${f.mode === "auto" ? "The game begins at the time you set. You do nothing. It can begin a few minutes after that time." : "The game waits for you. Press Start when you are ready. Registration closes then."} Pause and Resume stay with you and your Host.</p>`;
    if (S.step === 4) return `<h3>4 Prizes</h3>${field("f-winners", "Number of winners", f.winners, 'inputmode="numeric" maxlength="4"')}${qLabel("prizes", "The prize for each winner")}<div class="zc-prizes${qBadCls("prizes")}" id="f-prizes" data-q="prizes" role="group" aria-label="The prize for each winner"${qAria("prizes")}>${prizeRows(f)}</div><p class="zc-small">Choose a prize for each place, or Other to write your own. One entry cannot win twice. If there are fewer entries than winners, every entry wins.</p>`;
    if (S.step === 5) return `<h3>5 Brand and Breaks</h3>${field("f-bn", "Company or brand name (optional)", f.brandName, 'maxlength="40"')}${qLabel("brandColor", "Brand colour")}<div class="zc-chips${qBadCls("brandColor")}" data-q="brandColor" role="group"${qAria("brandColor")}>${chip(!f.brandColor, 'data-color=""', "No colour")}${COLORS.map((c) => `<button type="button" class="zc-chip${f.brandColor === c ? " on" : ""}" data-color="${c}" aria-label="Colour ${c}" style="min-height:44px;min-width:44px"><span style="display:inline-block;width:22px;height:22px;border-radius:6px;background:${c}"></span></button>`).join("")}</div>${field("f-msg", "A short message while people wait (optional)", f.message, 'maxlength="80"')}<p class="zc-small">There are no breaks in a Lucky Draw: people register, wait, and see the result.</p>`;
    const sm = S.sum || {}, ps = f.prizes.split("\n").map((x) => x.trim()).filter(Boolean);
    return `<h3>6 Check and publish</h3><div class="zc-block"><p><b>${esc(f.name || sm.id)}</b></p><p class="zc-small">${esc(f.idKind === "email" ? "Email ID" : "Employee, Associate, Vendor or Member ID")} · up to ${typeof f.cap === "number" ? f.cap.toLocaleString("en-IN") : esc(f.cap)} people · ${esc(f.winners)} winner${f.winners == 1 ? "" : "s"}${ps.length ? " · " + esc(ps.join(", ")) : ""} · ${f.mode === "auto" ? "the game starts by itself" : "you start the game"}${f.who === "list" ? " · only the people on your ID list" : ""}</p><p class="zc-small">Draw time: ${esc(fmt(new Date(`${f.day}T${f.time}`).getTime()))}${f.mode === "auto" ? " (the game can begin a few minutes later)" : ""}</p></div>${S.quickDone ? `<p class="zc-small" id="qs-note">Filled in for you. Tap any step above to change it. To invite people, open 2 People and paste or upload their IDs.</p>` : ""}
      ${field("f-email", "Your e-mail (the result is sent here)", f.email, 'type="email" autocomplete="email"')}${field("f-phone", "Your mobile number (required to publish; choose the country code first)", f.phone, 'type="tel" inputmode="tel" autocomplete="tel"')}<div id="k1"></div>
      <button class="zc-btn" id="pub" data-needs="K1" style="min-height:48px;margin-top:10px">Publish</button><p class="zc-small">The game starts only after you have paid in your console.</p>`;
  }
  function hostsBlock() {
    if (!isOrg()) return "";
    return `<div class="zc-block"><h3>Host and Co-host (optional)</h3><p class="zc-small">A Host can start the game, Pause and Resume. A Co-host helps with people. Each gets their own link.</p>${field("f-hn", "Host name", "", 'maxlength="40"')}${field("f-he", "Host e-mail", "", 'type="email"')}<button type="button" class="zc-btn zc-btn-s" id="addhost" style="min-height:44px;margin-top:8px">Add a Host</button>${S.hostLink ? `<p class="zc-small">Send this link to your Host: <code style="word-break:break-all">${esc(S.hostLink)}</code></p>` : ""}${field("f-cn", "Co-host name", "", 'maxlength="40"')}${field("f-cp", "Co-host mobile", "", 'type="tel"')}<button type="button" class="zc-btn zc-btn-s" id="addcohost" style="min-height:44px;margin-top:8px">Add a Co-host</button>${S.coLink ? `<p class="zc-small">Send this link to your Co-host: <code style="word-break:break-all">${esc(S.coLink)}</code></p>` : ""}</div>`;
  }

  /* ---------------- the game link and the ID list (owner rules v1.1) ---------------- */
  const gameLink = () => `${location.origin}/z.html?e=${eid}`;
  /** The unique game link: made in every case, as soon as the draft exists. */
  function linkBlock() {
    if (!eid) return `<div class="zc-block"><h3>Your game link</h3><p class="zc-small">Your game link appears here as soon as you press Save and continue.</p></div>`;
    return `<div class="zc-block"><h3>Your game link</h3><p><code style="word-break:break-all">${esc(gameLink())}</code></p><button type="button" class="zc-btn zc-btn-s" id="copy" style="min-height:44px">Copy link</button><p class="zc-small">This link is yours alone. ${S.f && S.f.who === "list" ? "Your invitees open it and enter their ID." : "Share it with the people who may register."}</p></div>`;
  }
  /** Splits pasted or uploaded text into IDs: one on each line, or separated by commas, semicolons or tabs. */
  const parseIds = (text) => String(text || "").split(/[\n\r,;\t]+/).map((x) => x.trim()).filter(Boolean);
  function inviteBlock() {
    const f = S.f;
    return `<div class="zc-block" id="invite"><h3>${INVITE.h}</h3><p>${f.idKind === "email" ? "No names are needed." : INVITE.p1}</p><p>${f.idKind === "email" ? "Just upload or paste the Email IDs of the people you want to invite." : INVITE.p2}</p><p>${INVITE.p3}</p><p class="zc-small">${INVITE.p4} A winner's ID is kept for 365 days.</p>
      ${eid ? `<label class="zc-lbl" for="f-ids">Paste IDs (one on each line)</label><textarea class="zc-in" id="f-ids" rows="5" maxlength="60000" placeholder="A-1101&#10;A 1102&#10;A/1103">${esc(S.ids)}</textarea>
      <div class="zc-chips" style="margin-top:8px"><label class="zc-btn zc-btn-s zc-btn-alt" for="f-file" style="min-height:44px;display:inline-flex;align-items:center">Upload a file (.csv or .txt)</label><input id="f-file" type="file" accept=".csv,.txt,text/csv,text/plain" style="position:absolute;left:-9999px"><button type="button" class="zc-btn zc-btn-s" id="addids" style="min-height:44px">Add to your list</button></div>
      <p class="zc-small">Spaces, dashes and slashes do not matter: A-1101, A 1101 and A/1101 are the same ID.</p><div id="k6"></div>` : `<p class="zc-small">Press Save and continue first. Then you can paste or upload your IDs here.</p>`}
      <div class="zc-chips" style="margin-top:8px">${chip(!!f.family, 'data-family="1"', `Each person on your list can invite ${FAMILY} more`)}</div><p class="zc-small">${f.family ? `Each listed person gets a link to invite up to ${FAMILY} family members or friends. Their requests come to you.` : "Only the people on your list can join."}</p>
      ${eid && S.pp ? peopleBlock() : ""}</div>`;
  }
  /** Who is on the list, who is waiting for an answer, and the log. Only the Organizer and a Host see these. */
  function peopleBlock() {
    const pp = S.pp, w = pp.waiting || [], list = pp.people || [];
    const waiting = w.length ? `<h4>People asking to join: ${w.length}</h4><p class="zc-small">Nobody is left out.</p>${w.map((x) => `<div class="zrow"><span><b>${esc(x.empId || "ID")}</b>${x.location ? " · " + esc(x.name) + " · " + esc(x.location) : ""}${x.inviter ? " · through " + esc(x.inviter) : ""}</span><span><button type="button" class="zc-btn zc-btn-s" data-admit="${esc(x.id)}" style="min-height:44px">Confirm</button> <button type="button" class="zc-btn zc-btn-s zc-btn-alt" data-decline="${esc(x.id)}" style="min-height:44px">Not now</button></span></div>`).join("")}${w.length > 1 ? `<div class="zc-chips"><button type="button" class="zc-btn zc-btn-s" id="admitall" style="min-height:44px">Confirm all</button><button type="button" class="zc-btn zc-btn-s zc-btn-alt" id="declineall" style="min-height:44px">Not now for all</button></div>` : ""}` : `<p class="zc-small">Nobody is waiting for your answer.</p>`;
    const rows = list.slice(0, 50).map((x) => `<div class="zrow"><span><b>${esc(x.empId || "ID")}</b> · ${esc(x.status === "joined" ? "joined" : x.status === "removed" ? "removed" : "invited")}${x.inviter && x.inviter !== "Organizer" ? " · " + esc(x.inviter) : ""}</span>${x.status === "removed" ? "" : `<button type="button" class="zc-btn zc-btn-s zc-btn-alt" data-remove="${esc(x.id)}" style="min-height:44px">Remove</button>`}</div>`).join("");
    const log = (S.log || []).slice(0, 30).map((x) => `<div class="zrow"><span><b>${esc(x.id || "ID")}</b> · ${esc(x.kind)} · through ${esc(x.through)}${x.by ? " · by " + esc(x.by) : ""}</span><i>${esc(fmt(x.ms))}</i></div>`).join("");
    return `<div id="people"><h4>Your list: ${esc(pp.total != null ? pp.total : list.length)} ${(pp.total != null ? pp.total : list.length) === 1 ? "ID" : "IDs"}</h4>${rows || `<p class="zc-small">No IDs yet.</p>`}${list.length > 50 ? `<p class="zc-small">and ${list.length - 50} more</p>` : ""}${waiting}<details><summary>Invite and approval log</summary>${log || `<p class="zc-small">Nothing in the log yet.</p>`}</details></div>`;
  }
  const canSeeList = () => roleOf() !== "cohost";
  async function loadPeople() {
    if (!eid || !S.f || S.f.who !== "list" || !canSeeList()) { S.pp = null; return; }
    try { S.pp = await api("GET", `/api/z/${eid}/people`); const w = await api("GET", `/api/z/${eid}/waiting`); S.pp.waiting = w.waiting || []; S.log = (await api("GET", `/api/z/${eid}/people/log`)).log || []; } catch (e) { S.pp = null; }
  }
  async function addIds(raw) {
    const ids = parseIds(raw);
    if (!ids.length) { S.err = "Please paste or upload at least one ID."; return paint(); }
    let added = 0, dup = 0, bad = [];
    const cons = window.CBConsent ? CBConsent.payload($app, "K6") : undefined;
    for (let i = 0; i < ids.length; i += 200) {
      const r = await api("POST", `/api/z/${eid}/people`, { people: ids.slice(i, i + 200).map((empId) => ({ empId })), consent: cons });
      added += r.added || 0; dup += r.duplicates || 0; bad = bad.concat((r.invalid || []).map((x) => (x.id || x.raw || "") + ": " + x.why));
    }
    S.ids = ""; S.note = `${added} added.${dup ? " " + dup + " were already on your list." : ""}${bad.length ? " " + bad.length + " could not be used: " + bad.slice(0, 3).join("; ") + (bad.length > 3 ? "..." : "") : ""}`;
    await loadPeople();
  }
  function readStep() {
    const f = S.f, v = (id) => { const el = document.getElementById(id); return el ? el.value : null; };
    if (S.step === 1 && v("f-name") !== null) f.name = v("f-name").trim();
    if (S.step === 2 && v("f-cap") !== null) { const r = v("f-cap").trim(); f.cap = /^\d+$/.test(r) ? Number(r) : r; } // kept as typed: Save says what to fix (never changed silently)
    if (S.step === 2 && v("f-ids") !== null) S.ids = v("f-ids");
    if (S.step === 3 && v("f-day") !== null) { f.day = v("f-day"); f.time = v("f-time"); }
    if (S.step === 4 && v("f-winners") !== null) { { const r = v("f-winners").trim(); f.winners = /^\d+$/.test(r) ? Number(r) : r; } readPrizes(); }
    if (S.step === 5 && v("f-bn") !== null) { f.brandName = v("f-bn").trim(); f.message = v("f-msg").trim(); }
    if (S.step === 6 && v("f-email") !== null) { f.email = v("f-email").trim(); const box = document.getElementById("f-phone"); f.phone = window.PhoneField && box ? PhoneField.value(box) : v("f-phone").trim(); }
  }
  async function save() { // every step saves what it holds; the first save makes the draft
    const f = S.f, startMs = new Date(`${f.day}T${f.time}`).getTime();
    // Every answer the page itself can check, all at once and in step order; nothing is sent until they are right.
    const bad = [], whole = (x) => /^\d+$/.test(String(x).trim()) && Number(x) >= 1;
    if (!whole(f.cap)) bad.push(["cap", "Please type the number of people as a whole number, 1 or more, for example 100."]);
    else if (Number(f.cap) > MAX_SIZE) bad.push(["cap", "Please choose 10,000 people or fewer. " + BIGGER]);
    if (!Number.isFinite(startMs)) bad.push([!f.day || !Number.isFinite(new Date(`${f.day}T00:00`).getTime()) ? "day" : "time", "Pick the date and time of the draw."]);
    if (!whole(f.winners)) bad.push(["winners", "Please type the number of winners as a whole number, 1 or more."]);
    if (qLines(f.prizes).some((l) => !l.replace(/[<>`]/g, "").trim())) bad.push(["prizes", "Please write each prize in letters or numbers: a line of signs alone cannot be saved."]);
    else if ((f.pzSel || []).some((s, i) => s === OTHER && !String(String(f.prizes || "").split("\n")[i] || "").trim())) bad.push(["prizes", "Please write the prize where Other is chosen, or choose a prize from the list."]); // Other with nothing written is never saved as "No prize" silently
    // the colour row always shows what the server will keep: a colour needs a name, a name needs a colour, "No colour" means no brand
    // removing a saved brand: the name left empty and its colour not touched since -> no brand (the row then shows No colour, and "Brand removed.").
    // Decided here, applied only once nothing else refuses the Save (a refusal elsewhere leaves the colour row as it was).
    const removing = !f.brandName && !!f.brandColor && !f.colourTouch && !!(S.sum && S.sum.brand) && f.brandColor === S.sum.brand.color;
    if (f.brandColor && !f.brandName && !removing) bad.push(["brandColor", ADD_NAME]); // a colour with no name is never dropped silently
    if (f.brandName && !f.brandColor) bad.push(["brandColor", "Choose a colour for the company name."]);
    if (bad.length) throw Object.assign(fieldErr(bad[0][0], bad[0][1]), { all: bad });
    if (removing) f.brandColor = "";
    const cap = Number(f.cap), winners = Number(f.winners);
    if (!eid) { // the draft is made first; its id is kept only once it exists (a refused first Save never leaves the page waiting on a game that is not there)
      const id = rid();
      if (window.CBFunnel) CBFunnel.report("game_created", { size: cap });
      await api("POST", "/api/z", { id, startRound: roundOf(Math.max(startMs, Date.now() + 120000)), callSeconds: 12, cap, name: f.name || undefined, verify: "id", idKind: f.idKind, whoCanJoin: f.who });
      eid = id; S.fLoaded = true; // the form on the screen is the person's own: loading the new draft must not write over it
      history.replaceState(null, "", "/zc.html?e=" + eid);
    }
    { // every Save sends every answer, the first one too (brand and message typed before the first Save are kept)
      await api("PATCH", `/api/z/${eid}/settings`, { startRound: roundOf(startMs), callSeconds: 12, cap, name: f.name || "", verify: "id", idKind: f.idKind, whoCanJoin: f.who, invites: { on: f.who === "list" && !!f.family, per: FAMILY, cats: ["family"] }, brand: f.brandName ? { name: f.brandName, color: f.brandColor } : null, opening: f.message ? [{ kind: "speech", title: f.message }] : [] });
    }
    const prizes = qPlaces(f.prizes); // in place order; "No prize" between two prizes is sent as "" so each prize stays with its place (the stored list keeps its shape)
    await api("POST", `/api/z/${eid}/drawset`, { winners, prizes, mode: f.mode });
  }

  /* ---------------- game day ---------------- */
  function dayView() {
    const s = S.sum, d = s.draw || {}, origin = location.origin, link = `${origin}/z.html?e=${eid}`;
    // a prize that cannot be awarded (more winners chosen than people entered) is said plainly, before and after the draw
    const want = Number(d.winners) || 0, got = Number(d.drawn ? d.entries : s.participants) || 0;
    const short = want > got ? `<div class="zc-alert" role="status"><h3>${d.drawn ? "Some prizes were not awarded" : "Not every prize can be awarded yet"}</h3><p>${d.drawn ? `Entries: ${got}. Winners chosen: ${want}. Prizes not awarded: ${want - got}.` : `You chose ${want} ${want === 1 ? "winner" : "winners"} and ${got} ${got === 1 ? "person has" : "people have"} registered. One entry can win one prize, so ${want - got} ${want - got === 1 ? "prize" : "prizes"} would not be awarded.`}</p></div>` : "";
    let h = `<div class="zc-block"><h3>${esc(s.name || s.id)}</h3><p>${esc(s.participants)} registered${s.limit ? " of " + Number(s.limit).toLocaleString("en-IN") : ""}. ${d.drawn ? "The draw is done." : d.closed ? "Registration is closed." : "Registration is open."}</p><p class="zc-small">Start time: ${esc(fmt(s.startMs))} · ${d.mode === "manual" ? "you start the game: you or a Host press Start" : "the game starts by itself"}</p></div>`;
    h += short;
    if (isOrg() && (S.reqs || []).length) h += `<div class="zc-alert" id="aireq"><h3>Your AI assistant is asking</h3><p>Delete all participant data${S.reqs[0].note ? ": " + esc(S.reqs[0].note) : ""}. Nothing is deleted yet.</p><div class="zc-chips"><button type="button" class="zc-btn zc-btn-s zc-btn-bad" id="reqok" style="min-height:44px">Confirm: delete all participant data</button><button type="button" class="zc-btn zc-btn-s zc-btn-alt" id="reqno" style="min-height:44px">Dismiss</button></div></div>`;
    if (s.status && /NOT PAID|payment due/.test(s.status)) h += `<div class="zc-alert"><h3>Pay in your console</h3><p>The game starts only after you have paid. Open your console to pay for this game.</p><a class="zc-btn" href="${CONSOLE}/" style="min-height:48px">Pay in your console</a></div>`;
    h += `<div class="zc-block"><h3>Share this link</h3><p><code style="word-break:break-all">${esc(link)}</code></p><button class="zc-btn zc-btn-s" id="copy" style="min-height:44px">Copy link</button>${d.drawn ? "" : `<p class="zc-small">Your invitees open this link and enter their ID.</p>`}</div>`;
    if (s.whoCanJoin === "list" && S.pp && canSeeList()) h += `<div class="zc-block"><h3>Your ID list</h3><p class="zc-small">${INVITE.p3}</p>${peopleBlock()}<p class="zc-small">${INVITE.p4} A winner's ID is kept for 365 days.</p></div>`;
    if (canRun() && !d.drawn) {
      h += `<div class="zc-block"><h3>Controls</h3><div class="zc-chips">${d.mode === "manual" && !d.drawing ? `<button class="zc-btn" id="drawnow" style="min-height:48px"${d.paused ? " disabled" : ""}>Start the game</button>` : ""}${d.drawing ? `<p class="zc-small"><b>The game has started.</b> The list of entries is closed and ${d.winners === 1 ? "the winner appears" : "the winners appear"} in a few seconds.</p>` : ""}${d.paused ? `<button class="zc-btn zc-btn-alt" id="resume" style="min-height:48px">Resume</button>` : `<button class="zc-btn zc-btn-alt" id="pause" style="min-height:48px">Pause</button>`}</div>${d.paused ? `<p class="zc-small"><b>Paused.</b> Nothing registers and nothing is drawn. The start time waits.</p>` : ""}${S.ctlErr ? `<p class="zc-small">${esc(S.ctlErr)}</p>` : ""}<p class="zc-small">Only you and your Host can press Start, Pause or Resume. Each is logged with the role.</p></div>`;
      if (roleOf() === "host" && S.hk === "waiting") h += `<div class="zc-alert"><h3>Waiting for the Organizer</h3><p>Your pause key was sent. The Organizer approves it in their console. Then Pause and Resume work for you.</p></div>`;
      if (isOrg() && S.hkKey) h += `<div class="zc-alert"><h3>A Host asks to pause and resume</h3><p>Approve the Host key. It can only Pause and Resume, and every use is logged as Host.</p><button class="zc-btn" id="hkok" style="min-height:48px">Approve Host key</button></div>`;
      if (isOrg() && !s.rehearsal && !/draft/.test(s.status || "") && isDemo()) h += `<div class="zc-block" style="opacity:.55"><h3>Rehearsal</h3><p class="zc-small">A demo is already a practice game, so a rehearsal is not part of it.</p><button class="zc-btn zc-btn-s zc-btn-alt" type="button" disabled aria-disabled="true" style="min-height:44px">Start a rehearsal</button></div>`;
      else if (isOrg() && !s.rehearsal && !/draft/.test(s.status || "")) h += `<div class="zc-block"><h3>Rehearsal</h3><p class="zc-small">A rehearsal has up to 10 people and no prizes. It does not change your real draw.</p><button class="zc-btn zc-btn-s zc-btn-alt" id="rehearse" style="min-height:44px">Start a rehearsal</button>${S.rehLink ? `<p class="zc-small">People link: <code style="word-break:break-all">${esc(S.rehLink)}</code></p>` : ""}</div>`;
    }
    if (canRun() && !d.drawn && !d.drawing) h += `<div class="zc-block"><h3>Change of phone</h3><p class="zc-small">A card plays on one phone only. If someone lost or changed their phone, enter their ID or mobile number (or # and their card number), then press Move to this phone: the next phone they join with keeps their card.</p><label class="zc-sr" for="ubph">Their ID, mobile number or card number</label><input id="ubph" class="zc-in" autocomplete="off" placeholder="ID, mobile or #12" value="${esc(S.ub || "")}"><button type="button" class="zc-btn zc-btn-s" id="unbind" style="min-height:44px">Move to this phone</button></div>`;
    if (d.drawn) h += `<div class="zc-block"><h3>Result</h3>${(d.result || []).map((w) => `<div class="zrow"><span><b>${esc(w.place)}</b> ${esc(w.who)}</span><i>${esc(w.prize)}</i></div>`).join("")}<p class="zc-small">${esc(d.entries)} ${d.entries === 1 ? "entry" : "entries"}. Beacon round ${esc(d.round)}. ${esc(d.fairness)}</p></div>`;
    if (isOrg() && !/draft/.test(s.status || "")) h += `<div class="zc-block"><h3>Report</h3><button class="zc-btn zc-btn-s zc-btn-alt" id="newreport" style="min-height:44px">New report link</button>${S.reportUrl ? `<p class="zc-small"><code style="word-break:break-all">${esc(S.reportUrl)}</code></p>` : ""}<p class="zc-small">The report link works for 19 hours after the draw. A new link stops the old one.</p></div>`;
    if (isOrg() && !/draft/.test(s.status || "")) h += `<div class="zc-block" id="delbox"><h3>Participant data</h3><p class="zc-small">Open the report and save the PDF before you delete: the report link stops working.</p><button type="button" class="zc-btn zc-btn-s zc-btn-bad" id="delall" style="min-height:44px">Delete all participant data</button></div>`;
    h += `<div class="zc-block"><h3>Next</h3><button class="zc-btn zc-btn-s zc-btn-alt" id="cloneme" style="min-height:44px">New draw like this one</button><p class="zc-small">Copies the settings: number of winners, prizes, automatic or manual. Co-hosts the old draw still holds get new links; they are deleted about 20 hours after a draw. Never the people, the time or the result.</p><a class="zc-small" href="/zc.html">Your draws</a></div>`;
    return h;
  }

  function view() {
    if (!secret) return signinView();
    if (!S.who) return frame(`<p class="zmsg" style="margin:20px 0">Loading…</p>`);
    if (!eid && S.f && S.quick) return quickView(); // 1.7.0 OD-1: a new draw opens on Quick start
    if (!eid) return S.f ? frame(stepNav() + `<div class="zc-block" id="stepbody">${stepBody()}</div>${navButtons()}`) : homeView();
    if (!S.sum) return frame(`<p class="zmsg" style="margin:20px 0">Loading…</p>`);
    if (S.sum.status === "draft" || S.editing) return frame(stepNav() + `<div class="zc-block" id="stepbody">${stepBody()}</div>${navButtons()}`);
    return frame(dayView());
  }
  const navButtons = () => `<div class="zc-chips" style="margin-top:10px">${S.step > 1 ? `<button class="zc-btn zc-btn-alt" id="back" style="min-height:48px">Back</button>` : ""}${S.step < 6 ? `<button class="zc-btn" id="next" style="min-height:48px">Save and continue</button>` : ""}</div>`;

  window.ctzFocus = (n) => { try { if (n >= 1 && n <= 6) { S.quick = false; S.step = Number(n); paint(); } } catch (e) { /* the guide only moves the view */ } };
  function paint() {
    $app.className = "zapp zc";
    $app.innerHTML = view();
    const $ = (id) => document.getElementById(id), on = (id, fn) => {
      const el = $(id); if (!el) return;
      el.onclick = function (ev) { // step 12: a button that is working says so and cannot be pressed twice
        const r = fn.call(this, ev);
        if (r && typeof r.then === "function" && el.tagName === "BUTTON") {
          const was = el.innerHTML;
          el.disabled = true; el.setAttribute("aria-busy", "true"); el.textContent = "Working\u2026";
          const back = () => { if (el.getAttribute("aria-busy")) { el.disabled = false; el.removeAttribute("aria-busy"); el.innerHTML = was; } };
          r.then(back, back);
        }
        return r;
      };
    };
    on("again", () => { secret = ""; ss.set("cbz-org", ""); S.expired = false; S.err = ""; S.note = ""; paint(); });
    on("new", () => { S.f = formFromSum({}); S.step = 1; S.quick = true; S.note = ""; S.err = ""; paint(); }); // 1.7.0 OD-1: Quick start first
    on("qs-go", quickGo);
    on("qs-steps", () => { S.quick = false; S.step = 1; S.err = ""; paint(); }); // the step-by-step (customized) path, as before
    wirePrizes();
    { const w = $("f-winners"), box = $("f-prizes"); if (w && box) w.addEventListener("input", () => { readPrizes(); const r = w.value.trim(); S.f.winners = /^\d+$/.test(r) ? Number(r) : r; box.innerHTML = prizeRows(S.f); wirePrizes(); }); } // one row per winner, redrawn in place so the cursor stays in the number
    on("demo", startDemo);
    document.querySelectorAll("[data-clone]").forEach((b) => (b.onclick = () => cloneGame(b.dataset.clone)));
    on("cloneme", () => cloneGame(eid));
    on("delall", () => eraseAll(false));
    on("reqok", () => eraseAll(true));
    on("reqno", async () => { try { await api("POST", `/api/z/${eid}/control/request/clear`, {}); S.reqs = []; } catch (e) { S.err = e.message; } paint(); });
    on("signout", () => { window.CTK.signOut(); location.href = "/zc.html"; });
    { const box = $("ubph"); if (box) box.oninput = () => { S.ub = box.value; }; }
    on("unbind", async () => { // REG-S1320: "#12" is a card number, a long run of digits is a mobile number, anything else is the person's ID
      const t = String(S.ub || "").trim(), n = /^#\s*(\d{1,5})$/.exec(t);
      const body = n ? { seat: Number(n[1]) } : /^\+?[\d\s()-]+$/.test(t) && t.replace(/\D/g, "").length >= (/^(\+|00)/.test(t) ? 8 : 10) ? { phone: t } : /^\d+$/.test(t) ? { phone: t, empId: t } : { empId: t };
      try { await api("POST", `/api/z/${eid}/unbind`, body); S.ub = ""; S.err = ""; S.note = "Done. The next phone they join with keeps their card."; } catch (e) { S.err = e.message; }
      paint();
    });
    document.querySelectorAll("[data-step]").forEach((b) => (b.onclick = () => { readStep(); S.step = Number(b.dataset.step); S.err = ""; paint(); }));
    document.querySelectorAll("[data-who]").forEach((b) => (b.onclick = async () => { readStep(); S.f.who = b.dataset.who; if (S.f.who === "list" && eid) await loadPeople(); paint(); }));
    document.querySelectorAll("[data-family]").forEach((b) => (b.onclick = () => { readStep(); S.f.family = !S.f.family; paint(); }));
    const k6 = $("k6"); if (k6 && window.CBConsent) { k6.innerHTML = CBConsent.html("K6"); CBConsent.wire($app, "K6", S.k6); }
    const ff = $("f-file"); if (ff) ff.onchange = () => { const file = ff.files && ff.files[0]; if (!file) return; if (file.size > 2000000) { S.err = "That file is too big. Please use a list of up to 2 MB."; return paint(); } const rd = new FileReader(); rd.onload = () => { const t = $("f-ids"); S.ids = (t ? t.value + "\n" : "") + String(rd.result || ""); paint(); }; rd.readAsText(file); };
    on("addids", async () => { readStep(); if (S.busy) return; S.busy = true; S.err = ""; try { await addIds(S.ids); } catch (e) { S.busy = false; return fail(e); } S.busy = false; paint(); });
    const decide = async (wid, decision) => { try { await api("POST", `/api/z/${eid}/waiting/${wid}`, { decision }); S.note = decision === "admit" ? "Approved." : "Declined."; await loadPeople(); } catch (e) { S.err = e.message; } paint(); };
    document.querySelectorAll("[data-admit]").forEach((b) => (b.onclick = () => decide(b.dataset.admit, "admit")));
    document.querySelectorAll("[data-decline]").forEach((b) => (b.onclick = () => decide(b.dataset.decline, "decline")));
    const decideAll = async (decision) => { try { await api("POST", `/api/z/${eid}/waiting/all`, { decision }); S.note = decision === "admit" ? "All approved." : "All declined."; await loadPeople(); } catch (e) { S.err = e.message; } paint(); };
    on("admitall", () => decideAll("admit")); on("declineall", () => decideAll("decline"));
    document.querySelectorAll("[data-remove]").forEach((b) => (b.onclick = async () => { if (!confirm("Remove this ID from your list?")) return; try { await api("POST", `/api/z/${eid}/people/${b.dataset.remove}/remove`, {}); S.note = "Removed."; await loadPeople(); } catch (e) { S.err = e.message; } paint(); }));
    document.querySelectorAll("input[data-q],textarea[data-q]").forEach((x) => { const k = x.dataset.q, go = () => qClear(k); x.addEventListener("input", go); x.addEventListener("change", go); });
    document.querySelectorAll("[data-cap]").forEach((b) => (b.onclick = () => { readStep(); if (S.f.cap !== Number(b.dataset.cap)) qClear("cap"); if (window.CBFunnel) CBFunnel.report("size_chosen", { size: Number(b.dataset.cap) || undefined }); S.f.cap = Number(b.dataset.cap); paint(); }));
    document.querySelectorAll("[data-dmode]").forEach((b) => (b.onclick = () => { readStep(); if (S.f.mode !== b.dataset.dmode) qClear("mode"); S.f.mode = b.dataset.dmode; paint(); }));
    document.querySelectorAll("[data-color]").forEach((b) => (b.onclick = () => { readStep(); const c = b.dataset.color || ""; if (S.f.brandColor !== c) qClear("brandColor"); S.f.colourTouch = true; S.f.brandColor = c; paint(); }));
    { const bn = $("f-bn"); if (bn) bn.addEventListener("input", () => { if (S.f && bn.value.trim() && S.bad.brandColor === ADD_NAME) qClear("brandColor"); }); } // the name typed: the "add the company name" cross goes (erasing it to retype keeps the colour)
    on("back", () => { readStep(); S.step -= 1; S.err = ""; paint(); });
    on("next", async () => { readStep(); if (S.busy) return; S.busy = true; S.err = ""; try { const hadBrand = !!(S.sum && S.sum.brand); await save(); S.note = "Saved."; const n = S.step; S.step += 1; await load(); qSaved(n, hadBrand); } catch (e) { return failSave(e); } S.busy = false; paint(); });
    const k1 = $("k1");
    if (k1 && window.CBConsent) { k1.innerHTML = CBConsent.html("K1"); CBConsent.wire($("app"), "K1", S.k1); }
    on("pub", async () => {
      readStep(); if (S.busy) return; S.busy = true; S.err = "";
      try {
        await save();
        try { if (window.TBControl) await TBControl.ensureKey(eid, { token: secret, base: BASE, prefix: "/api/z" }); } catch (e) { /* pause needs this key; the console says so on the day */ }
        const pr = await api("POST", `/api/z/${eid}/publish`, { email: S.f.email, phone: S.f.phone, consent: CBConsent.payload($("app"), "K1") });
        if (window.CBFunnel) CBFunnel.report("game_published", { mode: S.f.mode === "manual" ? "manual" : "auto" });
        S.editing = false; S.note = pr && pr.needsOrganizer ? "Ready. The organizer opens the link and publishes it." : pr.paid ? "Published. Share the link." : "Published. Pay before the draw so it can happen."; await load();
      } catch (e) { return failSave(e); }
      S.busy = false; paint();
    });
    on("addhost", async () => { try { const r = await api("POST", "/api/org/host", { label: $("f-hn").value.trim() || "Host", email: $("f-he").value.trim() }); S.hostLink = r.link || ""; S.note = "Host added. Send them their link."; } catch (e) { S.err = e.message; } paint(); });
    on("addcohost", async () => { try { const r = await api("POST", "/api/org/cohost", { label: $("f-cn").value.trim(), phone: window.PhoneField ? PhoneField.value($("f-cp")) : $("f-cp").value.trim(), e: eid }); S.coLink = r.link || ""; S.note = "Co-host added. Send them their link."; } catch (e) { S.err = e.message; } paint(); });
    on("copy", async () => { try { await navigator.clipboard.writeText(`${location.origin}/z.html?e=${eid}`); S.note = "Link copied."; } catch (e) { S.note = "Select the link and copy it."; } paint(); });
    on("drawnow", async () => { const one = ((S.sum && S.sum.draw) || {}).winners === 1; if (!confirm("Start the game now? The list of entries closes and " + (one ? "the winner is" : "the winners are") + " picked in a few seconds.")) return; try { const r = await api("POST", `/api/z/${eid}/drawnow`, {}); S.note = r && r.pending ? "The game has started. The list of entries is closed. " + (one ? "The winner appears" : "The winners appear") + " in a few seconds." : "The game has started and the draw is done."; try { window.CBReact && window.CBReact.react("ta_da"); } catch (e) { /* optional */ } await load(); for (let i = 0; i < 20 && S.sum && S.sum.drawing && !S.sum.drawn; i++) { await new Promise((ok) => setTimeout(ok, 3000)); await load(); paint(); } if (S.sum && S.sum.drawn) S.note = "The draw is done."; } catch (e) { S.err = e.message; } paint(); });
    on("hkok", async () => { try { const r = await TBControl.hostApprove(eid, { token: secret, base: BASE, prefix: "/api/z" }, S.hkKey); if (!r.ok) throw new Error(r.reason); S.hkKey = ""; S.note = "Host key approved."; } catch (e) { S.err = e.message; } paint(); });
    on("closeacct", async () => { if (!confirm("Close your account? This removes your sign-in and details. This cannot be undone.")) return; try { await api("POST", "/api/org/close", { confirm: true }); ss.set("cbz-org", ""); S.note = "Your account is closed."; location.href = "/"; } catch (e) { S.err = e.message; paint(); } });
    on("newreport", async () => { try { const r = await api("POST", `/api/z/${eid}/reportlink`, {}); S.reportUrl = r.url || ""; S.note = "New report link made. The old one stops working."; } catch (e) { S.err = e.message; } paint(); });
    on("pause", () => control("pause"));
    on("resume", () => control("resume"));
    on("rehearse", async () => { try { const r = await api("POST", `/api/z/${eid}/rehearsal`, {}); S.rehLink = r.guestUrl || ""; S.note = r.message || "Rehearsal ready."; } catch (e) { S.err = e.message; } paint(); });
  }
  async function startDemo() {
    try { S.busy = true; const id = rid(), t = Date.now() + 3600000; await api("POST", "/api/z", { id, demo: true, startRound: roundOf(t), callSeconds: 12, cap: 10, name: "Lucky Draw", verify: "id", idKind: "emp", whoCanJoin: "list" }); await api("POST", `/api/z/${id}/drawset`, { winners: 1, prizes: [], mode: "manual" }); location.href = "/zc.html?e=" + id; } catch (e) { fail(e); }
  }
  /* Deletes every participant's data, only after a plain confirmation. The server refuses while the game is being played or while the report e-mail is still to be sent. */
  async function eraseAll(fromRequest) {
    if (!window.confirm("Delete all participant data now? This cannot be undone." + (S.sum && S.sum.draw && S.sum.draw.drawn ? " The winners record stays." : " The draw has not been made: everyone who has registered loses their entry.") + " The report link stops working.")) return;
    S.err = ""; S.note = "";
    try {
      const r = await api("POST", "/api/z/" + eid + "/erase", {});
      S.note = r.erased === 1 ? "1 participant deleted." : r.erased + " participants deleted.";
      if (fromRequest) { await api("POST", `/api/z/${eid}/control/request/clear`, {}); S.reqs = []; }
      await load();
    } catch (e) { S.err = e.message; }
    paint();
  }
  async function control(action) {
    S.err = ""; S.ctlErr = "";
    try {
      const au = { token: secret, base: BASE, prefix: "/api/z" };
      const r = roleOf() === "host" ? await TBControl.hostPublish(eid, au, action) : await TBControl.publish(eid, au, action);
      if (r.status >= 400) throw new Error((r.data && r.data.error) || "Could not " + action + ".");
      try { window.CBReact && action === "pause" && window.CBReact.react("hang_on"); } catch (e) { /* optional */ }
      S.note = action === "pause" ? "Pause sent. It starts in about 40 seconds, so every phone stops together." : "Resume sent. It starts in about 40 seconds.";
      await new Promise((ok) => setTimeout(ok, 1500)); await load();
    } catch (e) { S.err = e.message || "Could not " + action + "."; }
    paint();
  }
  function showCohostLinks(list, url) {
    const box = document.createElement("div"); box.className = "zc-alert"; box.id = "cohostlinks"; box.setAttribute("role", "status");
    const h = document.createElement("h3"); h.textContent = "Your Co-hosts have new links"; box.append(h);
    const p = document.createElement("p"); p.className = "zc-small"; p.textContent = "Send each person their own link now. It is shown only this once."; box.append(p);
    for (const l of list) { const lab = document.createElement("label"); lab.className = "zc-lbl"; lab.textContent = l.label; const i = document.createElement("input"); i.className = "zc-in"; i.readOnly = true; i.value = l.link; lab.append(i); box.append(lab); }
    const a = document.createElement("a"); a.className = "zc-btn zc-btn-s"; a.href = url; a.textContent = "Open the new draw"; box.append(a);
    document.body.prepend(box); box.scrollIntoView();
  }
  async function cloneGame(from) {
    try {
      const r = await api("POST", `/api/z/${from}/clone`, {}), url = "/zc.html?e=" + r.id;
      if (!r.cohostLinks || !r.cohostLinks.length) { if (r.teamNote) alert(r.teamNote); location.href = url; return; }
      showCohostLinks(r.cohostLinks, url); // REG-S1303: the new Co-host links are shown once, before the new draw is opened
    } catch (e) { S.err = e.message; paint(); }
  }
  async function load() {
    if (!eid) return;
    S.sum = await api("GET", `/api/z/${eid}/summary`);
    S.f = S.f || formFromSum(S.sum);
    if (S.sum.status === "draft" && !S.fLoaded) { S.f = formFromSum(S.sum); S.fLoaded = true; }
    try { // the Host key: a Host offers theirs, the Organizer approves it
      const au = { token: secret, base: BASE, prefix: "/api/z" };
      if (window.TBControl && S.sum.status !== "draft" && !(S.sum.draw && S.sum.draw.drawn)) {
        if (roleOf() === "host") { const o = await TBControl.hostOffer(eid, au); S.hk = o.ok && !o.approved ? "waiting" : ""; }
        else if (isOrg()) S.hkKey = (await TBControl.hostWaiting(eid, au)) || "";
      }
    } catch (e) { /* the pause buttons still say what is missing */ }
    S.reqs = []; // what the AI assistant has asked for and the Organizer has not answered yet (deletion only)
    if (isOrg() && S.sum.status !== "draft") { try { S.reqs = ((await api("GET", `/api/z/${eid}/control/request`)).requests || []).filter((x) => x.action === "erase"); } catch (e) { /* asked again at the next refresh */ } }
    if (S.sum.startPending) { S.f.day = ""; S.f.time = ""; S.step = 3; }
    if (S.sum.whoCanJoin === "list") { S.f.who = S.f.who || "list"; await loadPeople(); } else if (S.f.who === "list") await loadPeople(); else S.pp = null;
  }
  async function boot() {
    paint();
    if (!secret) return;
    try { S.who = await api("GET", "/api/whoami"); }
    catch (e) { if (e.status === 401 || e.status === 403) { secret = ""; ss.set("cbz-org", ""); S.expired = false; S.note = "Your sign-in has run out. Please sign in again."; } else S.err = e.message; return paint(); }
    try { S.demoOn = !!(await api("GET", "/api/game-manifest")).demo; } catch (e) { S.demoOn = false; }
    if (q.get("demo") === "1" && !S.demoOn) S.note = "The demo is not switched on yet." + (eid ? "" : " You can still make a draw for up to 10 people.");
    try { if (!eid) { S.list = (await api("GET", "/api/history")).engagements || []; if (q.get("new") === "1" || q.get("demo") === "1") { S.f = formFromSum({}); if (q.get("demo") === "1") S.f.cap = 10; else S.quick = true; } } else await load(); } catch (e) { S.err = e.message; }
    if (q.get("demo") === "1" && !eid && S.demoOn && !S.err) await startDemo(); // asked for a free game: it is made here (the demo button is only on the list screen, which this address does not show)
    paint();
    setInterval(async () => { if (eid && S.sum && S.sum.status !== "draft" && !document.hidden && !S.busy && !document.querySelector("[aria-busy]")) { try { await load(); paint(); } catch (e) { if (S.expired) paint(); /* otherwise next time */ } } }, 15000);
  }

if (window.CBFunnel) CBFunnel.report("viewed");
  (async () => { try { const m = await (await fetch(BASE + "/api/mode", { cache: "no-store" })).json(); if (m && m.mode === "TEST" && !document.getElementById("testmode")) { const b = document.createElement("div"); b.id = "testmode"; b.className = "ztest"; b.setAttribute("role", "status"); b.textContent = "TEST MODE: nothing here is real. No one outside the owner’s test list is e-mailed, and nothing is charged."; const app = document.getElementById("app"); app.parentNode.insertBefore(b, app); } } catch (e) { /* no banner when the mode cannot be read */ } })();
  boot();
})();
