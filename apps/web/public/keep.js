/* Corporate Lucky Draw: staying signed in. Signing in proves the e-mail once; after that this phone or laptop stays signed in (no timeout) until the person taps "Sign out".
   Only the keys named below are kept on the device (they are listed in the storage notice); everything else stays per-visit. If the browser blocks long-term storage,
   the visit-only store is used, and the person simply signs in again with their e-mail. */
(function () {
  if (window.CTK) return;
  var KEEP = { "cbz-org": 1, "cbz-alt": 1, "cbz-email": 1 };
  function lget(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function sget(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  /* A tab opened by the console (signin.js sets cbz-tab) holds a short-lived key for itself: this tab reads that key and never the one kept on the device, and never keeps it. A new sign-in in the tab ends this. */
  var TAB = { "cbz-org": 1, "cbz-alt": 1 };
  function tabOnly(k) { return !!TAB[k] && sget("cbz-tab") === "1"; }
  function endTab() { try { sessionStorage.removeItem("cbz-tab"); } catch (e) {} }
  function sdel(k) { try { sessionStorage.removeItem(k); } catch (e) {} }
  window.CTK = {
    get: function (k) {
      if (!KEEP[k] || tabOnly(k)) return sget(k);
      var v = lget(k); if (v !== null && v !== "") return v;
      var s = sget(k); if (s !== null && s !== "") { try { localStorage.setItem(k, s); } catch (e) {} return s; } // a visit-only value from before: keep it from now on
      return v !== null ? v : s;
    },
    set: function (k, v) {
      if (tabOnly(k)) { if (!v) { try { sessionStorage.setItem(k, v); } catch (e) {} return; } endTab(); } // clearing a console tab leaves the device's own sign-in alone
      if (KEEP[k]) { try { localStorage.setItem(k, v); } catch (e) {} } try { sessionStorage.setItem(k, v); } catch (e) {} },
    remove: function (k) { if (!tabOnly(k)) { try { localStorage.removeItem(k); } catch (e) {} } sdel(k); },
    signOut: function () {
      var tab = sget("cbz-tab") === "1"; // signing out of a console tab ends that tab only: it stays signed out and the sign-in kept on the device is not touched
      // the sign-in is also ended on the server (not for a console tab: the console ends its own keys)
      if (!tab) [window.CTK.get("cbz-org"), window.CTK.get("cbz-alt")].forEach(function (v) {
        var key = v; try { var o = JSON.parse(v); key = o && (o.token || o.key); } catch (e) {}
        if (key) try { fetch(((new URLSearchParams(location.search).get("api")) || "").replace(/\/$/, "") + "/api/signout", { method: "POST", headers: { "x-organizer": key }, keepalive: true }).catch(function () {}); } catch (e) {}
      });
      ["cbz-org", "cbz-alt"].forEach(function (k) { window.CTK.remove(k); });
      if (!tab) { try { localStorage.removeItem("tb_org_token"); } catch (e) {} }
    }
  };
})();
