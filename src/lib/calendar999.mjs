// Urbanix — Calendário (v9.9.9e): meses REAIS —31/30, fevereiro com28 dias (29 no
// bissexto como em 2024/2028), ano de 365/366 dias. Dia 1 = 1 de janeiro do ano 1.
// A economia continua a usar o dia 1 do mês (isMonthStart) e o multiplicador do
// mês (jan fraco, dez forte) — só a leitura das datas é que passou a ser real.
//
// Regras da casa:
//  • bissexto é o ano múltiplo de 4, exceto séculos não múltiplos de 400;
//  • weekday(1) === 0 → o ano 1 começa numa segunda-feira;
//  • tudo o que marca dias no jogo (eventos, encontros, jornadas) usa estas
//    funções para converter dia-contínuo ↔ data real.

export const MONTHS_PER_YEAR = 12;
export const MONTH_NAMES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
export const MONTH_SHORT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
  "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
/** Dias de cada mês em ano comum (fevereiro = 28; o bissexto soma +1). */
export const MONTH_LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/** Nomes das semanas, começando na segunda. */
export const WEEKDAY_NAMES = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

export function isLeap(year) {
  const y = Math.floor(year);
  return y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
}
export function daysInYear(year) { return isLeap(year) ? 366 : 365; }
/** Dias de um mês (m = 0…11) num ano concreto. */
export function daysInMonth(year, m) { return m === 1 && isLeap(year) ? 29 : MONTH_LENGTHS[m]; }

/** Dias decorridos antes do 1 de janeiro de `year` (ano 1 começa no dia 1). */
function daysBeforeYear(year) {
  const t = Math.floor(year) - 1;
  return Math.floor(t / 4) * 1461 + (t % 4) * 365;
}

/** data → dia contínuo do jogo. */
export function dateToDay(year, month, dom) {
  let d = daysBeforeYear(Math.floor(year)) + 1;
  const m = Math.max(0, Math.min(11, Math.floor(month)));
  for (let i = 0; i < m; i++) d += daysInMonth(year, i);
  return d + Math.floor(dom) - 1;
}

/** dia contínuo → { year, month (0…11), dom }. */
export function dayToDate(day) {
  let y = 1, d = Math.max(1, Math.floor(day));
  while (d > daysInYear(y)) { d -= daysInYear(y); y++; }
  let m = 0;
  while (d > daysInMonth(y, m)) { d -= daysInMonth(y, m); m++; }
  return { year: y, month: m, dom: d };
}

export function monthIndex(day) { return dayToDate(day).month; }
export function dayOfMonth(day) { return dayToDate(day).dom; }
export function yearOf(day) { return dayToDate(day).year; }
export function monthName(day) { return MONTH_NAMES[dayToDate(day).month]; }

/** Dia da semana do dia contínuo: 0 = segunda … 6 = domingo. */
export function weekday(day) { return (Math.floor(day) - 1) % 7; }
export function isWeekend(day) { const w = weekday(day); return w === 5 || w === 6; }
/** Dia útil (segunda a sexta — o jogo não tem feriados). */
export function isBusinessDay(day) { return !isWeekend(day); }

/** Estações do hemisfério sul: dez/jan/fev = verão. */
export function season(day) {
  const m = monthIndex(day);
  if (m === 11 || m <= 1) return "verao";
  if (m <= 4) return "outono";
  if (m <= 7) return "inverno";
  return "primavera";
}
export const SEASON_NAMES = { verao: "Verão", outono: "Outono", inverno: "Inverno", primavera: "Primavera" };

/**
 * Multiplicador de negócios por mês (fixo, 12 meses). Média do ano = 1.0 —
 * não inflaciona a economia, só desloca dinheiro entre meses (jan fraco,
 * dez forte, verão/primeiros meses mais mornos).
 */
export const MONTH_BUSINESS_MULT = [0.85, 0.9, 1.0, 0.95, 1.0, 1.05, 1.1, 1.05, 1.0, 0.95, 1.0, 1.15];

export function monthBusinessMult(day) {
  return MONTH_BUSINESS_MULT[monthIndex(day)];
}

export function isMonthStart(day) {
  return dayOfMonth(day) === 1;
}

export function businessTone(day) {
  const m = monthBusinessMult(day);
  if (m >= 1.1) return "forte";
  if (m <= 0.9) return "fraco";
  if (m > 1.0) return "bom";
  if (m < 1.0) return "morno";
  return "estável";
}
