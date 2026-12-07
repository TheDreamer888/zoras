// POST /api/v1/chat: a API pública da ZoraS. Mesmo motor do chat (modelos, moderação, bloqueio de segredos),
// autenticado por chave: "Authorization: Bearer zs_...". Só chamadas servidor-a-servidor (sem CORS).
// As chaves vivem no KV "API_KEYS" como sha256(chave) -> {"name","rpm","revoked"}; a chave em claro nunca é guardada.
// Emitir uma: node tools/new-api-key.mjs "Nome do cliente" [pedidos/min]
import { handle } from "../chat.js";
import { json, sha256 } from "../../_lib/guard.js";

const KEY_RE = /^Bearer (zs_[A-Za-z0-9_-]{24,80})$/;

export async function onRequestPost({ request, env }) {
  if (!env.API_KEYS) return json(503, { ok: false, error: "indisponivel" });
  const m = KEY_RE.exec(request.headers.get("Authorization") || "");
  if (!m) return json(401, { ok: false, error: "chave" });
  const id = await sha256(m[1]);
  let rec = null;
  try { rec = JSON.parse((await env.API_KEYS.get(id)) || "null"); } catch { /* registo inválido = chave inválida */ }
  if (!rec || rec.revoked) return json(401, { ok: false, error: "chave" });
  const rpm = Math.min(Math.max(parseInt(rec.rpm, 10) || 60, 1), 600);
  return handle(request, env, { api: true, uid: "k_" + id, max: rpm });
}
