/* Document checklist tool. Vanilla JS, no dependencies.
   Mappings come from data/checklist.json + existing state guides resolved at build time. */
(function () {
  var app = document.getElementById("chk-app");
  if (!app) return;
  var D = JSON.parse(document.getElementById("chk-data").textContent);
  var root = app.getAttribute("data-root") || "";
  var $ = function (id) { return document.getElementById(id); };

  var cSel = $("chk-country"), pSel = $("chk-purpose"), sSel = $("chk-state"), out = $("chk-result");

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function link(href, text) {
    var a = el("a", null, text);
    a.href = href;
    return a;
  }

  D.countries.forEach(function (c) {
    var o = document.createElement("option");
    o.value = c.id;
    o.textContent = c.name;
    cSel.appendChild(o);
  });
  D.purposes.forEach(function (p) {
    var o = document.createElement("option");
    o.value = p.id;
    o.textContent = p.label;
    pSel.appendChild(o);
  });
  Object.keys(D.states).sort(function (a, b) {
    return D.states[a].name.localeCompare(D.states[b].name);
  }).forEach(function (code) {
    var o = document.createElement("option");
    o.value = code;
    o.textContent = D.states[code].name;
    sSel.appendChild(o);
  });

  function render() {
    out.innerHTML = "";
    var country = D.countries.find(function (c) { return c.id === cSel.value; });
    var purpose = D.purposes.find(function (p) { return p.id === pSel.value; });
    var st = D.states[sSel.value];
    if (!country || !purpose || !st) return;

    var entry = country.purposes[purpose.id];
    var h2 = el("h2", null, country.name + " — " + purpose.label + " (" + st.name + ")");
    out.appendChild(h2);

    if (!entry) {
      var box = el("div", "callout warn");
      var p = el("p", null, "This combination (" + country.name + " + " + purpose.label.toLowerCase() + ") is not covered in our current guide. Rather than guessing, see our ");
      p.appendChild(link(root + "guides/" + country.guide + "/", country.guide_title));
      p.appendChild(document.createTextNode(" and confirm the exact document list with the destination consulate or agency."));
      box.appendChild(p);
      out.appendChild(box);
    } else {
      out.appendChild(el("p", "lede", entry.summary));
      var ul = el("ul", "chk-list");
      entry.items.forEach(function (it) {
        var li = el("li");
        li.appendChild(el("span", "chk-title", it.title));
        li.appendChild(el("span", null, it.detail));
        ul.appendChild(li);
      });
      out.appendChild(ul);
    }

    var rel = el("div", "tpl-meta");
    rel.appendChild(el("h3", null, "Guides and tools for this packet"));
    var linksUl = el("ul", "guide-links");

    function addLi(href, text) {
      var li = el("li");
      li.appendChild(link(href, text));
      linksUl.appendChild(li);
    }

    addLi(root + "guides/" + country.guide + "/", country.guide_title);
    if (country.extra_guides) {
      country.extra_guides.forEach(function (eg) {
        addLi(root + "guides/" + eg.slug + "/", eg.title);
      });
    }
    if (!entry || entry.fbi) {
      addLi(root + "guides/apostille-for-fbi-background-check/", "FBI background check apostille guide");
      addLi(root + "guides/fbi-apostille-by-mail-form-ds-4194/", "FBI apostille by mail (Form DS-4194)");
    }
    if (!entry || entry.state_birth) {
      addLi(root + "guides/" + st.birth_guide + "/", st.name + " birth certificate apostille guide");
    }
    if (!entry || entry.state_marriage) {
      if (st.marriage_guide) {
        addLi(root + "guides/" + st.marriage_guide + "/", st.name + " marriage certificate apostille guide");
      } else {
        addLi(root + "directory/#" + st.code.toLowerCase(), st.name + " official offices directory (marriage records & apostille office)");
      }
    }
    addLi(root + "calculator/", "Apostille cost calculator");
    addLi(root + "templates/?state=" + st.code, st.name + " apostille cover letter template");

    rel.appendChild(linksUl);
    out.appendChild(rel);
  }

  [cSel, pSel, sSel].forEach(function (s) { s.addEventListener("change", render); });

  var params = new URLSearchParams(window.location.search);
  var qc = (params.get("country") || "").toLowerCase();
  var qp = (params.get("purpose") || "").toLowerCase();
  var qs = (params.get("state") || "").toUpperCase();
  if (D.countries.some(function (c) { return c.id === qc; })) cSel.value = qc;
  if (D.purposes.some(function (p) { return p.id === qp; })) pSel.value = qp;
  sSel.value = D.states[qs] ? qs : "VA";
  render();
})();
