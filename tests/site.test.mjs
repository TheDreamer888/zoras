// Página única: ficheiros existentes, sem código inline (CSP), ids usados no JS e traduções completas.
import fs from "node:fs";
const at = (f) => new URL("../" + f, import.meta.url), read = (f) => fs.readFileSync(at(f), "utf8");
let fails = 0;
const t = (n, c, x) => { console.log((c ? "OK   " : "FAIL ") + n + (c ? "" : " " + JSON.stringify(x))); if (!c) fails++; };
const h = read("index.html"), js = read("chat.js"), pj = read("painel.js"), gj = read("graficos.js") + read("voz.js");
const pids = [...pj.matchAll(/\$\("([a-z-]+)"\)/g)].map((m) => m[1]).filter((i) => !h.includes(`id="${i}"`)); t("todos os ids do painel existem", !pids.length, pids);
t("sem innerHTML nem eval", !/\.innerHTML|insertAdjacentHTML|\beval\(|new Function/.test(js + pj + gj));
const miss = [...h.matchAll(/(?:href|src)="\/([^"?#]+)/g)].map((m) => m[1]).filter((f) => !fs.existsSync(at(f)));
t("todos os ficheiros ligados existem", !miss.length, miss);
t("sem estilos nem scripts inline (CSP)", !/ style="|<style|<script>| on[a-z]+="/.test(h));
const ids = [...js.matchAll(/getElementById\("([^"]+)"\)/g)].map((m) => m[1]).filter((i) => !h.includes(`id="${i}"`));
t("todos os ids usados no JS existem", !ids.length, ids);
const keys = new Set([...h.matchAll(/data-i18n(?:-ph|-aria|-title)?="([^"]+)"/g)].map((m) => m[1]));
for (const m of js.matchAll(/\btr\("([a-z0-9_]+)",/gi)) keys.add(m[1]);
for (const m of /var ERRORS = \{([\s\S]*?)\n  \};/.exec(js)[1].matchAll(/^\s+([a-z_]+):/gm)) keys.add("err_" + m[1]);
for (const m of (pj + gj).matchAll(/\btr\("([a-z0-9_]+)",/gi)) keys.add(m[1]);
for (const m of /var PLUGINS = \[([\s\S]*?)\n  \];/.exec(pj)[1].matchAll(/^\s+\["([a-z]+)"/gm)) for (const x of ["p", "d", "s"]) keys.add(`pn_${x}_${m[1]}`);
for (const m of /var SKILLS = \[([\s\S]*?)\n  \];/.exec(pj)[1].matchAll(/^\s+\["([a-z]+)"/gm)) for (const x of ["k", "kd"]) keys.add(`pn_${x}_${m[1]}`);
for (const m of /var READY = \[([\s\S]*?)\n  \];/.exec(pj)[1].matchAll(/^\s+\["([a-z]+)"/gm)) for (const x of ["n", "d"]) keys.add(`ag_${x}_${m[1]}`);
const PANEL = /^(pn|ch|tl|ag|im|run|tk)_|^v_(noread|nodev|inuse|silent)$|^st_bible$|^st_(fx|wx|dns|page|img)$|^hello_n$/; // painel: português e inglês; as outras línguas mostram o inglês
for (const l of ["en", "es", "fr", "de", "it"]) { const d = JSON.parse(read(`i18n/${l}.json`)); const no = [...keys].filter((k) => !d[k] && (l === "en" || !PANEL.test(k))); t(`tradução completa: ${l}`, !no.length, no); }
const pv = read("privacidade.html"), pvMiss = [...pv.matchAll(/(?:href|src)="\/([^"?#]+)/g)].map((m) => m[1]).filter((f) => !fs.existsSync(at(f)));
t("página de privacidade: ligações certas e sem código inline", !pvMiss.length && !/ style="|<style|<script/.test(pv), pvMiss);
t("aviso de IA visível no início do chat", /ai_note/.test(h) && !/ai_note"[^>]*hidden/.test(h));
t("PDF.js só com ficheiros do próprio site", js.includes('import("/vendor/pdfjs/pdf.min.mjs")') && fs.existsSync(at("vendor/pdfjs/pdf.worker.min.mjs")) && fs.existsSync(at("vendor/pdfjs/LICENSE")));
const secret = /(sk-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{30,}|AIza[0-9A-Za-z_-]{35}|-----BEGIN [A-Z ]*PRIVATE KEY)/;
const files = ["functions/api/chat.js", "functions/api/transcribe.js", "functions/_lib/guard.js", "chat.js", "index.html", "README.md"];
t("sem chaves no código", !files.some((f) => secret.test(read(f).replace(/SECRET_RE = .*/, ""))));
const man = JSON.parse(read("manifest.webmanifest"));
t("ícones do manifesto existem", man.icons.every((i) => fs.existsSync(at(i.src.slice(1)))));
console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED"); process.exit(fails ? 1 : 0);
