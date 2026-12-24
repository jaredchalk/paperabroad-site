/* Sortable table and filter for the US Apostille Fee Index. Vanilla JS, no dependencies. */
(function () {
  var tbl = document.getElementById("fi-table");
  if (!tbl) return;
  var tbody = tbl.querySelector("tbody");
  var headers = tbl.querySelectorAll("thead th.sortable");
  var q = document.getElementById("fi-q");

  function sortBy(colIdx, type, dir) {
    var rows = Array.prototype.slice.call(tbody.querySelectorAll("tr"));
    rows.sort(function (a, b) {
      var av = a.children[colIdx].getAttribute("data-sort") || a.children[colIdx].textContent.trim();
      var bv = b.children[colIdx].getAttribute("data-sort") || b.children[colIdx].textContent.trim();
      if (type === "num") {
        var na = parseFloat(av) || 0, nb = parseFloat(bv) || 0;
        return dir === "ascending" ? na - nb : nb - na;
      }
      return dir === "ascending" ? av.localeCompare(bv) : bv.localeCompare(av);
    });
    rows.forEach(function (r) { tbody.appendChild(r); });
  }

  headers.forEach(function (th, idx) {
    th.addEventListener("click", function () {
      var cur = th.getAttribute("aria-sort");
      var next = cur === "ascending" ? "descending" : "ascending";
      headers.forEach(function (h) { h.removeAttribute("aria-sort"); });
      th.setAttribute("aria-sort", next);
      sortBy(idx, th.getAttribute("data-type") || "text", next);
    });
  });

  if (q) {
    q.addEventListener("input", function () {
      var needle = q.value.trim().toLowerCase();
      Array.prototype.slice.call(tbody.querySelectorAll("tr")).forEach(function (tr) {
        var hay = (tr.getAttribute("data-state") || "").toLowerCase();
        tr.style.display = !needle || hay.indexOf(needle) !== -1 ? "" : "none";
      });
    });
  }
})();
