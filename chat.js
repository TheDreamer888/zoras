(function () {
  "use strict";
  var KEY = "zoras.chat.v1";
  var tr = function (k, pt, v) { return window.ZI18N ? window.ZI18N.t(k, pt, v) : pt; };
  var curLang = function () { return window.ZI18N ? window.ZI18N.lang() : "pt"; };
  var SUGGESTIONS = {
    geral: ["Explica-me o que é um JWT como se tivesse 12 anos", "Ajuda-me a decidir entre duas ofertas de emprego"],
    codigo: ["Revê este código à procura de falhas de segurança", "Escreve um endpoint REST em Node com validação e testes"],
    mercado: ["Como valido uma ideia de SaaS em 2 semanas?", "Compara três estratégias de preço para um serviço B2B"],
    opiniao: ["Vale a pena aprender Rust em 2026? Argumentos dos dois lados", "Devo usar IA para escrever todo o meu código?"]
  };
  var PERSONAS = {
    geral: { name: "Zora", role: "Conversa", hello: "Olá, eu sou a Zora.", sub: "Pergunta-me o que quiseres. Explico com clareza e digo quando não tenho certeza." },
    codigo: { name: "Forja", role: "Programação", hello: "Eu sou a Forja.", sub: "Escrevo, reviso e depuro código, com segurança e testes." },
    mercado: { name: "Bússola", role: "Mercado", hello: "Eu sou a Bússola.", sub: "Analiso ideias, preços e concorrência. Separo factos de opiniões." },
    opiniao: { name: "Atena", role: "Opinião", hello: "Eu sou a Atena.", sub: "Peso os argumentos dos dois lados e dou-te uma conclusão fundamentada." }
  };
  var heroTitle = document.querySelector("#empty h1");
  var bridge = document.getElementById("bridge");
  var heroSub = document.querySelector("#empty .lede");
  var log = document.getElementById("log");
  var empty = document.getElementById("empty");
  var form = document.getElementById("chat-form");
  var input = document.getElementById("msg");
  var send = document.getElementById("send");
  var suggest = document.getElementById("suggest");
  var modeBtns = document.querySelectorAll(".modes button");
  var state = { mode: "geral", current: null, convs: [] };
  var busy = false, aborter = null, stopped = false;

  var PREFS_KEY = "zoras.chat.prefs";
  var DEFAULT_PREFS = { theme: "auto", font: "serif", size: "normal", mode: "geral", style: "", instructions: "", enterSends: true, stream: false };
  var ALLOWED = {
    theme: ["auto", "light", "dark"], font: ["serif", "sans"], size: ["normal", "large", "xlarge"],
    mode: ["geral", "codigo", "mercado", "opiniao"], style: ["", "conciso", "explicativo", "formal", "casual"]
  };
  function loadPrefs() {
    var p = {}, k, s = {};
    try { s = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}") || {}; } catch (e) { s = {}; }
    for (k in DEFAULT_PREFS) { p[k] = DEFAULT_PREFS[k]; }
    for (k in ALLOWED) { if (typeof s[k] === "string" && ALLOWED[k].indexOf(s[k]) !== -1) { p[k] = s[k]; } }
    if (typeof s.instructions === "string") { p.instructions = s.instructions.slice(0, 600); }
    if (typeof s.enterSends === "boolean") { p.enterSends = s.enterSends; }
    if (typeof s.stream === "boolean") { p.stream = s.stream; }
    return p;
  }
  var prefs = loadPrefs();
  function applyPrefs() {
    var root = document.documentElement;
    if (prefs.theme === "auto") { root.removeAttribute("data-theme"); } else { root.setAttribute("data-theme", prefs.theme); }
    document.body.dataset.font = prefs.font;
    document.body.dataset.size = prefs.size;
  }
  function savePrefs() { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) { /* cheio */ } }
  applyPrefs();

  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved && Array.isArray(saved.convs)) { state = saved; }
    else if (saved && Array.isArray(saved.messages) && saved.messages.length) { // migra o formato v1
      state.convs.push({ id: "c" + Date.now(), title: saved.messages[0].content.slice(0, 40), mode: saved.mode || "geral", messages: saved.messages });
      state.current = state.convs[0].id;
    }
  } catch (e) { /* ignora */ }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* cheio */ } }
  function conv() {
    for (var i = 0; i < state.convs.length; i++) { if (state.convs[i].id === state.current) { return state.convs[i]; } }
    return null;
  }
  function ensureConv() {
    var c = conv();
    if (!c) {
      c = { id: "c" + Date.now(), title: "", mode: state.mode, messages: [] };
      state.convs.unshift(c); state.current = c.id;
    }
    return c;
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text != null) { n.textContent = text; }
    return n;
  }

  // Markdown mínimo e seguro: só constrói nós DOM com textContent, nunca innerHTML.
  function inline(parent, text) {
    text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).forEach(function (part) {
      if (!part) { return; }
      if (part[0] === "`" && part.length > 2) { parent.appendChild(el("code", null, part.slice(1, -1))); }
      else if (part.slice(0, 2) === "**" && part.length > 4) { parent.appendChild(el("strong", null, part.slice(2, -2))); }
      else { parent.appendChild(document.createTextNode(part)); }
    });
  }
  function codeBlock(lang, code) {
    var box = el("div", "codeblock");
    var head = el("header");
    head.appendChild(el("span", null, lang || tr("code", "código")));
    var cp = el("button", "copy", tr("copy", "Copiar"));
    cp.type = "button";
    cp.addEventListener("click", function () {
      if (navigator.clipboard) { navigator.clipboard.writeText(code).then(function () { cp.textContent = tr("copied", "Copiado"); setTimeout(function () { cp.textContent = tr("copy", "Copiar"); }, 1500); }); }
    });
    head.appendChild(cp);
    var pre = el("pre"); pre.appendChild(el("code", null, code));
    box.appendChild(head); box.appendChild(pre);
    return box;
  }
  function render(parent, md) {
    var parts = md.split(/```/);
    parts.forEach(function (seg, i) {
      if (i % 2 === 1) {
        var nl = seg.indexOf("\n");
        var lang = nl > -1 ? seg.slice(0, nl).trim().slice(0, 20) : "";
        parent.appendChild(codeBlock(lang, (nl > -1 ? seg.slice(nl + 1) : seg).replace(/\n$/, "")));
        return;
      }
      seg.split(/\n{2,}/).forEach(function (block) {
        if (!block.trim()) { return; }
        var lines = block.split("\n");
        if (lines.every(function (l) { return /^\s*[-*] /.test(l); })) {
          var ul = el("ul"); lines.forEach(function (l) { var li = el("li"); inline(li, l.replace(/^\s*[-*] /, "")); ul.appendChild(li); }); parent.appendChild(ul);
        } else if (lines.every(function (l) { return /^\s*\d+[.)] /.test(l); })) {
          var ol = el("ol"); lines.forEach(function (l) { var li = el("li"); inline(li, l.replace(/^\s*\d+[.)] /, "")); ol.appendChild(li); }); parent.appendChild(ol);
        } else {
          var p = el("p"); inline(p, block.replace(/^#{1,6} /gm, "")); parent.appendChild(p);
        }
      });
    });
  }

  function personaOf(mode) { return PERSONAS[mode] || PERSONAS.geral; }
  function addBubble(role, text, isError, idx, mode) {
    empty.hidden = true;
    var b = el("div", "bubble " + role + (isError ? " error" : ""));
    var who = role === "user" ? tr("you", "Tu") : personaOf(mode || state.mode).name;
    b.appendChild(el("span", "who", who));
    var body = el("div", "body");
    if (role === "assistant" && !isError) { render(body, text); } else { body.textContent = text; }
    b.appendChild(body);
    if (!isError && typeof idx === "number") {
      var act = el("div", "bubble-actions");
      var br = el("button", "copy", role === "user" ? tr("edit_branch", "Editar noutro ramo") : tr("branch", "Ramificar")); br.type = "button";
      br.addEventListener("click", function () { branch(idx, role === "user" ? text : ""); });
      act.appendChild(br);
      var cv = conv();
      if (role === "assistant" && cv && idx === cv.messages.length - 1 && idx > 0) {
        var rg = el("button", "copy", tr("regen", "Regenerar")); rg.type = "button";
        rg.addEventListener("click", function () { regenerate(); });
        act.appendChild(rg);
      }
      b.appendChild(act);
    }
    log.appendChild(b);
    log.scrollTop = log.scrollHeight;
    return b;
  }

  // Cria uma nova conversa filha com as mensagens até ao ponto escolhido.
  function branch(idx, prefill) {
    var c = conv();
    if (!c || busy) { return; }
    var keep = prefill ? idx : idx + 1;
    var child = { id: "c" + Date.now(), parentId: c.id, title: (c.title || "").slice(0, 30), mode: c.mode || state.mode, messages: c.messages.slice(0, keep) };
    state.convs.splice(state.convs.indexOf(c) + 1, 0, child);
    openConv(child.id);
    if (prefill) { input.value = prefill; input.focus(); }
  }

  function setMode(m) {
    state.mode = m;
    var pr = personaOf(m);
    modeBtns.forEach(function (b) { b.setAttribute("aria-checked", String(b.dataset.mode === m)); });
    heroTitle.textContent = tr("hello_" + m, pr.hello); heroSub.textContent = tr("sub_" + m, pr.sub);
    input.placeholder = tr("ph_talk", "Fala com a {n}…", { n: pr.name });
    input.setAttribute("aria-label", tr("aria_msgto", "Mensagem para {n}", { n: pr.name }));
    document.title = pr.name + " — Chat IA — ZoraS";
    if (bridge) { bridge.hidden = m !== "codigo"; }
    suggest.textContent = "";
    (SUGGESTIONS[m] || []).forEach(function (s0, i) {
      var s = tr("sug_" + m + (i + 1), s0);
      var b = el("button", null, s); b.type = "button";
      b.addEventListener("click", function () { input.value = s; input.focus(); });
      suggest.appendChild(b);
    });
    persist();
  }
  modeBtns.forEach(function (b) { b.addEventListener("click", function () { setMode(b.dataset.mode); }); });

  var ERRORS = {
    indisponivel: "O chat ainda não está configurado (faltam chaves de API no servidor).",
    limite: "Muitos pedidos. Espera um minuto e tenta de novo.",
    bloqueado: "Demasiados pedidos recusados. O acesso ao chat ficou suspenso por uma hora.",
    moderacao: "Não posso processar esta mensagem porque viola as regras de uso. Reformula o pedido.",
    segredo: "A mensagem parece conter uma chave ou palavra-passe. Remove-a (e revoga-a se for real) antes de enviar.",
    fornecedor: "Os fornecedores de IA não responderam. Tenta de novo.",
    generic: "Algo correu mal. Tenta de novo.",
    rede: "Sem ligação ao servidor."
  };
  var VOICE_ERRORS = {
    limite: "Demasiadas gravações seguidas. Espera um minuto.",
    tamanho: "Gravação demasiado longa. Limite de cerca de 1 minuto.",
    formato: "O navegador gravou num formato não suportado.",
    audio: "Não recebi áudio.",
    fornecedor: "O serviço de transcrição não respondeu. Tenta de novo.",
    generic: "Não foi possível transcrever. Tenta de novo.",
    rede: "Sem ligação. Não foi possível transcrever."
  };
  function errText(c) { c = ERRORS[c] ? c : "generic"; return tr("err_" + c, ERRORS[c]); }
  function voiceErr(c) { c = VOICE_ERRORS[c] ? c : "generic"; return tr("verr_" + c, VOICE_ERRORS[c]); }

  /* ---------- microfone: grava, transcreve no servidor (nomes próprios) ---------- */
  var mic = document.getElementById("mic");
  var micNote = document.getElementById("mic-note");
  var termsInput = document.getElementById("terms");
  var TERMS_KEY = "zoras.chat.terms";
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var canRecord = !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  var MAX_SECONDS = 60;
  var serverVoice = true;           // passa a false se o servidor não tiver transcrição configurada
  var recorder = null, stream = null, chunks = [], tick = null, t0 = 0, cancelled = false;
  var listening = false, transcribing = false, sr = null, srBase = "";

  try { if (termsInput) { termsInput.value = localStorage.getItem(TERMS_KEY) || ""; } } catch (e) { /* ignora */ }
  if (termsInput) {
    termsInput.addEventListener("change", function () {
      try { localStorage.setItem(TERMS_KEY, termsInput.value.slice(0, 400)); } catch (e) { /* cheio */ }
    });
  }

  // Nomes que o utilizador escreveu + palavras com maiúscula das últimas mensagens da conversa.
  function voiceTerms() {
    var out = [];
    function add(t) { t = t.trim(); if (t.length >= 2 && out.indexOf(t) < 0) { out.push(t); } }
    (termsInput ? termsInput.value : "").split(/[,\n;]/).forEach(add);
    var c = conv();
    if (c) {
      c.messages.slice(-6).forEach(function (m) {
        (m.content.match(/\b\p{Lu}[\p{L}\p{N}]{2,}\b/gu) || []).forEach(add);
      });
    }
    return out.slice(0, 30);
  }

  function setMic(state) {
    mic.setAttribute("aria-pressed", String(state === "rec"));
    mic.disabled = state === "busy";
    mic.setAttribute("aria-label", state === "rec" ? tr("mic_stop", "Parar gravação") : tr("mic_dictate", "Ditar por voz"));
  }
  function note(t) { micNote.hidden = !t; micNote.textContent = t || ""; }
  function releaseStream() { if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; } clearInterval(tick); }
  function insertText(t) {
    if (!t) { note(tr("v_none", "Não percebi nada. Tenta falar mais perto do microfone.")); return; }
    input.value = ((input.value ? input.value.replace(/\s*$/, " ") : "") + t).slice(0, 8000);
    input.dispatchEvent(new Event("input"));
    input.focus(); note("");
  }

  function stopRecording() { if (recorder && recorder.state !== "inactive") { recorder.stop(); } }

  function transcribe(blob) {
    transcribing = true; setMic("busy"); note(tr("v_busy", "A transcrever…"));
    var fd = new FormData();
    fd.append("audio", blob, "voz");
    fd.append("terms", JSON.stringify(voiceTerms()));
    fd.append("lang", curLang());
    fetch("/api/transcribe", { method: "POST", body: fd })
      .then(function (r) { return r.json().catch(function () { return { ok: false, error: "fornecedor" }; }); })
      .then(function (d) {
        if (d.ok) { insertText(d.text); return; }
        if (d.error === "indisponivel") {
          serverVoice = false;
          note(SR ? tr("v_fallback", "Transcrição de alta qualidade indisponível. Clica no microfone para usar o ditado do navegador.") : tr("v_unavail", "Transcrição de voz indisponível neste momento."));
          return;
        }
        note(voiceErr(d.error));
      })
      .catch(function () { note(voiceErr("rede")); })
      .then(function () { transcribing = false; setMic("idle"); });
  }

  function startRecording() {
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(function (s) {
      stream = s; chunks = []; cancelled = false;
      var types = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
      var mime = types.filter(function (t) { return MediaRecorder.isTypeSupported(t); })[0];
      recorder = mime ? new MediaRecorder(s, { mimeType: mime }) : new MediaRecorder(s);
      recorder.ondataavailable = function (e) { if (e.data && e.data.size) { chunks.push(e.data); } };
      recorder.onstop = function () {
        listening = false; releaseStream();
        var blob = new Blob(chunks, { type: recorder.mimeType || mime || "audio/webm" });
        if (cancelled) { setMic("idle"); note(""); return; }
        if (blob.size < 1500) { setMic("idle"); note(tr("v_short", "Gravação demasiado curta.")); return; }
        transcribe(blob);
      };
      recorder.start();
      listening = true; t0 = Date.now(); setMic("rec");
      tick = setInterval(function () {
        var s2 = Math.floor((Date.now() - t0) / 1000);
        note(recText(s2));
        if (s2 >= MAX_SECONDS) { stopRecording(); }
      }, 500);
      note(recText(0));
    }).catch(function (err) {
      setMic("idle");
      note(err && err.name === "NotAllowedError" ? tr("v_denied", "Acesso ao microfone negado. Permite-o nas definições do navegador.") : tr("v_nomic", "Não foi possível aceder ao microfone."));
    });
  }
  function recText(s) {
    return tr("v_rec", "A gravar… {t}. Clica de novo para parar. O áudio é enviado para transcrição e não fica guardado.", { t: Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2) });
  }

  // Alternativa quando o servidor não tem transcrição: ditado do navegador (pior com nomes próprios).
  function startBrowserDictation() {
    sr = new SR();
    sr.lang = window.ZI18N ? window.ZI18N.locale() : "pt-PT"; sr.interimResults = true; sr.continuous = false;
    srBase = input.value ? input.value.replace(/\s*$/, " ") : "";
    sr.onresult = function (ev) {
      var t = "";
      for (var i = 0; i < ev.results.length; i++) { t += ev.results[i][0].transcript; }
      input.value = (srBase + t).slice(0, 8000);
      input.dispatchEvent(new Event("input"));
    };
    sr.onerror = function (ev) {
      note(ev.error === "not-allowed" || ev.error === "service-not-allowed" ? tr("v_denied", "Acesso ao microfone negado. Permite-o nas definições do navegador.") : tr("v_err", "Não foi possível usar o microfone ({e}).", { e: ev.error }));
      listening = false; setMic("idle");
    };
    sr.onend = function () { listening = false; setMic("idle"); };
    listening = true; setMic("rec");
    note(tr("v_listen", "A ouvir (ditado do navegador, que pode enviar a voz ao fabricante)…"));
    try { sr.start(); } catch (e) { listening = false; setMic("idle"); }
  }

  if (mic && (canRecord || SR)) {
    mic.hidden = false;
    mic.addEventListener("click", function () {
      if (transcribing) { return; }
      if (listening) { if (sr) { sr.stop(); } else { stopRecording(); } return; }
      if (canRecord && serverVoice) { startRecording(); } else if (SR) { startBrowserDictation(); } else { note(tr("v_unavail", "Transcrição de voz indisponível neste momento.")); }
    });
    form.addEventListener("submit", function () {
      if (listening) { cancelled = true; if (sr) { sr.abort(); } else { stopRecording(); } }
      note("");
    });
  }

  // Repete a última pergunta e substitui a resposta (tentativa sem custo, como no ChatGPT/Claude).
  function regenerate() {
    var c = conv();
    if (!c || busy || c.messages.length < 2) { return; }
    var last = c.messages[c.messages.length - 1];
    var prev = c.messages[c.messages.length - 2];
    if (last.role !== "assistant" || prev.role !== "user") { return; }
    c.messages.splice(c.messages.length - 2, 2);
    showCurrent();
    ask(prev.content);
  }

  function ask(text) {
    busy = true; send.textContent = "■"; send.setAttribute("aria-label", tr("stop", "Parar")); aborter = new AbortController(); stopped = false;
    var c = ensureConv();
    if (!c.messages.length) { c.title = text.slice(0, 40); c.mode = state.mode; }
    c.messages.push({ role: "user", content: text });
    renderList();
    addBubble("user", text, false, c.messages.length - 1);
    var wait = el("div", "bubble assistant");
    wait.appendChild(el("span", "who", personaOf(state.mode).name));
    var dots = el("span", "dots"); dots.setAttribute("role", "status"); dots.setAttribute("aria-label", tr("thinking", "A pensar"));
    dots.appendChild(el("span")); dots.appendChild(el("span")); dots.appendChild(el("span"));
    wait.appendChild(dots); log.appendChild(wait); log.scrollTop = log.scrollHeight;

    var mode = state.mode;

    function handleJson(d) {
      wait.remove();
      if (d.ok && d.reply) { c.messages.push({ role: "assistant", content: d.reply, mode: mode }); if (c.id === state.current) { addBubble("assistant", d.reply, false, c.messages.length - 1, mode); } }
      else { c.messages.pop(); if (c.id === state.current) { addBubble("assistant", errText(d.error), true); } }
    }

    // Lê as linhas JSON do servidor ({t:"d"} texto, {t:"f"} fim, {t:"r"} substituída, {t:"e"} erro) e mostra o texto à medida que chega.
    function readLive(r) {
      var reader = r.body.getReader(), dec = new TextDecoder(), buf = "", text = "", live = null, liveBody = null, queued = false, finished = false;
      log.setAttribute("aria-busy", "true");
      function paint() {
        queued = false;
        if (!liveBody) { return; }
        liveBody.textContent = ""; render(liveBody, text);
        log.scrollTop = log.scrollHeight;
      }
      function end(ok, reply) {
        finished = true; log.removeAttribute("aria-busy");
        if (live) { live.remove(); live = null; }
        handleJson(ok ? { ok: true, reply: reply } : { ok: false, error: "fornecedor" });
      }
      function onLine(l) {
        var m; try { m = JSON.parse(l); } catch (e) { return; }
        if (m.t === "d" && typeof m.x === "string") {
          text += m.x;
          if (!live && c.id === state.current) { wait.remove(); live = addBubble("assistant", "", false, undefined, mode); liveBody = live.querySelector(".body"); }
          if (!queued) { queued = true; requestAnimationFrame(paint); }
        } else if (m.t === "r" && typeof m.reply === "string") { end(true, m.reply); }
        else if (m.t === "f") { end(!!text, text); }
        else if (m.t === "e") { end(false); }
      }
      function pump() {
        return reader.read().then(function (x) {
          if (x.done) { if (!finished) { end(false); } return; }
          buf += dec.decode(x.value, { stream: true });
          var lines = buf.split("\n"); buf = lines.pop();
          lines.forEach(function (l) { if (l && !finished) { onLine(l); } });
          return pump();
        });
      }
      return pump().catch(function (e) {
        finished = true; log.removeAttribute("aria-busy"); if (live) { live.remove(); }
        throw e;
      });
    }

    fetch("/api/chat", {
      method: "POST", signal: aborter.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: mode, lang: curLang(), stream: !!prefs.stream, messages: c.messages.slice(-30), prefs: { style: prefs.style, instructions: prefs.instructions } })
    }).then(function (r) {
      if (r.body && (r.headers.get("Content-Type") || "").indexOf("application/x-ndjson") !== -1) { return readLive(r); }
      return r.json().catch(function () { return { ok: false }; }).then(handleJson);
    })
      .catch(function () {
        wait.remove(); c.messages.pop();
        if (stopped) {
          if (c.id === state.current) { var us = log.querySelectorAll(".bubble.user"); if (us.length) { us[us.length - 1].remove(); } }
          if (!c.messages.length) {
            state.convs.splice(state.convs.indexOf(c), 1);
            if (state.current === c.id) { state.current = null; empty.hidden = false; }
          }
          input.value = text;
        } else { addBubble("assistant", errText("rede"), true); }
      })
      .then(function () { busy = false; aborter = null; send.textContent = "↑"; send.setAttribute("aria-label", tr("send", "Enviar")); persist(); renderList(); input.focus(); });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (busy) { if (aborter) { stopped = true; aborter.abort(); } return; }
    var t = input.value.trim();
    if (!t) { return; }
    input.value = ""; input.style.height = "";
    ask(t);
  });
  input.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" || e.isComposing) { return; }
    var send_ = prefs.enterSends ? !e.shiftKey : (e.ctrlKey || e.metaKey);
    if (send_) { e.preventDefault(); if (!busy) { form.requestSubmit(); } }
  });
  input.addEventListener("input", function () { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 200) + "px"; });

  var side = document.getElementById("side");
  var convsNav = document.getElementById("convs");

  function depthOf(c) {
    var d = 0, seen = {};
    while (c && c.parentId && !seen[c.id]) {
      seen[c.id] = 1; d++;
      c = state.convs.filter(function (x) { return x.id === c.parentId; })[0];
    }
    return d;
  }
  function renderList() {
    convsNav.textContent = "";
    state.convs.forEach(function (c) {
      var row = el("div", "conv" + (c.id === state.current ? " active" : ""));
      row.style.setProperty("--depth", Math.min(depthOf(c), 4));
      var open = el("button", "conv-open", (c.parentId ? "↳ " : "") + (c.title || tr("new_conv", "Nova conversa"))); open.type = "button";
      if (c.id === state.current) { open.setAttribute("aria-current", "true"); }
      open.addEventListener("click", function () { if (!busy) { openConv(c.id); side.classList.remove("show"); } });
      var del = el("button", "conv-del", "×"); del.type = "button"; del.setAttribute("aria-label", tr("del_conv", "Apagar conversa: {t}", { t: c.title || tr("new_conv", "Nova conversa") }));
      del.addEventListener("click", function () {
        if (busy) { return; }
        state.convs.forEach(function (x) { if (x.parentId === c.id) { x.parentId = c.parentId || null; } });
        state.convs = state.convs.filter(function (x) { return x.id !== c.id; });
        if (state.current === c.id) { state.current = null; showCurrent(); }
        persist(); renderList();
      });
      row.appendChild(open); row.appendChild(del); convsNav.appendChild(row);
    });
  }
  function showCurrent() {
    log.querySelectorAll(".bubble").forEach(function (b) { b.remove(); });
    var c = conv();
    empty.hidden = !!(c && c.messages.length);
    if (c) { setMode(c.mode || state.mode); c.messages.forEach(function (m, i) { addBubble(m.role, m.content, false, i, m.mode || c.mode); }); }
  }
  function openConv(id) { state.current = id; persist(); showCurrent(); renderList(); }
  function newConv() { if (busy) { return; } state.current = null; persist(); showCurrent(); renderList(); input.focus(); }

  document.getElementById("new-chat2").addEventListener("click", function () { newConv(); side.classList.remove("show"); });
  var toggle = document.getElementById("toggle-side");
  toggle.addEventListener("click", function () { toggle.setAttribute("aria-expanded", String(side.classList.toggle("show"))); });
  document.getElementById("wipe").addEventListener("click", function () {
    if (busy || !window.confirm(tr("wipe_confirm", "Apagar todas as conversas deste dispositivo?"))) { return; }
    state = { mode: "geral", current: null, convs: [] };
    try { localStorage.removeItem(KEY); localStorage.removeItem(TERMS_KEY); } catch (e) { /* ignora */ }
    if (termsInput) { termsInput.value = ""; }
    showCurrent(); renderList(); setMode("geral");
  });
  document.getElementById("export-chat").addEventListener("click", function () {
    var c = conv();
    if (!c || !c.messages.length) { return; }
    var txt = c.messages.map(function (m) { return (m.role === "user" ? "## " + tr("you", "Tu") + "\n" : "## " + personaOf(m.mode || c.mode).name + "\n") + m.content; }).join("\n\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([txt], { type: "text/markdown" }));
    a.download = "conversa-zoras.md"; a.click(); URL.revokeObjectURL(a.href);
  });

  // Definições (ao estilo dos assistentes de conversa): guardadas só neste dispositivo
  var dlg = document.getElementById("settings");
  var fields = {
    theme: document.getElementById("pref-theme"), font: document.getElementById("pref-font"), size: document.getElementById("pref-size"),
    mode: document.getElementById("pref-mode"), style: document.getElementById("pref-style"), instructions: document.getElementById("pref-instr"),
    enterSends: document.getElementById("pref-enter"), stream: document.getElementById("pref-stream")
  };
  function fillFields() {
    Object.keys(fields).forEach(function (k) {
      if (k === "enterSends" || k === "stream") { fields[k].checked = !!prefs[k]; } else { fields[k].value = prefs[k]; }
    });
  }
  Object.keys(fields).forEach(function (k) {
    fields[k].addEventListener("change", function () {
      if (k === "enterSends" || k === "stream") { prefs[k] = fields[k].checked; }
      else if (k === "instructions") { prefs[k] = fields[k].value.slice(0, 600); }
      else if (ALLOWED[k].indexOf(fields[k].value) !== -1) { prefs[k] = fields[k].value; }
      savePrefs(); applyPrefs();
    });
  });
  var openBtn = document.getElementById("open-settings");
  openBtn.addEventListener("click", function () {
    fillFields();
    if (typeof dlg.showModal === "function") { dlg.showModal(); } else { dlg.setAttribute("open", ""); }
  });
  dlg.addEventListener("close", function () { openBtn.focus(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) { dlg.close(); } });
  document.getElementById("reset-prefs").addEventListener("click", function () {
    prefs = {}; for (var k in DEFAULT_PREFS) { prefs[k] = DEFAULT_PREFS[k]; }
    savePrefs(); applyPrefs(); fillFields();
  });
  document.getElementById("export-all").addEventListener("click", function () {
    var out = { exportadoEm: new Date().toISOString(), definicoes: prefs, conversas: state.convs };
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: "application/json" }));
    a.download = "zoras-dados.json"; a.click(); URL.revokeObjectURL(a.href);
  });

  if (!state.current && !state.convs.length) { state.mode = prefs.mode; }
  setMode(state.mode);
  showCurrent();
  renderList();

  // Ao mudar de idioma: volta a desenhar os textos criados por JavaScript (o resto é tratado em i18n.js).
  if (window.ZI18N) {
    window.ZI18N.onChange(function () {
      if (busy) { setMode(state.mode); renderList(); return; }
      showCurrent(); setMode(state.mode); renderList();
      if (!listening && !transcribing) { setMic("idle"); }
      send.setAttribute("aria-label", tr("send", "Enviar"));
    });
  }

  // Ligações diretas: chat.html?modo=mercado abre uma conversa nova nesse modo
  var wanted = new URLSearchParams(location.search).get("modo");
  if (wanted && SUGGESTIONS[wanted]) { state.current = null; persist(); showCurrent(); renderList(); setMode(wanted); }
})();
