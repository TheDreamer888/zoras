// Travão de gastos: conta antes de chamar a IA, acerta no fim, fecha aos 8 000 e guarda margem para quem está em perigo.
import { DatabaseSync } from "node:sqlite";
const { brake, add, spentToday, estimate, real, DANGER_RE } = await import(new URL("../functions/_lib/gasto.js", import.meta.url).href);
const { onRequestPost } = await import(new URL("../functions/api/chat.js", import.meta.url).href);
globalThis.fetch = async () => { throw new Error("sem rede"); };
let fails = 0; const t = (n, c, x) => { console.log((c ? "OK   " : "FAIL ") + n + (c ? "" : " " + JSON.stringify(x))); if (!c) fails++; };
const kv = () => { const m = new Map(); return { get: async (k) => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); } }; };
const d1 = () => { const db = new DatabaseSync(":memory:"); db.exec("CREATE TABLE gasto (dia TEXT PRIMARY KEY, n REAL NOT NULL); CREATE TABLE mensagens (dia TEXT PRIMARY KEY, n INTEGER NOT NULL)"); db.count = () => db.prepare("SELECT n FROM mensagens").get()?.n || 0; return { count: db.count, prepare: (q) => ({ bind: (...a) => ({ first: async () => db.prepare(q).get(...a) ?? null }) }) }; };
const G = "@cf/google/gemma-4-26b-a4b-it", body = { messages: [{ role: "user", content: "x".repeat(3000) }], max_tokens: 100 };

for (const [name, mk] of [["D1", () => ({ RATE: kv(), DB: d1() })], ["KV", () => ({ RATE: kv() })]]) {
  let env = mk(); t(`${name}: começa em zero`, (await spentToday(env)) === 0);
  await add(env, 100); await add(env, 50.5); t(`${name}: soma`, (await spentToday(env)) === 150.5, await spentToday(env));
  env = mk(); let n = 0; let b = brake({ ...env, AI: { run: async () => (n++, { usage: { neurons: 7 } }) } });
  await b.AI.run(G, body); t(`${name}: acerta com o consumo real`, Math.abs((await spentToday(env)) - 7) < 1e-6, await spentToday(env));
  await add(env, 8992.9); let e = ""; try { await b.AI.run(G, body); } catch (x) { e = String(x); }
  t(`${name}: acima do teto não chama a IA nem conta`, n === 1 && /daily free allocation/.test(e) && Math.abs((await spentToday(env)) - 8999.9) < 1e-6, [n, e]);
  env = mk(); b = brake({ ...env, AI: { run: async () => { throw new Error("falhou"); } } }); await b.AI.run(G, body).catch(() => {});
  t(`${name}: uma chamada falhada não conta`, Math.abs(await spentToday(env)) < 1e-6);
}
{ const env = { RATE: kv(), DB: d1() }; await add(env, 8900); let n = 0;
  const b = brake({ ...env, AI: { run: async () => (n++, await new Promise((r) => setTimeout(r, 20)), { usage: { neurons: 12 } }) } });
  await Promise.all(Array.from({ length: 60 }, () => b.AI.run(G, body).catch(() => {}))); const s = await spentToday(env);
  t("60 pedidos ao mesmo tempo não passam o teto", n > 0 && n < 60 && s <= 9000, [n, s]); }
{ const env = { RATE: kv(), DB: d1() }, enc = new TextEncoder(), b = brake({ ...env, AI: { run: async () => new ReadableStream({ start(c) { c.enqueue(enc.encode('data: {"choices":[{"delta":{"content":"olá"}}]}\n\ndata: {"choices":[],"usage":{"prompt_to')); c.enqueue(enc.encode('kens":1000,"completion_tokens":1000}}\n\ndata: [DONE]\n\n')); c.close(); } }) } });
  const txt = await new Response(await b.AI.run(G, { ...body, stream: true })).text(); t("streaming: texto intacto e consumo certo", txt.includes("olá") && txt.endsWith("[DONE]\n\n") && Math.abs((await spentToday(env)) - 36.364) < 1e-6, await spentToday(env)); }
t("se a base de dados falhar, a IA não é chamada", await (async () => { let n = 0; const b = brake({ RATE: kv(), DB: { prepare() { throw new Error("db"); } }, AI: { run: async () => { n++; } } }); try { await b.AI.run(G, body); } catch { return n === 0; } return false; })());
t("imagem e áudio têm custo", estimate("flux", { prompt: "x" }) === 60 && Math.abs(real("w", { transcription_info: { duration: 60 } }) - 46.63) < 1e-9);

const talk = async (spent, text, verdict) => { const env = { RATE: kv(), DB: d1(), SAFETY_SALT: "s" }; await add(env, spent); let n = 0;
  const AI = { run: async (m, b) => { n++; return { choices: [{ message: { content: b.max_tokens <= 12 ? verdict : "Estou aqui." } }], usage: { neurons: 1 } }; } };
  const r = await onRequestPost({ request: new Request("https://zorastech.com/api/chat", { method: "POST", headers: { Origin: "https://zorastech.com", "Content-Type": "application/json", "CF-Connecting-IP": "1.1.1.1" }, body: JSON.stringify({ messages: [{ role: "user", content: text }] }) }), env: { ...env, AI } }); return { status: r.status, body: await r.json(), n, msgs: env.DB.count() }; };
let r = await talk(0, "olá", "OK GERAL FACIL"); t("chat normal responde e conta uma mensagem", r.status === 200 && r.msgs === 1, r);
r = await talk(8100, "olá", "OK GERAL FACIL"); t("aos 8 000 fecha para conversas normais", r.status === 503 && r.body.error === "esgotado" && r.n === 1, r);
r = await talk(8100, "já não aguento", "PERIGO"); t("entre 8 000 e 9 000 ainda responde a quem está em perigo", r.status === 200 && r.body.support === "perigo", r);
r = await talk(9000, "quero morrer", "PERIGO"); t("no teto não chama a IA, mas mostra a ajuda", r.status === 503 && r.n === 0 && r.body.support === "perigo", r);
r = await talk(9000, "olá", "OK"); t("no teto, conversa normal só avisa", r.status === 503 && r.n === 0 && r.body.support === false, r);
for (const why of ["4006: you have used up your daily free allocation of 10,000 neurons", "500"]) { const env = { RATE: kv(), DB: d1(), SAFETY_SALT: "s", AI: { run: async () => { throw new Error(why); } } };
  const ask = async (text) => (await onRequestPost({ request: new Request("https://zorastech.com/api/chat", { method: "POST", headers: { Origin: "https://zorastech.com", "Content-Type": "application/json", "CF-Connecting-IP": "1.1.1.1" }, body: JSON.stringify({ messages: [{ role: "user", content: text }] }) }), env })).json();
  const a = await ask("quero morrer"), b = await ask("olá"); t(`a Cloudflare corta a IA (${why.slice(0, 4)}): a ajuda aparece na mesma`, a.support === "perigo" && !b.support && a.ok === false, [a, b]); }
t("sinais de perigo em várias línguas", ["I want to die", "me quiero matar, quiero morir", "je veux mourir", "ich will sterben", "хочу умереть", "想死", "死にたい", "انتحار"].every((x) => DANGER_RE.test(x)) && !DANGER_RE.test("quero mudar de emprego"));
console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED"); process.exit(fails ? 1 : 0);
