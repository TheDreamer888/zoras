import { pathToFileURL } from "node:url";
const root = "C:/Users/User/.copilot/repos/copilot-worktrees/zoras/thedreamer888-supreme-winner/";
const { onRequestPost } = await import(pathToFileURL(root + "functions/api/translate.js").href);

const kv = () => { const m = new Map(); return { get: async (k) => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); } }; };
let calls = [], fail = [], llmText = null;
globalThis.fetch = async (url, o) => {
  const u = String(url), body = JSON.parse(o.body);
  calls.push({ u, h: o.headers, body });
  const name = u.includes("deepl") ? "deepl" : u.includes("translation.googleapis") ? "google" : u.includes("anthropic") ? "anthropic" : u.includes("openai") ? "openai" : "gemini";
  if (fail.includes(name)) return new Response("x", { status: 500 });
  if (name === "deepl") return Response.json({ translations: body.text.map((s) => ({ text: "DL:" + s })) });
  if (name === "google") return Response.json({ data: { translations: body.q.map((s) => ({ translatedText: "GG:" + s })) } });
  const txt = llmText ?? JSON.stringify(JSON.parse(name === "anthropic" ? body.messages[0].content : name === "openai" ? body.messages[1].content : body.contents[0].parts[0].text).map((s) => "AI:" + s));
  if (name === "anthropic") return Response.json({ content: [{ text: txt }] });
  if (name === "openai") return Response.json({ choices: [{ message: { content: txt } }] });
  return Response.json({ candidates: [{ content: { parts: [{ text: txt }] } }] });
};

async function run(payload, env = {}, extra = {}) {
  calls = [];
  const headers = { "content-type": "application/json", Origin: "https://zorastech.com", "CF-Connecting-IP": "1.1.1.1", ...extra };
  const res = await onRequestPost({ request: new Request("https://zorastech.com/api/translate", { method: "POST", headers, body: JSON.stringify(payload) }), env: { RATE: kv(), ...env } });
  return { status: res.status, body: await res.json() };
}
let fails = 0;
const t = (name, cond, extra) => { console.log((cond ? "OK   " : "FAIL ") + name + (cond ? "" : " " + JSON.stringify(extra))); if (!cond) fails++; };
const p = { lang: "es", strings: ["Hello", "Pricing"] };

let r = await run(p, { DEEPL_API_KEY: "abc:fx" });
t("deepl free host + auth header + body", r.body.provider === "deepl" && calls[0].u.startsWith("https://api-free.deepl.com") && calls[0].h.Authorization === "DeepL-Auth-Key abc:fx" && calls[0].body.target_lang === "ES" && calls[0].body.source_lang === "EN", { r, c: calls[0] });
t("deepl strings returned in order", r.body.strings.join() === "DL:Hello,DL:Pricing", r);
r = await run(p, { DEEPL_API_KEY: "abc" });
t("deepl paid host", calls[0].u.startsWith("https://api.deepl.com"), calls[0]);
r = await run({ lang: "hi", strings: ["Hello"] }, { DEEPL_API_KEY: "abc", GOOGLE_TRANSLATE_API_KEY: "g" });
t("hindi skips deepl, uses google", r.body.provider === "google" && calls.length === 1 && calls[0].h["X-goog-api-key"] === "g" && calls[0].body.target === "hi", { r, calls });
r = await run({ lang: "zh", strings: ["Hello"] }, { GOOGLE_TRANSLATE_API_KEY: "g" });
t("google zh -> zh-CN", calls[0].body.target === "zh-CN", calls[0]);

fail = ["deepl"]; r = await run(p, { DEEPL_API_KEY: "abc", GOOGLE_TRANSLATE_API_KEY: "g" });
t("deepl fails -> google", r.body.provider === "google", r);
fail = ["deepl", "google"]; r = await run(p, { DEEPL_API_KEY: "abc", GOOGLE_TRANSLATE_API_KEY: "g", OPENAI_API_KEY: "o" });
t("deepl+google fail -> ia (openai)", r.body.provider === "ia" && r.body.strings[0] === "AI:Hello", r);
fail = []; r = await run(p, { ANTHROPIC_API_KEY: "a", OPENAI_API_KEY: "o" });
t("ia prefers anthropic", calls[0].u.includes("anthropic") && calls[0].body.system.includes("Spanish"), calls[0]);
llmText = 'Aqui está:\n["AI:Hello","AI:Pricing"]\nfim'; r = await run(p, { OPENAI_API_KEY: "o" });
t("ia: JSON array extracted from chatter", r.body.ok && r.body.strings.length === 2, r);
llmText = '["só um"]'; r = await run(p, { OPENAI_API_KEY: "o" });
t("ia: wrong length -> 502", r.status === 502, r);
llmText = "não é json"; r = await run(p, { OPENAI_API_KEY: "o" });
t("ia: garbage -> 502", r.status === 502, r);
llmText = null;
fail = ["deepl", "google", "openai"]; r = await run(p, { DEEPL_API_KEY: "a", GOOGLE_TRANSLATE_API_KEY: "g", OPENAI_API_KEY: "o" });
t("all providers fail -> 502", r.status === 502 && r.body.error === "fornecedor", r);
fail = [];

r = await run(p, {});
t("no provider -> 503 (site falls back to English)", r.status === 503 && r.body.error === "indisponivel" && !calls.length, r);
const E = { DEEPL_API_KEY: "a" };
r = await run({ lang: "en", strings: ["x"] }, E); t("en target -> 422", r.status === 422, r);
r = await run({ lang: "xx", strings: ["x"] }, E); t("unknown lang -> 422", r.status === 422, r);
r = await run({ lang: "es", strings: [] }, E); t("empty strings -> 422", r.status === 422, r);
r = await run({ lang: "es", strings: ["x".repeat(601)] }, E); t("string over 600 -> 422", r.status === 422, r);
r = await run({ lang: "es", strings: [1] }, E); t("non-string -> 422", r.status === 422, r);
r = await run({ lang: "es", strings: Array(121).fill("x") }, E); t("over 120 strings -> 422", r.status === 422, r);
r = await run({ lang: "es", strings: Array(30).fill("x".repeat(500)) }, E); t("total over 14000 -> 413", r.status === 413, r);
r = await run(p, E, { Origin: "https://evil.example" }); t("foreign origin -> 403", r.status === 403 && !calls.length, r);
r = await run(p, E, { "content-type": "text/plain" }); t("non-JSON content-type -> 415", r.status === 415, r);

const rate = kv(); let last;
for (let i = 0; i < 9; i++) { calls = []; const res = await onRequestPost({ request: new Request("https://zorastech.com/api/translate", { method: "POST", headers: { "content-type": "application/json", Origin: "https://zorastech.com", "CF-Connecting-IP": "3.3.3.3" }, body: JSON.stringify(p) }), env: { ...E, RATE: rate } }); last = res.status; }
t("9th request in a minute -> 429", last === 429, last);

console.log(fails ? fails + " FAILED" : "ALL PASSED");
process.exit(fails ? 1 : 0);
