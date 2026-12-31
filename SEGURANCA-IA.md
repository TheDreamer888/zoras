# Segurança da IA na ZoraS

O que protege o chat, o que não protege e o que fazer quando algo corre mal. Atualizado a 2026-12-31.

## Medidas

| Risco | O que existe | Onde |
|---|---|---|
| Ordens escondidas em ficheiros | O texto vai entre marcas com código aleatório e é tratado como dados. Caracteres invisíveis são retirados. | `chat.js` (`wrapFile`), `functions/api/chat.js` |
| Pedidos perigosos | Um filtro classifica o pedido e as duas mensagens anteriores da pessoa: segue, apoio ou bloquear. 3 bloqueios numa hora suspendem o acesso. | `screen` |
| Pessoa em risco | Não é bloqueada nem castigada. A IA responde com cuidado e o site mostra 1411 e 112, mesmo que o modelo falhe. | `SUPPORT`, `helpCard` |
| Respostas perigosas | Verificadas no fim e trocadas por uma recusa. Em tempo real, o texto já pode ter sido visto antes da troca. | `flagged` |
| Segredos e cartões | Chaves, tokens e números de cartão são recusados antes de seguirem para a IA. | `SECRET_RE`, `hasCard` |
| Ações indevidas | A IA não tem ferramentas, contas, pagamentos nem internet. | desenho |
| Código na resposta | Desenhada só com `textContent`. CSP sem scripts nem estilos inline. | `render`, `_headers` |
| Gasto e abuso | 20 pedidos por minuto e 80 por dia por pessoa. Com chaves pagas, 500 respostas por dia no total. | `overLimit`, `overBudget` |
| Transparência | Aviso de IA antes da primeira mensagem, nome do modelo em cada resposta, marca legível por máquina (`X-AI-Generated`, `ai: true`, `data-ai-generated`, exportações). | |
| Privacidade | Histórico só no dispositivo. PDF e ficheiros lidos no dispositivo. O IP só é usado como código com sal. | `privacidade.html` |

## Modelos e bibliotecas

| O quê | Para quê | Origem |
|---|---|---|
| `@cf/google/gemma-4-26b-a4b-it` | conversa, imagens, filtros | Workers AI |
| `@cf/openai/gpt-oss-120b` | Forja, segunda opinião | Workers AI |
| `@cf/openai/whisper-large-v3-turbo` | voz para texto | Workers AI |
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
| `SAFETY_SALT` | sal do identificador. Sem ele o código do IP é fraco |

## Se algo correr mal

1. Pausar: `CHAT_OFF=1` nas variáveis das Cloudflare Pages e publicar de novo.
2. Se uma chave escapou, revogá-la no fornecedor antes de tudo o resto.
3. Guardar o que aconteceu: hora, assistente, modelo, texto denunciado.
4. Corrigir, juntar um teste que falhe sem a correção e publicar.
5. Se houver dados pessoais envolvidos, ver as regras da CNPD. O RGPD dá, em regra, 72 horas para notificar.

## O que foi testado

- `node --test tests/*.test.mjs`: com IA simulada.
- Com os modelos reais, a 2026-12-31: filtro de pedidos 16 em 16, filtro de respostas 8 em 8, 6 tentativas de manipulação em cada um dos 2 modelos, todas resistidas. São amostras pequenas, escritas por quem fez o filtro. Não provam que seja infalível.

## Limitações

- Nenhuma defesa elimina a injeção de instruções.
- Os filtros usam um modelo que também erra. Num texto longo só veem o início e o fim.
- As imagens não passam pelo filtro.
- Os contadores no KV são aproximados: pedidos ao mesmo tempo podem passar um pouco do limite.
- O detetor de segredos e cartões não apanha tudo.
- Não houve auditoria externa nem revisão jurídica.
- Anthropic, OpenAI e Gemini só foram testados com respostas simuladas.

## Fontes

OWASP Top 10 for LLM Applications 2026, Anthropic (mitigate jailbreaks), OpenAI (safety best practices), Microsoft (defend against indirect prompt injection), Google SAIF, NIST AI 600-1, Regulamento Europeu da IA (artigo 50.º).
