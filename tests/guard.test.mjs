import { pathToFileURL } from "node:url";
const root = "C:/Users/User/.copilot/repos/copilot-worktrees/zoras/thedreamer888-supreme-winner/";
const load = (f) => import(pathToFileURL(root + "functions/api/" + f).href);
const chat = await load("chat.js"), translate = await load("translate.js"), transcribe = await load("transcribe.js"), lead = await load("lead.js");

const kv = () => { const m = new Map(); return { get: async (k) => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); } }; };
globalThis.fetch = async () => Response.json({ ok: true });
let fails = 0;
const t = (name, cond, extra) => { console.log((cond ? "OK   " : "FAIL ") + name + (cond ? "" : " " + JSON.stringify(extra))); if (!cond) fails++; };

const base = { "content-type": "application/json", Origin: "https://zorastech.com", "CF-Connecting-IP": "2.2.2.2" };
const mk = (path, headers, body) => new Request("https://zorastech.com/api/" + path, { method: "POST", headers, body, duplex: "half" });
const env = () => ({ RATE: kv(), LEADS: { prepare: () => ({ bind: () => ({ run: async () => ({}) }) }) }, ANTHROPIC_API_KEY: "k", OPENAI_API_KEY: "k", DEEPL_API_KEY: "k" });
const stream = (size) => new ReadableStream({ start(c) { c.enqueue(new Uint8Array(size).fill(97)); c.close(); } });
const endpoints = { chat, translate, transcribe, lead };
const payload = {
  chat: { messages: [{ role: "user", content: "oi" }] },
  translate: { lang: "es", strings: ["Hello"] },
  lead: { name: "Ana", email: "ana@example.com", service: "pro", message: "Olá, quero saber mais." },
};

for (const [name, mod] of Object.entries(endpoints)) {
  const body = JSON.stringify(payload[name] ?? {});
  const hdr = name === "transcribe" ? { ...base, "content-type": "multipart/form-data; boundary=x" } : base;
  const run = async (headers, b, e = env()) => (await mod.onRequestPost({ request: mk(name, headers, b), env: e })).status;

  t(`${name}: sem KV RATE -> 503`, (await run(hdr, body, { ...env(), RATE: undefined })) === 503);
  const { Origin, ...noOrigin } = hdr;
  t(`${name}: sem Origin -> 403`, (await run(noOrigin, body)) === 403);
  t(`${name}: Origin estranho -> 403`, (await run({ ...hdr, Origin: "https://evil.example" }, body)) === 403);
  const { "CF-Connecting-IP": ip, ...noIp } = hdr;
  t(`${name}: sem CF-Connecting-IP -> 400`, (await run(noIp, body)) === 400);
  // Corpo grande em stream (sem Content-Length) tem de ser cortado.
  t(`${name}: corpo chunked excessivo -> 413`, (await run(hdr, stream(5_500_000))) === 413);
  t(`${name}: Content-Length excessivo -> 413`, (await run({ ...hdr, "content-length": "9000000" }, body)) === 413);
}

// Limite por minuto do formulário de contacto
const e = env(); let last = 0;
for (let i = 0; i < 7; i++) last = (await lead.onRequestPost({ request: mk("lead", base, JSON.stringify(payload.lead)), env: e })).status;
t("lead: limite por minuto -> 429", last === 429, last);

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
