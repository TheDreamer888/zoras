// Páginas: ligações internas, textos PT iguais ao que se vê, e interesses iguais no formulário, no site e no servidor.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const pages = fs.readdirSync(root).filter((f) => f.endsWith(".html"));
let fails = 0;
const t = (name, cond, extra) => { console.log((cond ? "OK   " : "FAIL ") + name + (cond ? "" : " " + JSON.stringify(extra))); if (!cond) fails++; };
const un = (s) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

const contact = read("contacto.html");
const options = [...contact.matchAll(/<option value="([a-z]+)"/g)].map((m) => m[1]);
for (const p of pages) {
  const h = read(p);
  const bad = [];
  for (const [, u] of h.matchAll(/(?:href|src)="(\/[^"]*|#[^"]*)"/g)) {
    const [file, hash] = u.split("#");
    const [f, q] = file.split("?");
    const target = f === "" ? p : f === "/" ? "index.html" : f.slice(1);
    if (!fs.existsSync(path.join(root, target))) bad.push(u);
    else if (hash && !read(target).includes(`id="${hash}"`)) bad.push(u);
    const s = target === "contacto.html" && new URLSearchParams(q || "").get("s");
    if (s && !options.includes(s)) bad.push(u);
  }
  t(`${p}: ligações internas`, !bad.length, bad);
  const diff = [...h.matchAll(/data-pt="([^"]*)"[^>]*>([^<]*)</g)].filter((m) => un(m[1]) !== un(m[2])).map((m) => m[1]);
  t(`${p}: texto PT igual ao data-pt`, !diff.length, diff);
  t(`${p}: sem estilos nem scripts inline (CSP)`, !/ style="|<style|<script>| on[a-z]+="/.test(h));
}
const server = JSON.parse(/SERVICES = (\[.*?\])/.exec(read("functions/api/lead.js"))[1]);
const labels = [.../SERVICE_LABEL = \{([\s\S]*?)\};/.exec(read("app.js"))[1].matchAll(/^\s*([a-z]+):/gm)].map((m) => m[1]);
t("interesses iguais no formulário, no servidor e no site", options.join() === server.join() && options.join() === labels.join(), { options, server, labels });
const redirected = read("_redirects").split("\n").map((l) => l.split(" ")[0].replace(/^\//, "").replace(/\.html$/, ""));
t("nenhuma página existente está redirecionada", !pages.some((p) => redirected.includes(p.replace(".html", ""))));
console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
