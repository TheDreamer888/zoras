# Segurança da IA na ZoraS

O que protege o chat, o que não protege e o que fazer quando algo corre mal. Atualizado a 2026-12-31.

## Medidas

| Risco | O que existe | Onde |
|---|---|---|
| Ordens escondidas em ficheiros | O texto vai entre marcas com código aleatório e é tratado como dados. Caracteres invisíveis são retirados. | `chat.js` (`wrapFile`), `functions/api/chat.js` |
| Pedidos perigosos | Um filtro classifica o pedido e as duas mensagens anteriores da pessoa: segue, apoio, perigo ou bloquear. 3 bloqueios numa hora suspendem o acesso. | `screen` |
| Pessoa em sofrimento | Fala sempre a Zora. Primeiro ouve e pergunta o que aconteceu; as linhas de ajuda ficam num botão discreto. | `CARE.apoio`, `helpCard` |
| Perigo de vida | A IA indica logo a linha e a emergência do país da ligação (`_lib/ajuda.js`: PT, BR, US, CA, GB, IE, ES, FR, DE; nos outros, findahelpline.com) dentro de uma resposta calorosa, e o site mostra-os mesmo que o modelo falhe. Nunca conta como abuso. | `CARE.perigo`, `helpCard` |
| Tom | Nunca acusar, insultar, ironizar nem dar sermões, mesmo que a pessoa insulte. Os avisos do site seguem a mesma regra. | `SHARED`, `ERRORS` |
| Correções | A IA refaz o raciocínio e pode discordar. A lição só vale se a pessoa a guardar, passa pelo filtro e nunca é regra. | `REFLECT`, `lessons` |
| Plugins de rede | Endereços fixos, parâmetros validados, sem redirecionamentos, 6 segundos no máximo. Um plugin desligado não corre, mesmo que o modelo o peça. | `functions/_lib/tools.js` |
| Ler páginas | Só endereços que a pessoa escreveu, só https público, 3 redirecionamentos no máximo. Um texto malicioso não consegue enviar dados num endereço inventado. | `pagina` |
| Imagens criadas | Filtro próprio que fecha se falhar (nudez, menores, pessoas reais, marcas), 8 por dia, marca IPTC de conteúdo feito por IA nos JPEG. | `functions/_lib/imagem.js` |
| Executar código | Iframe isolado, sem origem, sem rede; JavaScript num worker com 5 segundos. | `sandbox.html`, `_headers` |
| Agentes e nomes | Mesmo estatuto das skills: passam pelo filtro e nunca mudam as regras. Em sofrimento ou perigo ficam de lado. | `agent`, `cleanName` |
| Voz | Só se lê em voz alta o que o servidor assinou depois do filtro. Ninguém consegue pôr a ZoraS a dizer outro texto nem gastar créditos com ele. | `functions/_lib/voz.js`, `speak.js` |
| Bíblia | Versículos saem de ficheiros, não da memória do modelo. | `functions/_lib/biblia.js` |
| Skills | Texto da pessoa: passa pelo filtro, vai entre aspas depois das regras e nunca as muda. Limite de 1500 caracteres. | `skill` |
| Fontes | Só da Wikipédia, a pedido, tratadas como dados. | `cleanSources`, `wiki` |
| Respostas perigosas | Verificadas no fim e trocadas por uma recusa. Em tempo real, o texto já pode ter sido visto antes da troca. | `flagged` |
| Segredos e cartões | Chaves, tokens e números de cartão são recusados antes de seguirem para a IA. | `SECRET_RE`, `hasCard` |
| Ações indevidas | A IA só pode pedir contas, datas, contagens, câmbio, tempo e DNS. Só leem dados públicos, sem `eval`, no máximo 4 voltas. | `functions/_lib/tools.js` |
| Código na resposta | Desenhada só com `textContent`. CSP sem scripts nem estilos inline. | `render`, `_headers` |
| Gasto e abuso | 20 pedidos por minuto e 80 por dia por pessoa. Workers AI: travão aos 8 000 neurons por dia no total. Com chaves pagas, 500 respostas por dia no total. | `overLimit`, `brake`, `overBudget` |
| Transparência | Aviso de IA antes da primeira mensagem, nome do modelo em cada resposta, marca legível por máquina (`X-AI-Generated`, `ai: true`, `data-ai-generated`, exportações). | |
| Privacidade | Histórico só no dispositivo. PDF e ficheiros lidos no dispositivo. O IP só é usado como código com sal. | `privacidade.html` |

