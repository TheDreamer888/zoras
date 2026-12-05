# ZoraS

Site estático da ZoraS — auditoria de segurança (**VibeGuard**) e assistentes de WhatsApp (**ZapAgent**). Publicado em <https://zorastech.com> nas Cloudflare Pages.

## Características

- HTML/CSS/JS puros, sem build nem dependências.
- Bilingue (PT/EN) com preferência guardada; modo claro/escuro automático.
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
```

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
