// Idiomas: a mesma lista no site e no servidor, dicionários coerentes, voz, microfone, Wikipédia e Bíblia a seguir a escolha.
import fs from "node:fs";
const at = (f) => new URL("../" + f, import.meta.url), read = (f) => fs.readFileSync(at(f), "utf8");
const { LANGS, langOf, whisperOf, wikiOf, spokenOf } = await import(at("functions/_lib/langs.js").href);
const { findRefs, passages, VERSIONS } = await import(at("functions/_lib/biblia.js").href);
const { toolsFor, REF_RE } = await import(at("functions/_lib/tools.js").href);
let fails = 0; const t = (n, c, x) => { console.log((c ? "OK   " : "FAIL ") + n + (c ? "" : " " + JSON.stringify(x))); if (!c) fails++; };
const client = [...read("i18n.js").split("var LANGS = [")[1].split("];")[0].matchAll(/\["([a-z-]+)", "([^"]+)", "([A-Za-z-]+)"\]/g)].map((m) => m.slice(1));
t(`${client.length} idiomas, iguais no site e no servidor`, client.length === 40 && client.map((x) => x[0]).sort().join() === Object.keys(LANGS).sort().join(), client.length);
t("códigos e nomes sem repetições e válidos", new Set(client.map((x) => x[1])).size === 40 && client.every((x) => new Intl.Locale(x[2]) && Intl.DateTimeFormat.supportedLocalesOf(x[2]).length));
const en = JSON.parse(read("i18n/en.json")), ph = (s) => (s.match(/\{[a-z]+\}/g) || []).sort().join(), KEEP = ["ZoraS", "UTC"];
for (const f of fs.readdirSync(at("i18n")).filter((x) => x !== "en.json")) {
  const l = f.replace(".json", ""), d = JSON.parse(read("i18n/" + f));
  const bad = Object.keys(d).filter((k) => typeof d[k] !== "string" || !d[k].trim() || !(k in en) || ph(d[k]) !== ph(en[k]) || KEEP.some((w) => new RegExp(`\\b${w}\\b`).test(en[k]) && !d[k].includes(w)) || /<|�/.test(d[k]) !== /</.test(en[k]));
  t(`${l}: marcas, nomes e números certos (${Object.keys(d).length} de ${Object.keys(en).length})`, l in LANGS && !bad.length, bad.map((k) => [k, d[k], en[k]]).slice(0, 5));
}
t("o servidor recusa códigos fora da lista", langOf("xx") === "" && langOf("constructor") === "" && langOf(["pt"]) === "" && langOf("pt-br") === "pt-br");
t("microfone, Wikipédia e voz com o código de cada serviço", whisperOf("pt-br") === "pt" && whisperOf("fil") === "tl" && wikiOf("fil") === "tl" && spokenOf("pt-br") === "pt" && spokenOf("he") === "");
const load = async (p) => (fs.existsSync(at(p.slice(1))) ? JSON.parse(read(p.slice(1))) : null);
for (const l of Object.keys(VERSIONS)) {
  const n = fs.readdirSync(at("biblia/" + l)).length, a = await passages(findRefs("João 3:16"), l, load), b = await passages(findRefs("Mateus 13:3"), l, load);
  t(`Bíblia ${l}: 66 livros e versículos no idioma`, n === 66 && a.includes(VERSIONS[l]) && /\n16 .{20}/.test(a) && b.length > 40 && !/[<>{}�\u0080-\u009f]/.test(a + b), a);
}
const e = await passages(findRefs("John 3:16"), "el", load); t("sem tradução nesse idioma, usa a inglesa e di-lo", e.includes("World English Bible") && e.includes("está em inglês"), e);
for (const [x, id, c, v] of [["Juan 3:16", "JHN", 3, 16], ["Johannes 3,16", "JHN", 3, 16], ["1. Mose 1,1", "GEN", 1, 1], ["5. Mose 6,4", "DEU", 6, 4], ["Giovanni 3:16", "JHN", 3, 16], ["Jean 3:16", "JHN", 3, 16], ["Matthieu 13:3", "MAT", 13, 3], ["1 Könige 3,5", "1KI", 3, 5], ["2 Corinthiens 5:17", "2CO", 5, 17], ["Salmo 23", "PSA", 23, 0], ["Psaume 23", "PSA", 23, 0], ["João 3:16", "JHN", 3, 16], ["Judas 24", "JUD", 1, 24]]) { const r = findRefs(x, true)[0]; t(`referência: ${x}`, r?.b.id === id && r.c === c && r.v === v, r); }
t("referência noutra língua oferece a ferramenta", REF_RE.test("Jan 3:16") && toolsFor("Ew. Jana 3:16", [], "pl").some((x) => x.function.name === "biblia"));
t("idioma sem pistas recebe as ferramentas", toolsFor("ile to jest", [], "pl").length > 5 && toolsFor("olá", [], "pt").length < 3);
// Ajuda por país
const { linesFor, helpText, helpHeader, countryOf } = await import(at("functions/_lib/ajuda.js").href);
t("cada país com o seu número, os outros sem número inventado", helpHeader("PT") === "1411;112" && helpHeader("BR") === "188;192" && helpHeader("US") === "988;911" && helpHeader("JP") === "-" && helpHeader("") === "" && linesFor("constructor") === null && helpText("BR").includes("188") && !/\d{3}/.test(helpText("JP")));
t("país só pelo que a Cloudflare indica", countryOf({ cf: { country: "BR" } }) === "BR" && countryOf({ cf: { country: "T1" } }) === "" && countryOf({}) === "");
const core = ["help_t", "help_n", "help_p", "help_dir", "help_far", "help_soft", "help_call", "ai_note", "priv_link", "err_esgotado"];
for (const l of Object.keys(LANGS).filter((x) => !x.startsWith("pt"))) { const d = JSON.parse(read(`i18n/${l}.json`)), no = core.filter((k) => !d[k]); t(`${l}: textos de segurança todos traduzidos`, !no.length, no); }
console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED"); process.exit(fails ? 1 : 0);
