# ZoraS

**ZoraS** — site dos serviços (VibeGuard, disponível; ZapAgent, em testes finais) e da ZoraS IA (chat e API, em preparação). Site estático com funções das Pages. Publicado em <https://zorastech.com> nas Cloudflare Pages.

## Características

- HTML/CSS/JS puros, sem build nem dependências.
- 11 idiomas: PT, EN, ES, FR, DE, IT, AR (da direita para a esquerda), ZH, JA, HI, RU. Deteção do idioma do browser, seletor no cabeçalho e escolha guardada (ver «Idiomas e APIs» abaixo).
- Modo claro/escuro automático.
- Responsivo (mobile-first), `prefers-reduced-motion`, skip link, foco visível, landmarks e `aria-live` no formulário.
- SEO: `title`/`description`, canonical, Open Graph, Twitter Card, JSON-LD, `sitemap.xml`, `robots.txt`.
- Segurança: CSP estrita, HSTS e restantes cabeçalhos em `_headers`.
- Desempenho: sem frameworks, CSS/JS pequenos, cache definida por tipo de ficheiro.
- Chat IA (`/chat`): quatro assistentes (Zora, Forja, Bússola, Atena), conversas guardadas no dispositivo, voz, Parar/Regenerar e **Definições** (tema, letra, tamanho, assistente por defeito, estilo de resposta, instruções personalizadas, Enter/Ctrl+Enter, respostas em tempo real (beta), exportar e repor), tudo guardado só no dispositivo. Ver `SEGURANCA-IA.md`.

## Estrutura

```
index.html            página inicial: serviços e ZoraS IA
vibeguard.html        auditoria de segurança
zapagent.html         assistente de WhatsApp (lista de espera)
precos.html           planos: Grátis, Pro, Team, API, Empresas
api.html              documentação da API pública
empresas.html         página para empresas
contacto.html         formulário (lista de espera, chave de API, empresas)
functions/api/v1/chat.js API pública autenticada por chave (POST /api/v1/chat)
tools/new-api-key.mjs  gera uma chave de API e o comando para a registar
schema.sql           tabela D1 "leads" do formulário
style.css, app.js     estilos e comportamento
favicon.svg, img/     ícone e imagens Open Graph
chat.html/css/js      chat de IA com barra lateral de conversas (inspirada no workspace Aegis; ver CRESCIMENTO.md)
functions/api/chat.js proxy seguro para Anthropic/OpenAI/Gemini (moderação, limites, bloqueio de segredos)
SEGURANCA-IA.md       medidas de segurança da IA, fontes e variáveis de ambiente
functions/api/transcribe.js transcrição de voz no servidor (OpenAI), com nomes próprios
functions/api/translate.js tradução da página inicial (DeepL, Google ou IA), só no servidor
functions/_lib/langs.js lista de idiomas aceites (partilhada)
i18n.js, i18n/*.json  idioma, deteção, RTL e dicionários do chat (escritos à mão)
functions/_lib/guard.js origem, identificador anónimo e limites partilhados
functions/api/lead.js função das Pages que recebe os pedidos do formulário
_headers              cabeçalhos de segurança e cache
.well-known/          security.txt
DNS-SEGURANCA.md      guia de DNS
```

## Desenvolvimento local

```bash
python -m http.server 8080
# abrir http://localhost:8080
```

Os cabeçalhos de `_headers` e a função `/api/lead` só funcionam nas Pages (ou com `npx wrangler pages dev .`).

Testes do proxy do chat (moderação, segredos, instruções, fallback entre fornecedores, limites), com fornecedores simulados e sem chaves:

```bash
node tests/chat.test.mjs
node tests/translate.test.mjs
node tests/api.test.mjs
node tests/site.test.mjs   # ligações, textos e formulário
```

## Idiomas e APIs

