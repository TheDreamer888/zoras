# ZoraS

Site estático da ZoraS — auditoria de segurança (**VibeGuard**) e assistentes de WhatsApp (**ZapAgent**). Publicado em <https://zorastech.com> nas Cloudflare Pages.

## Características

- HTML/CSS/JS puros, sem build nem dependências.
- 11 idiomas: PT, EN, ES, FR, DE, IT, AR (da direita para a esquerda), ZH, JA, HI, RU. Deteção do idioma do browser, seletor no cabeçalho e escolha guardada (ver «Idiomas e APIs» abaixo).
- Modo claro/escuro automático.
- Responsivo (mobile-first), `prefers-reduced-motion`, skip link, foco visível, landmarks e `aria-live` no formulário.
- SEO: `title`/`description`, canonical, Open Graph, Twitter Card, JSON-LD, `sitemap.xml`, `robots.txt`.
- Segurança: CSP estrita, HSTS e restantes cabeçalhos em `_headers`.
- Desempenho: sem frameworks, CSS/JS pequenos, cache definida por tipo de ficheiro.
- Chat IA (`/chat`): quatro assistentes (Zora, Forja, Bússola, Atena), conversas em árvore, voz, Parar/Regenerar e **Definições** (tema, letra, tamanho, assistente por defeito, estilo de resposta, instruções personalizadas, Enter/Ctrl+Enter, respostas em tempo real (beta), exportar e repor), tudo guardado só no dispositivo. Ver `SEGURANCA-IA.md`.

## Estrutura

```
index.html            página principal
vibeguard.html        landing page VibeGuard
zapagent.html         landing page ZapAgent
lancamento.html       página de lançamento (lancamento.css)
5-falhas-apps-ia.html artigo
style.css, app.js     estilos e comportamento
favicon.svg, img/     ícone e imagens Open Graph
chat.html/css/js      chat de IA com barra lateral de conversas (inspirada no workspace Aegis; ver CRESCIMENTO.md)
functions/api/chat.js proxy seguro para Anthropic/OpenAI/Gemini (moderação, limites, bloqueio de segredos)
SEGURANCA-IA.md       medidas de segurança da IA, fontes e variáveis de ambiente
principios.html princípios públicos das assistentes (Zora, Forja, Bússola, Atena)
functions/api/transcribe.js transcrição de voz no servidor (OpenAI), com nomes próprios
functions/api/translate.js tradução da página inicial (DeepL, Google ou IA), só no servidor
functions/_lib/langs.js lista de idiomas aceites (partilhada)
i18n.js, i18n/*.json  idioma, deteção, RTL e dicionários do chat (escritos à mão)
functions/_lib/guard.js origem, identificador anónimo e limites partilhados
functions/api/lead.js função das Pages que recebe os pedidos do formulário
_headers              cabeçalhos de segurança e cache
.well-known/          security.txt
DNS-SEGURANCA.md      guia de DNS
termux/               servir a partir do telemóvel, para testes
deploy/               Dockerfile, nginx.conf e docker-compose para alojamento próprio (só estático)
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
```

## Idiomas e APIs

- **Interface**: `i18n.js` deteta o idioma (escolha guardada > `navigator.languages` > inglês) e põe `lang` e `dir` (`rtl` em árabe) no `<html>`. O seletor fica no cabeçalho do site e do chat.
- **Chat**: o texto vem de `i18n/<código>.json` (português é o texto original; os outros 10 foram escritos à mão pela assistente, convém uma revisão por falantes nativos). As assistentes **respondem no idioma em que escreves**, qualquer que seja, e a voz usa o idioma da interface como dica.
- **Página inicial**: PT e EN são estáticos. Nos outros idiomas o texto passa por `POST /api/translate` e fica guardado no browser. Sem nenhum fornecedor configurado, mostra-se inglês com um aviso.
- **Páginas de serviço** (VibeGuard, ZapAgent, lançamento, princípios, artigo), `<title>` e metadados continuam só em português.
- **Chaves, só no servidor** (Cloudflare Pages > Settings > Variables, como segredos): `DEEPL_API_KEY` (as chaves gratuitas acabam em `:fx`; sem hindi), `GOOGLE_TRANSLATE_API_KEY`, e para o chat e o último recurso da tradução `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`. Ordem da tradução: DeepL, Google, modelo de IA. Cada pedido tem validação, verificação de origem e limite por minuto (KV `RATE`).
- Não há chaves no cliente nem no repositório. Os testes usam fornecedores simulados: o comportamento com chaves reais ainda tem de ser confirmado após configurar as variáveis.

## Publicar

`git push` na branch `main`. As Cloudflare Pages publicam sozinhas.

## Alojamento próprio (Docker + Nginx)

Docker corre o site em contentor e o Nginx serve-o com os mesmos cabeçalhos do `_headers`. Vêm do Aegis, adaptados.

```bash
docker compose -f deploy/docker-compose.yml up --build
# http://127.0.0.1:8080
```

Só serve o site estático. O chat e a voz (`/api/*`) são Pages Functions e respondem 503 neste modo. Para tê-los, usa as Cloudflare Pages. Se mudares o `_headers`, atualiza também `deploy/nginx.conf`. Estes ficheiros ainda não foram testados com Docker.

## Testar no Termux

```bash
./termux/zoras-termux.sh update   # git pull + reinicia
./termux/zoras-termux.sh teste    # endereço temporário com HTTPS
```

## Cuidado

O `_headers` é o que aplica a segurança nas Pages. Não o apagues. A CSP bloqueia estilos e scripts inline: usa sempre ficheiros externos.
