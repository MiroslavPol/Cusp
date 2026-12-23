/* Shared core: courses, loading their data, progress, spaced repetition, helpers.
   Everything is on window.CUSP (C); the other modules (guide, player, map, feed, main) use it.
   Load order: strings.js, core.js, guide.js, path.js, player.js, map.js, feed.js, main.js. */
(function () {
  "use strict";
  var C = window.CUSP = window.CUSP || {};
  var STR = window.CUSP_STR;

  // ---------------------------------------------------------------- helpers
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function escapeHtml(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  // "<" inside $…$ would otherwise start an HTML tag and swallow text ($x<y$).
  function escMath(t) {
    return String(t).replace(/\$\$[\s\S]+?\$\$|\$[^$]+\$/g, function (m) {
      return m.replace(/&(?!amp;|lt;|gt;)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    });
  }
  function paras(text) {
    text = escMath(text);
    return text.trim().split(/\n\s*\n/).filter(Boolean).map(function (c) {
      c = c.trim();
      return /^<(ol|ul|div)/.test(c) ? c : "<p>" + c + "</p>";
    }).join("");
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  // "{n}" is replaced by o.n; "{n|lekce|lekce|lekcí}" by the word that goes with the number o.n:
  // two forms = English (1 | other), three = Czech (1 | 2–4 | 0 and 5+).
  function fmt(s, o) {
    return String(s).replace(/\{(\w+)((?:\|[^|}]*)+)?\}/g, function (_, k, forms) {
      if (!forms) return o[k];
      var f = forms.slice(1).split("|"), n = Math.abs(o[k]);
      if (f.length === 2) return n === 1 ? f[0] : f[1];
      return n === 1 ? f[0] : n >= 2 && n <= 4 ? f[1] : f[2];
    });
  }
  function slug(s) { return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48); }
  function figs(list) { return (list || []).map(function (sp) { return window.CUSP_FIG ? window.CUSP_FIG.html(sp) : ""; }).join(""); }
  function drawFigs(node) { if (window.CUSP_FIG) window.CUSP_FIG.renderAll(node); }
  // ```python … ``` blocks of an item: a closed box under its figures, with a copy button
  var LANGS = { python: "Python", py: "Python", js: "JavaScript", javascript: "JavaScript", matlab: "MATLAB", r: "R", julia: "Julia", sage: "Sage" };
  function codeBox(list, s) {
    return (list || []).map(function (b) {
      var name = LANGS[b.lang.toLowerCase()] || b.lang;
      return '<details class="code-box"><summary>' + escapeHtml(s.code + (name ? " · " + name : "")) + "</summary>" +
        '<button type="button" class="code-copy" data-done="' + escapeHtml(s.copied) + '">' + escapeHtml(s.copy) + "</button>" +
        "<pre><code>" + escapeHtml(b.text) + "</code></pre></details>";
    }).join("");
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".code-copy");
    if (!b) return;
    var text = b.parentNode.querySelector("code").textContent, label = b.textContent;
    function done() { b.textContent = b.dataset.done; setTimeout(function () { b.textContent = label; }, 1500); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () {});
    else { var r = document.createRange(); r.selectNodeContents(b.parentNode.querySelector("code")); var sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); }
  });

  // ---- math: KaTeX → MathML, then small fixes for how browsers draw MathML
  var MACROS = { "\\lowint": "\\underline{\\int}", "\\upint": "\\overline{\\int}" };
  function typeset(node) {
    if (window.renderMathInElement) {
      renderMathInElement(node, {
        delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }],
        throwOnError: false, output: "mathml", macros: MACROS
      });
      fixMath(node);
      fitWide(node);
    }
    tieShortWords(node);
  }
  function fixMath(node) { fixFnSpacing(node); fixVariants(node); fixPrimes(node); fixSigns(node); fixBars(node); fixArrows(node); fixRoots(node); fixTableLines(node); }

  // Roots: Chromium draws the bar of <msqrt> snapped to whole pixels and the √ glyph smoothed, so on most screens they
  // don't meet (a step, a bar too thick) and a gap follows the root. Draw the root ourselves: the sign is a stretchable
  // SVG in an <mspace> laid over the left padding (base.css: math-rad), the bar is the top border of the base.
  function mathEl(ref, tag, cls) { var e = document.createElementNS(ref.namespaceURI, tag); if (cls) e.setAttribute("class", cls); return e; }
  function fixRoots(node) {
    Array.prototype.forEach.call(node.querySelectorAll("msqrt, mroot"), function (m) {
      var isRoot = m.tagName.toLowerCase() === "mroot", index = isRoot ? m.children[1] : null;
      var row = mathEl(m, "mrow", "math-root"), body = mathEl(m, "mrow", "math-radbody");
      if (isRoot) body.appendChild(m.children[0]);
      else while (m.firstChild) body.appendChild(m.firstChild);
      row.appendChild(mathEl(m, "mspace", "math-rad"));
      row.appendChild(body);
      var out = row;
      if (index) {                                   // \sqrt[3]{x}: the index sits small over the tick of the sign
        out = mathEl(m, "mrow");
        var sup = mathEl(m, "msup", "math-rootidx");
        sup.appendChild(mathEl(m, "mrow"));
        sup.appendChild(index);
        out.appendChild(sup);
        out.appendChild(row);
      }
      m.parentNode.replaceChild(out, m);
    });
  }
  // \overrightarrow{AB} and \vec u: Chromium puts the stretched arrow off to the right and the combining arrow of
  // \vec over the first letter only. Draw the arrow over the whole base instead (base.css: math-arrow).
  var ARROWS = { "→": "", "⃗": "", "←": " left", "↔": " both" };
  function fixArrows(node) {
    Array.prototype.forEach.call(node.querySelectorAll("mover"), function (m) {
      var base = m.children[0], acc = m.children[1];
      if (!base || !acc || !/^mo$/i.test(acc.tagName) || !(acc.textContent.trim() in ARROWS)) return;
      var one = /^mi$/i.test(base.tagName) && base.textContent.length === 1;         // a single italic letter: \vec u
      var row = mathEl(m, "mrow", "math-arrow" + ARROWS[acc.textContent.trim()] + (one ? " one" : ""));
      row.appendChild(base);
      row.appendChild(mathEl(m, "mspace", "math-arr"));
      m.parentNode.replaceChild(row, m);
    });
  }

  // \bar z and \overline{AB} come out as an accent <mo> (ˉ ‾ ¯) over the base, which Chromium draws 1 px tall,
  // that is, not at all. Replace the <mover> by an <mrow> around the base whose top border is the bar
  // (base.css: mrow.math-bar); no invisible accent is left to push limits and exponents up.
  function fixBars(node) {
    Array.prototype.forEach.call(node.querySelectorAll("mover"), function (m) {
      var base = m.children[0], acc = m.children[1];
      if (!base || !acc || !/^mo$/i.test(acc.tagName) || !/^[ˉ‾¯̅]$/.test(acc.textContent.trim())) return;
      var row = document.createElementNS(m.namespaceURI, "mrow");
      row.setAttribute("class", "math-bar");
      row.appendChild(base);
      m.parentNode.replaceChild(row, m);
    });
  }
  // Lines in arrays ({cc|c}, \hline) come out as columnlines / rowlines attributes, which browsers' MathML ignores.
  // Draw them as borders of the cells; as in MathML, the last value applies to all remaining gaps.
  function fixTableLines(node) {
    function kids(e, tag) { return Array.prototype.filter.call(e.children, function (c) { return c.tagName.toLowerCase() === tag; }); }
    function at(list, i) { return list.length ? list[Math.min(i, list.length - 1)] : "none"; }
    Array.prototype.forEach.call(node.querySelectorAll("mtable[columnlines], mtable[rowlines]"), function (t) {
      var cl = (t.getAttribute("columnlines") || "").split(/\s+/).filter(Boolean), rl = (t.getAttribute("rowlines") || "").split(/\s+/).filter(Boolean);
      var rows = kids(t, "mtr");
      rows.forEach(function (r, ri) {
        var cells = kids(r, "mtd");
        cells.forEach(function (c, ci) {
          var v = ci < cells.length - 1 ? at(cl, ci) : "none", h = ri < rows.length - 1 ? at(rl, ri) : "none";
          if (v === "solid" || v === "dashed") c.style.borderRight = "0.06em " + v + " currentColor";
          if (h === "solid" || h === "dashed") c.style.borderBottom = "0.06em " + h + " currentColor";
        });
      });
    });
  }

  // A sign is not a subtraction: in (−1)ⁿ, x = −1 or r ≠ −1 the minus comes right after a bracket or another
  // operator, but KaTeX's MathML leaves it as an infix operator, which browsers space like a − b.
  var OPENS = "([{⟨⌊⌈", CLOSES = ")]}⟩⌋⌉!′″";
  function fixSigns(node) {
    Array.prototype.forEach.call(node.querySelectorAll("math mo"), function (mo) {
      var t = mo.textContent.trim();
      if (t !== "−" && t !== "+" && t !== "±" && t !== "∓") return;
      var prev = mo.previousElementSibling;
      function isBar(e) { var x = e.textContent.trim(); return x === "|" || x === "∣"; }    // KaTeX writes | as <mi>∣</mi>
      if (!prev) return;
      if (isBar(prev)) {                                                // |−x| or |x| − 1: is this bar opening?
        var bars = 0;
        for (var s = prev; s; s = s.previousElementSibling) if (isBar(s)) bars++;
        if (bars % 2 === 0) return;
      } else {
        if (prev.tagName.toLowerCase() !== "mo") return;                 // after a number, letter, fraction…: subtraction
        var p = prev.textContent.trim();
        if (p && CLOSES.indexOf(p) >= 0) return;                        // (a) − b
      }
      mo.setAttribute("form", "prefix"); mo.setAttribute("lspace", "0"); mo.setAttribute("rspace", "0");
    });
  }

  // Display formulas wider than the screen (a phone) are broken into lines, at the first of these that helps:
  //   1. between formulas joined by \quad / \qquad,   2. before ⇒ ⇔ …,   3. before = ≤ ≥ ≈ ≠ →.
  // Pieces are packed greedily, so a line holds as much as fits; an operator that starts a line stays visible
  // ("= …"). What still doesn't fit scrolls sideways, with a fade at the edge so it's clear there is more.
  var BREAK_RE = /\\begin\{[^}]*\}|\\end\{[^}]*\}|\\left(?![a-zA-Z])|\\right(?![a-zA-Z])|\\q?quad(?![a-zA-Z])|\\(?:Rightarrow|Leftarrow|Leftrightarrow|Longrightarrow|Longleftrightarrow|iff|implies)(?![a-zA-Z])|\\(?:le|leq|ge|geq|ne|neq|approx|to)(?![a-zA-Z])|[{}=]/g;
  function topLevelParts(tex, level) {
    var parts = [], depth = 0, env = 0, start = 0, sep = "", m, re = new RegExp(BREAK_RE.source, "g");
    while ((m = re.exec(tex))) {
      var k = m[0];
      if (k === "{") depth++; else if (k === "}") depth--;
      else if (k.indexOf("\\begin{") === 0 || k === "\\left") env++;
      else if (k.indexOf("\\end{") === 0 || k === "\\right") env--;
      else if (!depth && !env) {
        var lv = /quad/.test(k) ? 1 : /^\\(Right|Left|Long|iff|implies)/.test(k) ? 2 : 3;
        if (lv > (level || 1)) continue;
        parts.push({ sep: sep, tex: tex.slice(start, m.index) });
        if (lv === 1) { sep = k; start = m.index + k.length; } else { sep = ""; start = m.index; }
      }
    }
    parts.push({ sep: sep, tex: tex.slice(start) });
    return parts.map(function (p) { return { sep: p.sep, tex: p.tex.trim() }; }).filter(function (p) { return p.tex; });
  }
  function fitWide(node) {
    Array.prototype.forEach.call(node.querySelectorAll('math[display="block"]'), function (m) {
      if (m.closest(".cover-math")) return;                            // feed covers scale their formula themselves
      if (!m.clientWidth || m.scrollWidth <= m.clientWidth + 1) return;
      var ann = m.querySelector('annotation[encoding="application/x-tex"]'), tex = ann ? ann.textContent : "";
      var host = m.parentNode;                                          // host: KaTeX's <span class="katex">
      function fits() { return m.scrollWidth <= m.clientWidth + 1; }
      function show(lines) {                                            // render the lines in place of the formula
        var tmp = document.createElement("span");
        try {
          katex.render("\\begin{gathered}" + lines.join("\\\\[3pt]") + "\\end{gathered}", tmp, { displayMode: true, output: "mathml", throwOnError: true, macros: MACROS });
        } catch (e) { return false; }
        var nk = tmp.firstElementChild;
        host.parentNode.replaceChild(nk, host);
        fixMath(nk);
        host = nk; m = nk.querySelector("math") || m;
        return true;
      }
      if (window.katex && host && host.parentNode) {
        for (var level = 1; level <= 3 && !fits(); level++) {
          var ps = topLevelParts(tex, level);
          if (ps.length < 2) continue;
          var lines = [ps[0].tex];
          for (var i = 1; i < ps.length; i++) {
            var joined = lines.slice(0, -1).concat(lines[lines.length - 1] + " " + ps[i].sep + " " + ps[i].tex);
            if (show(joined) && fits()) lines = joined;
            else lines.push((ps[i].sep ? "" : "{}") + ps[i].tex);
          }
          if (!show(lines)) break;
        }
      }
      if (!fits()) m.classList.add("wide");
    });
    // An inline formula wider than its line can't wrap. On a button (an answer option) it is set a little smaller
    // first; whatever still doesn't fit scrolls inside the line instead of being cut off.
    Array.prototype.forEach.call(node.querySelectorAll('math:not([display="block"])'), function (m) {
      var box = m.parentNode && m.parentNode.closest("p, li, .opt, .tile, .m-body, .m-left, div");
      if (!box || !box.clientWidth) return;
      var cs = getComputedStyle(box), room = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      var w = m.getBoundingClientRect().width;
      if (w <= room + 1) return;
      if (box.closest(".opt, .tile, .m-body, .m-left") && w * 0.8 <= room) { m.style.fontSize = Math.floor(room / w * 98) + "%"; return; }
      m.classList.add("wide-inline");
    });
  }
  // Czech typography: a one-letter word (v, k, s, z, o, u, a, i) never ends a line, so it is tied to what follows.
  function tieShortWords(node) {
    var w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT), t, list = [];
    while ((t = w.nextNode())) {
      var p = t.parentElement;
      if (p && !p.closest("math, script, style, textarea, input, code, annotation")) list.push(t);
    }
    list.forEach(function (t) {
      var re = /(^|[\s(„“])([ksvzouaiKSVZOUAI]) +(?=\S|$)/g, s = t.nodeValue.replace(re, "$1$2 ").replace(re, "$1$2 ");   // twice: "a k tomu"
      if (s !== t.nodeValue) t.nodeValue = s;
      // a comma or full stop right after a formula stays on the formula's line: both go into one unbreakable span
      var prev = t.previousSibling, m = /^[,.;:!?)]+/.exec(s);
      if (m && prev && prev.nodeType === 1 && (prev.classList.contains("katex") || prev.querySelector(":scope > .katex")) &&
          !prev.querySelector('math[display="block"]')) {                // auto-render wraps each formula in a plain <span>
        var keep = document.createElement("span");
        keep.className = "nobr";
        prev.parentNode.insertBefore(keep, prev);
        keep.appendChild(prev);
        keep.appendChild(document.createTextNode(m[0]));
        t.nodeValue = s.slice(m[0].length);
      }
    });
  }
  // Chrome's MathML ignores mathvariant (ℝ would show as R): map letters to Unicode math alphanumerics.
  var MV = {
    "double-struck": { up: 0x1D538, lo: 0x1D552, dg: 0x1D7D8, holes: { C: 0x2102, H: 0x210D, N: 0x2115, P: 0x2119, Q: 0x211A, R: 0x211D, Z: 0x2124 } },
    "script": { up: 0x1D49C, lo: 0x1D4B6, holes: { B: 0x212C, E: 0x2130, F: 0x2131, H: 0x210B, I: 0x2110, L: 0x2112, M: 0x2133, R: 0x211B, e: 0x212F, g: 0x210A, o: 0x2134 } },
    "fraktur": { up: 0x1D504, lo: 0x1D51E, holes: { C: 0x212D, H: 0x210C, I: 0x2111, R: 0x211C, Z: 0x2128 } },
    "bold": { up: 0x1D400, lo: 0x1D41A, dg: 0x1D7CE, holes: {} },
    "bold-italic": { up: 0x1D468, lo: 0x1D482, holes: {} },
    "sans-serif": { up: 0x1D5A0, lo: 0x1D5BA, dg: 0x1D7E2, holes: {} }
  };
  function mapChar(ch, t) {
    if (t.holes[ch]) return String.fromCodePoint(t.holes[ch]);
    var c = ch.charCodeAt(0);
    if (c >= 65 && c <= 90) return String.fromCodePoint(t.up + c - 65);
    if (c >= 97 && c <= 122) return String.fromCodePoint(t.lo + c - 97);
    if (c >= 48 && c <= 57 && t.dg) return String.fromCodePoint(t.dg + c - 48);
    return ch;
  }
  // Primes come out as superscripts (f with a tiny tick far above it); set them inline as in print: f′(x).
  function fixPrimes(node) {
    Array.prototype.forEach.call(node.querySelectorAll("math msup, math msubsup"), function (sup) {
      var kids = sup.children, p = kids[kids.length - 1];
      if (!p || !/^[′″‴⁗]+$/.test(p.textContent.trim())) return;
      var tag = p.tagName.toLowerCase();
      if (tag !== "mo" && !(tag === "mrow" && Array.prototype.every.call(p.children, function (k) { return k.tagName.toLowerCase() === "mo"; }))) return;
      var ns = sup.namespaceURI, base = kids[0];
      var n = Array.from(p.textContent.trim()).reduce(function (k, ch) {
        return k + ({ "′": 1, "″": 2, "‴": 3, "⁗": 4 }[ch] || 0);
      }, 0);
      var row = document.createElementNS(ns, "mrow");
      row.appendChild(base);
      for (var i = 0; i < n; i++) {
        var prime = document.createElementNS(ns, "mo");
        prime.textContent = "′";
        prime.setAttribute("lspace", i ? "0" : "0.05em");
        prime.setAttribute("rspace", "0");
        prime.setAttribute("class", "prime");
        row.appendChild(prime);
      }
      if (sup.tagName.toLowerCase() === "msubsup") {
        var sub = document.createElementNS(ns, "msub");
        sub.appendChild(row);
        sub.appendChild(kids[0]); // the subscript (base already moved)
        sup.parentNode.replaceChild(sub, sup);
      } else {
        sup.parentNode.replaceChild(row, sup);
      }
    });
  }
  function fixVariants(node) {
    Array.prototype.forEach.call(node.querySelectorAll("math [mathvariant]"), function (e) {
      var t = MV[e.getAttribute("mathvariant")];
      if (!t || e.children.length) return;
      e.textContent = Array.from(e.textContent).map(function (ch) { return mapChar(ch, t); }).join("");
      e.setAttribute("mathvariant", "normal");
    });
  }
  // Browsers' MathML gives operator names (lim sup, cos, ln…) no space after them; add TeX's thin space.
  function fixFnSpacing(node) {
    Array.prototype.forEach.call(node.querySelectorAll("mo"), function (mo) {
      if (mo.textContent !== "⁡" || mo.dataset.sp) return;
      mo.dataset.sp = "1";
      var p = mo.parentNode, unit = mo, name = mo.previousElementSibling;
      if (p && /^mrow$/i.test(p.tagName) && p.parentNode && /^(munder|msub|munderover|msubsup)$/i.test(p.parentNode.tagName) && p.parentNode.firstElementChild === p) {
        unit = p.parentNode; name = unit;
      }
      var next = unit.nextElementSibling;
      var nextText = next ? next.textContent.trim().charAt(0) : "";
      if (next && "([{|".indexOf(nextText) < 0) unit.style.marginInlineEnd = "0.17em";
      var prev = name && name.previousElementSibling;
      if (prev && !/^[(\[{|]$/.test(prev.textContent.trim())) name.style.marginInlineStart = "0.17em";
    });
  }

  // ---- events between modules: C.on("admin", fn), C.emit("admin")
  var handlers = {};
  function on(name, fn) { (handlers[name] = handlers[name] || []).push(fn); }
  function emit(name, arg) { (handlers[name] || []).forEach(function (fn) { fn(arg); }); }

  var toastTimer;
  function toast(msg) {
    var t = $("toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 2400);
  }

  // ---------------------------------------------------------------- courses
  // The registry (courses/<id>/course.json + id) is embedded by build.py; a course's lessons, feed posts,
  // guide and legacy-id map are either embedded too (site/) or in data/<id>.json (pwa/), loaded on demand.
  // c.lectures: lecture dates "YYYY-MM-DD" (lecture n = c.lectures[n-1]) or null; c.guide: { name, title, author, url, anchors } or null
  var COURSES = (function () {
    var list = []; try { list = JSON.parse($("courses").textContent); } catch (e) { /* no courses */ }
    return list.map(function (c) {
      c.lectures = c.lectures && c.lectures.length ? c.lectures : null;
      c.guide = c.guide || null;
      c.short = c.short || c.title;
      c.handle = c.handle || c.id;
      return c;
    });
  })();
  function courseById(id) { return COURSES.filter(function (c) { return c.id === id; })[0] || null; }

  function rawData(c) {
    var node = $("data-" + c.id);
    if (node) { try { return Promise.resolve(JSON.parse(node.textContent)); } catch (e) { return Promise.reject(e); } }
    var url = c.data || "data/" + c.id + ".json";        // build.py adds ?v=<content hash>: see sw.js
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(url + ": " + r.status); return r.json(); });
  }
  function load(c) {
    if (!c) return Promise.resolve(null);
    if (c.units) return Promise.resolve(c);
    if (!c._loading) {
      c._loading = rawData(c).then(function (d) {
        c.feedText = d.feed || "";
        c.guideData = d.guide || null;
        c.legacy = d.legacy || null;
        c.units = parseCourse(d.lessons || "", c.id);
        c.byKey = {};
        c.units.forEach(function (u) { u.lessons.forEach(function (l) { l.items.forEach(function (it) { if (it.key) c.byKey[it.key] = it; }); }); });
        migrate(c);
        emit("loaded", c);
        return c;
      }).catch(function (e) { c._loading = null; console.error("course " + c.id + ":", e); throw e; });
    }
    return c._loading;
  }
  function loadAll(list) { return Promise.all(list.map(function (c) { return load(c).catch(function () { return null; }); })); }

  // ---- lessons.txt → units / lessons / items. Units, lessons and questions carry a stable "#id"
  // (written by tools/assign_ids.py), so progress survives inserting or moving things.
  function head(s) {
    var parts = s.split("|").map(function (x) { return x.trim(); }), id = null, rest = [];
    parts.forEach(function (p, i) { if (i > 0 && /^#[A-Za-z0-9_-]+$/.test(p)) id = p.slice(1); else rest.push(p); });
    return { title: rest[0], lect: rest[1] || "", flags: rest.slice(2), id: id };
  }
  function parseCourse(text, cid) {
    var units = [], unit = null, lesson = null, item = null, fence = null;
    text.split("\n").forEach(function (raw) {
      var line = raw.replace(/\s+$/, ""), m, h;
      if (fence) {                                // inside ``` … ```: lines are code, taken as they are
        if (/^```\s*$/.test(line)) { fence.text = fence.text.replace(/\n+$/, ""); fence = null; }
        else fence.text += (fence.text ? "\n" : "") + line;
        return;
      }
      if ((m = line.match(/^```\s*([\w+-]*)$/)) && item) { fence = { lang: m[1], text: "" }; (item.code = item.code || []).push(fence); return; }
      if ((m = line.match(/^## (.*)/))) {
        h = head(m[1]);
        unit = { title: h.title, lect: h.lect, soon: h.flags.indexOf("soon") >= 0, sid: h.id, lessons: [] }; units.push(unit); item = null; return;
      }
      if ((m = line.match(/^### (.*)/))) {
        h = head(m[1]);
        lesson = { title: h.title, lect: h.lect, bonus: h.flags.indexOf("bonus") >= 0, sid: h.id, items: [] }; unit.lessons.push(lesson); item = null; return;
      }
      if ((m = line.match(/^~ (.*)/)) && lesson && !item) { lesson.icon = m[1]; return; }
      if ((m = line.match(/^> (.*)/))) { item = { kind: "learn", title: m[1].trim(), text: [] }; lesson.items.push(item); return; }
      if ((m = line.match(/^\?(!?) (\w+)(?:\s+#([A-Za-z0-9_-]+))?(?:\s*\|\s*(.*))?$/))) {      // "?!": always in the lesson
        var ans = (m[4] || "").trim(), flags = [];
        if (m[2] === "expr") { var pp = ans.split("|").map(function (x) { return x.trim(); }); ans = pp[0]; flags = pp.slice(1); }
        item = { kind: m[2], sid: m[3] || null, must: m[1] === "!", answer: ans, flags: flags, text: [], options: [], explain: "" }; lesson.items.push(item); return;
      }
      if (!item) return;
      if ((m = line.match(/^(@@?) (.*)/))) {
        var where = (m[1] === "@@" || item.kind === "learn") ? "figQ" : "figA";
        (item[where] = item[where] || []).push(m[2]);
        return;
      }
      if (item.kind !== "learn") {
        if ((m = line.match(/^([+-]) (.*)/))) {
          if (item.kind === "match") {          // "+ left :: right" is a pair; "- right" is a decoy that nothing matches
            var lr = m[2].split(" :: "), right = escMath(lr.length > 1 ? lr.slice(1).join(" :: ") : lr[0]);
            var left = lr.length > 1 && m[1] === "+" ? escMath(lr[0]) : null;
            item.options.push({ html: left ? left + " :: " + right : right, left: left, right: right, ok: !!left });
          } else item.options.push({ html: escMath(m[2]), ok: m[1] === "+" });
          return;
        }
        if ((m = line.match(/^! (.*)/))) { item.explain = escMath(m[1]); return; }
        if ((m = line.match(/^\* (.*)/))) { item.hint = escMath(m[1]); return; }
        if ((m = line.match(/^= (.*)/))) { item.show = escMath(m[1]); return; }
      }
      item.text.push(line);
    });
    units.forEach(function (u, ui) {
      u.id = u.sid ? cid + ":u:" + u.sid : cid + "-u" + (ui + 1);           // the fallback (no id) is the old positional key
      u.lessons.forEach(function (l, li) {
        l.id = l.sid ? cid + ":l:" + l.sid : u.id + "-l" + (li + 1);
        var qn = 0, firstLearn = true;
        l.items.forEach(function (it) {
          it.html = paras(it.text.join("\n"));
          it.lect = l.lect;
          it.cid = cid;
          it.lesson = l;
          if (it.kind === "learn") { it.first = firstLearn; firstLearn = false; it.cardId = l.id + ":c:" + slug(it.title); }
          else { qn++; it.key = it.sid ? cid + ":q:" + it.sid : l.id + "-q" + qn; }
        });
      });
      u.nodes = u.lessons.map(function (l) { return { id: l.id, title: l.title, lesson: l, unit: u, bonus: l.bonus, lect: l.lect, icon: l.icon }; });
      if (u.lessons.some(function (l) { return !l.bonus; })) u.nodes.push({ id: u.id + (u.sid ? ":cp" : "-cp"), title: null, checkpoint: true, unit: u, lect: u.lect });
    });
    return units;
  }
  function finalId(c) { return c.id + ":final"; }

  // ---------------------------------------------------------------- progress (kept in this browser)
  // Keys: cusp.learn (P below), cusp.course, cusp.admin, cusp.still, cusp.f.liked, cusp.f.saved, cusp.bk.
  // The app used to be called Lemma and stored the same things under lemma.*: move them over once.
  (function () {
    try {
      var old = [];
      for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf("lemma.") === 0) old.push(k); }
      old.forEach(function (k) {
        var n = "cusp." + k.slice(6);
        if (localStorage.getItem(n) === null) localStorage.setItem(n, localStorage.getItem(k));
        localStorage.removeItem(k);
      });
    } catch (e) { /* storage unavailable */ }
  })();
  function getRaw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function setRaw(k, s) { try { localStorage.setItem(k, s); return true; } catch (e) { return false; } }
  function loadJSON(k, d) { try { var v = JSON.parse(getRaw(k)); return v && typeof v === "object" ? v : d; } catch (e) { return d; } }
  function saveJSON(k, v) { return setRaw(k, JSON.stringify(v)); }

  // P: { v, done, mistakes, srs, xp, streak, last }. v is the format version: change it (and convert old data
  // in normalize) if the shape of P ever changes.
  var LEARN = "cusp.learn", P_VERSION = 1;
  var stored = getRaw(LEARN);                   // what this copy of the app last read or wrote
  var P = loadJSON(LEARN, {});                  // never reassigned: the other modules keep a reference
  function normalize() {
    P.done = P.done || {}; P.mistakes = P.mistakes || {}; P.srs = P.srs || {};
    P.xp = P.xp || 0; P.streak = P.streak || 0; P.last = P.last || null;
    P.v = P_VERSION;
  }
  normalize();
  // Merges progress from elsewhere (a backup, or another tab of the app) into P: nothing in P is lost, the other
  // copy only adds or moves things forward.
  function mergeLearn(o) {
    Object.keys(o.done || {}).forEach(function (k) { P.done[k] = true; });
    Object.keys(o.mistakes || {}).forEach(function (k) { if (!(P.srs[k] && o.srs && o.srs[k] && P.srs[k][1] > o.srs[k][1])) P.mistakes[k] = true; });
    Object.keys(o.srs || {}).forEach(function (k) {
      var r = o.srs[k]; if (!Array.isArray(r) || r.length !== 2) return;
      if (!P.srs[k] || r[1] > P.srs[k][1]) P.srs[k] = r;
    });
    P.xp = Math.max(P.xp, +o.xp || 0);
    if (o.last && (!P.last || o.last > P.last)) { P.last = o.last; P.streak = +o.streak || 0; }
    else if (o.last === P.last) P.streak = Math.max(P.streak, +o.streak || 0);
  }
  var saveWarned = false;
  function save() {
    // Another tab or window of the app saved since we last did (the app left open in the background while the
    // student carried on in the browser): take its progress in first instead of overwriting it.
    var now = getRaw(LEARN);
    if (now && now !== stored) { try { var o = JSON.parse(now); if (o && typeof o === "object") mergeLearn(o); } catch (e) { /* not ours */ } }
    stored = JSON.stringify(P);
    if (!setRaw(LEARN, stored) && !saveWarned) { saveWarned = true; toast(L().saveFail); }
  }

  // Old keys were positions ("calc1-u3-l2-q5"); courses/<id>/legacy-ids.json maps them to the stable ids.
  function migrate(c) {
    var map = c.legacy; if (!map) return;
    var moved = 0;
    ["done", "mistakes", "srs"].forEach(function (part) {
      var o = P[part];
      Object.keys(o).forEach(function (k) {
        var n = map[k]; if (!n) return;
        if (!(n in o)) o[n] = o[k];
        delete o[k]; moved++;
      });
    });
    if (moved) save();
    emit("migrated", c);
  }
  function newId(id) {          // for the feed's likes and saves
    for (var i = 0; i < COURSES.length; i++) { var m = COURSES[i].legacy; if (m && m[id]) return m[id]; }
    return null;
  }

  var ADMIN = getRaw("cusp.admin") === "1";
  function isAdmin() { return ADMIN; }
  function setAdmin(on) {
    ADMIN = on;
    try { if (on) localStorage.setItem("cusp.admin", "1"); else localStorage.removeItem("cusp.admin"); } catch (e) { /* ignore */ }
    toast(on ? L().adminOnToast : L().adminOffToast);
    emit("admin", on);
  }
  // Courses with "draft": true in course.json are only listed in admin mode.
  function visibleCourses() { return COURSES.filter(function (c) { return ADMIN || !c.draft; }); }
  var courseId = getRaw("cusp.course");
  function course() {
    var vis = visibleCourses();
    return vis.filter(function (c) { return c.id === courseId; })[0] || vis.filter(function (c) { return c["default"]; })[0] || vis[0] || COURSES[0];
  }
  function setCourse(id) { courseId = id; setRaw("cusp.course", id); }
  // The interface language: the student's choice (cusp.lang, set in the course menu), otherwise the course's own.
  // It changes only the interface; lessons and posts stay in the language they are written in.
  var uiLang = getRaw("cusp.lang");
  function stringsFor(c) { return STR[uiLang] || STR[c && c.lang] || STR.en; }
  function L() { return stringsFor(course()); }
  function lang() { return STR[uiLang] ? uiLang : (course() && STR[course().lang] ? course().lang : "en"); }
  function setLang(l) { if (!STR[l]) return; uiLang = l; setRaw("cusp.lang", l); emit("lang", l); }
  // A still map (cusp.still, set in the course menu): nothing on the Learn map moves. For older phones, where the
  // map's animations keep the processor busy all the time; <html class="still-map"> switches them off (path.css).
  var still = getRaw("cusp.still") === "1";
  function applyStill() { document.documentElement.classList.toggle("still-map", still); }
  function stillMap() { return still; }
  function setStillMap(on) { still = !!on; setRaw("cusp.still", still ? "1" : "0"); applyStill(); }
  applyStill();

  function dayStr(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function today() { return dayStr(new Date()); }
  function yesterday() { var d = new Date(); d.setDate(d.getDate() - 1); return dayStr(d); }
  function liveStreak() { return (P.last === today() || P.last === yesterday()) ? P.streak : 0; }
  function bumpStreak() {
    if (P.last === today()) return;
    P.streak = (P.last === yesterday()) ? P.streak + 1 : 1;
    P.last = today();
  }

  // ---- spaced repetition: P.srs[key] = [box, dueDay]. A first-try success moves the question up a box and
  // further into the future; a mistake sends it back to box 0 and tomorrow. New questions answered right start in box 2.
  var BOX_DAYS = [1, 1, 3, 7, 16, 35];
  function dayNum(d) { d = d || new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); }
  Object.keys(P.mistakes).forEach(function (k) { if (!P.srs[k]) P.srs[k] = [0, dayNum()]; });   // old mistakes are due now
  function srsRecord(key, ok) {
    if (!key) return;
    var r = P.srs[key];
    if (ok) r = r ? [Math.min(5, r[0] + 1), 0] : [2, 0];
    else r = [0, 0];
    r[1] = dayNum() + BOX_DAYS[r[0]];
    P.srs[key] = r;
  }
  // one answer outside a lesson (the feed): spaced repetition + mistakes, saved
  function record(key, ok) {
    if (!key) return;
    srsRecord(key, ok);
    if (ok) delete P.mistakes[key]; else P.mistakes[key] = true;
    save();
  }
  // Questions of a lesson the student has never answered (anywhere: lesson, review, feed). A generator counts as
  // one question, seen after its first answer. A finished lesson with at least FRESH_MIN of them offers them on the map.
  var FRESH_MIN = 3;
  function unseen(lesson) { return lesson.items.filter(function (it) { return it.key && !P.srs[it.key]; }); }
  function dueKeys(c) {
    var t = dayNum();
    if (!c.byKey) return [];
    return Object.keys(P.srs).filter(function (k) { return c.byKey[k] && P.srs[k][1] <= t; })
      .sort(function (a, b) { return P.srs[a][1] - P.srs[b][1] || P.srs[a][0] - P.srs[b][0]; });
  }

  // ---- lectures and the guide's anchors
  function lectNums(tag) { var m = String(tag || "").match(/\d+/g); return m ? m.map(Number) : []; }
  function lectDate(n, c) { c = c || course(); var d = c.lectures && c.lectures[n - 1]; if (!d) return ""; var p = d.split("-"); return Number(p[2]) + ". " + Number(p[1]) + "."; }
  function lectLabel(tag, long, c) {
    var ns = lectNums(tag); if (!ns.length) return "";
    var s = stringsFor(c || course());
    var range = ns.length > 1 ? ns[0] + "–" + ns[ns.length - 1] : String(ns[0]);
    if (long) return (ns.length > 1 ? s.lectures : s.lecture) + " " + range;
    return "P" + range + " · " + lectDate(ns[0], c);
  }
  // the lecture that is on now (the last one whose date has passed), 0 before the first
  function currentLecture(c) {
    if (!c.lectures) return 0;
    var t = today(), n = 0;
    c.lectures.forEach(function (d, i) { if (d <= t) n = i + 1; });
    return n;
  }
  function guideAnchor(tag, c) {
    c = c || course(); var A = c.guide && c.guide.anchors; if (!A) return null;
    var ns = lectNums(tag); return ns.length ? A[ns[ns.length - 1]] || A[ns[0]] || null : null;
  }
  function guideUrl(tag, c) { c = c || course(); var a = guideAnchor(tag, c); return a ? c.guide.url + a : null; }

  // ---------------------------------------------------------------- backup and restore
  function readSet(k) { try { return JSON.parse(localStorage.getItem(k) || "[]"); } catch (e) { return []; } }
  function backup() {
    return { app: "cusp", v: 2, date: new Date().toISOString(), learn: JSON.parse(JSON.stringify(P)),     // a copy, not the live object
      liked: readSet("cusp.f.liked"), saved: readSet("cusp.f.saved"), course: courseId };
  }
  // Restoring merges: nothing you have here is lost, the backup only adds or moves forward.
  function restore(b) {
    if (!b || b.app !== "cusp" || !b.learn || typeof b.learn !== "object") return false;
    mergeLearn(b.learn);
    COURSES.forEach(function (c) { if (c.units) migrate(c); });
    save();
    [["cusp.f.liked", b.liked], ["cusp.f.saved", b.saved]].forEach(function (x) {
      if (!Array.isArray(x[1])) return;
      var s = readSet(x[0]); x[1].forEach(function (id) { if (s.indexOf(id) < 0) s.push(id); });
      try { localStorage.setItem(x[0], JSON.stringify(s)); } catch (e) { /* ignore */ }
    });
    emit("progress");
    return true;
  }

  // ---- backup reminder. cusp.bk = { date: day of the last backup, next: remind when this many lessons are done }.
  // Progress lives only in this browser, so after a few finished lessons the done screen suggests a backup.
  var BK_FIRST = 5, BK_EVERY = 10, BK_SNOOZE = 5;
  function doneCount() { return Object.keys(P.done).length; }
  function backupDue() { return doneCount() >= (loadJSON("cusp.bk", {}).next || BK_FIRST); }
  function lastBackup() { return loadJSON("cusp.bk", {}).date || null; }
  // saved: a backup was made (next reminder in BK_EVERY lessons); otherwise the reminder was shown (again in BK_SNOOZE)
  function markBackup(saved) {
    var b = loadJSON("cusp.bk", {});
    if (saved) b.date = today();
    b.next = doneCount() + (saved ? BK_EVERY : BK_SNOOZE);
    saveJSON("cusp.bk", b);
  }

  // ---- "Report a problem": a pre-filled GitHub issue (or e-mail) that names the exact item.
  // A course may send its reports elsewhere with "report" in course.json (https://… issues/new, or mailto:…).
  var REPORT_URL = "https://github.com/MiroslavPol/Cusp/issues/new";
  function plain(html) { return String(html || "").replace(/<[^>]+>/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/[ \t]+/g, " ").trim(); }
  // what to quote from a lesson item: its source lines, or for generated questions the instance the student saw
  // `from` says where the student met it (feed, lesson, review, checkpoint, final): a question that reads
  // fine inside its lesson may lack context in the feed.
  function reportItem(it, from) {
    var text = it.text && it.text.length ? it.text.join("\n").trim() : plain(it.html);
    (it.options || []).forEach(function (o) { text += "\n" + (o.ok ? "+ " : "- ") + plain(o.html); });
    if (it.hint) text += "\n* " + plain(it.hint);
    if (it.generated) text += "\n[generator " + it.gen + "] answer: " + (it.answer || "");
    return { id: it.key || it.cardId, where: it.lesson ? it.lesson.title : "", from: from || "", text: text };
  }
  function reportUrl(c, info) {
    var title = "[" + c.id + "] " + (info.where ? info.where + " · " : "") + info.id;
    var body = stringsFor(c).rpAsk + "\n\n\n---\ncourse: " + c.id + "\nwhere: " + (info.where || "") + "\nid: " + info.id +
      (info.from ? "\nfrom: " + info.from : "") + "\n\n" + String(info.text || "").slice(0, 900);
    var base = c.report || REPORT_URL, q = base.indexOf("?") < 0 ? "?" : "&";
    if (/^mailto:/i.test(base)) return base + q + "subject=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(body);
    return base + q + "title=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(body);
  }
  function reportLink(c, info) {
    return '<a class="report-link" href="' + escapeHtml(reportUrl(c, info)) + '" target="_blank" rel="noopener">' + escapeHtml(stringsFor(c).report) + "</a>";
  }

  var exports = {
    STR: STR, P: P, COURSES: COURSES, DAILY_Q: 10, FINAL_Q: 12,
    $: $, el: el, escapeHtml: escapeHtml, escMath: escMath, paras: paras, shuffle: shuffle, fmt: fmt, slug: slug,
    figs: figs, drawFigs: drawFigs, codeBox: codeBox, typeset: typeset, toast: toast, on: on, emit: emit,
    courseById: courseById, load: load, loadAll: loadAll, finalId: finalId, newId: newId, parseCourse: parseCourse,
    save: save, isAdmin: isAdmin, setAdmin: setAdmin, visibleCourses: visibleCourses, courses: visibleCourses,
    course: course, setCourse: setCourse, L: L, strings: L, stringsFor: stringsFor, lang: lang, setLang: setLang,
    stillMap: stillMap, setStillMap: setStillMap,
    today: today, yesterday: yesterday, liveStreak: liveStreak, bumpStreak: bumpStreak,
    dayNum: dayNum, srsRecord: srsRecord, record: record, dueKeys: dueKeys, unseen: unseen, FRESH_MIN: FRESH_MIN,
    lectNums: lectNums, lectDate: lectDate, lectLabel: lectLabel, currentLecture: currentLecture, guideAnchor: guideAnchor, guideUrl: guideUrl,
    backup: backup, restore: restore,
    doneCount: doneCount, backupDue: backupDue, lastBackup: lastBackup, markBackup: markBackup,
    plain: plain, reportItem: reportItem, reportUrl: reportUrl, reportLink: reportLink
  };
  Object.keys(exports).forEach(function (k) { C[k] = exports[k]; });
})();