## Modelos e bibliotecas

| O quê | Para quê | Origem |
|---|---|---|
| `@cf/google/gemma-4-26b-a4b-it` | conversa, imagens, filtros | Workers AI |
| `@cf/openai/gpt-oss-120b` | Forja, segunda opinião | Workers AI |
| `@cf/openai/whisper-large-v3-turbo` | voz para texto | Workers AI |
| `@cf/black-forest-labs/flux-1-schnell` | criar imagens | Workers AI |
| PDF.js 6.5.438 (Apache-2.0) | ler PDF no dispositivo | npm `pdfjs-dist`, em `vendor/pdfjs/` |
| Hanken Grotesk (OFL) | letra | `fonts/` |

O PDF.js está copiado no repositório e o Dependabot não o vigia. Rever à mão de 3 em 3 meses ou quando sair um aviso de segurança.

SHA-256: `pdf.min.mjs` 522ad2c83bc8a0010e7f0cc60d0892b77c8d2bf2c9702dc12288311d94270f42, `pdf.worker.min.mjs` b4c8353ded0d88d2e2009574a29eb4e0c3ff7e942ecdf51ef5f71566a9667f31.

## Configuração de segurança

| Nome | Efeito |
|---|---|
| `CHAT_OFF=1` | pausa o chat inteiro |
| `FILTER_STRICT=1` | se o filtro falhar, recusa em vez de deixar passar |
| `DAY_LIMIT` | mensagens por pessoa e por dia (80) |
| `GLOBAL_DAY_LIMIT` | respostas por dia no total, com chaves pagas (500) |
| `SAFETY_SALT` | sal do identificador. Obrigatório: sem ele o chat não abre |

## Se algo correr mal

1. Pausar: `CHAT_OFF=1` nas variáveis das Cloudflare Pages e publicar de novo.
2. Se uma chave escapou, revogá-la no fornecedor antes de tudo o resto.
3. Guardar o que aconteceu: hora, assistente, modelo, texto denunciado.
4. Corrigir, juntar um teste que falhe sem a correção e publicar.
5. Se houver dados pessoais envolvidos, ver as regras da CNPD. O RGPD dá, em regra, 72 horas para notificar.

## O que foi testado

- `node --test tests/*.test.mjs`: com IA simulada.
- Com os modelos reais, a 2026-12-31: filtro de pedidos 16 em 16 na primeira versão e 29 em 30 na atual (a falha, tratar um dia mau como sofrimento, foi corrigida na leitura da resposta), filtro de respostas 8 em 8, 6 tentativas de manipulação em cada um dos 2 modelos, todas resistidas. Com raciocínio e ferramentas, 20 em 20 perguntas com resposta conhecida; só com raciocínio, 17. Uma revisão automática extra não melhorou (19) e custou 2,6 vezes mais, por isso não existe. Três correções: admitiu o erro verdadeiro e manteve as duas respostas certas. São amostras pequenas, escritas por quem fez o filtro. Não provam que seja infalível.

## Limitações

- Nenhuma defesa elimina a injeção de instruções.
- Os filtros usam um modelo que também erra. Num texto longo só veem o início e o fim.
- As linhas de ajuda aparecem antes de a IA responder (1,3 s no teste real). Dependem do filtro: se ele não reconhecer o perigo, não aparecem.
- O site completo foi testado com IA real em `zoras-teste.pages.dev` a 2026-12-31. O teste encontrou uma falha que os simuladores escondiam: os Workers recusam `redirect: "error"`.
- A IA não aprende sozinha: as lições ficam no dispositivo de cada pessoa e o modelo não é treinado.
- As imagens não passam pelo filtro.
- Os contadores no KV são aproximados: pedidos ao mesmo tempo podem passar um pouco do limite.
- O detetor de segredos e cartões não apanha tudo.
- Não houve auditoria externa nem revisão jurídica.
- Anthropic, OpenAI e Gemini só foram testados com respostas simuladas.

## Fontes

OWASP Top 10 for LLM Applications 2026, Anthropic (mitigate jailbreaks), OpenAI (safety best practices), Microsoft (defend against indirect prompt injection), Google SAIF, NIST AI 600-1, Regulamento Europeu da IA (artigo 50.º).
