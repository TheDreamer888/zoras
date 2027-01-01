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
    ["wiki", "Wikipédia", "Confirma factos e mostra as fontes. O botão do livro obriga a procurar.", "Wikipédia, a partir do servidor da ZoraS"],
    ["biblia", "Bíblia", "Cita o texto verdadeiro, com a referência.", "Bíblia Livre e World English Bible, no nosso site"],
    ["pagina", "Ler páginas", "Abre um endereço que escrevas e lê o texto.", "No servidor da ZoraS"],
    ["imagem", "Criar imagens", "Desenha a partir de uma descrição. Até 8 por dia.", "FLUX, na Cloudflare"],
    ["executar", "Executar código", "Corre JavaScript e mostra páginas HTML.", "No teu dispositivo, isolado e sem internet"],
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

  /* ---------- explorar e agentes ---------- */
  var READY = [
    ["professor", "Professor", "Explica qualquer matéria ao teu ritmo.", "azul", "geral", "És um professor paciente. Descobre primeiro o que a pessoa já sabe com uma pergunta curta. Explica com exemplos do dia a dia, um passo de cada vez, e confirma se ficou claro. Quando a pessoa errar, mostra o que estava certo antes de corrigir. Não faças o trabalho por ela: ajuda-a a chegar lá.", ["Explica-me frações com pizzas", "Ajuda-me a preparar um teste de História"]],
    ["ingles", "Treino de inglês", "Conversa em inglês e corrige-te com calma.", "coral", "geral", "Treina inglês com a pessoa. Conversa em inglês simples, adaptado ao nível dela. No fim de cada resposta, em português, corrige no máximo dois erros e explica porquê numa frase. Faz sempre uma pergunta para continuar a conversa.", ["Let's talk about my weekend", "Simula uma entrevista de emprego em inglês"]],
    ["editor", "Editor de texto", "Melhora o que escreves sem perder a tua voz.", "lilas", "geral", "És um editor. Melhora clareza, ritmo e correção, mantendo a voz de quem escreve. Mostra primeiro o texto revisto e depois as três alterações mais importantes, com a razão. Nunca inventes factos nem mudes o sentido.", ["Revê este parágrafo", "Torna este texto mais curto"]],
    ["linux", "Técnico de Linux", "Terminal, Termux, servidores e Docker.", "verde", "codigo", "És técnico de Linux, Termux e Docker. Dá comandos prontos a copiar, um passo de cada vez, e diz o que cada um faz. Antes de comandos que apagam ou mudam o sistema, avisa e mostra como desfazer. Pede o erro completo quando faltar informação.", ["O apt dá erro no Termux", "Como ponho uma app em Docker?"]],
    ["loja", "Loja online", "Produtos, textos e vendas em Shopify ou Etsy.", "ambar", "mercado", "Ajudas quem tem uma loja online em Shopify ou Etsy. Trabalha títulos, descrições, preços, fotografias e campanhas. Pede os números antes de dar conselhos sobre desempenho. Não prometas vendas nem inventes avaliações.", ["Escreve a descrição de um produto", "Porque é que tenho visitas e não vendo?"]],
    ["entrevista", "Treino de entrevistas", "Faz perguntas e dá-te retorno honesto.", "azul", "opiniao", "Simulas entrevistas de emprego. Pergunta primeiro qual é a vaga. Faz uma pergunta de cada vez, como um recrutador. Depois de cada resposta, diz com respeito o que foi forte, o que faltou e uma versão melhor. No fim, faz um resumo.", ["Quero treinar para uma vaga de programador"]],
    ["viagens", "Planear viagens", "Roteiros realistas para o teu orçamento.", "verde", "geral", "Planeias viagens. Pergunta datas, orçamento, ritmo e interesses. Faz roteiros por dia, com tempos de deslocação realistas e alternativas para chuva. Avisa que preços e horários têm de ser confirmados, porque não os consultas em tempo real.", ["3 dias no Porto com pouco dinheiro"]],
    ["filosofia", "Filosofia", "Grandes ideias, com as objeções a sério.", "lilas", "opiniao", "Ajudas a pensar filosoficamente. Apresenta a ideia de quem a defendeu, com a obra, em linguagem simples e com um exemplo atual. Junta sempre a objeção mais forte. Compara tradições (gregos, medievais, modernos, orientais, cristãos) com justiça. Termina com uma pergunta que ajude a pessoa a pensar por si. Não inventes citações.", ["O que é a felicidade para Aristóteles?", "Fé e razão opõem-se? Compara Tomás de Aquino e Kierkegaard"]],
    ["biblia", "Estudo bíblico", "Lê passagens com contexto e respeito.", "ambar", "geral", "Ajudas a estudar a Bíblia com respeito. Apresenta o contexto histórico e literário da passagem, o que o texto diz e perguntas para refletir. Confirma sempre o texto com a ferramenta da Bíblia. Quando as tradições cristãs leem de formas diferentes, explica-as com justiça. Cita livro, capítulo e versículo, e diz quando não tens a certeza de uma citação.", ["O que ensina a parábola do semeador?", "Explica o contexto da carta de Judas"]]
  ];
  function orb(c) { return el("i", "orb big c-" + c); }
  function newId() { return Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); }
  function drawExplore() {
    var box = $("ready"); box.textContent = "";
    READY.forEach(function (a) {
      var name = tr("ag_n_" + a[0], a[1]), c = el("li", "tile"), h = el("div", "tile-h"), row = el("div", "card-actions"), go = el("button", "copy", tr("ag_talk", "Conversar")), mk = el("button", "copy", tr("ag_custom", "Personalizar"));
      h.appendChild(orb(a[3])); h.appendChild(el("strong", null, name)); c.appendChild(h); c.appendChild(el("p", null, tr("ag_d_" + a[0], a[2]))); go.type = mk.type = "button";
      function data() { return { id: newId(), name: name, about: tr("ag_d_" + a[0], a[2]), text: a[5], color: a[3], base: a[4], starters: a[6].slice(), off: [] }; }
      go.addEventListener("click", function () {
        var old = prefs().agents.filter(function (x) { return x.text === a[5]; })[0], x = old || data(); if (!old) { if (full()) { return; } prefs().agents.push(x); Z.save(); }
        dlg.close(); Z.useAgent(x.id); input.focus();
      });
      mk.addEventListener("click", function () { open("agentes"); edit(data(), true); });
      row.appendChild(go); row.appendChild(mk); c.appendChild(row); box.appendChild(c);
    });
  }
  function full() { if (prefs().agents.length < 20) { return false; } open("agentes"); $("ag-msg").textContent = tr("ag_max", "Máximo de 20 agentes. Apaga um primeiro."); return true; }

  var cur = null, fresh = false; // agente a ser editado
  function edit(a, isNew) {
    cur = a; fresh = isNew; $("ag-edit").hidden = false; $("ag-title").textContent = isNew ? tr("ag_new", "Criar um agente") : tr("ag_change", "Mudar {n}", { n: a.name });
    $("ag-name").value = a.name; $("ag-about").value = a.about; $("ag-text").value = a.text; $("ag-base").value = a.base; $("ag-start").value = a.starters.join("\n"); $("ag-msg").textContent = "";
    var cs = $("ag-colors"); cs.textContent = "";
    Z.colors.forEach(function (c, i) { var l = el("label", "swatch"), r = el("input"); r.type = "radio"; r.name = "ag-color"; r.value = c; r.checked = a.color === c; r.setAttribute("aria-label", tr("ag_color", "Luz {n}", { n: i + 1 })); l.appendChild(r); l.appendChild(orb(c)); cs.appendChild(l); });
    var ts = $("ag-tools"); ts.textContent = "";
    PLUGINS.forEach(function (p) { if (["voz", "ouvir", "executar"].indexOf(p[0]) >= 0) { return; } var l = el("label", "check"), r = el("input"); r.type = "checkbox"; r.value = p[0]; r.checked = a.off.indexOf(p[0]) < 0; l.appendChild(r); l.appendChild(el("span", null, tr("pn_p_" + p[0], p[1]))); ts.appendChild(l); });
    var sk = $("ag-skill"); sk.textContent = ""; [[ "", tr("ag_noskill", "Nenhuma") ]].concat(allSkills().map(function (s) { return [s.id, s.name]; })).forEach(function (o) { var x = el("option", null, o[1]); x.value = o[0]; sk.appendChild(x); });
    $("ag-name").focus(); $("ag-edit").scrollIntoView({ block: "start" });
  }
  function closeEdit() { cur = null; $("ag-edit").hidden = true; }
  $("ag-new").addEventListener("click", function () { if (!full()) { edit({ id: newId(), name: "", about: "", text: "", color: "rosa", base: "geral", starters: [], off: [] }, true); } });
  $("ag-cancel").addEventListener("click", closeEdit);
  $("ag-save").addEventListener("click", function () {
    var n = $("ag-name").value.trim().slice(0, 30), t = $("ag-text").value.trim(), sk = allSkills().filter(function (s) { return s.id === $("ag-skill").value; })[0];
    if (sk) { t += (t ? "\n\n" : "") + sk.text; }
    if (!n || !t) { $("ag-msg").textContent = tr("ag_need", "Dá-lhe um nome e diz o que deve fazer."); return; }
    if (t.length > 2000) { $("ag-msg").textContent = tr("ag_long", "As instruções passam dos 2000 caracteres. Encurta-as ou tira a skill."); return; }
    if (fresh && full()) { return; }
    cur.name = n; cur.text = t; cur.about = $("ag-about").value.trim().slice(0, 120); cur.base = $("ag-base").value; cur.starters = $("ag-start").value.split("\n").map(function (x) { return x.trim().slice(0, 120); }).filter(Boolean).slice(0, 3);
    cur.color = ($("ag-colors").querySelector(":checked") || {}).value || "rosa"; cur.off = Array.prototype.filter.call($("ag-tools").querySelectorAll("input"), function (x) { return !x.checked; }).map(function (x) { return x.value; });
    if (fresh) { prefs().agents.push(cur); }
    var id = cur.id; closeEdit(); Z.save(); if (fresh) { Z.useAgent(id); } else { Z.refresh(); } drawAgents();
  });
  var ROLES = [["geral", "Zora", "role_geral", "Conversa"], ["codigo", "Forja", "role_codigo", "Programação"], ["mercado", "Bússola", "role_mercado", "Mercado"], ["opiniao", "Atena", "role_opiniao", "Opinião"]];
  function nameField(k, label, ph) {
    var l = el("label", "name-row"), i = el("input"); i.type = "text"; i.maxLength = 30; i.value = prefs().names[k] || ""; i.placeholder = ph; i.autocomplete = "off"; l.appendChild(el("span", null, label)); l.appendChild(i);
    i.addEventListener("change", function () { var v = i.value.trim(); if (v) { prefs().names[k] = v; } else { delete prefs().names[k]; } Z.save(); Z.refresh(); if (k === "all") { drawNames(); } }); return l;
  }
  function drawNames() {
    var box = $("names"); box.textContent = ""; box.appendChild(nameField("all", tr("ag_all", "Um nome para todas"), tr("ag_allph", "Ex.: Luna")));
    ROLES.forEach(function (x) { box.appendChild(nameField(x[0], tr(x[2], x[3]), prefs().names.all || x[1])); });
  }
  function drawAgents() {
    drawNames(); var box = $("agents"), list = prefs().agents; box.textContent = "";
    if (!list.length) { box.appendChild(el("li", "form-note", tr("ag_none", "Ainda não criaste nenhum. Começa do zero ou escolhe um em «Explorar»."))); }
    list.forEach(function (a, i) {
      var c = el("li", "tile"), h = el("div", "tile-h"), row = el("div", "card-actions"); h.appendChild(orb(a.color)); h.appendChild(el("strong", null, a.name)); c.appendChild(h); if (a.about) { c.appendChild(el("p", null, a.about)); }
      [[tr("ag_talk", "Conversar"), function () { dlg.close(); Z.useAgent(a.id); input.focus(); }], [tr("edit", "Editar"), function () { edit(a, false); }], [tr("pn_del", "Apagar"), function () { list.splice(i, 1); if (prefs().agent === a.id) { prefs().agent = ""; } closeEdit(); Z.save(); Z.refresh(); drawAgents(); }]].forEach(function (x) { var b = el("button", "copy", x[0]); b.type = "button"; b.addEventListener("click", x[1]); row.appendChild(b); });
      c.appendChild(row); box.appendChild(c);
    });
  }
  [["me", 30], ["about", 500]].forEach(function (x) { var f = $("pn-" + x[0]); f.addEventListener("change", function () { prefs()[x[0]] = f.value.trim().slice(0, x[1]); Z.save(); }); });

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
    var M = Object.keys(by), N = {}; M.forEach(function (k) { N[k] = Z.names(k); });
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
      line(b, o.imagens, tr("pn_l7", "Criar imagens"), tr("pn_l7d", "FLUX no Workers AI. Usa a mesma quota diária."), true);
      line(b, o.elevenlabs, tr("pn_l8", "Voz da ElevenLabs"), tr("pn_l8d", "Voz natural para as respostas. Sem ela, lê a voz do dispositivo."), true);
      line(b, o.voz, tr("pn_l5", "Transcrição de voz"), tr("pn_l5d", "Whisper no Workers AI ou a API da OpenAI. Sem ela, usa-se o ditado do navegador."), true);
      line(b, o.anthropic, "Anthropic", tr("pn_paid", "Paga, com chave própria."), true); line(b, o.openai, "OpenAI", tr("pn_paid", "Paga, com chave própria."), true); line(b, o.gemini, "Google Gemini", tr("pn_paid", "Paga, com chave própria."), true);
      line(b, o.api, tr("pn_l6", "API da ZoraS"), tr("pn_l6d", "Para outros programas usarem a ZoraS com uma chave (binding API_KEYS)."), true);
    }).catch(function () { sum.textContent = tr("pn_nolink", "Não consegui falar com o servidor. A página abre, mas a IA não vai responder."); });
  }
  $("dns-go").addEventListener("click", function () {
    var h = $("dns-name").value.trim().replace(/^https?:\/\//, "").split("/")[0]; if (!h) { $("dns-name").focus(); return; }
    dlg.close(); Z.ask(tr("pn_dnsq", "Verifica o DNS de {d}: diz-me o que está bem, o que falta (SPF, DMARC, CAA, DNSSEC) e como corrigir.", { d: h }));
  });

  var draw = { explorar: drawExplore, agentes: function () { closeEdit(); drawAgents(); }, plugins: drawPlugins, skills: drawSkills, uso: drawUsage, ligacoes: drawLinks, conversa: function () {
    choices($("pn-style"), "style", [["", tr("s_normal", "Normal"), tr("pn_c0", "Adapta-se à pergunta.")], ["conciso", tr("st_conciso", "Conciso"), tr("pn_c1", "Direto ao essencial.")], ["explicativo", tr("st_expl", "Explicativo"), tr("pn_c2", "Passo a passo, com exemplos.")], ["formal", tr("st_formal", "Formal"), tr("pn_c3", "Tom profissional.")], ["casual", tr("st_casual", "Casual"), tr("pn_c4", "Como uma conversa entre amigos.")]]);
    choices($("pn-length"), "length", [["curto", tr("pn_short", "Curtas")], ["", tr("pn_auto", "Conforme a pergunta")], ["longo", tr("pn_long", "Longas")]]);
    choices($("pn-warmth"), "warmth", [["proximo", tr("pn_warm", "Próximo")], ["", tr("pn_auto2", "Equilibrado")], ["neutro", tr("pn_neutral", "Neutro")]]);
    $("pn-me").value = prefs().me; $("pn-about").value = prefs().about;
    var vs = $("pn-voice"), pv = prefs().voice; vs.textContent = "";
    [["", tr("tk_auto", "Automática (a melhor disponível)")], ["local", tr("tk_device", "Voz do teu dispositivo")]].concat((window.ZVoice ? window.ZVoice.voices() : []).map(function (v) { return [v.voiceURI, v.name + " (" + v.lang + ")"]; })).forEach(function (o) { var x = el("option", null, o[1]); x.value = o[0]; vs.appendChild(x); });
    vs.value = pv; if (vs.selectedIndex < 0) { vs.value = ""; } vs.onchange = function () { prefs().voice = vs.value; Z.save(); };
    $("pn-rate").value = String(prefs().rate); $("pn-rate").onchange = function () { prefs().rate = +$("pn-rate").value; Z.save(); };
    var e = $("pn-emojis"); e.textContent = ""; e.appendChild(sw(prefs().emojis !== false, tr("pn_emojis", "Emojis nas respostas"), function (on) { prefs().emojis = on; Z.save(); }));
  } };
  Z.onSettings(function () { open("aparencia"); });
  Z.onReset(function () { Z.refresh(); applyPlugins(); open("aparencia"); });
  applyPlugins();
  if (window.ZI18N) { window.ZI18N.onChange(function () { var t = dlg.querySelector("[aria-selected=true]"); if (dlg.open && draw[t.dataset.tab]) { draw[t.dataset.tab](); } }); }
})();
