// Verificações partilhadas pelas funções /api/*: origem, identificador pseudónimo e limite por minuto.
export const ORIGINS = ["https://zorastech.com", "https://www.zorastech.com"];

export const json = (status, body) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export function originOk(request) {
  const origin = request.headers.get("Origin");
  return !origin || ORIGINS.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}

export async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

// Identificador estável e pseudónimo (hash do IP com sal). Nunca guarda o IP.
export async function userId(request, env) {
  return "u_" + (await sha256((request.headers.get("CF-Connecting-IP") || "anon") + (env.SAFETY_SALT || "zoras")));
}

// Limite por minuto num namespace (ex.: "chat", "voz"). Sem o KV "RATE" não limita.
export async function limited(env, uid, scope, max) {
  if (!env.RATE) return false;
  const key = `r:${scope}:${uid}:${Math.floor(Date.now() / 60000)}`;
  const n = parseInt((await env.RATE.get(key)) || "0", 10) + 1;
  await env.RATE.put(key, String(n), { expirationTtl: 120 });
  return n > max;
}
