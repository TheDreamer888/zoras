// POST /api/speak: lê uma resposta da ZoraS em voz alta com a ElevenLabs. { text, sig, lang } -> audio/mpeg
// Sem ELEVENLABS_API_KEY (ou se a ElevenLabs recusar) devolve 503 e o site usa a voz do navegador.
// A chave deve ter só a permissão "text_to_speech" e um limite de créditos. ELEVENLABS_VOICE_ID troca a voz.
import { json, originOk, identify, limited, readBody } from "../_lib/guard.js";
import { langOf, spokenOf } from "../_lib/langs.js";
import { verify, speakable } from "../_lib/voz.js";
const VOICE = "MTAejQCmgXMzsj4Dgq5O"; // Sofia, português europeu, da biblioteca da ElevenLabs
const MAX_CHARS = 700, VOICE_DAY = 10, MONTH_CHARS = 15000; // por resposta, por pessoa e dia, e para todos no mês

export async function onRequestPost({ request, env }) {
  if (!originOk(request)) return json(403, { ok: false, error: "origem" });
  if (!env.ELEVENLABS_API_KEY || env.CHAT_OFF === "1") return json(503, { ok: false, error: "indisponivel" });
  const id = await identify(request, env);
  if (id.fail) return id.fail;
  const buf = await readBody(request, 100000);
  if (!buf) return json(413, { ok: false, error: "tamanho" });
  let d; try { d = JSON.parse(new TextDecoder().decode(buf)); } catch { return json(400, { ok: false, error: "formato" }); }
  if (!d || typeof d.text !== "string" || !(await verify(env, d.text, d.sig))) return json(422, { ok: false, error: "assinatura" });
  const text = speakable(d.text, MAX_CHARS);
  const lang = langOf(d.lang); if (lang && !spokenOf(lang)) return json(422, { ok: false, error: "idioma" });
  if (!text) return json(422, { ok: false, error: "vazio" });
  if (await limited(env, id.uid, "fala", parseInt(env.VOICE_DAY_LIMIT, 10) || VOICE_DAY, 86400000)) return json(429, { ok: false, error: "limite" });
  // Conta aproximada do mês, para os créditos não acabarem todos num dia
  const key = "voz:" + new Date().toISOString().slice(0, 7), used = parseInt((await env.RATE.get(key)) || "0", 10);
  if (used + text.length > (parseInt(env.VOICE_MONTH_CHARS, 10) || MONTH_CHARS)) return json(503, { ok: false, error: "indisponivel" });
  const voice = /^[A-Za-z0-9]{10,40}$/.test(env.ELEVENLABS_VOICE_ID || "") ? env.ELEVENLABS_VOICE_ID : VOICE;
  try {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}/stream?output_format=mp3_44100_64`, {
      method: "POST", headers: { "xi-api-key": env.ELEVENLABS_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ text, model_id: "eleven_flash_v2_5", ...(lang ? { language_code: spokenOf(lang) } : {}) }), signal: AbortSignal.timeout(20000),
    });
    if (!r.ok || !r.body) { console.log(JSON.stringify({ zoras: "voz", code: r.status })); return json(503, { ok: false, error: "indisponivel" }); }
    await env.RATE.put(key, String(used + text.length), { expirationTtl: 40 * 86400 }).catch(() => {});
    return new Response(r.body, { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store", "X-AI-Generated": "true" } });
  } catch { return json(503, { ok: false, error: "indisponivel" }); }
}