- **Interface**: `i18n.js` deteta o idioma (escolha guardada > `navigator.languages` > inglês) e põe `lang` e `dir` (`rtl` em árabe) no `<html>`. O seletor fica no cabeçalho do site e do chat.
- **Chat**: o texto vem de `i18n/<código>.json` (português é o texto original; os outros 10 foram escritos à mão pela assistente, convém uma revisão por falantes nativos). As assistentes **respondem no idioma em que escreves**, qualquer que seja, e a voz usa o idioma da interface como dica.
- **Página inicial**: PT e EN são estáticos. Nos outros idiomas o texto passa por `POST /api/translate` e fica guardado no browser. Sem nenhum fornecedor configurado, mostra-se inglês com um aviso.
- **Páginas de preços, API, empresas e contacto**: PT e EN estáticos, restantes idiomas pela mesma tradução da página inicial. `<title>` e metadados ficam só em português.
- **Chaves, só no servidor** (Cloudflare Pages > Settings > Variables, como segredos): `DEEPL_API_KEY` (as chaves gratuitas acabam em `:fx`; sem hindi), `GOOGLE_TRANSLATE_API_KEY`, e para o chat e o último recurso da tradução `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`. Ordem da tradução: DeepL, Google, modelo de IA. Cada pedido tem validação, verificação de origem e limite por minuto.
- **KV `RATE` obrigatório** (binding no projeto Pages): `/api/chat`, `/api/translate`, `/api/transcribe` e `/api/lead` guardam aí os contadores por minuto. Sem o binding respondem **503** (falham fechadas, nunca sem limite). Pedidos de browser têm de trazer um Origin válido (zorastech.com, ou localhost em desenvolvimento), senão 403; sem CF-Connecting-IP respondem 400 (não há identificador partilhado). O corpo é lido com limite real de tamanho (413 se exceder, mesmo em chunked): 200 KB no chat, 60 KB na tradução, 20 KB no contacto e ~5 MB no áudio.
- Não há chaves no cliente nem no repositório. Os testes usam fornecedores simulados: o comportamento com chaves reais ainda tem de ser confirmado após configurar as variáveis.

## API pública e planos

- `POST /api/v1/chat` (documentada em `/api.html`) usa a mesma lógica do chat (`handle()` em `functions/api/chat.js`), com `Authorization: Bearer zs_…`, sem verificação de origem (só servidor a servidor, sem CORS) e limite por minuto **por chave**.
- As chaves vivem num namespace KV com o binding `API_KEYS`: a chave é `sha256(chave)` (primeiros 32 hex) e o valor `{"name","rpm","revoked","created"}`. O texto da chave nunca é guardado. Sem o binding, a API responde 503.
- Emitir: `node tools/new-api-key.mjs "nome-do-cliente" 60` imprime a chave (mostrar uma só vez) e o comando `wrangler kv key put --binding=API_KEYS …`. Revogar: pôr `"revoked": true` no registo.
- Formulário `/contacto.html` → `POST /api/lead` → D1 (binding `LEADS`, esquema em `schema.sql`; interesses: `pro`, `team`, `api`, `empresas`, `outro`). Sem o binding, o site propõe copiar a mensagem para email.
- **Ainda não existe**: contas de utilizador, pagamentos e subscrições. Pro e Team são lista de espera e os preços em `precos.html` são previstos; a API em beta tem chaves emitidas à mão.
- Escolha de modelo por assistente: `ANTHROPIC_MODEL_CODIGO`, `OPENAI_MODEL_MERCADO`, etc. (ver `CRESCIMENTO.md`).
- **Redirecionamentos**: o ficheiro `_redirects` envia com 301 as páginas antigas (`/lancamento`, `/5-falhas-apps-ia`, `/termux/*`) para a página inicial ou o VibeGuard.

## Abrir a ZoraS IA

O chat e a API estão no código, mas as páginas apresentam-nos como «em preparação». Antes de mudar esses textos, configura no projeto das Pages:

1. KV com o binding `RATE` (sem ele, o chat e o formulário respondem 503);
2. uma chave de um fornecedor de IA e `SAFETY_SALT`;
3. KV `API_KEYS`, se a API abrir;
4. D1 com o binding `LEADS` e o `schema.sql` aplicado, para guardar os pedidos do formulário. Até lá, o formulário prepara uma mensagem para enviar por email.

## Publicar

`git push` na branch `main`. As Cloudflare Pages publicam sozinhas.

## Cuidado

O `_headers` é o que aplica a segurança nas Pages. Não o apagues. A CSP bloqueia estilos e scripts inline: usa sempre ficheiros externos.
