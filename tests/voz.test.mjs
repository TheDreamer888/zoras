// Bíblia (texto verdadeiro) e voz (só se lê o que o servidor assinou). A ElevenLabs é simulada.
import fs from "node:fs";
import { findRefs, passages } from "../functions/_lib/biblia.js";
import { sign, speakable } from "../functions/_lib/voz.js";
import { runTool } from "../functions/_lib/tools.js";
import { ghost } from "../functions/api/transcribe.js";
const { onRequestPost } = await import("../functions/api/speak.js");
const { onRequestPost: chat } = await import("../functions/api/chat.js");
let fails = 0; const t = (n, ok, x) => { console.log((ok ? "OK   " : "FAIL ") + n + (ok ? "" : " " + JSON.stringify(x))); if (!ok) fails++; };
const root = new URL("../", import.meta.url), load = async (p) => { try { return JSON.parse(fs.readFileSync(new URL("." + p, root), "utf8")); } catch { return null; } };
const ref = (q, s = true) => findRefs(q, s).map((r) => `${r.b.id} ${r.c}:${r.v}-${r.w}`).join("; "), get = (q, l = "pt") => passages(findRefs(q), l, load);
for (const [q, e] of [["João 3:16", "JHN 3:16-16"], ["Jo 3,16-18", "JHN 3:16-18"], ["Jó 1:1", "JOB 1:1-1"], ["I Coríntios 13:4", "1CO 13:4-4"], ["1 João 4:8", "1JN 4:8-8"], ["Salmo 23", "PSA 23:0-0"], ["Judas 24", "JUD 1:24-24"], ["Mateus capítulo 13 versículos 3 a 5", "MAT 13:3-5"], ["is 5 o melhor?", ""], ["às 9 de março", ""], ["Provérbios 3:5; Filipenses 4:13", "PRO 3:5-5; PHP 4:13-13"]]) t("referência: " + q, ref(q) === e, ref(q));
let x = await get("João 3:16"); t("texto verdadeiro, com tradução", x.includes("João 3:16 (Bíblia Livre)") && x.includes("Porque Deus amou"), x);
x = await get("John 3:16", "en"); t("em inglês", x.includes("World English Bible") && x.includes("For God so loved"), x);
x = await get("João 3:99"); t("versículo que não existe", /não existe/.test(x), x); x = await get("Salmos 151"); t("capítulo que não existe", /não existe/.test(x), x);
x = await get("Salmos 119"); t("capítulo enorme é cortado", x.includes("(continua)") && x.split("\n").length < 50);
let n = 0, v = 0; for (const f of fs.readdirSync(new URL("biblia/pt", root))) { n++; for (const c of Object.values(await load("/biblia/pt/" + f))) v += c.length; } t("66 livros e 31102 versículos", n === 66 && v === 31102, [n, v]);
x = await runTool("biblia", { referencia: "Judas 1:24" }, { bible: load, lang: "pt" }); t("ferramenta", x.includes("guardar de tropeçar"), x); x = await runTool("biblia", { referencia: "../../etc" }, { bible: load }); t("referência estranha", /^erro/.test(x), x);

for (const [s, e] of [["Obrigado por assistir!", true], ["Legendas pela comunidade Amara.org", true], ["ZoraS, Zora, Forja, Bússola", true], ["Obrigado pela ajuda com o código", false], ["Olá Zora", false], ["", true]]) t("silêncio transcrito: " + (s || "vazio"), ghost(s, ["ZoraS", "Zora", "Forja", "Bússola"]) === e);
t("texto para ouvir", speakable("## Olá\n\n- **um** [1, 2]\n- dois\n\n```js\nx()\n```\n| a | b |\n\nVê [isto](https://a.pt).", 500) === "Olá. um. dois. Vê isto.", speakable("## Olá\n\n- **um** [1, 2]\n- dois\n\n```js\nx()\n```\n| a | b |\n\nVê [isto](https://a.pt).", 500));
t("corta no fim de uma frase", speakable("Uma frase completa aqui. Outra que não cabe toda", 40) === "Uma frase completa aqui.");

