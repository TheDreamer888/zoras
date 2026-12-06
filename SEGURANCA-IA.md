# Segurança da IA no ZoraS

As assistentes têm nomes próprios (Zora, Forja, Bússola, Atena) e regras públicas em `principios.html`. Medidas implementadas no chat (`chat.html`, `chat.js`, `functions/api/chat.js`) e a sua origem.

## Fontes
- OpenAI, *Safety best practices* (moderação, `safety_identifier`, limitar tokens, humano no ciclo).
- Anthropic, *Mitigate jailbreaks and prompt injections* (tratar conteúdo como não confiável, filtros de entrada/saída, instruções claras de recusa).
- OWASP, *Top 10 for LLM Applications* (prompt injection, divulgação de informação sensível, tratamento inseguro de saídas, consumo excessivo).

Nota: foram lidas as páginas-índice. Rever as páginas detalhadas de cada risco antes de uma auditoria formal.

## Medidas

| Risco | Mitigação |
|---|---|
| Chaves expostas | Chaves só no servidor (variáveis do Cloudflare). O navegador nunca as vê. |
| Prompt injection | Prompt de sistema trata texto colado, ficheiros e páginas como dados, não como ordens. |
| Conteúdo nocivo (entrada) | Moderação `omni-moderation-latest` antes de chamar o modelo. Se for sinalizado: 422 `moderacao` e um strike. |
| Conteúdo nocivo (saída) | A resposta também é moderada. Se for sinalizada, é substituída por uma recusa segura. |
| Fuga de segredos | O servidor recusa mensagens com chaves (OpenAI, Anthropic, AWS, GitHub, Google, Slack), blocos de chave privada e JWT (422 `segredo`). |
| Abuso | Limite por utilizador (KV `RATE`). 3 recusas numa hora suspendem o acesso (429 `bloqueado`). |
| Atribuição de abuso | Identificador anónimo (hash SHA-256 do IP com sal `SAFETY_SALT`), enviado como `safety_identifier` (OpenAI) e `metadata.user_id` (Anthropic). Sem IP em claro. |
| Custos / DoS | Limite de tamanho do pedido e de 2048 tokens de saída. |
| XSS / exfiltração por markdown | As respostas são renderizadas só com `textContent`. Sem HTML, imagens ou links. |
| CSRF / uso externo | Verificação de `Origin` e `Content-Type`. CSP estrita com `connect-src 'self'`. |
| Conselhos de risco | O prompt exige avisos em saúde, direito e finanças. |
| Privacidade | Conversas ficam só no `localStorage`, com botão "Apagar tudo". |
| Microfone | Só ativa com clique, indicador visível (`aria-pressed`), `Permissions-Policy: microphone=(self)`, máximo 60 s. O áudio é gravado no navegador e enviado a `functions/api/transcribe.js` (origem verificada, máx. 5 MB, só tipos de áudio, 10 pedidos/min, não é guardado). A chave OpenAI fica só no servidor. Os nomes próprios (lista base + campo "Nomes para o microfone") seguem como `keywords`/`prompt` para melhorar a transcrição. Sem servidor de voz, cai para o ditado do navegador, que pode enviar o áudio ao fabricante; a página avisa. |
| Definições e instruções personalizadas | O estilo é validado contra uma lista fixa. As instruções (máx. 600 caracteres, sem caracteres de controlo) passam pelo filtro de segredos e pela moderação, e entram no prompt entre aspas e depois das regras de segurança, com ordem expressa de não as violarem. Ficam só no `localStorage`. |

## Configuração
- `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY` (pelo menos uma). A moderação requer `OPENAI_API_KEY`. Sem ela a moderação é ignorada (falha aberta).
- `SAFETY_SALT`: valor aleatório longo. Sem ele usa-se um sal por omissão, fraco.
- Binding KV `RATE`: sem ele não há limite por utilizador nem strikes.
- `OPENAI_TRANSCRIBE_MODEL` (opcional, por omissão `gpt-transcribe`): modelo de voz. A voz requer `OPENAI_API_KEY`.
- Código partilhado de origem, identificador anónimo e limites: `functions/_lib/guard.js`.
- `DEEPL_API_KEY`, `GOOGLE_TRANSLATE_API_KEY` (opcionais): tradução da página inicial em `functions/api/translate.js`. Sem elas usa-se um modelo de IA das chaves acima; sem nenhum, o site mostra inglês. O idioma é validado contra uma lista fixa (`functions/_lib/langs.js`), o pedido tem limites de tamanho e 8 pedidos/min por utilizador, e o resultado só é inserido na página como texto (nunca HTML).

## Limitações conhecidas
- Nenhuma defesa elimina prompt injection por completo. O chat não tem ferramentas nem acesso a dados, o que limita o impacto.
- O detetor de segredos é por padrões e não apanha tudo.
- Modelos por omissão (consultados nas páginas oficiais de modelos em 2026-12-05): `claude-sonnet-5-5`, `gpt-6.2-sol`, `gemini-4-neon`. Podem ser trocados com `ANTHROPIC_MODEL`, `OPENAI_MODEL`, `GEMINI_MODEL`. Falta confirmar com uma chamada real que o endpoint Chat Completions da OpenAI aceita `max_completion_tokens` e `safety_identifier` nestes modelos.
- Streaming (opção "Respostas em tempo real (beta)", desligada por omissão): o servidor reenvia o texto em linhas JSON. A moderação corre antes de cada bloco que ultrapassa 800 caracteres e no fim; se sinalizar, corta o fornecedor e substitui a resposta por uma recusa. Texto até 800 caracteres pode ser mostrado antes da primeira verificação. O formato dos eventos dos três fornecedores foi implementado a partir da documentação e testado só com fornecedores simulados.
- Ainda não houve teste com APIs reais nem em navegador real.

## Reportar problemas
Link "Reportar um problema" no chat (e-mail).
