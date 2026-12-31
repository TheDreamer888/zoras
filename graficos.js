/* Gráficos do chat e do painel. Recebe só dados (JSON validado) e constrói SVG nó a nó: nada é inserido como HTML.
   Colunas, barras e linhas; até 4 séries. Traz legenda, valores ao passar o rato ou com o teclado e uma tabela. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg", TYPES = ["colunas", "barras", "linhas"];
  function svg(tag, at, text) { var n = document.createElementNS(NS, tag); for (var k in at) { n.setAttribute(k, at[k]); } if (text != null) { n.textContent = text; } return n; }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) { n.className = cls; } if (text != null) { n.textContent = text; } return n; }
  var tr = function (k, pt, v) { return window.ZI18N ? window.ZI18N.t(k, pt, v) : pt; };
  function fmt(v) { return v == null ? "–" : new Intl.NumberFormat(window.ZI18N ? window.ZI18N.locale() : "pt-PT", { maximumFractionDigits: 2 }).format(v); }

  function parse(raw) {
    var d; try { d = typeof raw === "string" ? JSON.parse(raw) : raw; } catch (e) { return null; }
    if (!d || TYPES.indexOf(d.tipo) < 0 || !Array.isArray(d.categorias) || !Array.isArray(d.series)) { return null; }
    var cats = d.categorias.slice(0, 40).map(function (c) { return String(c).slice(0, 60); });
    var ser = d.series.slice(0, 4).filter(function (s) { return s && Array.isArray(s.valores); }).map(function (s, i) {
      return { name: String(s.nome || tr("ch_series", "Série {n}", { n: i + 1 })).slice(0, 60), v: cats.map(function (_, j) { var x = s.valores[j]; return typeof x === "number" && isFinite(x) ? x : null; }) };
    });
    if (!cats.length || !ser.length || !ser.some(function (s) { return s.v.some(function (x) { return x !== null; }); })) { return null; }
    return { type: d.tipo, title: String(d.titulo || "").slice(0, 120), unit: String(d.unidade || "").slice(0, 20), cats: cats, ser: ser };
  }
  function ticks(lo, hi, whole) { // valores redondos
    var span = hi - lo || 1, step = Math.pow(10, Math.floor(Math.log10(span / 4))), r = span / 4 / step;
    step *= r > 5 ? 10 : r > 2 ? 5 : r > 1 ? 2 : 1; if (whole) { step = Math.max(1, step); }
    var a = Math.floor(lo / step), b = Math.ceil(hi / step), out = [];
    for (var i = a; i <= b; i++) { out.push(+(i * step).toPrecision(12)); }
    return out;
  }
  function cap(x, y, w, h, r, side) { // cantos redondos só na ponta dos dados
    r = Math.min(r, w / 2, h / 2); if (h <= 0 || w <= 0) { return ""; }
    if (side === "top") { return "M" + x + " " + (y + h) + "V" + (y + r) + "q0 " + -r + " " + r + " " + -r + "h" + (w - 2 * r) + "q" + r + " 0 " + r + " " + r + "V" + (y + h) + "z"; }
    if (side === "bottom") { return "M" + x + " " + y + "V" + (y + h - r) + "q0 " + r + " " + r + " " + r + "h" + (w - 2 * r) + "q" + r + " 0 " + r + " " + -r + "V" + y + "z"; }
    if (side === "left") { return "M" + (x + w) + " " + y + "H" + (x + r) + "q" + -r + " 0 " + -r + " " + r + "v" + (h - 2 * r) + "q0 " + r + " " + r + " " + r + "H" + (x + w) + "z"; }
    return "M" + x + " " + y + "H" + (x + w - r) + "q" + r + " 0 " + r + " " + r + "v" + (h - 2 * r) + "q0 " + r + " " + -r + " " + r + "H" + x + "z";
  }
  function cut(t, n) { return t.length > n ? t.slice(0, Math.max(1, n - 1)) + "…" : t; }

  function build(raw) {
    var d = parse(raw); if (!d) { return null; }
    var box = el("figure", "chart"), head = el("figcaption", null, d.title || tr("ch_title", "Gráfico")), n = d.ser.length;
    if (d.unit) { head.appendChild(el("span", "unit", d.unit)); }
    box.appendChild(head);
    if (n > 1) {
      var lg = el("div", "legend"); d.ser.forEach(function (s, i) { var k = el("span", "key s" + (i + 1), s.name); lg.appendChild(k); }); box.appendChild(lg);
    }
    var plot = el("div", "plot"), tip = el("div", "tip"); tip.hidden = true; tip.setAttribute("role", "status");
    box.appendChild(plot);
    var all = []; d.ser.forEach(function (s) { s.v.forEach(function (x) { if (x !== null) { all.push(x); } }); });
    var min = Math.min.apply(null, all), max = Math.max.apply(null, all), whole = all.every(Number.isInteger);
    // Colunas e barras partem sempre do zero; as linhas também, salvo se isso as esmagar
    var zero = d.type !== "linhas" || min < 0 || min < max * 0.5, T = ticks(zero ? Math.min(0, min) : min, zero ? Math.max(0, max) : max, whole), lo = T[0], hi = T[T.length - 1];
    if (hi === lo) { hi = lo + 1; }

    function draw(W) {
      plot.textContent = "";
      var C = d.cats.length, bars = d.type === "barras", most = Math.max.apply(null, d.cats.map(function (c) { return c.length; })), widest = Math.max.apply(null, T.map(function (t) { return fmt(t).length; }));
      var L = bars ? Math.min(W * 0.38, most * 7 + 14) : widest * 7.4 + 12, R = bars ? 56 : 14, top = 16, thick = Math.min(24, n > 1 ? 14 : 20), row = n * (thick + 2) + 14, H = bars ? top + C * row + 26 : 250, B = bars ? 26 : 30, iw = W - L - R, ih = H - top - B;
      var s = svg("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": (d.title || tr("ch_title", "Gráfico")) + ". " + tr("ch_aria", "Os valores estão na tabela por baixo.") });
      var pos = bars ? function (v) { return L + (v - lo) / (hi - lo) * iw; } : function (v) { return top + ih - (v - lo) / (hi - lo) * ih; };
      T.forEach(function (t) {
        var p = Math.round(pos(t)) + 0.5;
        s.appendChild(svg("line", bars ? { x1: p, x2: p, y1: top, y2: top + ih, "class": "grid" } : { x1: L, x2: W - R, y1: p, y2: p, "class": "grid" }));
        s.appendChild(bars ? svg("text", { x: p, y: H - 8, "text-anchor": "middle" }, fmt(t)) : svg("text", { x: L - 8, y: p + 4, "text-anchor": "end" }, fmt(t)));
      });
      var band = bars ? row : iw / C, base = pos(Math.max(lo, Math.min(hi, 0)));
      function mid(i) { return (bars ? top : L) + band * (i + 0.5); }
      var every = bars ? 1 : Math.max(1, Math.ceil(Math.min(most, 12) * 7.2 / band)), fit = Math.max(3, Math.floor(band * every / 7.2));
      d.cats.forEach(function (c, i) {
        if (bars) { s.appendChild(svg("text", { x: L - 10, y: mid(i) + 4, "text-anchor": "end" }, cut(c, Math.floor((L - 14) / 7)))); }
        else if (i % every === 0) { s.appendChild(svg("text", { x: mid(i), y: H - 9, "text-anchor": "middle" }, cut(c, fit))); }
      });
      if (d.type === "linhas") {
        d.ser.forEach(function (q, k) {
          var path = "", pen = false, end = -1;
          q.v.forEach(function (v, i) { if (v === null) { pen = false; return; } path += (pen ? "L" : "M") + mid(i).toFixed(1) + " " + pos(v).toFixed(1); pen = true; end = i; });
          s.appendChild(svg("path", { d: path, "class": "ln s" + (k + 1) }));
          if (end >= 0) { s.appendChild(svg("circle", { cx: mid(end), cy: pos(q.v[end]), r: 4.5, "class": "dot s" + (k + 1) })); }
        });
      } else {
        var t = bars ? thick : Math.min(24, (band - 8) / n - 2); t = Math.max(2, t);
        d.ser.forEach(function (q, k) {
          q.v.forEach(function (v, i) {
            if (v === null || v === 0) { return; }
            var a = mid(i) - (n * t + (n - 1) * 2) / 2 + k * (t + 2), p = pos(v), size = Math.abs(p - base);
            s.appendChild(svg("path", { d: bars ? cap(Math.min(p, base), a, size, t, 4, v < 0 ? "left" : "right") : cap(a, Math.min(p, base), t, size, 4, v < 0 ? "bottom" : "top"), "class": "bar s" + (k + 1) }));
            if (n === 1 && v > 0 && (bars || (C <= 8 && fmt(v).length * 7 < band))) { s.appendChild(svg("text", bars ? { x: p + 7, y: mid(i) + 4, "class": "val" } : { x: mid(i), y: p - 6, "text-anchor": "middle", "class": "val" }, fmt(v))); }
          });
        });
      }
      if (lo < 0) { s.appendChild(svg("line", bars ? { x1: base, x2: base, y1: top, y2: top + ih, "class": "axis" } : { x1: L, x2: W - R, y1: base, y2: base, "class": "axis" })); }
      var cross = svg("line", { "class": "cross", visibility: "hidden" }); s.appendChild(cross);
      function show(i) {
        tip.textContent = ""; tip.appendChild(el("strong", null, d.cats[i]));
        d.ser.forEach(function (q, k) { var r = el("span", n > 1 ? "key s" + (k + 1) : "", (n > 1 ? q.name + ": " : "") + fmt(q.v[i]) + (d.unit ? " " + d.unit : "")); tip.appendChild(r); });
        tip.hidden = false;
        if (!bars) { cross.setAttribute("x1", mid(i)); cross.setAttribute("x2", mid(i)); cross.setAttribute("y1", top); cross.setAttribute("y2", top + ih); cross.setAttribute("visibility", d.type === "linhas" ? "visible" : "hidden"); }
        var x = bars ? L + iw / 2 : mid(i), w = tip.offsetWidth;
        tip.style.left = Math.max(0, Math.min(W - w, x - w / 2)) + "px"; tip.style.top = (bars ? mid(i) + row / 2 : 0) + "px";
      }
      function hide() { tip.hidden = true; cross.setAttribute("visibility", "hidden"); }
      var at = 0;
      s.addEventListener("pointermove", function (e) { var b = s.getBoundingClientRect(), p = bars ? e.clientY - b.top - top : e.clientX - b.left - L, i = Math.floor(p / band); if (i >= 0 && i < C) { at = i; show(i); } else { hide(); } });
      s.addEventListener("pointerleave", hide);
      s.setAttribute("tabindex", "0"); s.addEventListener("focus", function () { if (s.matches(":focus-visible")) { show(at); } }); s.addEventListener("blur", hide);
      s.addEventListener("keydown", function (e) { var g = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!g) { return; } e.preventDefault(); at = (at + g + C) % C; show(at); });
      plot.appendChild(s); plot.appendChild(tip);
    }
    var lastW = 0;
    new ResizeObserver(function (r) { var w = Math.floor(r[0].contentRect.width); if (w > 40 && w !== lastW) { lastW = w; draw(w); } }).observe(plot);

    var det = el("details", "chart-data"), tb = el("table"), th = el("thead"), hr = el("tr"), bd = el("tbody"), wrap = el("div", "table-wrap");
    det.appendChild(el("summary", null, tr("ch_table", "Ver os números")));
    hr.appendChild(el("th", null, "")); d.ser.forEach(function (q) { hr.appendChild(el("th", null, q.name + (d.unit ? " (" + d.unit + ")" : ""))); }); th.appendChild(hr);
    d.cats.forEach(function (c, i) { var r = el("tr"); r.appendChild(el("th", null, c)); d.ser.forEach(function (q) { r.appendChild(el("td", null, fmt(q.v[i]))); }); bd.appendChild(r); });
    tb.appendChild(th); tb.appendChild(bd); wrap.appendChild(tb); det.appendChild(wrap); box.appendChild(det);
    return box;
  }
  window.ZCharts = { build: build };
})();
