// Idiomas que a pessoa pode escolher (código) e o nome em inglês usado nos prompts dos modelos.
// O servidor só aceita códigos desta lista: nada vindo do cliente entra num prompt sem passar por aqui.
export const LANGS = {
  pt: "Portuguese (Portugal)", "pt-br": "Brazilian Portuguese", en: "English", es: "Spanish", fr: "French", de: "German", it: "Italian",
  nl: "Dutch", ca: "Catalan", ro: "Romanian", pl: "Polish", cs: "Czech", sk: "Slovak", hu: "Hungarian", hr: "Croatian",
  sv: "Swedish", da: "Danish", no: "Norwegian (Bokmål)", fi: "Finnish", el: "Greek", uk: "Ukrainian", ru: "Russian", bg: "Bulgarian", tr: "Turkish",
  ar: "Arabic", he: "Hebrew", fa: "Persian", ur: "Urdu", hi: "Hindi", bn: "Bengali", ta: "Tamil", th: "Thai", vi: "Vietnamese",
  id: "Indonesian", ms: "Malay", fil: "Filipino", sw: "Swahili", zh: "Simplified Chinese", ja: "Japanese", ko: "Korean",
};
export const langOf = (v) => (typeof v === "string" && Object.hasOwn(LANGS, v) ? v : "");
// O mesmo idioma com os códigos de cada serviço
export const baseOf = (l) => l.split("-")[0]; // pt-br -> pt
export const whisperOf = (l) => (l === "fil" ? "tl" : baseOf(l));
export const wikiOf = (l) => (l === "fil" ? "tl" : baseOf(l));
// Idiomas do modelo Flash v2.5 da ElevenLabs; nos outros lê a voz do dispositivo
const SPOKEN = new Set("en ja zh de hi fr ko pt it es id nl tr fil pl sv bg ro ar cs el fi hr ms sk da ta uk ru hu no vi".split(" "));
export const spokenOf = (l) => (SPOKEN.has(baseOf(l)) ? baseOf(l) : "");
