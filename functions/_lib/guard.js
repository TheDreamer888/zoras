// Verificações partilhadas pelas funções /api/*: origem, identificador pseudónimo, limite por minuto e leitura limitada do corpo.
export const ORIGINS = ["https://zorastech.com", "https://www.zorastech.com"];

export const json = (status, body) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// Pedidos de browser trazem sempre Origin em POST: sem Origin válido recusa-se. localhost só vale em desenvolvimento local.
export function originOk(request) {
  const origin = request.headers.get("Origin");
  if (!origin) return false;
  if (ORIGINS.includes(origin)) return true;
  const here = new URL(request.url), host = here.hostname;
  if (here.protocol === "https:" && origin === here.origin) return true; // a própria página (ex.: endereço de teste das Pages)
  return (host === "localhost" || host === "127.0.0.1") && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}

export async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

// Identificador estável e pseudónimo (hash do IP com sal). Nunca guarda o IP.
// Falha fechada: sem o KV "RATE" (limites) ou sem o segredo SAFETY_SALT o serviço fica indisponível, e sem CF-Connecting-IP não há identificador partilhado.
export async function identify(request, env) {
  if (!env.RATE || !env.SAFETY_SALT) return { fail: json(503, { ok: false, error: "indisponivel" }) };
  const ip = request.headers.get("CF-Connecting-IP");
  if (!ip) return { fail: json(400, { ok: false, error: "cliente" }) };
  return { uid: "u_" + (await sha256(ip + env.SAFETY_SALT)) };
}

// Limite por minuto num namespace (ex.: "chat", "voz"). Sem o KV "RATE" nega (nunca desliga o limite).
export async function limited(env, uid, scope, max, span = 60000) {
  if (!env.RATE) return true;
  const key = `r:${scope}:${uid}:${Math.floor(Date.now() / span)}`;
  const n = parseInt((await env.RATE.get(key)) || "0", 10) + 1;
  await env.RATE.put(key, String(n), { expirationTtl: Math.ceil(span / 1000) + 60 });
  return n > max;
}

// Lê o corpo até `max` bytes, mesmo sem Content-Length (chunked). Devolve null se exceder o limite.
export async function readBody(request, max) {
  const len = request.headers.get("Content-Length");
  if (len !== null && (!/^\d+$/.test(len) || Number(len) > max)) return null;
  if (!request.body) return new Uint8Array(0);
  const reader = request.body.getReader();
  const chunks = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.byteLength;
    if (n > max) { await reader.cancel().catch(() => {}); return null; }
    chunks.push(value);
  }
  const out = new Uint8Array(n);
  let o = 0;
  for (const c of chunks) { out.set(c, o); o += c.byteLength; }
  return out;
}

// Corpo JSON com limite real de tamanho: { data } ou { fail: Response }.
export async function readJson(request, max) {
  const buf = await readBody(request, max);
  if (!buf) return { fail: json(413, { ok: false, error: "tamanho" }) };
  try {
    const data = JSON.parse(new TextDecoder().decode(buf));
    if (data && typeof data === "object") return { data };
  } catch { /* cai no 400 */ }
  return { fail: json(400, { ok: false, error: "json" }) };
}