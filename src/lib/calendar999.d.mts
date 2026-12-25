// 9.9.9e — calendário do mundo com MESES REAIS (31/30, fevereiro 28/29 no
// bissexto, ano de 365/366). Mesma API dos consumidores + novas funções de data.
export type Season = "verao" | "outono" | "inverno" | "primavera";
export type MonthInfo = { index: number; name: string; days: number; businessMult: number; isMonthStart: boolean; season: Season; seasonName: string; businessTone: "fraco" | "normal" | "forte"; };

export const MONTHS_PER_YEAR: number;
export const DAYS_PER_CYCLE: number;
export const MONTH_NAMES: string[];
export const MONTH_SHORT: string[];
export const MONTH_LENGTHS: number[];
export const WEEKDAY_NAMES: string[];
export const MONTH_BUSINESS_MULT: number[];
export const SEASON_NAMES: Record<Season, string>;

export function daysInYear(year: number): number;
export function isLeap(year: number): boolean;
export function daysInMonth(year: number, month: number): number;
export function daysBeforeYear(year: number): number;
export function dayToDate(day: number): { year: number; month: number; dom: number };
export function dateToDay(year: number, month: number, dom: number): number;
export function monthIndex(day: number): number;
export function dayOfMonth(day: number): number;
export function yearOf(day: number): number;
export function weekday(day: number): number;
export function isWeekend(day: number): boolean;
export function isBusinessDay(day: number): boolean;
export function monthName(day: number): string;
export function season(day: number): Season;
export function monthBusinessMult(day: number): number;
export function isMonthStart(day: number): boolean;
export function businessTone(day: number): "fraco" | "normal" | "forte";
export function monthInfo(day: number): MonthInfo;
export function daysInMonthOf(day: number): number;
