// Ferramentas exatas: contas, datas e contagens. Entradas estranhas dão erro, nunca código a correr.
import { runTool as r } from "../functions/_lib/tools.js";
let fails = 0;
const t = (n, a, b) => { const ok = b instanceof RegExp ? b.test(a) : a === b; console.log((ok ? "OK   " : "FAIL ") + n + (ok ? "" : " " + a)); if (!ok) fails++; };
const c = (expressao) => r("calcular", { expressao });
for (const [e, v] of [["48273 × 9176", "442953048"], ["round(1250*(1+3.7%)^12, 2)", "1933.1"], ["-2^2 + 3*4/0.5", "20"], ["2^3^2", "512"], ["0.1+0.2", "0.3"], ["mod(-7,3)", "2"], ["round(1.005,2)", "1.01"], ["round(-2.345,2)", "-2.35"], ["200+10%", "200.1"], ["sqrt(2)", /^1\.4142135623/], ["2^60", /aproximado/]]) t(e, c(e), v);
for (const e of ["1/0", "", "2+", "(1", "constructor(1)", "process.exit(1)", "a=1", "1 2", "(".repeat(300), "9^9^9", "sqrt(-1)", "__proto__"]) t("erro: " + e.slice(0, 20), c(e), /^erro: /);
t("dia da semana", r("datas", { data: "2027-03-14" }), "2027-03-14, domingo");
t("dias entre datas", r("datas", { data: "2026-12-31", ate: "2027-04-25" }), /115 dias/);
t("fim do mês e ano bissexto", r("datas", { data: "2028-01-31", somar_meses: 1 }), "2028-02-29, terça-feira");
t("mil dias", r("datas", { data: "2026-12-31", somar_dias: 1000 }), "2029-09-26, quarta-feira");
t("data que não existe", r("datas", { data: "2027-02-30" }), /^erro: /);
t("contar letras", r("contar", { texto: "otorrinolaringologista", procurar: "o" }), /22 letras.*aparece 5 vezes/);
t("contar ignora acentos", r("contar", { texto: "A arara azul abraçou a araucária", procurar: "a" }), /6 palavras.*aparece 12 vezes/);
t("ferramenta que não existe", r("toString", {}), /^erro: /); t("argumentos partidos", r("calcular", "{"), /^erro: /); t("argumentos nulos", r("contar", "null"), /0 caracteres/);
console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED"); process.exit(fails ? 1 : 0);
