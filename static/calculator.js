/* Apostille cost and timeline calculator. Vanilla JS, no dependencies.
   All data comes from the build (data/calculator.json resolved against the guides' [[fact]] tags). Nothing is computed from
   typed-in figures here; the only arithmetic is adding the fee lines (in whole cents). */
(function () {
  var app = document.getElementById("calc-app");
  if (!app) return;
  var D = JSON.parse(document.getElementById("calc-data").textContent);
  var root = app.getAttribute("data-root") || "";
  var $ = function (id) { return document.getElementById(id); };
  var docSel = $("calc-doc"), stSel = $("calc-state"), scSel = $("calc-scen"), scWrap = $("calc-scen-wrap"),
      out = $("calc-result"), hint = $("calc-state-hint"), status = $("calc-status");
  var lastEntry = null;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function add(parent) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]); return parent; }
  function money(c) {
    var d = Math.floor(c / 100), r = c % 100;
    return "$" + String(d).replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "." + (r < 10 ? "0" : "") + r;
  }
  function host(u) { return u.replace(/^https?:\/\/(www\.)?/, "").split("/")[0]; }
  function link(href, text) { var a = el("a", null, text); a.href = href; a.rel = "noopener"; return a; }

  /* same markup the guides use for a [[fact]] */
  function factSpan(f) {
    var s = el("span", "fact" + (f.note ? " fact-flag" : ""));
    s.appendChild(document.createTextNode(f.text + " "));
    s.appendChild(link(f.url, "[source: " + host(f.url) + "]")).className = "src";
    s.appendChild(document.createTextNode(" "));
    var t = el("time", "chk", "checked " + f.date); t.setAttribute("datetime", f.date); s.appendChild(t);
    if (f.note) { s.appendChild(document.createTextNode(" ")); s.appendChild(el("span", "fnote", "\u26A0 " + f.note)); }
    return s;
  }
  function notPublished(item) {
    var s = el("span");
    s.appendChild(el("span", "np", "Not published, check with the office."));
    s.appendChild(document.createTextNode(" "));
    s.appendChild(link(item.url, "Official page" + (item.office ? " (" + item.office + ")" : "")));
    return s;
  }

  function currentEntry() {
    if (docSel.value === "birth") return stSel.value ? D.states[stSel.value] : null;
    if (D.documents && D.documents[docSel.value]) return D.documents[docSel.value];
    return D.federal[docSel.value];
  }

  function fillScenarios(entry) {
    if (entry === lastEntry) return;
    lastEntry = entry;
    scSel.innerHTML = "";
    if (!entry) { scWrap.hidden = true; return; }
    entry.scenarios.forEach(function (s, i) {
      var o = el("option", null, s.label); o.value = String(i); scSel.appendChild(o);
    });
    scWrap.hidden = entry.scenarios.length < 2;
  }

  function render() {
    var isBirth = docSel.value === "birth";
    var isDoc = !!(D.documents && D.documents[docSel.value]);
    stSel.disabled = !isBirth;
    hint.textContent = isBirth ? "" : isDoc ? D.documents[docSel.value].hint : "Not needed: an FBI check is a federal document, apostilled by the U.S. Department of State, not by a state.";
    var entry = currentEntry();
    fillScenarios(entry);
    out.innerHTML = "";
    if (!entry) {
      add(out, el("p", "calc-empty", "Choose a state to see the official fees and published processing times."));
      status.textContent = "";
      return;
    }
    var sc = entry.scenarios[parseInt(scSel.value || "0", 10)] || entry.scenarios[0];
    var title = isBirth ? entry.name + " birth certificate, with apostille" : isDoc ? entry.name : entry.name + ", with apostille";
    var sec = el("section");
    sec.setAttribute("aria-labelledby", "calc-h");
    var h = el("h2", null, "Estimate: " + title); h.id = "calc-h";
    add(sec, h);
    if (entry.scenarios.length > 1) add(sec, el("p", "lede", "Route: " + sc.label));
    if (sc.note) add(sec, add(el("div", "callout"), el("p", null, sc.note)));

    /* fees */
    add(sec, el("h3", null, "Official fees, line by line"));
    var wrap = el("div", "tablewrap"), tbl = el("table", "calc-table");
    add(tbl, el("caption", "sr-only", "Official fees for " + title));
    var thead = el("thead"), hr = el("tr");
    [["Item", ""], ["Fee", "num"], ["Official source and date checked", ""]].forEach(function (c) {
      var th = el("th", c[1], c[0]); th.setAttribute("scope", "col"); hr.appendChild(th);
    });
    add(tbl, add(thead, hr));
    var total = 0, unpub = 0, flagged = 0;
    sc.steps.forEach(function (st) {
      var tb = el("tbody"), r = el("tr"), th = el("th", null, st.title);
      th.setAttribute("scope", "colgroup"); th.colSpan = 3; add(tb, add(r, th));
      st.fees.forEach(function (f) {
        var row = el("tr"), lab = el("th", null, f.label); lab.setAttribute("scope", "row");
        var amt = el("td", "num"), src = el("td");
        if (f.unpublished) { unpub++; amt.appendChild(el("span", "np", "Not published")); src.appendChild(notPublished(f)); }
        else { total += f.cents; if (f.note) flagged++; amt.textContent = money(f.cents); src.appendChild(factSpan(f)); }
        add(tb, add(row, lab, amt, src));
      });
      tbl.appendChild(tb);
    });
    var tf = el("tfoot"), tr = el("tr"), tl = el("th", null, "Total of the fees above"), tv = el("td", "num"), tn = el("td");
    tl.setAttribute("scope", "row");
    add(tv, el("strong", null, money(total)));
    tn.textContent = unpub ? "Does not include the fee marked \u201Cnot published\u201D above. Check with the office." : "Sum of the official fees listed above.";
    add(tbl, add(tf, add(tr, tl, tv, tn)));
    add(sec, add(wrap, tbl));
    if (flagged) add(sec, add(el("div", "callout warn"), el("p", null, "This total includes a figure marked \u26A0 above because the office's page could not be read directly. Confirm it on the official page before you pay.")));
    add(sec, add(el("div", "callout"), el("p", null, "Not included: postage and return shipping, courier fees, county or local office fees, card-processing and vendor fees, and any rush or expedite fee that is not listed above. These vary, so we do not estimate them.")));

    /* turnaround */
    add(sec, el("h3", null, "Published processing times"));
    sc.steps.forEach(function (st) {
      add(sec, el("h4", null, st.title));
      var ul = el("ul", "calc-tl");
      st.timeline.forEach(function (t) {
        var li = el("li"); add(li, el("strong", null, t.label + ": "));
        li.appendChild(t.unpublished ? notPublished(t) : factSpan(t));
        ul.appendChild(li);
      });
      sec.appendChild(ul);
    });
    add(sec, el("p", "small", "Times are shown step by step and are not added together. Mailing time to and from each office is extra."));

    /* guide link */
    var gp = el("p", "calc-guide");
    gp.appendChild(link(root + "guides/" + entry.guide + "/", isDoc && entry.guide_label ? entry.guide_label : "Read the full " + (isBirth ? entry.name + " birth certificate apostille" : "FBI background check apostille") + " guide"));
    add(sec, gp);
    var hp = el("p", "small");
    hp.appendChild(document.createTextNode("Is your destination country in the Hague Apostille Convention? See "));
    hp.appendChild(link(root + "guides/hague-vs-non-hague-countries-what-your-document-needs/", "Hague vs. non-Hague countries"));
    hp.appendChild(document.createTextNode("."));
    add(sec, hp);

    /* optional next steps, below the official links: state vs. federal filing service plus a compact translation link.
       Markup is built from data/affiliates.json (_cta.calc_result) at build time; nothing is hardcoded here. */
    var tpl = $(isBirth || isDoc ? "calc-aff-birth" : "calc-aff-fbi");
    if (tpl && tpl.content) sec.appendChild(tpl.content.cloneNode(true));

    out.appendChild(sec);
    status.textContent = "Showing " + title + ". Total of the listed official fees: " + money(total) + ".";
    try {
      var q = "?doc=" + encodeURIComponent(docSel.value) + (isBirth ? "&state=" + encodeURIComponent(stSel.value) : "") +
              (entry.scenarios.length > 1 ? "&route=" + encodeURIComponent(sc.id) : "");
      history.replaceState(null, "", q);
    } catch (e) {}
  }

  docSel.addEventListener("change", render);
  stSel.addEventListener("change", render);
  scSel.addEventListener("change", render);

  /* restore from the address (?doc=birth&state=VA&route=mail) */
  var p = {}; (location.search || "").replace(/^\?/, "").split("&").forEach(function (kv) {
    var a = kv.split("="); if (a[0]) p[decodeURIComponent(a[0])] = decodeURIComponent(a[1] || "");
  });
  if (p.doc && (D.federal[p.doc] || (D.documents && D.documents[p.doc]))) docSel.value = p.doc;
  if (p.state && D.states[p.state]) stSel.value = p.state;
  render();
  if (p.route) {
    var e = currentEntry();
    if (e) e.scenarios.forEach(function (s, i) { if (s.id === p.route) { scSel.value = String(i); render(); } });
  }
})();
