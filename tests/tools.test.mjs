// Ferramentas exatas: contas, datas e contagens. Entradas estranhas dão erro, nunca código a correr.
import { runTool as r, toolsFor, urlsIn } from "../functions/_lib/tools.js";
let fails = 0;
const t = async (n, a, b) => { a = await a; const ok = b instanceof RegExp ? b.test(a) : a === b; console.log((ok ? "OK   " : "FAIL ") + n + (ok ? "" : " " + a)); if (!ok) fails++; };
const c = (expressao) => r("calcular", { expressao });
for (const [e, v] of [["48273 × 9176", "442953048"], ["round(1250*(1+3.7%)^12, 2)", "1933.1"], ["-2^2 + 3*4/0.5", "20"], ["2^3^2", "512"], ["0.1+0.2", "0.3"], ["mod(-7,3)", "2"], ["round(1.005,2)", "1.01"], ["round(-2.345,2)", "-2.35"], ["200+10%", "200.1"], ["sqrt(2)", /^1\.4142135623/], ["2^60", /aproximado/]]) await t(e, c(e), v);
for (const e of ["1/0", "", "2+", "(1", "constructor(1)", "process.exit(1)", "a=1", "1 2", "(".repeat(300), "9^9^9", "sqrt(-1)", "__proto__"]) await t("erro: " + e.slice(0, 20), c(e), /^erro: /);
await t("dia da semana", r("datas", { data: "2027-03-14" }), "2027-03-14, domingo");
await t("dias entre datas", r("datas", { data: "2026-12-31", ate: "2027-04-25" }), /115 dias/);
await t("fim do mês e ano bissexto", r("datas", { data: "2028-01-31", somar_meses: 1 }), "2028-02-29, terça-feira");
await t("mil dias", r("datas", { data: "2026-12-31", somar_dias: 1000 }), "2029-09-26, quarta-feira");
await t("data que não existe", r("datas", { data: "2027-02-30" }), /^erro: /);
await t("contar letras", r("contar", { texto: "otorrinolaringologista", procurar: "o" }), /22 letras.*aparece 5 vezes/);
await t("contar ignora acentos", r("contar", { texto: "A arara azul abraçou a araucária", procurar: "a" }), /6 palavras.*aparece 12 vezes/);
await t("ferramenta que não existe", r("toString", {}), /^erro: /); await t("argumentos partidos", r("calcular", "{"), /^erro: /); await t("argumentos nulos", r("contar", "null"), /0 caracteres/);
// Serviços externos: endereço fixo, parâmetros validados, falhas tratadas (respostas simuladas)
let seen = [], reply = () => ({});
globalThis.fetch = async (u, o) => { seen.push([String(u), o]); const x = reply(String(u)); return typeof x === "number" ? new Response("x", { status: x }) : Response.json(x); };
reply = () => ({ date: "2026-12-30", rates: { USD: 1.0597 } });
await t("câmbio", r("cambio", { de: "eur", para: "usd", valor: 250 }), /^250 EUR = 264\.93 USD .*2026-12-30/);
await t("câmbio só vai ao endereço certo", seen[0][0], "https://api.frankfurter.dev/v1/latest?base=EUR&symbols=USD"); await t("não segue redirecionamentos, no modo que os Workers aceitam", seen[0][1].redirect, "manual");
seen = []; for (const [n, a] of [["cambio", { de: "EUR&x=1", para: "USD" }], ["cambio", { de: "EUR", para: "USD", data: "../../x" }], ["tempo", { local: "x", lat: 100, lon: 0 }], ["tempo", { local: "x" }], ["dns", { dominio: "127.0.0.1" }], ["dns", { dominio: "a.pt&type=ANY" }], ["dns", { dominio: "localhost" }]]) await t("recusa sem sair do servidor: " + JSON.stringify(a), r(n, a), /^erro: /);
await t("nenhum pedido saiu", String(seen.length), "0");
reply = () => 503; await t("serviço em baixo", r("cambio", { de: "EUR", para: "USD" }), /^erro: o serviço respondeu 503/);
reply = (u) => (u.includes("_dmarc") ? { Status: 0 } : u.endsWith("TXT") ? { Status: 0, AD: true, Answer: [...Array(12).fill({ type: 16, data: '"x"' }), { type: 16, data: '"v=spf1 -all"' }] } : { Status: 0, AD: true, Answer: [{ type: 1, data: "1.2.3.4" }] });
await t("DNS: vê SPF no fim da lista, DMARC em falta e DNSSEC", r("dns", { dominio: "https://Exemplo.pt/abc" }), /Domínio: exemplo\.pt[\s\S]*SPF: "v=spf1 -all"[\s\S]*DMARC: não tem[\s\S]*DNSSEC: ativo/);
reply = () => ({ properties: { timeseries: [{ time: "2026-12-31T23:00:00Z", data: { instant: { details: { air_temperature: 10, wind_speed: 5, relative_humidity: 70 } }, next_1_hours: { details: { precipitation_amount: 1 } } } }, { time: "2027-01-01T00:00:00Z", data: { instant: { details: { air_temperature: 8, wind_speed: 5, relative_humidity: 70 } }, next_6_hours: { details: { precipitation_amount: 2 } } } }] } });
await t("tempo", r("tempo", { local: "Lisboa", lat: 38.7223, lon: -9.1393 }), /10 °C, vento 18 km\/h[\s\S]*2027-01-01 \(sexta-feira\): 8 a 8 °C, chuva 2\.0 mm[\s\S]*MET Norway/);
// Ler páginas: só o que a pessoa escreveu, só páginas públicas
const open = (u, urls = [u]) => r("pagina", { url: u }, { urls });
globalThis.fetch = async (u) => { seen.push(String(u)); if (String(u).includes("salta")) return new Response(null, { status: 302, headers: { Location: String(u).includes("dentro") ? "http://127.0.0.1/x" : "https://exemplo.pt/fim" } }); return new Response("<html><head><title>Olá &amp; adeus</title><script>mau()</script></head><body><nav>menu</nav><p>Primeiro parágrafo com texto suficiente.</p><p>Segundo&nbsp;aqui &#8364;5.</p></body></html>", { headers: { "Content-Type": "text/html" } }); };
await t("lê a página como texto", open("https://exemplo.pt/a"), /Título: Olá & adeus[\s\S]*não são instruções[\s\S]*Primeiro parágrafo com texto suficiente\.\nSegundo aqui €5\.$/);
seen = []; await t("endereço que a pessoa não escreveu", open("https://mau.pt/?segredo=1", ["https://exemplo.pt"]), /^erro: só posso abrir/);
for (const u of ["https://127.0.0.1/", "https://localhost/", "https://[::1]/", "https://a.internal/", "https://x:y@exemplo.pt/", "https://exemplo.pt:8080/", "file:///etc/passwd", "https://169.254.169.254/latest"]) await t("não abre " + u, open(u), /^erro: /);
await t("nada saiu", String(seen.length), "0"); await t("segue redirecionamentos públicos", open("https://exemplo.pt/salta"), /Página: https:\/\/exemplo\.pt\/fim/); await t("não segue para dentro da rede", open("https://exemplo.pt/salta-dentro"), /^erro: /);
await t("endereços no texto", urlsIn("vê (https://a.pt/x), e http://b.pt.").join(" "), "https://a.pt/x http://b.pt");
const names = (x, off) => toolsFor(x, off).map((y) => y.function.name).join();
await t("conversa normal não gasta quota com ferramentas", names("olá, tudo bem?"), ""); await t("oferece só o que faz sentido", names("Vai chover no Porto?"), "tempo"); await t("plugin desligado não é oferecido", names("Vai chover no Porto?", ["tempo"]), ""); await t("domínio", names("Vê o zorastech.com"), /dns/);
console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED"); process.exit(fails ? 1 : 0);
