/* Apostille request cover letter generator. Vanilla JS, no dependencies.
   Office names, URLs, and fees come from build.py (resolved from data/jurisdictions.json and data/calculator.json). */
(function () {
  var app = document.getElementById("tpl-app");
  if (!app) return;
  var D = JSON.parse(document.getElementById("tpl-data").textContent);
  var root = app.getAttribute("data-root") || "";
  var $ = function (id) { return document.getElementById(id); };

  var stSel = $("tpl-state"), nameIn = $("tpl-name"), docIn = $("tpl-doc"),
      qtyIn = $("tpl-qty"), ctryIn = $("tpl-country"), retIn = $("tpl-return"),
      contactIn = $("tpl-contact"), payIn = $("tpl-payment"),
      metaBox = $("tpl-meta"), letterPre = $("tpl-letter"),
      copyBtn = $("tpl-copy"), printBtn = $("tpl-print"), statusEl = $("tpl-status");

  var payTouched = false;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function money(c) {
    var d = Math.floor(c / 100), r = c % 100;
    return "$" + String(d).replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "." + (r < 10 ? "0" : "") + r;
  }
  function host(u) { return u.replace(/^https?:\/\/(www\.)?/, "").split("/")[0]; }
  function link(href, text, cls) {
    var a = el("a", cls, text);
    a.href = href;
    if (/^https?:/.test(href)) a.rel = "noopener";
    return a;
  }
  function factSpan(f) {
    var s = el("span", "fact" + (f.note ? " fact-flag" : ""));
    s.appendChild(document.createTextNode(f.label + ": " + money(f.cents) + " "));
    s.appendChild(link(f.url, "[source: " + host(f.url) + "]", "src"));
    s.appendChild(document.createTextNode(" "));
    var t = el("time", "chk", "checked " + f.date);
    t.dateTime = f.date;
    s.appendChild(t);
    if (f.note) {
      s.appendChild(document.createTextNode(" "));
      var n = el("span", "fnote", "⚠ " + f.note);
      n.title = f.note;
      s.appendChild(n);
    }
    return s;
  }

  var codes = Object.keys(D.states).sort(function (a, b) {
    return D.states[a].name.localeCompare(D.states[b].name);
  });
  codes.forEach(function (c) {
    var o = document.createElement("option");
    o.value = c;
    o.textContent = D.states[c].name;
    stSel.appendChild(o);
  });

  function autoPayment(st) {
    var q = Math.max(1, parseInt(qtyIn.value, 10) || 1);
    if (!st) return "";
    if (st.total_cents === 0) return "$0.00 (statutory fee waived for birth certificate apostille; confirm for other document types)";
    return money(st.total_cents * q) + " (" + money(st.total_cents) + " per document × " + q + ")";
  }

  function renderMeta(st) {
    metaBox.innerHTML = "";
    if (!st) return;
    var p1 = el("p", null);
    p1.appendChild(el("strong", null, "Official apostille office: "));
    p1.appendChild(link(st.office_url, st.office));
    p1.appendChild(document.createTextNode(" (" + host(st.office_url) + ")"));
    metaBox.appendChild(p1);

    var pAddr = el("p", "small", "Mailing address: copy the current mailing address (and check whether this state requires its own PDF request form) directly from the official office page linked above.");
    metaBox.appendChild(pAddr);

    var pFee = el("p", null);
    pFee.appendChild(el("strong", null, "Verified apostille fee: "));
    st.fees.forEach(function (f, idx) {
      if (idx > 0) pFee.appendChild(document.createTextNode(" + "));
      pFee.appendChild(factSpan(f));
    });
    metaBox.appendChild(pFee);

    var pLinks = el("p", "small");
    pLinks.appendChild(document.createTextNode("Full steps and payment rules: "));
    pLinks.appendChild(link(root + "guides/" + st.guide + "/", st.name + " birth certificate apostille guide"));
    pLinks.appendChild(document.createTextNode(" · "));
    pLinks.appendChild(link(root + "calculator/", "Apostille cost calculator"));
    metaBox.appendChild(pLinks);
  }

  function buildLetter(st) {
    var today = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    var name = (nameIn.value || "").trim() || "[Your Full Name]";
    var doc = (docIn.value || "").trim() || "[Document Enclosed, e.g., Certified Birth Certificate]";
    var qty = Math.max(1, parseInt(qtyIn.value, 10) || 1);
    var country = (ctryIn.value || "").trim() || "[Destination Country]";
    var ret = (retIn.value || "").trim() || "[Your Return Mailing Address\nStreet Address\nCity, State ZIP]";
    var contact = (contactIn.value || "").trim();
    var payment = (payIn.value || "").trim() || (st ? autoPayment(st) : "[Amount Enclosed]");
    var officeLine = st ? st.office : "[State Apostille Office]";
    var stateName = st ? st.name : "[State]";

    var lines = [
      today,
      "",
      officeLine,
      stateName,
      "[Copy the official mailing address from the office page linked above]",
      "",
      "Subject: Request for Hague Apostille",
      "",
      "Dear Authentications / Apostille Unit,",
      "",
      "Please issue a Hague Apostille for the enclosed document(s) for use in " + country + ".",
      "",
      "Request details:",
      "- Applicant name: " + name,
      "- Document(s) enclosed: " + doc + " (Quantity: " + qty + ")",
      "- Destination country: " + country,
      "- Payment enclosed: " + payment,
      "- Return shipping: Prepaid self-addressed return envelope enclosed",
      "",
      "Return mailing address:",
      ret
    ];
    if (contact) {
      lines.push("", "Contact for questions: " + contact);
    }
    lines.push(
      "",
      "Please contact me if anything is missing or needs clarification before processing.",
      "",
      "Thank you,",
      "",
      name
    );
    return lines.join("\n");
  }

  function update() {
    var st = D.states[stSel.value] || null;
    if (!payTouched && st) payIn.value = autoPayment(st);
    renderMeta(st);
    letterPre.textContent = buildLetter(st);
  }

  stSel.addEventListener("change", function () { payTouched = false; update(); });
  qtyIn.addEventListener("input", function () { payTouched = false; update(); });
  payIn.addEventListener("input", function () { payTouched = true; update(); });
  [nameIn, docIn, ctryIn, retIn, contactIn].forEach(function (inp) {
    inp.addEventListener("input", update);
  });

  copyBtn.addEventListener("click", function () {
    var text = letterPre.textContent || "";
    function ok() { statusEl.textContent = "Copied cover letter to clipboard."; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok, function () { fallbackCopy(text); ok(); });
    } else {
      fallbackCopy(text); ok();
    }
  });
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
  }
  printBtn.addEventListener("click", function () { window.print(); });

  // Preselect from ?state=XX or default to first state
  var params = new URLSearchParams(window.location.search);
  var qst = (params.get("state") || "").toUpperCase();
  stSel.value = D.states[qst] ? qst : "VA";
  update();
})();
