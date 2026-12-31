// POST /api/lead: guarda um pedido do formulário de contacto na D1 (binding LEADS).
// Sem o binding responde 503 e o app.js volta ao método antigo (copiar e enviar por email).
import { json, originOk, identify, limited, readJson } from "../_lib/guard.js";

const RATE_LIMIT = 5; // pedidos por utilizador e por minuto
const SERVICES = ["vibeguard", "zapagent", "ia", "pro", "team", "api", "empresas", "outro"];

const bad = (status, error) => json(status, { ok: false, error });

export async function onRequestPost({ request, env }) {
  if (!originOk(request)) return bad(403, "origem");
  if (!env.LEADS) return bad(503, "indisponivel");
  if (!(request.headers.get("Content-Type") || "").startsWith("application/json")) return bad(415, "formato");

  const id = await identify(request, env);
  if (id.fail) return id.fail;
  if (await limited(env, id.uid, "lead", RATE_LIMIT)) return bad(429, "limite");
  const body = await readJson(request, 20000);
  if (body.fail) return body.fail;
  const d = body.data;
  if (d.website) return Response.json({ ok: true }); // campo-isco: só os robôs o preenchem

  const name = String(d.name || "").trim().slice(0, 120);
  const email = String(d.email || "").trim().slice(0, 200);
  const message = String(d.message || "").trim().slice(0, 4000);
  const service = SERVICES.includes(d.service) ? d.service : "outro";
  const lang = d.lang === "en" ? "en" : "pt";
  const source = String(d.source || "").slice(0, 200);
  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad(422, "campos");

  await env.LEADS.prepare(
    "INSERT INTO leads (name, email, service, message, lang, source) VALUES (?, ?, ?, ?, ?, ?)"
  ).bind(name, email, service, message, lang, source).run();
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