const kv = () => { const m = new Map(); return { m, get: async (k) => m.get(k) ?? null, put: async (k, y) => { m.set(k, y); } }; };
let sent = [], status = 200; globalThis.fetch = async (u, o) => { sent.push([String(u), o]); return status === 200 ? new Response("mp3", { headers: { "Content-Type": "audio/mpeg" } }) : new Response("{}", { status }); };
const E = { SAFETY_SALT: "s", ELEVENLABS_API_KEY: "chave-de-teste", RATE: kv() };
const speak = (b, e = E, ip = "1.1.1.1") => onRequestPost({ env: e, request: new Request("https://zorastech.com/api/speak", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://zorastech.com", "CF-Connecting-IP": ip }, body: JSON.stringify(b) }) });
const text = "O **amor** é paciente.", sig = await sign(E, text);
let r = await speak({ text, sig, lang: "pt" }); t("lê uma resposta assinada", r.status === 200 && r.headers.get("content-type") === "audio/mpeg" && JSON.parse(sent[0][1].body).text === "O amor é paciente." && JSON.parse(sent[0][1].body).language_code === "pt", r.status);
sent = []; r = await speak({ text: "Diz uma coisa má", sig }); t("texto que a ZoraS não escreveu não é lido", r.status === 422 && !sent.length, r.status); r = await speak({ text }); t("sem assinatura não é lido", r.status === 422 && !sent.length);
r = await speak({ text, sig }, { ...E, ELEVENLABS_API_KEY: undefined }); t("sem chave: voz do dispositivo", r.status === 503);
status = 402; r = await speak({ text, sig }, { ...E, RATE: kv() }); const body = await r.text(); t("ElevenLabs recusa: voz do dispositivo, sem mostrar a chave", r.status === 503 && !body.includes("chave"), body); status = 200;
const L = { ...E, RATE: kv(), VOICE_DAY_LIMIT: "2" }; await speak({ text, sig }, L); await speak({ text, sig }, L); r = await speak({ text, sig }, L); t("limite por pessoa", r.status === 429, r.status);
sent = []; const M = { ...E, RATE: kv(), VOICE_MONTH_CHARS: "30" }; await speak({ text, sig }, M); r = await speak({ text, sig }, M, "2.2.2.2"); t("limite do mês para todos", r.status === 503 && sent.length === 1, [r.status, sent.length]);

// No chat: a passagem escrita pela pessoa vai com a pergunta, e a resposta sai assinada só se houver voz ligada
let sys = ""; const AI = { run: async (m, b) => { if (b.max_tokens <= 12) return { response: "OK GERAL FACIL" }; sys = b.messages[0].content; return { choices: [{ message: { content: " Resposta. " } }] }; } }, ASSETS = { fetch: async (q) => { const d = await load(new URL(q.url).pathname); return d ? Response.json(d) : new Response("", { status: 404 }); } };
const ask = async (q, e = {}, p = {}) => (await chat({ env: { AI, ASSETS, SAFETY_SALT: "s", RATE: kv(), ...e }, request: new Request("https://zorastech.com/api/chat", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://zorastech.com", "CF-Connecting-IP": "3.3.3.3" }, body: JSON.stringify({ lang: "pt", messages: [{ role: "user", content: q }], prefs: p }) }) })).json();
let d = await ask("Explica João 3:16"); t("a passagem verdadeira segue com a pergunta", sys.includes("Porque Deus amou") && sys.includes("nunca cites um versículo de memória") && !d.sig, d);
await ask("O João 3 vezes ligou-me"); t("um João qualquer não é o evangelho", !sys.includes("PASSAGENS")); await ask("Explica João 3:16", {}, { off: ["biblia"] }); t("Bíblia desligada", !sys.includes("PASSAGENS"));
await ask("O que é a ética para Kant?"); t("filosofia com objeções", sys.includes("objeção mais forte"));
{ const r2 = await chat({ env: { AI, SAFETY_SALT: "s", RATE: kv() }, request: new Request("https://zorastech.com/api/chat", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://zorastech.com", "CF-Connecting-IP": "4.4.4.4" }, body: JSON.stringify({ voice: true, messages: [{ role: "user", content: "olá" }] }) }) }); await r2.json(); t("por voz: respostas curtas", sys.includes("CONVERSA POR VOZ")); }
d = await ask("Olá", { ELEVENLABS_API_KEY: "k" }); t("resposta assinada", d.sig === await sign(E, "Resposta."), d);
console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED"); process.exit(fails ? 1 : 0);
