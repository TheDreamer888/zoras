// Travão de gastos do Workers AI. Cada chamada conta antes de sair, e acerta-se no fim com o consumo que a Cloudflare indica.
// Aos SOFT o chat fecha para conversas normais; daí até HARD só responde a quem pareça estar em perigo. Acima de HARD nada chama a IA.
// O grátis são 10 000 por dia e por conta: a folga serve para os outros projetos da mesma conta. O dia muda à meia-noite UTC, como na Cloudflare.
// Com a base de dados "DB" (D1) a conta é exata; sem ela usa o KV "RATE", que é aproximado quando há muitas pessoas ao mesmo tempo.
const SOFT = 8000, HARD = 9000;
const PRICE = { "@cf/google/gemma-4-26b-a4b-it": [9091, 27273], "@cf/openai/gpt-oss-120b": [31818, 68182] }; // neurons por milhão de tokens: entrada, saída
const OTHER = [60000, 120000]; // modelo desconhecido: conta por cima
const IMAGE = 60, MINUTE = 46.63, FAR = 400; // imagem 1024×1024 em 4 passos; minuto de áudio; tokens de saída contados à partida

const today = () => new Date().toISOString().slice(0, 10);
export const limits = (env) => { const s = parseInt(env.NEURONS_DAY, 10); const soft = s > 0 ? s : SOFT; return { soft, hard: s > 0 ? Math.round(s * HARD / SOFT) : HARD }; };

export async function add(env, n) {
  if (env.DB) {
    const r = await env.DB.prepare("INSERT INTO gasto (dia, n) VALUES (?1, ?2) ON CONFLICT (dia) DO UPDATE SET n = n + ?2 RETURNING n").bind(today(), n).first();
    return Number(r.n);
  }
  const key = "neurons:" + today(), total = parseFloat((await env.RATE.get(key)) || "0") + n;
  await env.RATE.put(key, String(total), { expirationTtl: 180000 });
  return total;
}
// Quantas mensagens houve hoje: com o consumo dá o custo médio de cada uma. Só números, nada sobre quem escreveu ou o quê.
export const message = (env) => (env.DB ? env.DB.prepare("INSERT INTO mensagens (dia, n) VALUES (?1, 1) ON CONFLICT (dia) DO UPDATE SET n = n + 1").bind(today()).first().catch(() => {}) : Promise.resolve());
export async function spentToday(env) {
  if (env.DB) return Number((await env.DB.prepare("SELECT n FROM gasto WHERE dia = ?1").bind(today()).first())?.n || 0);
  return parseFloat((await env.RATE.get("neurons:" + today())) || "0");
}

const size = (messages) => messages.reduce((n, m) => n + (typeof m.content === "string" ? m.content.length / 3 : JSON.stringify(m.content || "").length > 20000 ? 3000 : 800) + 8, 0); // uma imagem conta como texto longo
export function estimate(model, body) {
  if (body.audio) return (body.audio.length * 0.75 / 4000 / 60) * MINUTE; // pior caso: áudio muito comprimido
  if (!body.messages) return IMAGE;
  const [i, o] = PRICE[model] || OTHER, tools = body.tools ? JSON.stringify(body.tools).length / 3 : 0;
  return ((size(body.messages) + tools) * i + Math.min(body.max_tokens || body.max_completion_tokens || FAR, FAR) * o) / 1e6;
}
export function real(model, d) {
  const u = d?.usage, s = d?.transcription_info?.duration;
  if (typeof s === "number") return (s / 60) * MINUTE;
  if (typeof u?.neurons === "number" && u.neurons > 0) return u.neurons;
  if (!u?.prompt_tokens) return null;
  const [i, o] = PRICE[model] || OTHER;
  return (u.prompt_tokens * i + (u.completion_tokens || 0) * o) / 1e6;
}
const over = () => new Error("daily free allocation (travão de gastos)"); // o chat já sabe explicar este erro à pessoa

export function brake(env) {
  if (!env.AI || !env.RATE || env.AI.travao) return env;
  const { hard } = limits(env);
  const run = async (model, body, ...rest) => {
    const guess = estimate(model, body);
    if (await add(env, guess) > hard) { await add(env, -guess).catch(() => {}); throw over(); } // se a conta falhar, a chamada não sai
    let r;
    try { r = await env.AI.run(model, body, ...rest); } catch (e) { await add(env, -guess).catch(() => {}); throw e; }
    const settle = (d) => { const x = real(model, d); return x === null ? undefined : add(env, x - guess).catch(() => {}); };
    if (!(r instanceof ReadableStream)) { await settle(r); return r; }
    // Em streaming o consumo vem numa das últimas linhas
    const dec = new TextDecoder(); let tail = "";
    return r.pipeThrough(new TransformStream({
      transform(x, c) { tail = (tail + dec.decode(x, { stream: true })).slice(-6000); c.enqueue(x); },
      async flush() {
        let best = null;
        for (const l of tail.split("\n")) { if (!l.startsWith("data: {")) continue; try { const d = JSON.parse(l.slice(6)); if (real(model, d) !== null) best = d; } catch { /* linha cortada */ } }
        await settle(best);
      },
    }));
  };
  return { ...env, AI: { run, travao: true } };
}

// Só para quando a IA já não pode ler a mensagem: sinais diretos de perigo, para a ajuda aparecer na mesma. Pode falhar; é a última rede.
export const DANGER_RE = /suic[ií]d|suizid|selbstmord|zelfmoord|samob[oó]j|самоуб|покончить с собой|انتحار|自杀|自殺|死にたい|자살|आत्महत्या|matar-?me|me matar|kill(?:ing)? myself|end my life|quero morrer|want to die|quiero morir|matarme|veux mourir|me tuer|will sterben|mich umbringen|voglio morire|uccidermi|хочу умереть|想死|मरना चाहत/i;
