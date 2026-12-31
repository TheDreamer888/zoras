# ZoraS

Chat de IA grátis, sem conta e sem anúncios: https://zorastech.com. O chat é a página inicial.

## O que faz

- Quatro assistentes: Zora (conversa), Forja (programação), Bússola (mercado) e Atena (opinião).
- A assistente certa acende sozinha conforme o objetivo da mensagem. Se a pessoa escolher uma, fica essa.
- Pensa mais nas perguntas difíceis e faz contas, datas e contagens com ferramentas exatas.
- «Há um erro»: refaz o raciocínio, corrige-se ou mantém a resposta, e propõe uma lição que a pessoa pode guardar.
- Fontes da Wikipédia, opcionais, pedidas pelo navegador da pessoa.
- Plugins que se ligam e desligam: calculadora, calendário, contador, gráficos, câmbio (Frankfurter), meteorologia (MET Norway), DNS (Cloudflare), Wikipédia e voz.
- Agentes: 8 prontos em «Explorar» e agentes próprios, com nome, luz, instruções, ferramentas e skill. Cada assistente pode ter outro nome, ou todas o mesmo.
- Cria imagens (FLUX), lê páginas cujo endereço a pessoa escreveu e executa JavaScript e HTML num espaço isolado.
- Conversa por voz: ouve, percebe quando a pessoa acaba, responde a falar e volta a ouvir.
- Bíblia: cita o texto verdadeiro (20 traduções livres ou de domínio público; créditos em `biblia/LICENCA.txt`). Nos idiomas sem tradução usa a inglesa e di-lo.
- Skills: modos de trabalhar prontos ou criados pela pessoa. Abrem com `/` no chat.
- Gráficos na conversa e no painel de uso.
- Definições em separadores, com o estado real das ligações do servidor.
- Compara a resposta com a de outro modelo, lado a lado.
- Lê imagens, ficheiros de texto e PDF (o PDF é lido no dispositivo). As imagens não ficam guardadas.
- Conversa temporária, procurar, editar, regenerar, ouvir e exportar.
- O histórico fica só no dispositivo. 40 idiomas à escolha para a conversa, a voz e o microfone. A interface está completa em português e inglês; nos outros há textos ainda em inglês, e o site avisa. Instala-se como app.

Não pesquisa na internet em geral e não lê PDF digitalizados.

## Estrutura

```
index.html, chat.css, chat.js   o chat
privacidade.html, texto.css      privacidade e segurança
vendor/pdfjs/                   PDF.js da Mozilla, só carrega com um PDF
style.css, fonts/               cores, luz por assistente e letra (Hanken Grotesk, licença OFL)
i18n.js, i18n/                  idiomas
functions/api/chat.js           servidor do chat (POST /api/chat)
functions/api/v1/chat.js        API por chave (fechada sem o KV API_KEYS)
painel.js, painel.css           definições, plugins, skills, uso e ligações
sandbox.html                    onde corre o código (CSP própria em `_headers`)
functions/_lib/imagem.js        criação de imagens, com filtro e marca de IA
voz.js                          ouvir respostas e conversar por voz
functions/api/speak.js          voz da ElevenLabs
biblia/                         texto bíblico, um ficheiro por livro
graficos.js                     gráficos em SVG
functions/api/status.js         o que está ligado (só sim ou não)
functions/api/transcribe.js     voz para texto (Whisper do Workers AI ou OpenAI; se falhar, ditado do navegador)
functions/_lib/                 origem, limites, idiomas e ferramentas exatas (tools.js)
_headers, _redirects            segurança (CSP) e endereços antigos
```

## Configurar nas Cloudflare Pages

