// Meteorologia determinística: o mesmo dia/hora/cidade dá sempre o mesmo tempo,
// por isso jogadores no mesmo mundo veem a mesma chuva sem sincronização extra.
import { season } from "@/lib/calendar999.mjs";
export type WeatherId = "clear" | "cloudy" | "rain" | "storm" | "fog" | "snow";
export type WeatherInfo = { id: WeatherId; name: string; icon: string; rain: number; snow: number; cloud: number; fog: number; wet: number; lightning: boolean; dark: number };

export const WEATHER: Record<WeatherId, WeatherInfo> = {
  clear: { id: "clear", name: "Céu limpo", icon: "☀️", rain: 0, snow: 0, cloud: 0.18, fog: 0, wet: 0, lightning: false, dark: 0 },
  cloudy: { id: "cloudy", name: "Nublado", icon: "☁️", rain: 0, snow: 0, cloud: 0.72, fog: 0.15, wet: 0, lightning: false, dark: 0.25 },
  rain: { id: "rain", name: "Chuva", icon: "🌧️", rain: 0.7, snow: 0, cloud: 0.92, fog: 0.35, wet: 1, lightning: false, dark: 0.55 },
  storm: { id: "storm", name: "Tempestade", icon: "⛈️", rain: 1, snow: 0, cloud: 1, fog: 0.5, wet: 1, lightning: true, dark: 0.78 },
  fog: { id: "fog", name: "Nevoeiro", icon: "🌫️", rain: 0, snow: 0, cloud: 0.6, fog: 0.85, wet: 0.2, lightning: false, dark: 0.28 },
  snow: { id: "snow", name: "Neve", icon: "❄️", rain: 0, snow: 0.8, cloud: 0.85, fog: 0.45, wet: 0.1, lightning: false, dark: 0.38 },
};

const WEIGHTS: Record<string, Partial<Record<WeatherId, number>>> = {
  caos: { clear: 45, cloudy: 25, rain: 18, storm: 5, fog: 7 },
  porto: { clear: 32, cloudy: 24, rain: 18, storm: 10, fog: 16 },
  serra: { clear: 28, cloudy: 22, fog: 15, snow: 30, rain: 5 },
  neon: { clear: 28, cloudy: 20, rain: 34, storm: 8, fog: 10 },
};

// v9.9.9c — clima sazonal (espelhado em environment.mjs): a estação do ano
// (hemisfério sul) ajusta os pesos por cidade — inverno com mais neve na
// Serra e mais nevoeiro no Porto, verão mais chuvoso em Caos/Neon.
type SeasonKey = "verao" | "outono" | "inverno" | "primavera";
const SEASONAL: Record<string, Partial<Record<SeasonKey, Partial<Record<WeatherId, number>>>>> = {
  caos: {
    verao: { clear: 0.7, rain: 1.6, storm: 1.6, cloudy: 1.1, fog: 0.8 },
    inverno: { clear: 1.35, rain: 0.45, storm: 0.5, fog: 1.1 },
    outono: { rain: 1.2, clear: 0.95 },
    primavera: { rain: 1.15, storm: 1.2, clear: 0.95 },
  },
  porto: {
    inverno: { fog: 1.5, rain: 1.3, clear: 0.75, cloudy: 1.1, storm: 1.2 },
    verao: { clear: 1.35, fog: 0.5, rain: 0.7, storm: 0.8 },
    outono: { fog: 1.2, rain: 1.1 },
    primavera: { rain: 1.1, clear: 1.05 },
  },
  serra: {
    inverno: { snow: 1.5, cloudy: 1.1, fog: 1.2, clear: 0.8, rain: 0.6 },
    verao: { snow: 0.3, clear: 1.3, rain: 1.6, fog: 0.7, cloudy: 0.95 },
    outono: { snow: 1.0, rain: 1.4, fog: 1.1 },
    primavera: { snow: 0.7, rain: 1.8, clear: 1.1, fog: 0.9 },
  },
  neon: {
    verao: { rain: 1.3, storm: 1.3, clear: 0.85, cloudy: 1.05, fog: 0.9 },
    inverno: { clear: 1.25, rain: 0.7, storm: 0.7 },
    outono: { rain: 1.15, storm: 1.1 },
    primavera: { rain: 1.1, clear: 1.05 },
  },
};

function hash(text: string) {
  let h = 2166136261;
  for (const c of text) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/**
 * Clima determinístico com janelas longas: em 45% dos dias a condição escolhida dura
 * o dia inteiro; nos restantes, muda no máximo a cada 8 horas do jogo.
 * Os pesos são ajustados pela estação do ano (v9.9.9c, calendar999).
 */
export function weatherFor(cityId: string, day: number, hour: number): WeatherInfo {
  const normalizedHour = ((hour % 24) + 24) % 24;
  const allDay = hash(`${cityId}:${day}:whole-day`) < 0.45;
  const block = allDay ? "day" : `block-${Math.floor(normalizedHour / 8)}`;
  const base = WEIGHTS[cityId] ?? WEIGHTS.caos;
  const seasonal = SEASONAL[cityId]?.[season(day) as SeasonKey];
  const weights: Partial<Record<WeatherId, number>> = {};
  for (const id of Object.keys(base) as WeatherId[]) {
    weights[id] = (base[id] ?? 0) * (seasonal?.[id] ?? 1);
  }
  const entries = Object.entries(weights) as [WeatherId, number][];
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let roll = hash(`${cityId}:${day}:${block}`) * total;
  for (const [id, w] of entries) { roll -= w; if (roll <= 0) return WEATHER[id]; }
  return WEATHER.clear;
}

export const isWetWeather = (w: WeatherInfo) => w.rain > 0.3 || w.snow > 0.3;
export const weekday = (day: number) => ((day - 1) % 7 + 7) % 7; // 0 = segunda
export const WEEKDAY_NAMES = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
export const isWeekend = (day: number) => weekday(day) >= 5;
