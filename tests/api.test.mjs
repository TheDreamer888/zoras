import { execFileSync } from "node:child_process";
const root = new URL("../", import.meta.url).href;
const { onRequestPost } = await import(root + "functions/api/v1/chat.js");

const kv = () => { const m = new Map(); return { get: async (k) => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); }, m }; };
let calls = [];
globalThis.fetch = async (url, o) => {
  calls.push({ url: String(url), body: JSON.parse(o.body) });
  if (String(url).includes("moderations")) return Response.json({ results: [{ flagged: false }] });
  return Response.json({ content: [{ text: "olá da API" }] });
};

// chave emitida pela própria ferramenta: valida que o hash do registo coincide com o da função
const out = execFileSync(process.execPath, [new URL("../tools/new-api-key.mjs", import.meta.url).pathname.replace(/^\/(\w:)/, "$1"), "Cliente Teste", "2"], { encoding: "utf8" });
const key = /(zs_[A-Za-z0-9_-]+)/.exec(out)[1];
const [, id, value] = /put --binding=API_KEYS "([0-9a-f]+)" '(.*)'/.exec(out);

const keys = kv(); keys.m.set(id, value);
const env = { ANTHROPIC_API_KEY: "k", API_KEYS: keys, SAFETY_SALT: "s", RATE: kv() };
const call = (auth, e = env, body = { messages: [{ role: "user", content: "oi" }] }, extra = {}) =>
  onRequestPost({ request: new Request("https://zorastech.com/api/v1/chat", { method: "POST", headers: { "content-type": "application/json", ...(auth ? { Authorization: auth } : {}), ...extra }, body: JSON.stringify(body) }), env: e })
    .then(async (r) => ({ status: r.status, body: await r.json() }));

let fails = 0;
const t = (name, cond, extra) => { console.log((cond ? "OK   " : "FAIL ") + name + (cond ? "" : " " + JSON.stringify(extra))); if (!cond) fails++; };

let r = await call(null);
t("no key -> 401", r.status === 401, r);
r = await call("Bearer zs_" + "x".repeat(32));
t("unknown key -> 401", r.status === 401, r);
r = await call("Bearer " + key, { ...env, API_KEYS: undefined });
t("no KV binding -> 503", r.status === 503, r);
r = await call("Bearer " + key);
t("valid key -> 200 with reply", r.status === 200 && r.body.reply === "olá da API", r);
t("plaintext key never stored", ![...keys.m.keys()].concat([...keys.m.values()]).some((v) => v.includes(key)));
r = await call("Bearer " + key, env, { messages: [{ role: "user", content: "oi" }] }, { Origin: "https://evil.example" });
t("server-to-server: origin header is not enforced for keys", r.status === 200, r);
r = await call("Bearer " + key);
t("rpm from the key record is enforced (2/min)", r.status === 429 && r.body.error === "limite", r);
keys.m.set(id, JSON.stringify({ name: "x", rpm: 60, revoked: true }));
r = await call("Bearer " + key);
t("revoked key -> 401", r.status === 401, r);
keys.m.set(id, "{not json");
r = await call("Bearer " + key);
t("corrupt record -> 401", r.status === 401, r);

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
