(function () {
  "use strict";

  /* ---------- language (i18n.js trata do seletor, da deteção, do RTL e das traduções) ---------- */
  function isEnglish() { return window.ZI18N ? window.ZI18N.lang() !== "pt" : false; }

  /* ---------- caixa da homepage: abre o chat com o texto preenchido (sem enviar) ---------- */
  var heroForm = document.getElementById("hero-prompt");
  var heroQ = document.getElementById("hero-q");
  if (heroForm && heroQ) {
    var goChat = function () {
      var q = heroQ.value.trim().slice(0, 2000);
      location.href = "/chat.html" + (q ? "?q=" + encodeURIComponent(q) : "");
    };
    heroForm.addEventListener("submit", function (ev) { ev.preventDefault(); goChat(); });
    heroQ.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); goChat(); }
    });
  }

  /* ---------- copy email ---------- */
  var copyBtn = document.getElementById("copy-email");
  var emailVal = document.getElementById("email-val");
  if (copyBtn && emailVal) copyBtn.addEventListener("click", function () {
    var text = emailVal.textContent.trim();
    var done = function () {
      var isEn = isEnglish();
      copyBtn.textContent = isEn ? "Copied" : "Copiado";
      setTimeout(function () {
        copyBtn.textContent = isEn ? "Copy" : "Copiar";
      }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, selectFallback);
    } else {
      selectFallback();
    }
    function selectFallback() {
      var range = document.createRange();
      range.selectNodeContents(emailVal);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    }
  });

  /* ---------- contact form ---------- */
  var form = document.getElementById("lead-form");
  var statusEl = document.getElementById("f-status");
  var outWrap = document.getElementById("f-out-wrap");
  var out = document.getElementById("f-out");
  var copyMsg = document.getElementById("copy-msg");

  /* ?s=… vindo das páginas de serviços e planos pré-seleciona o interesse */
  var pre = new URLSearchParams(location.search).get("s");
  var svcSel = document.getElementById("f-service");
  if (pre && svcSel && svcSel.querySelector('option[value="' + pre.replace(/[^a-z]/g, "") + '"]')) {
    svcSel.value = pre;
  }

  var SERVICE_LABEL = {
    vibeguard: ["VibeGuard — auditoria de segurança", "VibeGuard — security audit"],
    zapagent: ["ZapAgent — avisar quando abrir", "ZapAgent — tell me when it opens"],
    ia: ["ZoraS IA — lista de espera", "ZoraS AI — waitlist"],
    pro: ["Pro — lista de espera", "Pro — waitlist"],
    team: ["Team — lista de espera", "Team — waitlist"],
    api: ["API — lista de espera", "API — waitlist"],
    empresas: ["Empresas", "Enterprise"],
    outro: ["Outro assunto", "Something else"]
  };

  function say(kind, pt, en) {
    statusEl.className = "status" + (kind ? " " + kind : "");
    statusEl.textContent = isEnglish() ? en : pt;
    statusEl.hidden = false;
  }

  if (form) form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var name = document.getElementById("f-name").value.trim();
    var email = document.getElementById("f-email").value.trim();
    var service = document.getElementById("f-service").value;
    var message = document.getElementById("f-msg").value.trim();
    var en = isEnglish();

    if (!name || !email || !message) {
      say("warn",
        "Preenche o nome, o email e a mensagem.",
        "Fill in your name, email and message.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      say("warn", "Esse email não parece válido.", "That email doesn't look valid.");
      return;
    }

    var trap = document.getElementById("f-website");
    var submitBtn = document.getElementById("f-submit");
    submitBtn.disabled = true;
    say("", "A enviar…", "Sending…");

    /* 1.º tenta enviar direto (/api/lead); se falhar, prepara a mensagem para copiar como antes */
    fetch("/api/lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name, email: email, service: service, message: message,
        lang: en ? "en" : "pt", website: trap ? trap.value : "", source: location.search.slice(0, 200) })
    }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      submitBtn.disabled = false;
      form.reset();
      outWrap.hidden = true;
      say("ok",
        "Pedido enviado. Respondo para " + email + " em 24 horas úteis.",
        "Request sent. I'll reply to " + email + " within 24 business hours.");
    }).catch(function () {
      submitBtn.disabled = false;
      prepare(name, email, service, message, en);
    });
  });

  function prepare(name, email, service, message, en) {
    var label = (SERVICE_LABEL[service] || SERVICE_LABEL.outro)[en ? 1 : 0];
    var body = en
      ? ["Hello ZoraS,", "", "Service: " + label, "Name: " + name,
         "Reply to: " + email, "", message, "", "— sent from the ZoraS site"].join("\n")
      : ["Olá ZoraS,", "", "Serviço: " + label, "Nome: " + name,
         "Responder para: " + email, "", message, "", "— enviado pelo site da ZoraS"].join("\n");

    out.value = body;
    outWrap.hidden = false;

    var addr = emailVal.textContent.trim();
    var tell = function (copied) {
      if (copied) {
        say("ok",
          "Mensagem copiada. Cola num email para " + addr + " e envia.",
          "Message copied. Paste it into an email to " + addr + " and send.");
      } else {
        say("ok",
          "Mensagem pronta em baixo. Copia-a e envia para " + addr + ".",
          "Your message is ready below. Copy it and send it to " + addr + ".");
      }
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(body).then(function () { tell(true); }, function () { tell(false); });
    } else {
      tell(false);
    }
  }

  if (copyMsg) copyMsg.addEventListener("click", function () {
    var en = isEnglish();
    var done = function () {
      copyMsg.textContent = en ? "Copied" : "Copiado";
      setTimeout(function () { copyMsg.textContent = en ? "Copy message" : "Copiar mensagem"; }, 1800);
    };
    var fallback = function () { out.focus(); out.select(); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(out.value).then(done, fallback);
    } else {
      fallback();
    }
  });
})();
