// GET /api/status: o que está ligado neste servidor. Só diz sim ou não; nunca mostra chaves, valores nem erros internos.
import { json } from "../_lib/guard.js";
export const onRequestGet = ({ env }) => {
  const has = (...k) => k.every((x) => !!env[x]);
  const paid = { anthropic: has("ANTHROPIC_API_KEY"), openai: has("OPENAI_API_KEY"), gemini: has("GEMINI_API_KEY") };
  const model = has("AI") || Object.values(paid).some(Boolean);
  const ready = model && has("RATE", "SAFETY_SALT");
  return json(200, {
    ok: true, ready: ready && env.CHAT_OFF !== "1", paused: env.CHAT_OFF === "1",
    required: { modelos: model, limites: has("RATE"), identidade: has("SAFETY_SALT") },
    optional: { workers: has("AI"), imagens: has("AI"), elevenlabs: has("ELEVENLABS_API_KEY"), voz: has("AI") || paid.openai, filtro: has("AI") || paid.openai, api: has("API_KEYS"), ...paid },
  });
};
