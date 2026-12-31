// Página única: ficheiros existentes, sem código inline (CSP), ids usados no JS e traduções completas.
import fs from "node:fs";
const at = (f) => new URL("../" + f, import.meta.url), read = (f) => fs.readFileSync(at(f), "utf8");
let fails = 0;
const t = (n, c, x) => { console.log((c ? "OK   " : "FAIL ") + n + (c ? "" : " " + JSON.stringify(x))); if (!c) fails++; };
const h = read("index.html"), js = read("chat.js");
const miss = [...h.matchAll(/(?:href|src)="\/([^"?#]+)/g)].map((m) => m[1]).filter((f) => !fs.existsSync(at(f)));
t("todos os ficheiros ligados existem", !miss.length, miss);
t("sem estilos nem scripts inline (CSP)", !/ style="|<style|<script>| on[a-z]+="/.test(h));
const ids = [...js.matchAll(/getElementById\("([^"]+)"\)/g)].map((m) => m[1]).filter((i) => !h.includes(`id="${i}"`));
t("todos os ids usados no JS existem", !ids.length, ids);
const keys = new Set([...h.matchAll(/data-i18n(?:-ph|-aria|-title)?="([^"]+)"/g)].map((m) => m[1]));
for (const m of js.matchAll(/\btr\("([a-z0-9_]+)",/gi)) keys.add(m[1]);
for (const m of /var ERRORS = \{([\s\S]*?)\n  \};/.exec(js)[1].matchAll(/^\s+([a-z_]+):/gm)) keys.add("err_" + m[1]);
for (const l of ["en", "es", "fr", "de", "it"]) { const d = JSON.parse(read(`i18n/${l}.json`)); const no = [...keys].filter((k) => !d[k]); t(`tradução completa: ${l}`, !no.length, no); }
const man = JSON.parse(read("manifest.webmanifest"));
t("ícones do manifesto existem", man.icons.every((i) => fs.existsSync(at(i.src.slice(1)))));
console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED"); process.exit(fails ? 1 : 0);
