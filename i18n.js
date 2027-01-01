/* Multilingue: seletor de idioma, deteção do navegador, RTL e dicionários.
   - Texto com data-i18n="chave": dicionário /i18n/<código>.json (escrito à mão); o português é o texto original do HTML.
   - Texto com data-pt / data-en (página inicial): PT e EN estáticos; os outros idiomas vêm de /api/translate
     (DeepL, Google ou IA, só no servidor), guardados em localStorage, e se a API falhar mostra-se o inglês.
   - Nada vindo do dicionário ou da API é inserido como HTML: só textContent e atributos. */
(function () {
  "use strict";
  var LANGS = [
    ["pt", "Português (Portugal)", "pt-PT"], ["pt-br", "Português (Brasil)", "pt-BR"], ["en", "English", "en-US"], ["es", "Español", "es-ES"],
    ["fr", "Français", "fr-FR"], ["de", "Deutsch", "de-DE"], ["it", "Italiano", "it-IT"], ["nl", "Nederlands", "nl-NL"], ["ca", "Català", "ca-ES"],
    ["ro", "Română", "ro-RO"], ["pl", "Polski", "pl-PL"], ["cs", "Čeština", "cs-CZ"], ["sk", "Slovenčina", "sk-SK"], ["hu", "Magyar", "hu-HU"],
    ["hr", "Hrvatski", "hr-HR"], ["sv", "Svenska", "sv-SE"], ["da", "Dansk", "da-DK"], ["no", "Norsk", "nb-NO"], ["fi", "Suomi", "fi-FI"],
    ["el", "Ελληνικά", "el-GR"], ["uk", "Українська", "uk-UA"], ["ru", "Русский", "ru-RU"], ["bg", "Български", "bg-BG"], ["tr", "Türkçe", "tr-TR"],
    ["ar", "العربية", "ar-SA"], ["he", "עברית", "he-IL"], ["fa", "فارسی", "fa-IR"], ["ur", "اردو", "ur-PK"], ["hi", "हिन्दी", "hi-IN"],
    ["bn", "বাংলা", "bn-BD"], ["ta", "தமிழ்", "ta-IN"], ["th", "ไทย", "th-TH"], ["vi", "Tiếng Việt", "vi-VN"], ["id", "Bahasa Indonesia", "id-ID"],
    ["ms", "Bahasa Melayu", "ms-MY"], ["fil", "Filipino", "fil-PH"], ["sw", "Kiswahili", "sw-KE"], ["zh", "中文（简体）", "zh-CN"], ["ja", "日本語", "ja-JP"], ["ko", "한국어", "ko-KR"]
  ];
  var RTL = { ar: 1, he: 1, fa: 1, ur: 1 };
  var SAME = { nb: "no", nn: "no", tl: "fil", iw: "he", "in": "id" }; // códigos antigos ou regionais que os navegadores ainda usam
  var KEY = "zoras.lang";
  var TR_KEY = "zoras.tr.";
  var ATTRS = [["data-i18n-ph", "placeholder"], ["data-i18n-aria", "aria-label"], ["data-i18n-title", "title"]];
  var root = document.documentElement;
  var codes = LANGS.map(function (l) { return l[0]; });
  var dicts = {}, remote = {}, listeners = [];
  var cur = "pt", fallback = false, token = 0;

  function pick(tag) {
    tag = String(tag || "").toLowerCase();
    if (codes.indexOf(tag) !== -1) { return tag; }
    tag = tag.split("-")[0]; tag = SAME[tag] || tag;
    return codes.indexOf(tag) !== -1 ? tag : "";
  }
  function detect() {
    var s = "";
    try { s = localStorage.getItem(KEY) || ""; } catch (e) { /* storage bloqueado */ }
    if (codes.indexOf(s) !== -1) { return s; }
    var l = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
    for (var i = 0; i < l.length; i++) { var p = pick(l[i]); if (p) { return p; } }
    return l[0] ? "en" : "pt";
  }

  function load(code) {
    if (code === "pt" || dicts[code]) { return Promise.resolve(); }
    return fetch("/i18n/" + code + ".json").then(function (r) { return r.ok ? r.json() : {}; })
      .catch(function () { return {}; }).then(function (d) { dicts[code] = d && typeof d === "object" ? d : {}; });
  }
  function raw(key) {
    var v = dicts[cur] && dicts[cur][key];
    if (typeof v !== "string" && cur !== "pt-br") { v = dicts.en && dicts.en[key]; }
    return typeof v === "string" ? v : undefined;
  }
  function t(key, pt, vars) {
    var s = cur === "pt" ? pt : raw(key);
    if (s === undefined) { s = pt; }
    if (vars) { for (var k in vars) { s = s.split("{" + k + "}").join(vars[k]); } }
    return s;
  }

  /* ---- traduções remotas (página inicial) ---- */
  function cacheOf(code) {
    if (remote[code]) { return remote[code]; }
    var m = {};
    try { m = JSON.parse(localStorage.getItem(TR_KEY + code) || "{}") || {}; } catch (e) { m = {}; }
    remote[code] = m;
    return m;
  }
  function translateRemote(code) {
    var map = cacheOf(code), need = [], seen = {};
    function want(s) { if (s && s.length <= 600 && !seen[s] && typeof map[s] !== "string") { seen[s] = 1; need.push(s); } }
    document.querySelectorAll("[data-en]").forEach(function (e) { want(e.getAttribute("data-en")); });
    document.querySelectorAll("[data-en-ph]").forEach(function (e) { want(e.getAttribute("data-en-ph")); });
    if (!need.length) { return Promise.resolve(true); }
    var chunks = [], c = [], n = 0;
    need.forEach(function (s) {
      if (c.length >= 50 || n + s.length > 8000) { chunks.push(c); c = []; n = 0; }
      c.push(s); n += s.length;
    });
    chunks.push(c);
    return chunks.reduce(function (p, chunk) {
      return p.then(function () {
        return fetch("/api/translate", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lang: code, strings: chunk })
        }).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); }).then(function (d) {
          if (!d.ok || !Array.isArray(d.strings) || d.strings.length !== chunk.length) { throw new Error("resposta"); }
          chunk.forEach(function (s, i) { if (typeof d.strings[i] === "string") { map[s] = d.strings[i]; } });
        });
      });
    }, Promise.resolve()).then(function () {
      try { localStorage.setItem(TR_KEY + code, JSON.stringify(map)); } catch (e) { /* cheio */ }
      return true;
    }, function () { return false; });
  }

  /* ---- aplicar ao DOM ---- */
  function setDoc(code) {
    root.setAttribute("lang", code);
    root.setAttribute("dir", RTL[code] ? "rtl" : "ltr");
  }
  function applyDom() {
    var map = remote[cur] || {};
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      if (el.dataset.i18nPt === undefined) { el.dataset.i18nPt = el.textContent; }
      var v = cur === "pt" ? undefined : raw(el.dataset.i18n);
      el.textContent = v === undefined ? el.dataset.i18nPt : (el.dataset.i18nPre || "") + v;
    });
    ATTRS.forEach(function (a) {
      document.querySelectorAll("[" + a[0] + "]").forEach(function (el) {
        el._i18n = el._i18n || {};
        if (el._i18n[a[1]] === undefined) { el._i18n[a[1]] = el.getAttribute(a[1]) || ""; }
        var v = cur === "pt" ? undefined : raw(el.getAttribute(a[0]));
        el.setAttribute(a[1], v === undefined ? el._i18n[a[1]] : v);
      });
    });
    document.querySelectorAll("[data-pt]").forEach(function (el) {
      var en = el.getAttribute("data-en");
      var next = cur === "pt" ? el.getAttribute("data-pt") : (map[en] || en);
      if (next) { el.textContent = next; }
    });
    document.querySelectorAll("[data-pt-ph]").forEach(function (el) {
      var en = el.getAttribute("data-en-ph");
      var next = cur === "pt" ? el.getAttribute("data-pt-ph") : (map[en] || en);
      if (next) { el.setAttribute("placeholder", next); }
    });
    var note = document.getElementById("lang-note");
    if (note) { note.hidden = !fallback; }
    selects().forEach(function (sel) { sel.value = cur; });
    // Tradução incompleta: di-lo, em vez de deixar textos em inglês sem explicação
    var part = document.getElementById("lang-part");
    if (part) { part.hidden = cur === "pt" || cur === "pt-br" || !dicts.en || Object.keys(dicts.en).every(function (k) { return typeof (dicts[cur] || {})[k] === "string"; }); }
    setDoc(fallback ? "en" : cur);
    if (fallback) { root.setAttribute("dir", "ltr"); }
    listeners.forEach(function (fn) { try { fn(cur); } catch (e) { /* um ouvinte não parte os outros */ } });
  }

  function set(code, save) {
    if (codes.indexOf(code) === -1) { code = "en"; }
    var mine = ++token;
    if (save) { try { localStorage.setItem(KEY, code); } catch (e) { /* bloqueado */ } }
    var needsDict = !!document.querySelector("[data-i18n]");
    var needsRemote = code !== "pt" && code !== "en" && !!document.querySelector("[data-en]");
    var jobs = needsDict ? [load("en"), load(code)] : [];
    Promise.all(jobs).then(function () {
      if (mine !== token) { return; }
      cur = code; fallback = false;
      remote[code] = needsRemote ? cacheOf(code) : remote[code];
      applyDom();
      if (!needsRemote) { return; }
      return translateRemote(code).then(function (ok) {
        if (mine !== token) { return; }
        fallback = !ok;
        applyDom();
      });
    });
  }

  function selects() { return [].slice.call(document.querySelectorAll("#lang-select, .lang-pick")); }
  function buildSelect() {
    selects().forEach(function (sel) {
      LANGS.forEach(function (l) {
        var o = document.createElement("option");
        o.value = l[0]; o.textContent = l[1]; o.lang = l[0];
        sel.appendChild(o);
      });
      sel.addEventListener("change", function () { set(sel.value, true); });
    });
  }

  window.ZI18N = {
    t: t,
    lang: function () { return cur; },
    locale: function () { for (var i = 0; i < LANGS.length; i++) { if (LANGS[i][0] === cur) { return LANGS[i][2]; } } return "en-US"; },
    onChange: function (fn) { listeners.push(fn); },
    set: function (c) { set(c, true); },
    languages: LANGS
  };

  buildSelect();
  var first = detect();
  setDoc(first);
  set(first, false);
})();
