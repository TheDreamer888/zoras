// Ferramentas exatas que o modelo pode pedir: contas, datas e contagem de letras. São funções puras:
// sem rede, sem ficheiros, sem eval. O texto que o modelo envia é interpretado por um analisador próprio.
const FN = { sqrt: Math.sqrt, abs: Math.abs, ln: Math.log, log: Math.log10, exp: Math.exp, sin: Math.sin, cos: Math.cos, tan: Math.tan, floor: Math.floor, ceil: Math.ceil,
  round: (x, n = 0) => { const k = 10 ** Math.min(12, Math.max(0, n)); return Math.round((x + Number.EPSILON * Math.sign(x)) * k) / k; }, mod: (a, b) => a - b * Math.floor(a / b), min: Math.min, max: Math.max };

// Expressão: + - * / ^ ( ) %, funções de FN, pi e e. "3.7%" vale 0.037. Decimais com ponto.
export function calcular(expr) {
  const s = String(expr).slice(0, 300).replace(/×/g, "*").replace(/[÷:]/g, "/").replace(/[−–]/g, "-").replace(/\*\*/g, "^");
  const T = s.match(/\d+\.?\d*(?:e[+-]?\d+)?|\.\d+|[a-z]+|\S/gi) || [];
  let i = 0, depth = 0;
  const bad = (m) => { throw new Error(m); };
  const eat = (t) => (T[i] === t ? (i++, true) : false);
  function sum() { let v = mul(); for (;;) { if (eat("+")) v += mul(); else if (eat("-")) v -= mul(); else return v; } }
  function mul() { let v = unary(); for (;;) { if (eat("*")) v *= unary(); else if (eat("/")) { const d = unary(); if (d === 0) bad("divisão por zero"); v /= d; } else return v; } }
  function unary() { if (eat("-")) return -unary(); if (eat("+")) return unary(); return pow(); }
  function pow() { const b = post(); return eat("^") ? b ** unary() : b; }
  function post() { let v = atom(); while (eat("%")) v /= 100; return v; }
  function atom() {
    if (++depth > 400) bad("expressão demasiado longa");
    const t = T[i++];
    if (t === undefined) bad("expressão incompleta");
    if (t === "(") { const v = sum(); if (!eat(")")) bad("falta fechar parênteses"); return v; }
    if (/^[\d.]/.test(t)) { const n = Number(t); return Number.isNaN(n) ? bad("número inválido: " + t) : n; }
    const k = t.toLowerCase();
    if (k === "pi") return Math.PI;
    if (k === "e") return Math.E;
    if (!Object.hasOwn(FN, k)) bad("não reconheço: " + t);
    if (!eat("(")) bad("falta abrir parênteses em " + k);
    const a = [sum()]; while (eat(",")) a.push(sum());
    if (!eat(")")) bad("falta fechar parênteses");
    return FN[k](...a);
  }
  const v = sum();
  if (i < T.length) bad("não reconheço: " + T[i]);
  if (!Number.isFinite(v)) bad("sem resultado finito");
  if (Math.abs(v) > Number.MAX_SAFE_INTEGER) return v.toPrecision(12) + " (aproximado)";
  return String(Number(v.toPrecision(15)));
}

const DAYS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
function day(t) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t || "").trim());
  const d = m && new Date(Date.UTC(+m[1], m[2] - 1, +m[3]));
  if (!d || d.toISOString().slice(0, 10) !== m[0]) throw new Error("data inválida (usa AAAA-MM-DD): " + String(t).slice(0, 20));
  return d;
}
const show = (d) => `${d.toISOString().slice(0, 10)}, ${DAYS[d.getUTCDay()]}`;
export function datas({ data, ate, somar_dias, somar_meses }) {
  const d = day(data);
  if (ate) { const n = Math.round((day(ate) - d) / 86400000); return `de ${show(d)} a ${show(day(ate))}: ${n} dias (${Math.trunc(n / 7)} semanas e ${Math.abs(n % 7)} dias)`; }
  if (somar_meses) { // 31 de janeiro + 1 mês é o último dia de fevereiro
    const n = Math.trunc(Number(somar_meses)) || 0, dd = d.getUTCDate();
    d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n);
    d.setUTCDate(Math.min(dd, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  }
  if (somar_dias) d.setUTCDate(d.getUTCDate() + (Math.trunc(Number(somar_dias)) || 0));
  return show(d);
}
export function contar({ texto, procurar }) {
  const t = String(texto || "").slice(0, 8000), base = (x) => x.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const out = [`${[...t].length} caracteres`, `${(t.match(/\p{L}/gu) || []).length} letras`, `${(t.match(/[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu) || []).length} palavras`];
  if (procurar) out.push(`"${String(procurar).slice(0, 40)}" aparece ${base(t).split(base(String(procurar))).length - 1} vezes (sem distinguir maiúsculas nem acentos)`);
  return out.join("; ");
}

const f = (name, description, properties, required) => ({ type: "function", function: { name, description, parameters: { type: "object", properties, required } } });
const str = (description) => ({ type: "string", description });
export const TOOLS = [
  f("calcular", "Calcula uma expressão aritmética com exatidão. Usa em qualquer conta que não seja trivial.", { expressao: str("Ex.: round(1250*(1+3.7%)^12, 2). Decimais com ponto. Funções: sqrt, round, mod, ln, log, min, max, abs, sin, cos.") }, ["expressao"]),
  f("datas", "Dia da semana de uma data, dias entre duas datas, ou somar dias e meses.", { data: str("AAAA-MM-DD"), ate: str("segunda data, para saber os dias entre as duas"), somar_dias: { type: "integer" }, somar_meses: { type: "integer" } }, ["data"]),
  f("contar", "Conta letras, palavras ou as vezes que algo aparece num texto.", { texto: str("o texto"), procurar: str("letra ou palavra a contar, opcional") }, ["texto"]),
];
const RUN = { calcular: (a) => calcular(a.expressao), datas, contar };
export function runTool(name, args) {
  try {
    if (!Object.hasOwn(RUN, name)) return "erro: ferramenta desconhecida";
    return String(RUN[name](typeof args === "string" ? JSON.parse(args || "{}") || {} : args || {}));
  } catch (e) { return "erro: " + String(e.message || e).slice(0, 120); }
}
