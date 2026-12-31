/* Voz: ler respostas em voz alta e conversar por voz.
   Ouvir usa a ElevenLabs quando o servidor a tem ligada e a resposta vem assinada; senão, a melhor voz do dispositivo. */
(function () {
  "use strict";
  var Z = window.ZChat; if (!Z) { return; }
  var el = Z.el, tr = Z.tr, $ = function (id) { return document.getElementById(id); };
  var synth = window.speechSynthesis, audio = new Audio(), url = "", turn = 0, cloudOff = 0;
  audio.preload = "auto";

  /* ---------- falar ---------- */
  function lang() { return window.ZI18N ? window.ZI18N.lang() : "pt"; }
  function locale() { return window.ZI18N ? window.ZI18N.locale() : "pt-PT"; }
  function voices() { var l = locale().toLowerCase(), b = l.split("-")[0]; return synth ? synth.getVoices().filter(function (v) { var x = v.lang.toLowerCase().split(/[-_]/)[0]; return (x === "no" ? "nb" : x === "tl" ? "fil" : x === "iw" ? "he" : x) === b; }).sort(function (a, c) { return rank(c, l) - rank(a, l); }) : []; }
  function rank(v, l) { return (v.lang.toLowerCase().replace("_", "-") === l ? 4 : 0) + (/natural|neural|premium|enhanced|online/i.test(v.name) ? 2 : 0) + (/google|siri|joana|raquel|duarte/i.test(v.name) ? 1 : 0); }
  function clean(t) { // o mesmo que o servidor tira antes de ler
    return t.replace(/```[\s\S]*?(?:```|$)/g, " ").replace(/^\s*\|.*$/gm, " ").replace(/\[(?:\d+(?:\s*,\s*)?)+\]/g, "").replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/https?:\/\/\S+/g, "").replace(/^\s*(?:#{1,6}|>|[-*+]|\d+\.)\s+/gm, "").replace(/[*_`~#]+/g, "").replace(/\n+/g, "\n").trim();
  }
  function pieces(t) { // frases curtas: alguns navegadores calam-se a meio de textos longos
    var out = []; (t.match(/[^.!?\n]+[.!?…]*[\n]?/g) || [t]).forEach(function (s) { s = s.trim(); while (s.length > 220) { var i = s.lastIndexOf(" ", 220); i = i < 80 ? 220 : i; out.push(s.slice(0, i)); s = s.slice(i).trim(); } if (s) { out.push(s); } }); return out;
  }
  function stop() { turn++; if (synth) { synth.cancel(); } audio.pause(); audio.onended = audio.onerror = null; if (url) { URL.revokeObjectURL(url); url = ""; } }
  function local(text, my, done) {
    var list = pieces(clean(text)), i = 0, v = voices(), pref = Z.prefs().voice, pick = v.filter(function (x) { return x.voiceURI === pref; })[0] || v[0];
    if (!synth || !list.length) { done(false); return; }
    (function next() {
      if (my !== turn) { return; } if (i >= list.length) { done(true); return; }
      var u = new SpeechSynthesisUtterance(list[i++]); u.lang = pick ? pick.lang : locale(); if (pick) { u.voice = pick; } u.rate = Z.prefs().rate || 1;
      u.onend = next; u.onerror = function (e) { if (my === turn) { done(e.error === "interrupted" || e.error === "canceled"); } }; synth.speak(u);
    })();
  }
  // done(ok) só é chamado se esta leitura não tiver sido interrompida por outra. Devolve por onSource quem está a falar.
  function say(text, sig, done, onSource) {
    stop(); var my = turn, finish = function (ok) { if (my === turn) { done(ok); } };
    function fallback() { if (my === turn) { if (onSource) { onSource("local"); } local(text, my, finish); } }
    if (!sig || Z.prefs().voice === "local" || (Z.prefs().voice && Z.prefs().voice !== "cloud") || Date.now() < cloudOff) { fallback(); return; }
    fetch("/api/speak", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: text.trim(), sig: sig, lang: lang() }) }).then(function (r) {
      if (!r.ok) { if (r.status === 503 || r.status === 429) { cloudOff = Date.now() + 600000; } throw new Error("voz"); } return r.blob();
    }).then(function (b) {
      if (my !== turn) { return; } url = URL.createObjectURL(b); audio.src = url; audio.playbackRate = Z.prefs().rate || 1; audio.onended = function () { finish(true); }; audio.onerror = fallback; if (onSource) { onSource("cloud"); } return audio.play();
    }).catch(fallback);
  }
  // iPhone e Android só deixam tocar som mais tarde se ele tiver sido desbloqueado num toque
  function silence() { // 0,1 s de silêncio em WAV; a segurança do site não deixa usar endereços "data:"
    var n = 800, b = new DataView(new ArrayBuffer(44 + n)), w = function (o, t) { for (var i = 0; i < t.length; i++) { b.setUint8(o + i, t.charCodeAt(i)); } };
    w(0, "RIFF"); b.setUint32(4, 36 + n, true); w(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); w(36, "data"); b.setUint32(40, n, true); for (var i = 0; i < n; i++) { b.setUint8(44 + i, 128); }
    return new Blob([b], { type: "audio/wav" });
  }
  function unlock() { if (url) { URL.revokeObjectURL(url); } url = URL.createObjectURL(silence()); audio.src = url; var p = audio.play(); if (p) { p.catch(function () { /* sem som para desbloquear */ }); } if (synth) { var u = new SpeechSynthesisUtterance(" "); u.volume = 0; synth.speak(u); } }
  window.ZVoice = { say: say, stop: stop, voices: voices };

  /* ---------- conversa por voz ---------- */
  var dlg = $("talk"), btn = $("talk-open"), orb = $("talk-orb"), stateEl = $("talk-state"), heard = $("talk-heard"), src = $("talk-src"), help = $("talk-help");
  var stream = null, ctx = null, an = null, buf = null, raf = 0, rec = null, mode = "off", wakeUp = null;
  var can = !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && (window.AudioContext || window.webkitAudioContext) && dlg.showModal);
  if (!can) { return; }
  btn.hidden = false;
  var TXT = { ouvir: function () { return tr("tk_listen", "Estou a ouvir. Fala à vontade."); }, perceber: function () { return tr("tk_hear", "A perceber o que disseste…"); }, pensar: function () { return tr("tk_think", "A pensar…"); }, falar: function () { return tr("tk_speak", "Toca na luz para me interromper."); }, pausa: function () { return tr("tk_pause", "Em pausa. Toca na luz para falar."); } };
  function set(m, text) { mode = m; dlg.dataset.state = m; stateEl.textContent = text || TXT[m](); orb.setAttribute("aria-label", m === "falar" ? tr("tk_a_stop", "Interromper e falar") : m === "pausa" ? tr("tk_a_go", "Começar a falar") : m === "ouvir" ? tr("tk_a_send", "Já acabei de falar") : tr("tk_a_wait", "Um momento")); }
  function level() { an.getByteTimeDomainData(buf); var s = 0; for (var i = 0; i < buf.length; i++) { var v = (buf[i] - 128) / 128; s += v * v; } return Math.sqrt(s / buf.length); }
  function mime() { return ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].filter(function (t) { return MediaRecorder.isTypeSupported(t); })[0]; }

  function listen() {
    if (!stream) { return; }
    stop(); set("ouvir"); var chunks = [], t0 = performance.now(), floor = 0.008, voiced = 0, lastVoice = 0, spoke = false, keep = true, m = mime();
    var r = rec = m ? new MediaRecorder(stream, { mimeType: m }) : new MediaRecorder(stream);
    r.ondataavailable = function (e) { if (e.data.size) { chunks.push(e.data); } };
    r.onstop = function () { cancelAnimationFrame(raf); orb.style.removeProperty("--v"); if (rec !== r || !stream) { return; } rec = null; if (!keep || !spoke) { set("pausa"); return; } hear(new Blob(chunks, { type: r.mimeType || m || "audio/webm" })); };
    r.done = function () { keep = spoke; if (r.state !== "inactive") { r.stop(); } };
    r.start(250);
    (function loop(now) {
      if (rec !== r || r.state === "inactive") { return; } raf = requestAnimationFrame(loop);
      var v = level(); orb.style.setProperty("--v", Math.min(1, v * 7).toFixed(3));
      var loud = v > Math.max(0.018, floor * 2.6); if (!loud) { floor = floor * 0.97 + v * 0.03; }
      if (loud) { voiced++; lastVoice = now; if (voiced > 6) { spoke = true; } } else if (!spoke && now - lastVoice > 300) { voiced = 0; }
      if (spoke && now - lastVoice > 1500) { r.stop(); } else if (!spoke && now - t0 > 15000) { keep = false; r.stop(); } else if (now - t0 > 55000) { r.stop(); }
    })(t0);
  }
  function hear(blob) {
    set("perceber"); var f = new FormData(); f.append("audio", blob, "voz"); f.append("terms", "[]"); f.append("lang", lang());
    fetch("/api/transcribe", { method: "POST", body: f }).then(function (r) { return r.json(); }).then(function (d) {
      if (!stream) { return; }
      if (!d.ok) { set("pausa", d.error === "limite" ? tr("tk_limit", "Falaste muitas vezes seguidas. Espera um minuto e toca na luz.") : tr("tk_fail", "Não consegui transcrever agora. Toca na luz para tentar outra vez.")); return; }
      if (!d.text) { set("pausa", tr("tk_nothing", "Não percebi. Toca na luz e fala mais perto do microfone.")); return; }
      heard.textContent = d.text; set("pensar"); Z.send(d.text, answered);
    }).catch(function () { if (stream) { set("pausa", tr("tk_fail", "Não consegui transcrever agora. Toca na luz para tentar outra vez.")); } });
  }
  function answered(m) {
    if (!stream) { return; } help.textContent = "";
    if (!m) { set("pausa", tr("tk_noans", "Não consegui responder agora. Toca na luz para tentar outra vez.")); return; }
    if (m.support) { help.appendChild(Z.helpCard(m.support)); }
    set("falar"); say(m.content, m.sig, function (ok) { if (stream) { if (ok) { listen(); } else { set("pausa", tr("tk_novoice", "Este dispositivo não tem voz para esta língua. A resposta está escrita na conversa.")); } } }, function (s) { src.textContent = s === "cloud" ? tr("tk_eleven", "Voz: ElevenLabs") : tr("tk_device", "Voz do teu dispositivo"); });
  }
  function close() { mode = "off"; stop(); Z.cancel(); var r = rec; rec = null; if (r && r.state !== "inactive") { r.stop(); } cancelAnimationFrame(raf); if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; } if (ctx) { ctx.close(); ctx = null; } if (dlg.open) { dlg.close(); } btn.focus(); }
  btn.addEventListener("click", function () {
    if (Z.busy()) { return; } unlock(); heard.textContent = src.textContent = help.textContent = ""; $("talk-name").textContent = Z.names(Z.mode()); dlg.showModal(); set("perceber", tr("tk_ask", "Permite o microfone para começarmos."));
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).then(function (s) {
      if (!dlg.open) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      stream = s; ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.resume) { ctx.resume(); } an = ctx.createAnalyser(); an.fftSize = 1024; buf = new Uint8Array(an.fftSize); ctx.createMediaStreamSource(s).connect(an);
      s.getTracks()[0].addEventListener("ended", function () { if (stream === s) { close(); } }); listen();
    }).catch(function (e) { set("pausa", Z.micError(e)); });
  });
  orb.addEventListener("click", function () { if (!stream) { return; } if (mode === "falar" || mode === "pausa") { listen(); } else if (mode === "ouvir" && rec) { rec.done(); } });
  $("talk-close").addEventListener("click", close); dlg.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
  document.addEventListener("visibilitychange", function () { if (document.hidden && mode === "ouvir" && rec) { rec.done(); } });
})();
