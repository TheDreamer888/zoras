/* Painel: separadores das definições, plugins, skills, uso e ligações. Tudo o que se escolhe fica neste dispositivo. */
(function () {
  "use strict";
  var Z = window.ZChat; if (!Z) { return; }
  var el = Z.el, tr = Z.tr, prefs = Z.prefs, $ = function (id) { return document.getElementById(id); };
  var dlg = $("settings"), tabs = Array.prototype.slice.call(dlg.querySelectorAll("[role=tab]"));

  /* ---------- separadores ---------- */
  function open(name) {
    tabs.forEach(function (t) { var on = t.dataset.tab === name; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; $("tab-" + t.dataset.tab).hidden = !on; if (on) { t.scrollIntoView({ block: "nearest", inline: "nearest" }); } });
    dlg.querySelector(".panes").scrollTop = 0;
    if (draw[name]) { draw[name](); }
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { open(t.dataset.tab); });
    t.addEventListener("keydown", function (e) { var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) { return; } e.preventDefault(); var n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); open(n.dataset.tab); });
  });
  document.querySelectorAll("[data-open-tab]").forEach(function (b) { b.addEventListener("click", function () { Z.openSettings(); open(b.dataset.openTab); }); });

  /* ---------- cartões de escolha (estilo, tamanho, tom) ---------- */
  function choices(box, key, list) {
    box.textContent = "";
    list.forEach(function (o) {
      var l = el("label", "choice"), r = el("input"); r.type = "radio"; r.name = "pn-" + key; r.value = o[0]; r.checked = (prefs()[key] || "") === o[0];
      r.addEventListener("change", function () { prefs()[key] = o[0]; Z.save(); });
      l.appendChild(r); l.appendChild(el("strong", null, o[1])); if (o[2]) { l.appendChild(el("span", null, o[2])); } box.appendChild(l);
    });
  }
  function sw(on, name, fn) { var b = el("button", "switch"); b.type = "button"; b.setAttribute("role", "switch"); b.setAttribute("aria-checked", String(on)); b.setAttribute("aria-label", name); b.addEventListener("click", function () { var v = b.getAttribute("aria-checked") !== "true"; b.setAttribute("aria-checked", String(v)); fn(v); }); return b; }

  /* ---------- plugins ---------- */
  var PLUGINS = [
    ["calcular", "Calculadora", "Contas exatas, em vez de cálculos de cabeça.", "No servidor da ZoraS"],
    ["datas", "Calendário", "Dias da semana e tempo entre datas.", "No servidor da ZoraS"],
    ["contar", "Contador de texto", "Letras, palavras e repetições.", "No servidor da ZoraS"],
    ["graficos", "Gráficos", "Desenha colunas, barras e linhas na conversa.", "No teu dispositivo"],
    ["cambio", "Câmbio", "Converte moedas com a taxa de referência do dia.", "Frankfurter, com dados de bancos centrais"],
    ["tempo", "Meteorologia", "Tempo agora e previsão de seis dias.", "MET Norway, o serviço de meteorologia da Noruega"],
    ["dns", "DNS e domínios", "Vê o DNS, o correio e a proteção de um domínio.", "Cloudflare DNS"],
    ["wiki", "Wikipédia", "Procura fontes quando ligas o botão do livro.", "Wikipédia, a partir do teu navegador"],
    ["voz", "Voz", "Ditar mensagens com o microfone.", "Transcrição no servidor da ZoraS"],
    ["ouvir", "Ouvir respostas", "Lê as respostas em voz alta.", "Voz do teu navegador"]
  ];
  function isOff(k) { return prefs().off.indexOf(k) >= 0; }
  function drawPlugins() {
    var box = $("plugins"); box.textContent = "";
    PLUGINS.forEach(function (p) {
      var name = tr("pn_p_" + p[0], p[1]), c = el("li", "card"), t = el("div");
      t.appendChild(el("strong", null, name)); t.appendChild(el("p", null, tr("pn_d_" + p[0], p[2]))); t.appendChild(el("small", null, tr("pn_s_" + p[0], p[3])));
      c.appendChild(t); c.appendChild(sw(!isOff(p[0]), name, function (on) { prefs().off = prefs().off.filter(function (x) { return x !== p[0]; }).concat(on ? [] : [p[0]]); Z.save(); applyPlugins(); })); box.appendChild(c);
    });
  }
  function applyPlugins() { document.body.toggleAttribute("data-no-wiki", isOff("wiki")); document.body.toggleAttribute("data-no-voz", isOff("voz")); document.body.toggleAttribute("data-no-ouvir", isOff("ouvir")); if (isOff("wiki") && $("cite").getAttribute("aria-pressed") === "true") { $("cite").click(); } }

  /* ---------- skills ---------- */
  var SKILLS = [
    ["resumir", "Resumir", "O essencial de um texto ou PDF.", "Resume o texto ou ficheiro. Começa pela conclusão numa frase. Depois, até 6 pontos com os factos, números e datas que importam. Termina com o que ficou por esclarecer. Não acrescentes nada que não esteja no texto."],
    ["seguranca", "Rever segurança", "Procura falhas no teu código.", "Faz uma revisão de segurança defensiva do código. Para cada falha: gravidade, onde está, como pode ser explorada em termos gerais e a correção em código. Verifica entradas, autenticação, autorização, segredos, injeção e dependências. Se não encontrares falhas, di-lo e indica o que não conseguiste verificar."],
    ["testes", "Escrever testes", "Testes para uma função ou API.", "Escreve testes para o código. Cobre o caso normal, os limites e as entradas inválidas. Usa a ferramenta de testes que o projeto já usa ou a mais comum da linguagem. Diz como se correm e que comportamentos ficaram por testar."],
    ["estudar", "Estudar", "Explica e faz perguntas.", "Ajuda-me a aprender o tema. Explica-o com um exemplo simples e depois faz-me uma pergunta de cada vez. Espera pela minha resposta, diz com simpatia o que está certo e o que falta, e só depois avança."],
    ["email", "Escrever e-mail", "Um e-mail claro, pronto a enviar.", "Escreve o e-mail pedido com assunto, em português europeu, salvo se eu pedir outra língua. Curto, educado e com um pedido claro. Não inventes nomes, datas nem compromissos: deixa entre parênteses retos o que faltar."],
    ["plano", "Plano de negócio", "Da ideia aos próximos passos.", "Transforma a ideia num plano curto: cliente, problema, oferta, preço, custos, como chegar aos primeiros 10 clientes, riscos e próximos passos para 30 dias. Separa factos de suposições e não prometas lucros."],
    ["traduzir", "Traduzir", "Tradução natural, com notas.", "Traduz o texto para a língua que eu pedir; se eu não disser, para inglês. Mantém o tom e a formatação. Dá primeiro só a tradução e depois, se houver, até 3 notas sobre escolhas difíceis."],
    ["dados", "Analisar dados", "Encontra o que os números dizem.", "Analisa os dados que eu der. Começa pela conclusão principal. Usa a calculadora para totais, médias e variações, mostra um gráfico se ajudar e avisa se os dados forem poucos ou estranhos. Não confundas relação com causa."]
  ];
  function allSkills() { return SKILLS.map(function (s) { return { id: s[0], name: tr("pn_k_" + s[0], s[1]), about: tr("pn_kd_" + s[0], s[2]), text: s[3] }; }).concat(prefs().skills.map(function (s, i) { return { id: "own" + i, own: i, name: s.name, about: tr("pn_own", "Criada por ti"), text: s.text }; })); }
  var editing = -1;
  function drawSkills() {
    var box = $("skills"); box.textContent = "";
    allSkills().forEach(function (s) {
      var c = el("li", "card col"), d = el("details"), row = el("div", "card-actions"), use = el("button", "copy", tr("pn_use", "Usar"));
      c.appendChild(el("strong", null, s.name)); c.appendChild(el("p", null, s.about));
      d.appendChild(el("summary", null, tr("pn_see", "Ver instruções"))); d.appendChild(el("p", "raw", s.text)); c.appendChild(d);
      use.type = "button"; use.addEventListener("click", function () { pick(s); dlg.close(); $("msg").focus(); }); row.appendChild(use);
      if (s.own !== undefined) {
        var e = el("button", "copy", tr("edit", "Editar")), x = el("button", "copy", tr("pn_del", "Apagar")); e.type = x.type = "button";
        e.addEventListener("click", function () { editing = s.own; $("skill-name").value = s.name; $("skill-text").value = s.text; $("skill-new").open = true; $("skill-name").focus(); });
        x.addEventListener("click", function () { prefs().skills.splice(s.own, 1); editing = -1; Z.save(); drawSkills(); }); row.appendChild(e); row.appendChild(x);
      }
      c.appendChild(row); box.appendChild(c);
    });
  }
  $("skill-save").addEventListener("click", function () {
    var n = $("skill-name").value.trim().slice(0, 60), t = $("skill-text").value.trim().slice(0, 1500), msg = $("skill-msg");
    if (!n || !t) { msg.textContent = tr("pn_need", "Escreve um nome e as instruções."); return; }
    if (editing < 0 && prefs().skills.length >= 20) { msg.textContent = tr("pn_max", "Máximo de 20 skills. Apaga uma primeiro."); return; }
    if (editing < 0) { prefs().skills.push({ name: n, text: t }); } else { prefs().skills[editing] = { name: n, text: t }; }
    editing = -1; $("skill-name").value = $("skill-text").value = ""; msg.textContent = tr("pn_saved", "Guardada."); Z.save(); drawSkills();
  });

  // Skill ativa na caixa de mensagem, e a lista que abre ao escrever "/"
  var chip = $("skill-chip"), menu = $("skill-menu"), input = $("msg"), at = 0, found = [];
  function pick(s) {
    Z.setSkill(s ? { name: s.name, text: s.text } : null); chip.textContent = ""; chip.hidden = !s; if (!s) { return; }
    chip.appendChild(document.createTextNode(s.name)); var x = el("button", null, "×"); x.type = "button"; x.setAttribute("aria-label", tr("remove", "Retirar {n}", { n: s.name })); x.addEventListener("click", function () { pick(null); input.focus(); }); chip.appendChild(x);
  }
  Z.onNew(function () { pick(null); });
  function closeMenu() { menu.hidden = true; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); }
  function flat(t) { return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  function drawMenu() {
    var m = /^\/([^\s/]*)$/.exec(input.value); if (!m) { closeMenu(); return; }
    found = allSkills().filter(function (s) { return flat(s.name).indexOf(flat(m[1])) >= 0; }).slice(0, 8); menu.textContent = ""; if (!found.length) { closeMenu(); return; }
    at = Math.min(at, found.length - 1);
    found.forEach(function (s, i) { var o = el("div", "opt"); o.id = "sk-" + i; o.setAttribute("role", "option"); o.setAttribute("aria-selected", String(i === at)); o.appendChild(el("strong", null, s.name)); o.appendChild(el("span", null, s.about)); o.addEventListener("pointerdown", function (e) { e.preventDefault(); choose(i); }); menu.appendChild(o); });
    menu.hidden = false; input.setAttribute("aria-expanded", "true"); input.setAttribute("aria-activedescendant", "sk-" + at);
  }
  function choose(i) { pick(found[i]); input.value = ""; closeMenu(); input.dispatchEvent(new Event("input")); input.focus(); }
  input.addEventListener("input", function () { at = 0; drawMenu(); }); input.addEventListener("blur", closeMenu);
  input.addEventListener("keydown", function (e) {
    if (menu.hidden) { return; }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); at = (at + (e.key === "ArrowDown" ? 1 : -1) + found.length) % found.length; drawMenu(); }
    else if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); e.stopImmediatePropagation(); choose(at); }
    else if (e.key === "Escape") { e.preventDefault(); closeMenu(); }
  }, true);

  /* ---------- uso: contado a partir do histórico deste dispositivo ---------- */
  function drawUsage() {
    var box = $("usage"), days = {}, by = { geral: 0, codigo: 0, mercado: 0, opiniao: 0 }, list = [], total = 0, words = 0, models = {};
    var loc = window.ZI18N ? window.ZI18N.locale() : "pt-PT", key = function (t) { var d = new Date(t); return d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate(); };
    for (var i = 13; i >= 0; i--) { var d = new Date(); d.setDate(d.getDate() - i); list.push(d); days[key(d)] = 0; }
    var convs = Z.convs();
    convs.forEach(function (c) { c.messages.forEach(function (m) {
      if (m.role === "user") { var k = key(m.at || +c.id.slice(1) || 0); total++; if (k in days) { days[k]++; } }
      else { by[m.mode || c.mode] = (by[m.mode || c.mode] || 0) + 1; words += m.content.split(/\s+/).length; if (m.model) { models[m.model] = (models[m.model] || 0) + 1; } }
    }); });
    box.textContent = "";
    if (!total) { box.appendChild(el("p", "form-note", tr("pn_nouse", "Ainda não há conversas neste dispositivo. Os gráficos aparecem depois da primeira mensagem."))); return; }
    var nums = el("dl", "nums"), nf = new Intl.NumberFormat(loc);
    [[tr("pn_msgs", "Mensagens tuas"), total], [tr("convs", "Conversas"), convs.length], [tr("pn_words", "Palavras respondidas"), words]].forEach(function (x) { var w = el("div"); w.appendChild(el("dt", null, x[0])); w.appendChild(el("dd", null, nf.format(x[1]))); nums.appendChild(w); }); box.appendChild(nums);
    function add(s) { var g = window.ZCharts.build(s); if (g) { box.appendChild(g); } }
    add({ tipo: "colunas", titulo: tr("pn_g1", "As tuas mensagens nos últimos 14 dias"), categorias: list.map(function (d) { return d.toLocaleDateString(loc, { day: "numeric", month: "short" }); }), series: [{ nome: tr("pn_msgs", "Mensagens tuas"), valores: list.map(function (d) { return days[key(d)]; }) }] });
    var N = { geral: "Zora", codigo: "Forja", mercado: "Bússola", opiniao: "Atena" }, M = Object.keys(N);
    add({ tipo: "barras", titulo: tr("pn_g2", "Respostas por assistente"), categorias: M.map(function (k) { return N[k]; }), series: [{ nome: tr("pn_ans", "Respostas"), valores: M.map(function (k) { return by[k]; }) }] });
    var ms = Object.keys(models); if (ms.length) { add({ tipo: "barras", titulo: tr("pn_g3", "Respostas por modelo de IA"), categorias: ms, series: [{ nome: tr("pn_ans", "Respostas"), valores: ms.map(function (k) { return models[k]; }) }] }); }
  }

  /* ---------- ligações: o que o servidor tem mesmo ligado ---------- */
  function line(box, ok, name, about, optional) {
    var li = el("li", "card"), t = el("div"), s = el("span", "state " + (ok ? "on" : optional ? "opt" : "off"), ok ? tr("pn_on", "Ligado") : optional ? tr("pn_opt", "Não ligado") : tr("pn_off", "Em falta"));
    t.appendChild(el("strong", null, name)); t.appendChild(el("p", null, about)); li.appendChild(t); li.appendChild(s); box.appendChild(li);
  }
  function drawLinks() {
    var sum = $("link-sum"), a = $("link-req"), b = $("link-opt"); sum.textContent = tr("pn_check", "A verificar…"); a.textContent = b.textContent = "";
    fetch("/api/status").then(function (r) { if (!r.ok) { throw new Error("x"); } return r.json(); }).then(function (d) {
      sum.textContent = d.paused ? tr("err_pausado", "O chat está em pausa para manutenção. Volta mais tarde.") : d.ready ? tr("pn_ready", "Está tudo o que é obrigatório. A IA pode responder.") : tr("pn_notready", "Falta pelo menos uma ligação obrigatória. Até lá, a IA não responde.");
      var q = d.required, o = d.optional;
      line(a, q.modelos, tr("pn_l1", "Modelos de IA"), tr("pn_l1d", "Cloudflare Workers AI (binding AI) ou a chave de um fornecedor."));
      line(a, q.limites, tr("pn_l2", "Limites de uso"), tr("pn_l2d", "Cloudflare KV (binding RATE). Evita abusos e gastos."));
      line(a, q.identidade, tr("pn_l3", "Proteção dos IP"), tr("pn_l3d", "Segredo SAFETY_SALT. Impede que se descubra o endereço de quem usa."));
      line(b, o.filtro, tr("pn_l4", "Filtro de segurança"), tr("pn_l4d", "Usa o Workers AI ou a moderação da OpenAI."), true);
      line(b, o.voz, tr("pn_l5", "Transcrição de voz"), tr("pn_l5d", "Whisper no Workers AI ou a API da OpenAI. Sem ela, usa-se o ditado do navegador."), true);
      line(b, o.anthropic, "Anthropic", tr("pn_paid", "Paga, com chave própria."), true); line(b, o.openai, "OpenAI", tr("pn_paid", "Paga, com chave própria."), true); line(b, o.gemini, "Google Gemini", tr("pn_paid", "Paga, com chave própria."), true);
      line(b, o.api, tr("pn_l6", "API da ZoraS"), tr("pn_l6d", "Para outros programas usarem a ZoraS com uma chave (binding API_KEYS)."), true);
    }).catch(function () { sum.textContent = tr("pn_nolink", "Não consegui falar com o servidor. A página abre, mas a IA não vai responder."); });
  }
  $("dns-go").addEventListener("click", function () {
    var h = $("dns-name").value.trim().replace(/^https?:\/\//, "").split("/")[0]; if (!h) { $("dns-name").focus(); return; }
    dlg.close(); Z.ask(tr("pn_dnsq", "Verifica o DNS de {d}: diz-me o que está bem, o que falta (SPF, DMARC, CAA, DNSSEC) e como corrigir.", { d: h }));
  });

  var draw = { plugins: drawPlugins, skills: drawSkills, uso: drawUsage, ligacoes: drawLinks, conversa: function () {
    choices($("pn-style"), "style", [["", tr("s_normal", "Normal"), tr("pn_c0", "Adapta-se à pergunta.")], ["conciso", tr("st_conciso", "Conciso"), tr("pn_c1", "Direto ao essencial.")], ["explicativo", tr("st_expl", "Explicativo"), tr("pn_c2", "Passo a passo, com exemplos.")], ["formal", tr("st_formal", "Formal"), tr("pn_c3", "Tom profissional.")], ["casual", tr("st_casual", "Casual"), tr("pn_c4", "Como uma conversa entre amigos.")]]);
    choices($("pn-length"), "length", [["curto", tr("pn_short", "Curtas")], ["", tr("pn_auto", "Conforme a pergunta")], ["longo", tr("pn_long", "Longas")]]);
    choices($("pn-warmth"), "warmth", [["proximo", tr("pn_warm", "Próximo")], ["", tr("pn_auto2", "Equilibrado")], ["neutro", tr("pn_neutral", "Neutro")]]);
    var e = $("pn-emojis"); e.textContent = ""; e.appendChild(sw(prefs().emojis !== false, tr("pn_emojis", "Emojis nas respostas"), function (on) { prefs().emojis = on; Z.save(); }));
  } };
  Z.onSettings(function () { open("aparencia"); });
  Z.onReset(function () { applyPlugins(); open("aparencia"); });
  applyPlugins();
  if (window.ZI18N) { window.ZI18N.onChange(function () { var t = dlg.querySelector("[aria-selected=true]"); if (dlg.open && draw[t.dataset.tab]) { draw[t.dataset.tab](); } }); }
})();
