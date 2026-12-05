(function () {
  "use strict";
  var KEY = "zoras.chat.v1";
  var SUGGESTIONS = {
    geral: ["Explica-me o que é um JWT como se tivesse 12 anos", "Ajuda-me a decidir entre duas ofertas de emprego"],
    codigo: ["Revê este código à procura de falhas de segurança", "Escreve um endpoint REST em Node com validação e testes"],
    mercado: ["Como valido uma ideia de SaaS em 2 semanas?", "Compara três estratégias de preço para um serviço B2B"],
    opiniao: ["Vale a pena aprender Rust em 2026? Argumentos dos dois lados", "Devo usar IA para escrever todo o meu código?"]
  };
  var log = document.getElementById("log");
  var empty = document.getElementById("empty");
  var form = document.getElementById("chat-form");
  var input = document.getElementById("msg");
  var send = document.getElementById("send");
  var suggest = document.getElementById("suggest");
  var modeBtns = document.querySelectorAll(".modes button");
  var state = { mode: "geral", messages: [] };
  var busy = false;

  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved && Array.isArray(saved.messages)) { state = saved; }
  } catch (e) { /* ignora */ }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* cheio */ } }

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
    head.appendChild(el("span", null, lang || "código"));
    var cp = el("button", "copy", "Copiar");
    cp.type = "button";
    cp.addEventListener("click", function () {
      if (navigator.clipboard) { navigator.clipboard.writeText(code).then(function () { cp.textContent = "Copiado"; setTimeout(function () { cp.textContent = "Copiar"; }, 1500); }); }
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

  function addBubble(role, text, isError) {
    empty.hidden = true;
    var b = el("div", "bubble " + role + (isError ? " error" : ""));
    if (role === "assistant" && !isError) { render(b, text); } else { b.textContent = text; }
    log.appendChild(b);
    log.scrollTop = log.scrollHeight;
    return b;
  }

  function setMode(m) {
    state.mode = m;
    modeBtns.forEach(function (b) { b.setAttribute("aria-checked", String(b.dataset.mode === m)); });
    suggest.textContent = "";
    (SUGGESTIONS[m] || []).forEach(function (s) {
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
    fornecedor: "Os fornecedores de IA não responderam. Tenta de novo."
  };

  function ask(text) {
    busy = true; send.disabled = true;
    state.messages.push({ role: "user", content: text });
    addBubble("user", text);
    var wait = el("div", "bubble assistant");
    var dots = el("span", "dots"); dots.setAttribute("role", "status"); dots.setAttribute("aria-label", "A pensar");
    dots.appendChild(el("span")); dots.appendChild(el("span")); dots.appendChild(el("span"));
    wait.appendChild(dots); log.appendChild(wait); log.scrollTop = log.scrollHeight;

    fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: state.mode, messages: state.messages.slice(-30) })
    }).then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
      .then(function (d) {
        wait.remove();
        if (d.ok && d.reply) { state.messages.push({ role: "assistant", content: d.reply }); addBubble("assistant", d.reply); }
        else { state.messages.pop(); addBubble("assistant", ERRORS[d.error] || "Algo correu mal. Tenta de novo.", true); }
      })
      .catch(function () { wait.remove(); state.messages.pop(); addBubble("assistant", "Sem ligação ao servidor.", true); })
      .then(function () { busy = false; send.disabled = false; persist(); input.focus(); });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var t = input.value.trim();
    if (!t || busy) { return; }
    input.value = ""; input.style.height = "";
    ask(t);
  });
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); }
  });
  input.addEventListener("input", function () { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 200) + "px"; });

  document.getElementById("new-chat").addEventListener("click", function () {
    state.messages = []; persist();
    log.querySelectorAll(".bubble").forEach(function (b) { b.remove(); });
    empty.hidden = false;
  });
  document.getElementById("export-chat").addEventListener("click", function () {
    var txt = state.messages.map(function (m) { return (m.role === "user" ? "## Tu\n" : "## ZoraS\n") + m.content; }).join("\n\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([txt], { type: "text/markdown" }));
    a.download = "conversa-zoras.md"; a.click(); URL.revokeObjectURL(a.href);
  });

  setMode(state.mode);
  state.messages.forEach(function (m) { addBubble(m.role, m.content); });
})();
