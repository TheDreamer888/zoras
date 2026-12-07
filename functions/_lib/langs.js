// Idiomas da interface (códigos curtos) e o nome em inglês usado nos prompts dos modelos.
// O servidor só aceita códigos desta lista: nada vindo do cliente entra num prompt sem passar por aqui.
export const LANGS = {
  pt: "Portuguese (Portugal)",
  en: "English",
  es: "Spanish",
  fr: "French",
  de: "German",
  it: "Italian",
  ar: "Arabic",
  zh: "Simplified Chinese",
  ja: "Japanese",
  hi: "Hindi",
  ru: "Russian",
};
export const langOf = (v) => (typeof v === "string" && Object.hasOwn(LANGS, v) ? v : "");
