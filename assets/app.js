/* CNS Drug-Target Library - static client. No dependencies, no build step. */
(function () {
  "use strict";

  var DB = {}, EL = {}, state = { tab: "compounds", sort: {}, q: "", study: "" };
  var CLASS_KEY = {
    "General anaesthetics": "k1", "Local anaesthetics": "k2",
    "Sedative-hypnotics": "k3", "Anxiolytics": "k4", "Antiepileptics": "k5",
    "Antipsychotics": "k6", "Antidepressants": "k7",
    "Antiparkinson agents": "k9", "Anti-dementia agents": "k10",
    "CNS stimulants": "k11", "Opioid analgesics": "k12",
    "Opioid antagonists": "k13", "Antimigraine agent": "k14",
    "Antiseizure / neuropathic-pain agents": "k15", "Muscle relaxants": "k16",
    "Dependence pharmacotherapy": "k17"
  };

  // A drug or a gene can appear in more than one study, so every row is addressed
  // by "<study>/<name>", never by name alone.
  function studyTag(id) {
    return '<span class="study">' + esc(String(id).split("/")[0]) + "</span>";
  }
  function inStudy(r) { return !state.study || r.study === state.study; }

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s === null || s === undefined ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function pill(c) {
    return '<span class="pill ' + (CLASS_KEY[c] || "k8") + '">' + esc(c) + "</span>";
  }
  function bar(v) {
    var p = Math.max(0, Math.min(1, Number(v) || 0));
    return '<span class="bar" title="' + p.toFixed(2) + '"><i style="width:' +
      (p * 100).toFixed(1) + '%"></i></span>';
  }
  function fx(v, n) {
    return (v === null || v === undefined || v === "") ? '<span class="muted">—</span>'
      : Number(v).toFixed(n === undefined ? 2 : n);
  }
  function sci(v) {
    if (v === null || v === undefined || v === "") return '<span class="muted">—</span>';
    var n = Number(v);
    return n === 0 ? "0" : (n < 0.001 ? n.toExponential(1) : n.toFixed(4));
  }

  /* ---------- table rendering ---------- */
  var COLS = {
    compounds: [
      { k: "name", t: "Compound",
        f: function (r) { return "<b>" + esc(r.name) + "</b> " + studyTag(r.id); } },
      { k: "class", t: "Class", f: function (r) { return pill(r["class"]); } },
      { k: "n_returned", t: "Targets returned", n: 1 },
      { k: "n_strong", t: "At p ≥ 0.5", n: 1 },
      { k: "max_p", t: "Max probability", n: 1, f: function (r) { return fx(r.max_p); } },
      { k: "moa", t: "Curated mechanism (ChEMBL)",
        f: function (r) { return r.moa ? esc(r.moa) : '<span class="muted">not curated</span>'; },
        cls: "wrapcell" }
    ],
    targets: [
      { k: "gene", t: "Gene",
        f: function (r) { return '<span class="gene">' + esc(r.gene) + "</span> " + studyTag(r.id); } },
      { k: "name", t: "Protein", cls: "wrapcell" },
      { k: "n_drugs", t: "Compounds", n: 1 },
      { k: "classes", t: "Classes",
        f: function (r) { return r.classes.map(pill).join(" "); }, cls: "wrapcell" },
      { k: "uniprot", t: "UniProt",
        f: function (r) {
          return r.uniprot ? '<a href="https://www.uniprot.org/uniprotkb/' +
            encodeURIComponent(r.uniprot) + '" target="_blank" rel="noopener">' +
            esc(r.uniprot) + "</a>" : '<span class="muted">—</span>';
        } }
    ],
    associations: [
      { k: "drug", t: "Compound", f: function (r) { return "<b>" + esc(r.drug) + "</b>"; } },
      { k: "class", t: "Class", f: function (r) { return pill(r["class"]); } },
      { k: "gene", t: "Target", f: function (r) { return '<span class="gene">' + esc(r.gene) + "</span>"; } },
      { k: "p", t: "Probability", n: 1,
        f: function (r) { return fx(r.p, 3) + " " + bar(r.p); } },
      { k: "action", t: "Curated action",
        f: function (r) { return r.action ? esc(r.action) : '<span class="muted">—</span>'; } }
    ],
    pairs: [
      { k: "a", t: "Compound A", f: function (r) { return "<b>" + esc(r.a) + "</b>"; } },
      { k: "b", t: "Compound B", f: function (r) { return "<b>" + esc(r.b) + "</b>"; } },
      { k: "overlap", t: "Weighted overlap", n: 1,
        f: function (r) { return fx(r.overlap, 3) + " " + bar(r.overlap); } },
      { k: "n", t: "Shared targets", n: 1 },
      { k: "same", t: "Relationship",
        f: function (r) {
          return r.same ? '<span class="pill k8">same class</span>'
                        : '<span class="pill k5">different class</span>';
        } },
      { k: "shared", t: "Genes", cls: "wrapcell",
        f: function (r) {
          return r.shared.length
            ? '<span class="gene">' + esc(r.shared.slice(0, 10).join(", ")) + "</span>" +
              (r.shared.length > 10 ? ' <span class="muted">+' + (r.shared.length - 10) + "</span>" : "")
            : '<span class="muted">none</span>';
        } }
    ],
    enrichment: [
      { k: "category", t: "Category" },
      { k: "desc", t: "Term", cls: "wrapcell" },
      { k: "observed", t: "Observed", n: 1 },
      { k: "background", t: "Background", n: 1 },
      { k: "strength", t: "Strength", n: 1, f: function (r) { return fx(r.strength); } },
      { k: "fdr", t: "FDR", n: 1, f: function (r) { return sci(r.fdr); } }
    ]
  };

  function render(tab) {
    var cols = COLS[tab], rows = filtered(tab), s = state.sort[tab];
    if (s) {
      rows = rows.slice().sort(function (x, y) {
        var a = x[s.k], b = y[s.k];
        if (Array.isArray(a)) { a = a.length; b = b.length; }
        if (typeof a === "boolean") { a = a ? 1 : 0; b = b ? 1 : 0; }
        if (a === null || a === undefined || a === "") return 1;
        if (b === null || b === undefined || b === "") return -1;
        if (typeof a === "number" && typeof b === "number") return s.d * (a - b);
        return s.d * String(a).localeCompare(String(b));
      });
    }
    var h = "<thead><tr>" + cols.map(function (c) {
      var ar = s && s.k === c.k ? ' <span class="ar">' + (s.d > 0 ? "▲" : "▼") + "</span>" : "";
      return '<th data-k="' + c.k + '"' + (c.n ? ' class="num"' : "") + ">" + esc(c.t) + ar + "</th>";
    }).join("") + "</tr></thead><tbody>";

    if (!rows.length) {
      h += '<tr><td colspan="' + cols.length + '"><div class="empty">Nothing matches that filter.</div></td></tr>';
    }
    rows.forEach(function (r, i) {
      var clickable = (tab === "compounds" || tab === "targets");
      h += "<tr" + (clickable ? ' class="click" data-i="' + i + '"' : "") + ">";
      cols.forEach(function (c) {
        var cls = (c.n ? "num " : "") + (c.cls || "");
        h += "<td" + (cls.trim() ? ' class="' + cls.trim() + '"' : "") + ">" +
          (c.f ? c.f(r) : esc(r[c.k])) + "</td>";
      });
      h += "</tr>";
    });
    $("#t-" + tab).innerHTML = h + "</tbody>";
    $("#count-" + tab).textContent = rows.length.toLocaleString() + " of " +
      DB[tab].length.toLocaleString();
    $("#t-" + tab)._rows = rows;
  }

  function filtered(tab) {
    var q = ($(".filt[data-for=" + tab + "]") || {}).value || "";
    q = q.trim().toLowerCase();
    var cf = ($(".classfilter[data-for=" + tab + "]") || {}).value || "";
    return DB[tab].filter(function (r) {
      if (!inStudy(r)) return false;
      if (cf) {
        if (tab === "compounds" && r["class"] !== cf) return false;
        if (tab === "targets" && r.classes.indexOf(cf) < 0) return false;
      }
      if (tab === "compounds" && $("#onlyReliable").checked && !r.n_strong) return false;
      if (tab === "associations") {
        if (r.p < parseFloat($("#pmin").value)) return false;
        if ($("#onlyAction").checked && !r.action) return false;
      }
      if (tab === "pairs") {
        var pc = $("#pairclass").value;
        if (pc === "same" && !r.same) return false;
        if (pc === "cross" && r.same) return false;
        if (r.overlap < parseFloat($("#omin").value)) return false;
      }
      if (tab === "enrichment" && $("#enrcat").value && r.category !== $("#enrcat").value) return false;
      if (!q) return true;
      return JSON.stringify(r).toLowerCase().indexOf(q) >= 0;
    });
  }

  /* ---------- detail drawer ---------- */
  function openDrawer(html) {
    $("#drawerbody").innerHTML = html;
    $("#drawer").hidden = false; $("#scrim").hidden = false;
    $("#drawer").scrollTop = 0;
  }
  function closeDrawer() { $("#drawer").hidden = true; $("#scrim").hidden = true; }

  function compoundCard(id) {
    var c = DB.compounds.filter(function (x) { return x.id === id; })[0] ||
            DB.compounds.filter(function (x) { return x.name === id; })[0];
    if (!c) return;
    var name = c.name, st = c.study;
    var as = DB.associations.filter(function (a) { return a.drug === name && a.study === st; })
      .sort(function (x, y) { return y.p - x.p; });
    var near = DB.pairs.filter(function (p) {
      return p.study === st && (p.a === name || p.b === name);
    }).sort(function (x, y) { return y.overlap - x.overlap; }).slice(0, 8);
    var h = "<h2>" + esc(c.name) + "</h2><p class='lead'>" + pill(c["class"]) + " " +
      studyTag(c.id) + "</p>" +
      "<dl class='kv'><dt>Targets returned</dt><dd>" + c.n_returned + "</dd>" +
      "<dt>At p ≥ 0.5</dt><dd>" + c.n_strong + "</dd>" +
      "<dt>Max probability</dt><dd>" + fx(c.max_p) + "</dd>" +
      "<dt>Curated mechanism</dt><dd>" +
      (c.moa ? esc(c.moa) : "<span class='muted'>not curated in ChEMBL</span>") + "</dd></dl>";
    h += "<h3>Predicted targets (p ≥ 0.5)</h3>";
    h += as.length ? table(as, [
      ["Gene", function (r) { return '<span class="gene">' + esc(r.gene) + "</span>"; }],
      ["p", function (r) { return fx(r.p, 3) + " " + bar(r.p); }],
      ["Curated action", function (r) { return r.action ? esc(r.action) : '<span class="muted">—</span>'; }]
    ]) : "<p class='muted'>No target met the 0.5 threshold for this compound.</p>";
    if (near.length) {
      h += "<h3>Most similar compounds</h3>" + table(near, [
        ["Compound", function (r) {
          var o = r.a === name ? r.b : r.a;
          return '<a href="#" data-drug="' + esc(st + "/" + o) + '">' + esc(o) + "</a>";
        }],
        ["Overlap", function (r) { return fx(r.overlap, 3) + " " + bar(r.overlap); }],
        ["Shared", function (r) { return r.n; }]
      ]);
    }
    openDrawer(h);
  }

  function targetCard(id) {
    var t = DB.targets.filter(function (x) { return x.id === id; })[0] ||
            DB.targets.filter(function (x) { return x.gene === id; })[0];
    if (!t) return;
    var gene = t.gene, st = t.study;
    var as = DB.associations.filter(function (a) { return a.gene === gene && a.study === st; })
      .sort(function (x, y) { return y.p - x.p; });
    var ints = DB.interactions.filter(function (i) {
      return i.study === st && (i.a === gene || i.b === gene);
    }).sort(function (x, y) { return y.score - x.score; });
    var also = DB.targets.filter(function (x) { return x.gene === gene && x.study !== st; });
    var h = "<h2 class='gene' style='font-size:21px'>" + esc(t.gene) + "</h2>" +
      "<p class='lead'>" + esc(t.name) + " " + studyTag(t.id) + "</p><dl class='kv'>" +
      "<dt>Compounds</dt><dd>" + t.n_drugs + "</dd>" +
      "<dt>Classes</dt><dd>" + t.classes.map(pill).join(" ") + "</dd>" +
      "<dt>UniProt</dt><dd>" + (t.uniprot
        ? '<a href="https://www.uniprot.org/uniprotkb/' + encodeURIComponent(t.uniprot) +
          '" target="_blank" rel="noopener">' + esc(t.uniprot) + "</a>" : "—") + "</dd>" +
      "<dt>STRING</dt><dd><a href='https://string-db.org/cgi/network?identifiers=" +
      encodeURIComponent(t.gene) + "&species=9606' target='_blank' rel='noopener'>network</a></dd>" +
      "</dl>";
    if (t["function"]) h += "<h3>Function</h3><p>" + esc(t["function"]) + "</p>";
    if (also.length) {
      h += "<p class='muted'>Also a shared target in " + also.map(function (o) {
        return '<a href="#" data-target="' + esc(o.id) + '">' + esc(o.study) + "</a>";
      }).join(", ") + ".</p>";
    }
    h += "<h3>Predicted by</h3>" + table(as, [
      ["Compound", function (r) {
        return '<a href="#" data-drug="' + esc(st + "/" + r.drug) + '">' + esc(r.drug) + "</a>";
      }],
      ["Class", function (r) { return pill(r["class"]); }],
      ["p", function (r) { return fx(r.p, 3); }]
    ]);
    if (ints.length) {
      h += "<h3>Interaction partners (" + ints.length + ")</h3>" + table(ints.slice(0, 15), [
        ["Partner", function (r) {
          var o = r.a === gene ? r.b : r.a;
          return '<a href="#" data-target="' + esc(st + "/" + o) + '" class="gene">' + esc(o) + "</a>";
        }],
        ["Score", function (r) { return fx(r.score, 3); }]
      ]);
    }
    openDrawer(h);
  }

  function table(rows, cols) {
    return "<div class='tablewrap'><table><thead><tr>" +
      cols.map(function (c) { return "<th>" + esc(c[0]) + "</th>"; }).join("") +
      "</tr></thead><tbody>" + rows.map(function (r) {
        return "<tr>" + cols.map(function (c) { return "<td>" + c[1](r) + "</td>"; }).join("") + "</tr>";
      }).join("") + "</tbody></table></div>";
  }

  /* ---------- global search ---------- */
  function search(q) {
    q = q.trim().toLowerCase();
    if (q.length < 2) { $("#hits").hidden = true; return; }
    var out = [];
    DB.compounds.filter(inStudy).forEach(function (c) {
      var i = c.name.toLowerCase().indexOf(q);
      if (i >= 0) out.push({ s: i, kind: "drug", label: c.name, id: c.id,
        meta: c.study + " · " + c["class"] + " · " + c.n_strong + " targets" });
    });
    DB.targets.filter(inStudy).forEach(function (t) {
      var i = Math.min.apply(null, [t.gene.toLowerCase().indexOf(q),
        t.name.toLowerCase().indexOf(q)].map(function (v) { return v < 0 ? 999 : v; }));
      if (i < 999) out.push({ s: i, kind: "target", label: t.gene, id: t.id,
        meta: t.study + " · " + t.name.slice(0, 44) + " · " + t.n_drugs + " drugs" });
    });
    out.sort(function (a, b) { return a.s - b.s || a.label.localeCompare(b.label); });
    out = out.slice(0, 25);
    $("#hits").innerHTML = out.length ? out.map(function (o) {
      return '<div class="hit" data-kind="' + o.kind + '" data-label="' + esc(o.id) + '">' +
        '<span class="kind">' + o.kind + "</span><b>" + esc(o.label) + "</b>" +
        '<span class="meta">' + esc(o.meta) + "</span></div>";
    }).join("") : '<div class="empty">No drug or target matches “' + esc(q) + '”.</div>';
    $("#hits").hidden = false;
  }

  /* ---------- about panel ---------- */
  function about() {
    var m = DB.meta, c = m.counts;
    var h = "<h2>What this is</h2><p>A searchable library of computationally predicted protein " +
      "targets for centrally acting drugs, assembled from ligand-similarity target prediction and " +
      "annotated with curated mechanism data and protein interaction context. It currently holds " +
      "<b>" + c.compounds + " compounds</b>, <b>" + c.targets + " shared targets</b> and <b>" +
      c.associations.toLocaleString() + " high-confidence drug–target associations</b> at a " +
      "prediction probability of " + m.threshold + " or above.</p>";
    h += "<div class='note'><b>Predictions, not measurements.</b> Every association here is a " +
      "computational prediction of <em>binding</em>. It carries no information about direction of " +
      "effect — whether a compound acts as an agonist, antagonist or inhibitor — and no evidence " +
      "that the target is engaged at therapeutically achievable concentrations. Treat each entry " +
      "as a hypothesis requiring experimental confirmation.</div>";
    h += "<h2>Studies</h2><p>The library holds " + m.studies.length + " studies. A drug or a " +
      "gene that appears in more than one is held once per study, so each row always carries the " +
      "drug list, class list and counts of its own study. Use the study selector at the top to " +
      "look at one at a time.</p>";
    m.studies.forEach(function (s) {
      h += "<div class='src'><b>" + esc(s.label) + " (" + esc(s.id) + ") — " + s.n_compounds +
        " compounds</b>" + esc(s.description) + "</div>";
    });
    h += "<h2>Downloads</h2><p>Everything is plain JSON and CSV, free to download and reuse under " +
      "the terms below.</p><div class='dl'>" +
      ["compounds", "targets", "associations", "pairs", "interactions", "enrichment"]
        .map(function (f) { return '<a href="data/' + f + '.json" download>' + f + ".json</a>"; })
        .join("") + '<a href="data/meta.json" download>meta.json</a></div>';
    h += "<h2>Data sources and licensing</h2><p>This library is derived from the resources below. " +
      "Each retains its own licence and must be cited independently of this work.</p>";
    m.sources.forEach(function (s) {
      var warn = s.licence_status && s.licence_status.indexOf("confirmed") < 0;
      h += "<div class='src'><b>" + esc(s.name) + " — " + esc(s.role) + "</b>" +
        "Licence: " + esc(s.licence) + (warn ? " <b>(" + esc(s.licence_status) + ")</b>" : "") +
        "<br>" + esc(s.citation) +
        "<br><a href='" + esc(s.url) + "' target='_blank' rel='noopener'>" + esc(s.url) + "</a></div>";
    });
    h += "<h2>How to cite</h2><p>Citation details will be added on release. Please also cite each " +
      "source database listed above.</p>";
    h += "<h2>Version</h2><p>Version " + esc(m.version) + ", built " + esc(m.built) + ".</p>";
    $("#about").innerHTML = h;
  }

  /* ---------- wiring ---------- */
  function tabTo(t) {
    state.tab = t;
    $$(".tab").forEach(function (b) { b.classList.toggle("on", b.dataset.tab === t); });
    $$(".panel").forEach(function (p) { p.hidden = p.id !== "panel-" + t; });
    if (t !== "about") render(t);
  }

  function subtitle() {
    var c = DB.compounds.filter(inStudy).length,
        t = DB.targets.filter(inStudy).length,
        a = DB.associations.filter(inStudy).length;
    $("#subtitle").textContent = c + " compounds · " + t + " shared targets · " +
      a.toLocaleString() + " associations at p ≥ " + DB.meta.threshold +
      (state.study ? " · " + state.study : " · " + DB.meta.studies.length + " studies");
  }

  function init() {
    subtitle();
    $("#footnote").innerHTML = "CNS Drug–Target Library v" + esc(DB.meta.version) +
      " · built " + esc(DB.meta.built) +
      " · predictions require experimental validation · see the About tab for sources and licences.";

    var sf = $("#studyfilter");
    DB.meta.studies.forEach(function (st) {
      var o = document.createElement("option");
      o.value = st.id; o.textContent = st.label + " (" + st.n_compounds + " compounds)";
      sf.appendChild(o);
    });
    sf.addEventListener("change", function () {
      state.study = this.value;
      closeDrawer();
      $("#hits").hidden = true;
      subtitle();
      if (state.tab !== "about") render(state.tab);
    });

    var classes = [];
    DB.compounds.forEach(function (c) {
      if (classes.indexOf(c["class"]) < 0) classes.push(c["class"]);
    });
    classes.sort();
    $$(".classfilter").forEach(function (sel) {
      classes.forEach(function (c) {
        var o = document.createElement("option"); o.value = o.textContent = c; sel.appendChild(o);
      });
    });
    var cats = [];
    DB.enrichment.forEach(function (e) { if (cats.indexOf(e.category) < 0) cats.push(e.category); });
    cats.sort().forEach(function (c) {
      var o = document.createElement("option"); o.value = o.textContent = c;
      $("#enrcat").appendChild(o);
    });

    state.sort = { compounds: { k: "n_strong", d: -1 }, targets: { k: "n_drugs", d: -1 },
      associations: { k: "p", d: -1 }, pairs: { k: "overlap", d: -1 },
      enrichment: { k: "fdr", d: 1 } };

    about(); tabTo("compounds");

    $$(".tab").forEach(function (b) {
      b.addEventListener("click", function () { tabTo(b.dataset.tab); });
    });
    $$(".filt").forEach(function (i) {
      i.addEventListener("input", function () { render(i.dataset.for); });
    });
    $$(".classfilter").forEach(function (s) {
      s.addEventListener("change", function () { render(s.dataset.for); });
    });
    ["onlyReliable", "onlyAction", "pairclass", "enrcat"].forEach(function (id) {
      $("#" + id).addEventListener("change", function () { render(state.tab); });
    });
    $("#pmin").addEventListener("input", function () {
      $("#pout").textContent = parseFloat(this.value).toFixed(2); render("associations");
    });
    $("#omin").addEventListener("input", function () {
      $("#oout").textContent = parseFloat(this.value).toFixed(2); render("pairs");
    });

    document.addEventListener("click", function (e) {
      var th = e.target.closest ? e.target.closest("thead th[data-k]") : null;
      if (th && th.closest("main")) {
        var tab = th.closest(".panel").id.replace("panel-", ""), k = th.dataset.k;
        var s = state.sort[tab];
        state.sort[tab] = (s && s.k === k) ? { k: k, d: -s.d } : { k: k, d: 1 };
        render(tab); return;
      }
      var tr = e.target.closest ? e.target.closest("tbody tr.click") : null;
      if (tr) {
        var tb = tr.closest(".panel").id.replace("panel-", "");
        var row = $("#t-" + tb)._rows[+tr.dataset.i];
        if (tb === "compounds") compoundCard(row.id); else targetCard(row.id);
        return;
      }
      var hit = e.target.closest ? e.target.closest(".hit") : null;
      if (hit) {
        $("#hits").hidden = true; $("#q").value = "";
        if (hit.dataset.kind === "drug") compoundCard(hit.dataset.label);
        else targetCard(hit.dataset.label);
        return;
      }
      var dl = e.target.closest ? e.target.closest("[data-drug]") : null;
      if (dl) { e.preventDefault(); compoundCard(dl.dataset.drug); return; }
      var gl = e.target.closest ? e.target.closest("[data-target]") : null;
      if (gl) { e.preventDefault(); targetCard(gl.dataset.target); return; }
      if (!e.target.closest || !e.target.closest(".search")) $("#hits").hidden = true;
    });

    $("#q").addEventListener("input", function () { search(this.value); });
    $("#clear").addEventListener("click", function () {
      $("#q").value = ""; $("#hits").hidden = true; $("#q").focus();
    });
    $("#drawerclose").addEventListener("click", closeDrawer);
    $("#scrim").addEventListener("click", closeDrawer);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { closeDrawer(); $("#hits").hidden = true; }
      if (e.key === "/" && document.activeElement !== $("#q")) { e.preventDefault(); $("#q").focus(); }
    });
  }

  var files = ["meta", "compounds", "targets", "associations", "pairs", "interactions", "enrichment"];

  function get(f, tries) {
    tries = tries === undefined ? 2 : tries;
    return fetch("data/" + f + ".json", { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error(f + ".json returned HTTP " + r.status);
      return r.json();
    }).catch(function (err) {
      if (tries > 0) {                       // transient aborts and flaky connections
        return new Promise(function (res) { setTimeout(res, 350); }).then(function () {
          return get(f, tries - 1);
        });
      }
      throw err;
    });
  }

  function fail(err) {
    var m = document.querySelector("main");
    if (m) {
      m.innerHTML = "<div class='empty'><b>Could not load the data.</b><br>" + esc(err.message) +
        "<br><br>If you opened this file directly from disk, browsers block local data loading. " +
        "Serve the folder over HTTP instead — for example: <code>python -m http.server</code>" +
        "<br><br><button id='retry' class='tab' style='border:1px solid #cfd6dd;border-radius:6px'>" +
        "Try again</button></div>";
      var b = document.getElementById("retry");
      if (b) b.addEventListener("click", function () { location.reload(); });
    }
    var sub = document.getElementById("subtitle");
    if (sub) sub.textContent = "Data failed to load";
  }

  // Sequential rather than parallel: a burst of seven requests is what gets
  // aborted on slow or single-threaded servers. Total payload is only ~400 KB.
  (function load(i) {
    if (i >= files.length) {
      try { init(); } catch (e) { fail(e); }
      return;
    }
    var sub = document.getElementById("subtitle");
    if (sub) sub.textContent = "Loading… " + (i + 1) + " of " + files.length;
    get(files[i]).then(function (data) {
      DB[files[i]] = data;
      load(i + 1);
    }).catch(fail);
  })(0);
})();
