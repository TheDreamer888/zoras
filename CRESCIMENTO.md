# Chat IA e crescimento

> Notas baseadas em práticas conhecidas de produto e crescimento, não em pesquisa web em tempo real. Valida cada ponto com dados teus.

## Chat (`/chat.html` + `functions/api/chat.js`)

- **Modos:** Conversa, Programação, Mercado, Opinião. Cada um tem prompt de sistema próprio e ordem de fornecedores (Anthropic, OpenAI, Gemini) com *fallback* automático.
- **Segurança:** chaves só no servidor (segredos das Pages); verificação de `Origin`; limites de tamanho e de mensagens; rate limit por IP (KV `RATE`, opcional); respostas renderizadas só com `textContent` (sem `innerHTML`, compatível com a CSP); histórico só em `localStorage`.
- **Configurar** (Pages → Settings → Variables and Secrets): `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY` (basta uma). Opcional: `ANTHROPIC_MODEL`, `OPENAI_MODEL`, `GEMINI_MODEL` e um KV chamado `RATE`.
- **Custos:** sem rate limit e sem teto de gastos no fornecedor, um abuso gera fatura. Define limites mensais em cada fornecedor.
- **Limitações atuais:** resposta completa (sem *streaming*), sem contas, sem pesquisa web, sem memória entre dispositivos.

## O que falta para "bombar"

1. **Proposta clara e estreita.** "Mais um ChatGPT" não vence. Escolhe um nicho onde já tens credibilidade (segurança de código feito com IA) e faz o chat ser o melhor aí.
2. **Streaming** das respostas: sensação de velocidade é decisiva.
3. **Contas + histórico + quota gratuita** (Cloudflare D1 já está em uso): sem isto não há retenção nem monetização.
4. **Pesquisa web com fontes citadas** para o modo Mercado; sem dados atuais, análise de mercado é fraca.
5. **Partilha de conversas** por link público (cada link é uma página indexável e um canal de aquisição).
6. **Ferramenta gratuita que vende o serviço:** "cola o teu código e vê 3 falhas" → CTA para a auditoria VibeGuard de 24,90 €.
7. **Prova social:** testemunhos reais, casos, números verificáveis. Não inventar.
8. **Distribuição:** Product Hunt, Hacker News (Show HN), Reddit de nicho, comunidades PT de programação, LinkedIn/X com demos curtas em vídeo, artigos técnicos (já existe `5-falhas-apps-ia`).
9. **SEO de conteúdo:** uma página por problema ("como saber se a chave de API está exposta"), com o chat como ferramenta embutida.
10. **Medição** sem cookies (ex.: Cloudflare Web Analytics) para ver o funil visita → chat → pedido.
11. **RGPD:** política de privacidade, aviso de que as mensagens são enviadas a fornecedores de IA, e retenção definida.
