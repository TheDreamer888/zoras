# Chat IA e crescimento

> Notas baseadas em práticas conhecidas de produto e crescimento, não em pesquisa web em tempo real. Valida cada ponto com dados teus.

## Chat (`/chat.html` + `functions/api/chat.js`)

- **Modos:** Conversa, Programação, Mercado, Opinião. Cada um tem prompt de sistema próprio e ordem de fornecedores (Anthropic, OpenAI, Gemini) com *fallback* automático.
- **Segurança:** chaves só no servidor (segredos das Pages); verificação de `Origin`; limites de tamanho e de mensagens; rate limit por IP (KV `RATE`, opcional); respostas renderizadas só com `textContent` (sem `innerHTML`, compatível com a CSP); histórico só em `localStorage`.
- **Configurar** (Pages → Settings → Variables and Secrets): `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY` (basta uma). Opcional: `ANTHROPIC_MODEL`, `OPENAI_MODEL`, `GEMINI_MODEL` (todos os assistentes), com variantes por assistente que têm prioridade, p. ex. `ANTHROPIC_MODEL_CODIGO`, `OPENAI_MODEL_MERCADO` (sufixos `_GERAL`, `_CODIGO`, `_MERCADO`, `_OPINIAO`), e um KV chamado `RATE`.
- **Custos:** sem rate limit e sem teto de gastos no fornecedor, um abuso gera fatura. Define limites mensais em cada fornecedor.
- **Limitações atuais:** *streaming* em beta (opção nas Definições, por validar com chaves reais), sem contas, sem pesquisa web, sem memória entre dispositivos.

## O que falta para "bombar"

1. **Proposta clara e estreita.** "Mais um ChatGPT" não vence. Escolhe um nicho onde já tens credibilidade (segurança de código feito com IA) e faz o chat ser o melhor aí.
2. **Streaming** das respostas: sensação de velocidade é decisiva.
3. **Contas + histórico + quota gratuita** (Cloudflare D1 já está em uso): sem isto não há retenção nem monetização.
4. **Pesquisa web com fontes citadas** para o modo Mercado; sem dados atuais, análise de mercado é fraca.
5. **Partilha de conversas** por link público (cada link é uma página indexável e um canal de aquisição).
6. **Funil grátis → pago:** o chat grátis traz o utilizador; a lista de espera Pro/Team e a API por chave convertem. Falta construir contas e pagamentos (ver README).
7. **Prova social:** testemunhos reais, casos, números verificáveis. Não inventar.
8. **Distribuição:** Product Hunt, Hacker News (Show HN), Reddit de nicho, comunidades PT de programação, LinkedIn/X com demos curtas em vídeo, artigos técnicos.
9. **SEO de conteúdo:** uma página por problema ("como saber se a chave de API está exposta"), com o chat como ferramenta embutida.
10. **Medição** sem cookies (ex.: Cloudflare Web Analytics) para ver o funil visita → chat → pedido.
11. **RGPD:** política de privacidade, aviso de que as mensagens são enviadas a fornecedores de IA, e retenção definida.

## Porque o ChatGPT e o Claude são famosos (e o que aplicámos)

Fontes: análises de produto (osborne.vc "Why AI works", Leaderonomics), o artigo da Anthropic sobre Constitutional AI e as páginas de segurança e Model Spec da OpenAI. São leituras, não dados internos das empresas.

| Fator | O que fazem | O que a ZoraS fez |
|---|---|---|
| Zero fricção | Caixa de texto vazia, sem conta, resposta em segundos | Chat sem conta, sugestões clicáveis, `?modo=` em ligações diretas |
| Identidade própria | Um nome, uma voz | Zora, Forja, Bússola e Atena, cada uma com função e prompt próprios |
| Confiança por transparência | Publicam regras de comportamento (Model Spec, constituição do Claude) | `SEGURANCA-IA.md`, avisos de privacidade no chat |
| Segurança como produto | Moderação, recusas explicadas, relatórios públicos de risco | Moderação, bloqueio de segredos, strikes, `safety_identifier`, anti-injeção |
| Tentativa sem custo | Regenerar, editar, ramificar, parar | Regenerar, ramificar, editar noutro ramo, Parar (cancela e devolve o texto) |
| Posicionamento estreito | O Claude cresceu em código e análise antes de ser generalista | Forja e segurança de código, a servir também a API e as empresas |
| Memória e personalização | Sensação de ser reconhecido | Histórico local; memória entre dispositivos exige contas (ainda não existe) |

Não copiámos a bajulação sistemática ("ótima pergunta!") que essas análises apontam como motor de retenção: as regras da Zora pedem verdade útil em vez de elogio fácil.

Ainda em falta: *streaming*, contas, pesquisa web com fontes e partilha de conversas (ver lista abaixo).