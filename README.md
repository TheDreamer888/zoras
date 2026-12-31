# ZoraS

Chat de IA grátis, sem conta e sem anúncios: https://zorastech.com. O chat é a página inicial.

## O que faz

- Quatro assistentes: Zora (conversa), Forja (programação), Bússola (mercado) e Atena (opinião).
- A assistente certa acende sozinha conforme o objetivo da mensagem. Se a pessoa escolher uma, fica essa.
- Pensa mais nas perguntas difíceis e faz contas, datas e contagens com ferramentas exatas.
- «Há um erro»: refaz o raciocínio, corrige-se ou mantém a resposta, e propõe uma lição que a pessoa pode guardar.
- Fontes da Wikipédia, opcionais, pedidas pelo navegador da pessoa.
- Compara a resposta com a de outro modelo, lado a lado.
- Lê imagens, ficheiros de texto e PDF (o PDF é lido no dispositivo). As imagens não ficam guardadas.
- Conversa temporária, procurar, editar, regenerar, ouvir e exportar.
- O histórico fica só no dispositivo. Interface em 11 idiomas. Instala-se como app.

Não pesquisa na internet em geral, não gera imagens e não lê PDF digitalizados.

## Estrutura

```
index.html, chat.css, chat.js   o chat
privacidade.html, texto.css      privacidade e segurança
vendor/pdfjs/                   PDF.js da Mozilla, só carrega com um PDF
style.css, fonts/               cores, luz por assistente e letra (Hanken Grotesk, licença OFL)
i18n.js, i18n/                  idiomas
functions/api/chat.js           servidor do chat (POST /api/chat)
functions/api/v1/chat.js        API por chave (fechada sem o KV API_KEYS)
functions/api/transcribe.js     voz para texto (Whisper do Workers AI ou OpenAI; se falhar, ditado do navegador)
functions/_lib/                 origem, limites, idiomas e ferramentas exatas (tools.js)
_headers, _redirects            segurança (CSP) e endereços antigos
```

## Configurar nas Cloudflare Pages

| Nome | Tipo | Para quê |
|---|---|---|
| `AI` | binding Workers AI | os modelos (obrigatório, se não houver chaves externas) |
| `RATE` | binding KV | limites por pessoa (obrigatório: sem ele o chat responde 503) |
| `SAFETY_SALT` | segredo | texto aleatório que protege o identificador de cada pessoa |
| `DAY_LIMIT` | variável, opcional | mensagens por pessoa e por dia (80 por omissão) |
| `CHAT_OFF` | variável, opcional | `1` pausa o chat |
| `GLOBAL_DAY_LIMIT` | variável, opcional | respostas por dia no total, só com chaves pagas (500 por omissão) |
| `FILTER_STRICT` | variável, opcional | `1` recusa quando o filtro falha |
| `WORKERS_MODEL`, `WORKERS_MODEL_2` | variáveis, opcionais | trocar os modelos |
| `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY` | segredos, opcionais | se existirem, têm prioridade sobre o Workers AI |

O plano grátis do Workers AI dá 10 000 «neurons» por dia, partilhados por todos os visitantes. Quando acabam, o chat avisa e volta à meia-noite UTC.

## Testes

```bash
node --test tests/*.test.mjs
```

As medidas de segurança e o que fazer num incidente estão em `SEGURANCA-IA.md`.

## Cuidado

A CSP do `_headers` bloqueia estilos e scripts inline: usa sempre ficheiros externos. Nunca ponhas chaves no código.
