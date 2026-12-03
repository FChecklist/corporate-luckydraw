/* The cups and the size list on the pricing page and the home page. The amounts are NOT written here: they come from TB.PACKS (common.js), the same table the pay screen reads and the server mirrors.
   Buyers outside India see the table's US dollar column; the printed page (no script) shows rupees. */
(function () {
  "use strict";
  var TB = window.TB; if (!TB || !TB.PACKS) return;
  var cur = TB.guessCurrency();
  var rows = document.querySelectorAll("table[data-cups] tr[data-pack], table[data-sizes] tr[data-pack]");
  for (var i = 0; i < rows.length; i++) {
    var n = Number(rows[i].getAttribute("data-pack")), p = TB.PACKS.filter(function (x) { return x[0] === n; })[0];
    if (!p) continue;
    var cell = rows[i].querySelector(".amt"); if (cell) cell.textContent = cur === "INR" ? "₹" + p[1].toLocaleString("en-IN") : "US$" + p[2].toLocaleString("en-US");
  }
  if (cur !== "INR") { var h = document.querySelectorAll(".amt-h"); for (var j = 0; j < h.length; j++) h[j].textContent = "Price (US dollars)"; }
})();
