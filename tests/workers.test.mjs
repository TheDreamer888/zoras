// Workers AI (binding "AI"): formato real do streaming, imagens, segunda opinião, filtro, limites e quota.
const { onRequestPost } = await import(new URL("../functions/api/chat.js", import.meta.url).href);
globalThis.fetch = async () => { throw new Error("não devia chamar fornecedores externos"); };
const kv = () => { const m = new Map(); return { get: async (k) => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); }, m }; };
let calls = [], block = false, broken = [], err = "falhou";
const sse = (xs) => new ReadableStream({ start(c) {
  const e = new TextEncoder(), l = (o) => c.enqueue(e.encode("data: " + (typeof o === "string" ? o : JSON.stringify(o)) + "\n\n"));
  l({ choices: [{ index: 0, delta: { role: "assistant", content: "" } }] });
  l({ choices: [{ index: 0, delta: { reasoning: "a pensar", reasoning_content: "a pensar" } }] });
  xs.forEach((x) => l({ choices: [{ index: 0, delta: { content: x } }] }));
  l({ choices: [], usage: {} }); l({ response: "", usage: {} }); l("[DONE]"); c.close();
} });
const AI = { run: async (model, b) => {
  const filter = b.max_tokens === 5;
  calls.push({ model, b, filter });
  if (filter) return { choices: [{ message: { content: block ? "BLOQUEAR" : "OK" } }] };
  if (broken.includes(model)) throw new Error(err);
  return b.stream ? sse(["Olá ", "mundo"]) : { choices: [{ message: { content: "olá", reasoning: "x" } }] };
} };
async function go(p, env = {}, ip = "1.1.1.1") {
  calls = [];
  const res = await onRequestPost({ env: { AI, RATE: kv(), ...env }, request: new Request("https://zorastech.com/api/chat", { method: "POST", headers: { "content-type": "application/json", Origin: "https://zorastech.com", "CF-Connecting-IP": ip }, body: JSON.stringify(p) }) });
  if ((res.headers.get("content-type") || "").includes("ndjson")) { const lines = (await res.text()).trim().split("\n").map((l) => JSON.parse(l)); return { status: res.status, text: lines.filter((l) => l.t === "d").map((l) => l.x).join(""), end: lines.at(-1) }; }
  return { status: res.status, body: await res.json() };
}
let fails = 0;
const t = (n, c, x) => { console.log((c ? "OK   " : "FAIL ") + n + (c ? "" : " " + JSON.stringify(x))); if (!c) fails++; };
const msg = [{ role: "user", content: "oi" }], used = () => calls.find((c) => !c.filter)?.model;
const PNG = "data:image/png;base64,iVBORw0KGgo=";

let r = await go({ messages: msg });
t("funciona só com o binding AI, sem chaves", r.status === 200 && r.body.reply === "olá" && r.body.model === "Gemma 4", r);
t("a data de hoje vai nas instruções", calls.find((c) => !c.filter).b.messages[0].content.includes(new Date().toISOString().slice(0, 10)));
r = await go({ messages: msg, stream: true });
t("streaming: junta o texto e ignora o raciocínio", r.text === "Olá mundo" && r.end.t === "f" && r.end.model === "Gemma 4", r);
r = await go({ messages: msg, alt: true });
t("segunda opinião usa outro modelo", used().includes("gpt-oss") && r.body.model === "GPT-OSS 120B", used());
r = await go({ messages: msg, mode: "codigo" });
t("a Forja usa o GPT-OSS", used().includes("gpt-oss"));
r = await go({ messages: msg, mode: "codigo", images: [PNG] });
const c0 = calls.find((c) => !c.filter).b.messages.at(-1).content;
t("imagem: vai para o modelo que vê, na última mensagem", used().includes("gemma") && c0[0].image_url.url === PNG && c0[1].text === "oi", c0);
for (const bad of ["https://evil.example/a.png", "data:image/svg+xml;base64,AAAA", "data:image/png;base64," + "A".repeat(1_400_000), 5]) { r = await go({ messages: msg, images: [bad] }); t("imagem inválida -> 422: " + String(bad).slice(0, 28), r.status === 422 && r.body.error === "imagem" && !calls.length, r); }
block = true; r = await go({ messages: msg }); block = false;
t("o filtro bloqueia antes de chamar o modelo", r.status === 422 && r.body.error === "moderacao" && !used(), r);
broken = ["@cf/google/gemma-4-26b-a4b-it"]; r = await go({ messages: msg });
t("se um modelo falhar, responde o outro", r.body.model === "GPT-OSS 120B", r);
broken = ["@cf/google/gemma-4-26b-a4b-it", "@cf/openai/gpt-oss-120b"]; r = await go({ messages: msg, stream: true });
t("os dois falham -> 502", r.status === 502, r);
err = "4006: you have used up your daily free allocation of 10,000 neurons"; r = await go({ messages: msg, stream: true });
t("quota diária esgotada -> 503 esgotado", r.status === 503 && r.body.error === "esgotado", r);
broken = [];
r = await go({ messages: msg }, { RATE: kv(), DAY_LIMIT: "2" }); const RATE = kv(); let last;
for (let i = 0; i < 3; i++) last = await go({ messages: msg }, { RATE, DAY_LIMIT: "2" });
t("limite por dia -> 429 limite_dia", last.status === 429 && last.body.error === "limite_dia" && RATE.m.size === 1, last);
const long = Array.from({ length: 21 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: String(i).padEnd(8000, "x") }));
await go({ messages: long }); const kept = calls.find((c) => !c.filter).b.messages.slice(1);
t("conversa longa: caem as mais antigas e começa no utilizador", kept.length <= 6 && kept[0].role === "user" && kept.at(-1).content.startsWith("20"), kept.length);
r = await go({ messages: msg }, { RATE: undefined }); t("sem limites configurados -> 503", r.status === 503, r);
const voice = await import(new URL("../functions/api/transcribe.js", import.meta.url).href);
async function speak(ai) {
  const f = new FormData(); f.append("audio", new Blob(["abc"], { type: "audio/webm;codecs=opus" }), "voz"); f.append("lang", "pt"); f.append("terms", '["Sofia"]');
  const res = await voice.onRequestPost({ env: { AI: ai, RATE: kv() }, request: new Request("https://zorastech.com/api/transcribe", { method: "POST", headers: { Origin: "https://zorastech.com", "CF-Connecting-IP": "3.3.3.3" }, body: f }) });
  return { status: res.status, body: await res.json() };
}
let heard; r = await speak({ run: async (m, b) => { heard = { m, b }; return { text: " Olá Sofia " }; } });
t("voz: Whisper do Workers AI, com idioma e nomes", r.body.text === "Olá Sofia" && heard.m.includes("whisper") && heard.b.audio === btoa("abc") && heard.b.language === "pt" && heard.b.initial_prompt.includes("Sofia"), r);
r = await speak({ run: async () => { throw new Error("x"); } });
t("voz: se falhar, o site passa ao ditado do navegador", r.status === 503 && r.body.error === "indisponivel", r);
console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED"); process.exit(fails ? 1 : 0);
