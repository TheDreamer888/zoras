// Só se lê em voz alta o que a ZoraS escreveu e o filtro deixou passar: cada resposta leva uma assinatura que só o servidor sabe fazer.
const enc = new TextEncoder();
export async function sign(env, text) {
  const key = await crypto.subtle.importKey("raw", enc.encode("voz:" + env.SAFETY_SALT), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(text)))].map((x) => x.toString(16).padStart(2, "0")).join("");
}
export async function verify(env, text, sig) {
  const good = await sign(env, text); if (typeof sig !== "string" || sig.length !== good.length) return false;
  let d = 0; for (let i = 0; i < good.length; i++) d |= good.charCodeAt(i) ^ sig.charCodeAt(i);
  return d === 0;
}
// Texto para ouvir: sem código, tabelas, ligações nem marcas de formatação
export function speakable(md, max) {
  const t = String(md).replace(/```[\s\S]*?(?:```|$)/g, " ").replace(/^\s*\|.*$/gm, " ").replace(/\[(?:\d+(?:\s*,\s*)?)+\]/g, "").replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/https?:\/\/\S+/g, "").replace(/^\s*(?:#{1,6}|>|[-*+]|\d+\.)\s+/gm, "").replace(/[*_`~#]+/g, "").replace(/\s*\n\s*/g, ". ").replace(/\s+/g, " ").replace(/([.!?:;,])(?:\s*\.)+/g, "$1").replace(/^[.\s]+/, "").replace(/\s+([.,!?;:])/g, "$1").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max), end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? ")); return end > max * 0.4 ? cut.slice(0, end + 1) : cut.slice(0, cut.lastIndexOf(" ")) + "…";
}
