// Passagens da Bíblia a partir do texto verdadeiro, guardado em /biblia. A IA nunca cita um versículo de memória.
// Cada linha: código do ficheiro, nome em português, nome em inglês, e abreviaturas aceites.
const BOOKS = `GEN|Génesis|Genesis|gn gen genesis;EXO|Êxodo|Exodus|ex exo;LEV|Levítico|Leviticus|lv lev;NUM|Números|Numbers|nm num;DEU|Deuteronómio|Deuteronomy|dt deut deuteronomio;JOS|Josué|Joshua|js jos;JDG|Juízes|Judges|jz juizes jdg;RUT|Rute|Ruth|rt;1SA|1 Samuel|1 Samuel|1sm 1sam;2SA|2 Samuel|2 Samuel|2sm 2sam;1KI|1 Reis|1 Kings|1rs 1re;2KI|2 Reis|2 Kings|2rs 2re;1CH|1 Crónicas|1 Chronicles|1cr 1cronicas;2CH|2 Crónicas|2 Chronicles|2cr 2cronicas;EZR|Esdras|Ezra|ed esd;NEH|Neemias|Nehemiah|ne;EST|Ester|Esther|et;JOB|Job|Job|jo\u0301 jb;PSA|Salmos|Psalms|sl sal salmo ps psalm;PRO|Provérbios|Proverbs|pv prov proverbio;ECC|Eclesiastes|Ecclesiastes|ec;SNG|Cântico dos Cânticos|Song of Songs|ct canticos cantares;ISA|Isaías|Isaiah|is isa;JER|Jeremias|Jeremiah|jr;LAM|Lamentações|Lamentations|lm;EZK|Ezequiel|Ezekiel|ez;DAN|Daniel|Daniel|dn;HOS|Oseias|Hosea|os;JOL|Joel|Joel|jl;AMO|Amós|Amos|am;OBA|Abdias|Obadiah|ob obadias;JON|Jonas|Jonah|jn;MIC|Miqueias|Micah|mq;NAM|Naum|Nahum|na;HAB|Habacuc|Habakkuk|hc habacuque;ZEP|Sofonias|Zephaniah|sf;HAG|Ageu|Haggai|ag;ZEC|Zacarias|Zechariah|zc;MAL|Malaquias|Malachi|ml;MAT|Mateus|Matthew|mt mat;MRK|Marcos|Mark|mc mk;LUK|Lucas|Luke|lc lk;JHN|João|John|jo;ACT|Atos|Acts|at actos;ROM|Romanos|Romans|rm rom;1CO|1 Coríntios|1 Corinthians|1co 1cor;2CO|2 Coríntios|2 Corinthians|2co 2cor;GAL|Gálatas|Galatians|gl;EPH|Efésios|Ephesians|ef;PHP|Filipenses|Philippians|fp fl;COL|Colossenses|Colossians|cl;1TH|1 Tessalonicenses|1 Thessalonians|1ts;2TH|2 Tessalonicenses|2 Thessalonians|2ts;1TI|1 Timóteo|1 Timothy|1tm;2TI|2 Timóteo|2 Timothy|2tm;TIT|Tito|Titus|tt;PHM|Filémon|Philemon|fm filemom;HEB|Hebreus|Hebrews|hb;JAS|Tiago|James|tg;1PE|1 Pedro|1 Peter|1pe;2PE|2 Pedro|2 Peter|2pe;1JN|1 João|1 John|1jo;2JN|2 João|2 John|2jo;3JN|3 João|3 John|3jo;JUD|Judas|Jude|jd;REV|Apocalipse|Revelation|ap apoc`
  .split(";").map((l) => { const [id, pt, en, ab] = l.split("|"); return { id, pt, en, ab: ab.split(" ") }; });
const flat = (t) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const KEYS = new Map(); // nome sem acentos nem espaço depois do número -> livro
for (const b of BOOKS) for (const k of [b.pt, b.en, ...b.ab.filter((a) => a !== "jo\u0301")]) { const f = flat(k).replace(/^([123]) /, "$1"); if (!KEYS.has(f)) KEYS.set(f, b); }
const SINGLE = new Set(["OBA", "PHM", "2JN", "3JN", "JUD"]); // livros de um só capítulo: "Judas 24" é o versículo 24
const NAMES = [...KEYS.keys()].sort((a, b) => b.length - a.length);
const REF = new RegExp(`(?<![\\p{L}\\p{N}])(${NAMES.map((n) => n.replace(/^([123])/, "$1\\s?[ªº.]?\\s?").replace(/ /g, "\\s")).join("|")})\\.?\\s*(?:capitulos?\\s*|cap\\.?\\s*|chapter\\s*)?(\\d{1,3})(?:\\s*(?:[:.,]|versiculos?|v\\.?|verses?)\\s*(\\d{1,3})(?:\\s*(?:-|–|a|ate|to)\\s*(\\d{1,3}))?)?(?![\\p{L}\\p{N}])`, "gu");

// Referências escritas num texto. "strict" (mensagens da pessoa) não aceita abreviaturas de duas letras sem versículo, para "is 5" ou "am 9" não contarem.
export function findRefs(text, strict = false) {
  const out = []; const t = String(text).replace(/\bJó(?=\s*\d)/g, "Job"); // Jó é Job; Jo é João
  for (const m of flat(t).replace(/\b(?:primeira|1a|i)\s+(?=samuel|reis|cronicas|corintios|tessal|timoteo|pedro|joao)/g, "1 ").replace(/\b(?:segunda|2a|ii)\s+(?=samuel|reis|cronicas|corintios|tessal|timoteo|pedro|joao)/g, "2 ").matchAll(REF)) {
    const name = m[1].replace(/[\sªº.]+/g, (x, i) => (i === 1 && /^[123]/.test(m[1]) ? "" : " ")).trim(), b = KEYS.get(name);
    if (!b || (strict && !m[3] && name.replace(/^\d/, "").length < 4)) continue;
    let c = +m[2], v = m[3] ? +m[3] : 0, w = m[4] ? +m[4] : v;
    if (SINGLE.has(b.id) && !v && c > 1) { v = w = c; c = 1; }
    out.push({ b, c, v, w: Math.max(v, w) });
    if (out.length >= 5) break;
  }
  return out;
}
export async function passages(refs, lang, load) {
  const L = lang === "pt" || !lang ? "pt" : "en", version = L === "pt" ? "Bíblia Livre" : "World English Bible", out = [];
  let left = 45; // versículos no total
  for (const r of refs) {
    const name = r.b[L], book = await load(`/biblia/${L}/${r.b.id}.json`), ch = book?.[r.c];
    if (!ch) { out.push(`${name} ${r.c}: este capítulo não existe.`); continue; }
    const pick = ch.filter(([n]) => !r.v || (parseInt(n, 10) >= r.v && parseInt(n, 10) <= r.w));
    if (!pick.length) { out.push(`${name} ${r.c}:${r.v}: este versículo não existe (o capítulo tem ${ch.at(-1)[0]}).`); continue; }
    const show = pick.slice(0, Math.max(0, left)); left -= show.length; if (!show.length) break;
    out.push(`${name} ${r.c}${r.v ? `:${r.v}${r.w > r.v ? `-${r.w}` : ""}` : ""} (${version})\n${show.map(([n, x]) => `${n} ${x}`).join("\n")}${show.length < pick.length ? "\n(continua)" : ""}`);
  }
  return out.join("\n\n");
}
export const loader = (env, origin) => async (path) => { const r = await env.ASSETS.fetch(new Request(new URL(path, origin))); return r.ok ? r.json() : null; };
