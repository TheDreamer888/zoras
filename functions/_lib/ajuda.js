// Linhas de prevenção do suicídio por país: [linha, emergência, nome]. Todas são gratuitas e funcionam 24 horas, confirmadas em fontes oficiais em 31/12/2026.
// Só entram números confirmados. Nos outros países indica-se o diretório internacional Find A Helpline, parceiro da IASP.
const LINES = {
  PT: ["1411", "112", "Linha Nacional de Prevenção do Suicídio"], // portugal.gov.pt
  BR: ["188", "192", "CVV"], // cvv.org.br, Ministério da Saúde
  US: ["988", "911", "988 Suicide & Crisis Lifeline"], // samhsa.gov
  CA: ["988", "911", "9-8-8 Suicide Crisis Helpline"], // 988.ca
  GB: ["116 123", "999", "Samaritans"], // nhs.uk, samaritans.org
  IE: ["116 123", "112", "Samaritans"], // samaritans.org
  ES: ["024", "112", "Línea 024"], // sanidad.gob.es
  FR: ["3114", "112", "3114, numéro national de prévention du suicide"], // sante.gouv.fr
  DE: ["116 123", "112", "TelefonSeelsorge"], // gesund.bund.de
};
export const DIRECTORY = "https://findahelpline.com";
export const countryOf = (request) => { const c = request.cf?.country; return typeof c === "string" && /^[A-Z]{2}$/.test(c) && c !== "XX" && c !== "T1" ? c : ""; };
export const linesFor = (c) => (Object.hasOwn(LINES, c) ? LINES[c] : null);
// Frase para o modelo: nunca inventa um número
export function helpText(c) {
  const l = linesFor(c);
  return l ? `pela ligação, a pessoa parece estar neste país (${c}): ${l[0]} (${l[2]}, gratuita, 24 horas) e ${l[1]} em perigo imediato. Se ela disser que está noutro país, não uses estes números: indica o número de emergência local e ${DIRECTORY}`
    : `indica o número de emergência local e ${DIRECTORY}, que mostra linhas de apoio em cada país. Não sabes em que país está: não dês números de telefone, a não ser que ela diga o país e tenhas a certeza`;
}
// Cabeçalho lido pelo site para desenhar o cartão de ajuda: "188;192", ou "-" se não houver números confirmados
export const helpHeader = (c) => { const l = linesFor(c); return l ? `${l[0]};${l[1]}` : c ? "-" : ""; }; // vazio: país desconhecido, o site decide pelo fuso horário