| Nome | Tipo | Para quê |
|---|---|---|
| `AI` | binding Workers AI | os modelos (obrigatório, se não houver chaves externas) |
| `RATE` | binding KV | limites por pessoa (obrigatório: sem ele o chat responde 503) |
| `SAFETY_SALT` | segredo | texto aleatório que protege o identificador de cada pessoa (obrigatório: sem ele o chat responde 503) |
| `DAY_LIMIT` | variável, opcional | mensagens por pessoa e por dia (80 por omissão) |
| `CHAT_OFF` | variável, opcional | `1` pausa o chat |
| `GLOBAL_DAY_LIMIT` | variável, opcional | respostas por dia no total, só com chaves pagas (500 por omissão) |
| `FILTER_STRICT` | variável, opcional | `1` recusa quando o filtro falha |
| `ELEVENLABS_API_KEY` | segredo, opcional | voz da ElevenLabs. Criar a chave só com a permissão `text_to_speech` e com limite de créditos. O plano grátis deles não permite uso comercial |
| `ELEVENLABS_VOICE_ID` | variável, opcional | outra voz (por omissão, Sofia, de Portugal) |
| `VOICE_DAY_LIMIT`, `VOICE_MONTH_CHARS` | variáveis, opcionais | leituras por pessoa e dia (10) e caracteres por mês no total (15000) |
| `IMAGE_DAY_LIMIT` | variável, opcional | imagens por pessoa e por dia (8 por omissão) |
| `WORKERS_MODEL`, `WORKERS_MODEL_2` | variáveis, opcionais | trocar os modelos |
| `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY` | segredos, opcionais | se existirem, têm prioridade sobre o Workers AI |

O Workers AI dá 10 000 «neurons» grátis por dia e por conta. No plano Workers Free a IA para no limite; **no Workers Paid o que passar é cobrado**. Por isso o ZoraS tem um travão próprio (`functions/_lib/gasto.js`):

- aos 8 000 o chat fecha para conversas normais e volta à meia-noite UTC;
- entre 8 000 e 9 000 só responde a quem pareça estar em perigo;
- acima de 9 000 não chama a IA; a ajuda continua a aparecer se a mensagem tiver sinais diretos de perigo.

Conta exata com uma base de dados D1 ligada como `DB`: `CREATE TABLE gasto (dia TEXT PRIMARY KEY, n REAL NOT NULL)`. A tabela `CREATE TABLE mensagens (dia TEXT PRIMARY KEY, n INTEGER NOT NULL)` conta as mensagens do dia, para saber o custo médio de cada uma. Sem a base de dados usa o KV `RATE`, que é aproximado. `NEURONS_DAY` muda o limite. O travão só vê o consumo do ZoraS, não o de outros projetos da mesma conta.

## Serviços externos

Nenhum precisa de chave. O servidor só fala com estes endereços, escritos no código.

| Serviço | Para quê | Se falhar |
|---|---|---|
| `api.frankfurter.dev` | câmbio | a IA diz que não conseguiu consultar |
| `api.met.no` | meteorologia (dados MET Norway, CC BY 4.0: manter o nome à vista) | idem |
| `cloudflare-dns.com` | DNS público | idem |
| `*.wikipedia.org` | fontes, pedidas pelo navegador da pessoa | responde sem fontes |

## DNS

Para o site abrir, o domínio só precisa de estar ligado ao projeto nas Cloudflare Pages. Os registos de proteção estão em `DNS-SEGURANCA.md`. No chat, em Definições, «Ligações e DNS» verifica qualquer domínio.

## Testes

```bash
node --test tests/*.test.mjs
```

Com a IA real, contra um site publicado (gasta cerca de 30 mensagens da quota do dia):

```bash
node avaliacao/avaliar.mjs https://zoras-teste.pages.dev
```

A 2026-12-31 acertou 29 de 29, com metade das respostas a começar em 1,4 s ou menos. Demora cerca de 5 minutos. A IA varia de uma vez para a outra. Corre-a antes de publicar uma versão nova.

As medidas de segurança e o que fazer num incidente estão em `SEGURANCA-IA.md`.

## Cuidado

A CSP do `_headers` bloqueia estilos e scripts inline: usa sempre ficheiros externos. Nunca ponhas chaves no código.
