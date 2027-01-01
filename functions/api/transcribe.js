// POST /api/transcribe: voz para texto com a API de transcrição da OpenAI (multipart: audio + terms).
// Sem OPENAI_API_KEY usa o Whisper do Workers AI (binding "AI"); se falhar, o site passa ao ditado do navegador.
// Com OPENAI_API_KEY: Modelo por omissão gpt-transcribe (aceita "keywords" para nomes próprios);
// OPENAI_TRANSCRIBE_MODEL troca-o (os outros modelos recebem os nomes no "prompt"). O áudio não é guardado.
import { json, originOk, identify, limited, readBody } from "../_lib/guard.js";
import { LANGS, langOf, whisperOf } from "../_lib/langs.js";
import { brake, spentToday, limits } from "../_lib/gasto.js";

const MAX_BYTES = 5 * 1024 * 1024; // ~ 1 minuto de áudio comprimido
const RATE_LIMIT = 10; // transcrições por utilizador e por minuto
const BASE_TERMS = ["ZoraS", "Zora", "Forja", "Bússola", "Atena", "Aegis", "Cloudflare", "Anthropic", "Claude", "OpenAI", "ChatGPT", "Gemini", "WhatsApp", "Lisboa", "JWT", "OWASP", "Evangelho", "Mateus", "Coríntios", "Aristóteles", "Platão", "Kierkegaard"];
const TYPES = /^audio\/(webm|ogg|mp4|mpeg|mpga|wav|x-wav|flac|x-m4a|m4a)(;|$)/i;
const EXT = { webm: "webm", ogg: "ogg", mp4: "mp4", mpeg: "mp3", mpga: "mp3", wav: "wav", "x-wav": "wav", flac: "flac", "x-m4a": "m4a", m4a: "m4a" };

// Só letras, números, espaço e . ' - para que os termos não sirvam de canal de instruções.
function cleanTerms(raw) {
  let list = [];
  try { list = JSON.parse(raw || "[]"); } catch { return []; }
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const t of list) {
    if (typeof t !== "string") continue;
    const s = t.normalize("NFC").replace(/[^\p{L}\p{N} .'-]/gu, "").trim().slice(0, 40);
    if (s.length >= 2 && !out.includes(s)) out.push(s);
    if (out.length >= 30) break;
  }
  return out;
}

// Com silêncio, o Whisper inventa frases de legendas ou repete a lista de nomes que lhe demos
export function ghost(text, terms) {
  const f = (t) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim(), x = f(text);
  if (!x || /^(?:obrigad[oa] (?:por (?:assistir|ver)\w*|pela atencao)|legendas? .*|subtitulos? .*|subtitles by .*|thanks? (?:you )?for watching|amara org|ate (?:a proxima|ao proximo video)|e ai)$/.test(x)) return true;
  const list = f(terms.join(" ")); return x.split(" ").length > 3 && list.includes(x);
}

export async function onRequestPost({ request, env }) {
  if (!originOk(request)) return json(403, { ok: false, error: "origem" });
  if (!env.OPENAI_API_KEY && !env.AI) return json(503, { ok: false, error: "indisponivel" });
  if (!(request.headers.get("Content-Type") || "").startsWith("multipart/form-data")) return json(415, { ok: false, error: "formato" });
  const id = await identify(request, env);
  if (id.fail) return id.fail;
  if (await limited(env, id.uid, "voz", RATE_LIMIT)) return json(429, { ok: false, error: "limite" });

  // Corpo lido com limite real (também sem Content-Length) antes de o interpretar como formulário.
  const buf = await readBody(request, MAX_BYTES + 20000);
  if (!buf) return json(413, { ok: false, error: "tamanho" });
  let form;
  try { form = await new Response(buf, { headers: { "Content-Type": request.headers.get("Content-Type") } }).formData(); } catch { return json(400, { ok: false, error: "formato" }); }
  const audio = form.get("audio");
  if (!audio || typeof audio === "string" || !audio.size) return json(422, { ok: false, error: "audio" });
  if (audio.size > MAX_BYTES) return json(413, { ok: false, error: "tamanho" });
  const type = audio.type || "";
  if (!TYPES.test(type)) return json(415, { ok: false, error: "formato" });

  const terms = [...BASE_TERMS, ...cleanTerms(form.get("terms"))].slice(0, 40);
  if (!env.OPENAI_API_KEY) {
    try {
      env = brake(env);
      if (await spentToday(env) >= limits(env).soft) return json(503, { ok: false, error: "esgotado" });
      const bytes = new Uint8Array(await audio.arrayBuffer());
      let bin = "";
      for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode(...bytes.subarray(i, i + 32768));
      const lang = langOf(form.get("lang"));
      const d = await env.AI.run("@cf/openai/whisper-large-v3-turbo", { audio: btoa(bin), initial_prompt: terms.join(", "), ...(lang ? { language: whisperOf(lang) } : {}) });
      const text = String(d.text || "").trim().slice(0, 8000);
      return json(200, { ok: true, text: ghost(text, terms) ? "" : text });
    } catch { return json(503, { ok: false, error: "indisponivel" }); }
  }
  const model = env.OPENAI_TRANSCRIBE_MODEL || "gpt-transcribe";
  const out = new FormData();
  out.append("file", audio, "voz." + (EXT[type.split(";")[0].split("/")[1].toLowerCase()] || "webm"));
  out.append("model", model);
  const ui = langOf(form.get("lang"));
  if (model === "gpt-transcribe") {
    for (const t of terms) out.append("keywords[]", t);
    for (const l of new Set([ui ? whisperOf(ui) : "pt", "pt", "en"])) out.append("languages[]", l);
  } else {
    out.append("prompt", (ui && !ui.startsWith("pt") ? `Transcribe faithfully in the language spoken (expected: ${LANGS[ui]}). Proper names: ` : "Transcrição em português de Portugal. Nomes próprios: ") + terms.join(", ") + ".");
  }

  try {
    const r = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: "Bearer " + env.OPENAI_API_KEY },
      body: out,
    });
    if (!r.ok) return json(502, { ok: false, error: "fornecedor" });
    const d = await r.json();
    const text = typeof d.text === "string" ? d.text.trim().slice(0, 8000) : "";
    return json(200, { ok: true, text });
  } catch {
    return json(502, { ok: false, error: "fornecedor" });
  }
}
