import { season } from "./src/lib/calendar999.mjs";

const WEATHER = {
  clear: { id: "clear", name: "Céu limpo", icon: "☀️", rain: 0, snow: 0, cloud: 0.18, fog: 0, wet: 0, lightning: false, dark: 0 },
  cloudy: { id: "cloudy", name: "Nublado", icon: "☁️", rain: 0, snow: 0, cloud: 0.72, fog: 0.15, wet: 0, lightning: false, dark: 0.25 },
  rain: { id: "rain", name: "Chuva", icon: "🌧️", rain: 0.7, snow: 0, cloud: 0.92, fog: 0.35, wet: 1, lightning: false, dark: 0.55 },
  storm: { id: "storm", name: "Tempestade", icon: "⛈️", rain: 1, snow: 0, cloud: 1, fog: 0.5, wet: 1, lightning: true, dark: 0.78 },
  fog: { id: "fog", name: "Nevoeiro", icon: "🌫️", rain: 0, snow: 0, cloud: 0.6, fog: 0.85, wet: 0.2, lightning: false, dark: 0.28 },
  snow: { id: "snow", name: "Neve", icon: "❄️", rain: 0, snow: 0.8, cloud: 0.85, fog: 0.45, wet: 0.1, lightning: false, dark: 0.38 },
};
const WEIGHTS = {
  caos: { clear: 45, cloudy: 25, rain: 18, storm: 5, fog: 7 },
  porto: { clear: 32, cloudy: 24, rain: 18, storm: 10, fog: 16 },
  serra: { clear: 28, cloudy: 22, fog: 15, snow: 30, rain: 5 },
  neon: { clear: 28, cloudy: 20, rain: 34, storm: 8, fog: 10 },
};
// v9.9.9c — clima sazonal (espelhado em src/lib/weather.ts): a estação do ano
// (hemisfério sul) ajusta os pesos por cidade — inverno com mais neve na
// Serra e mais nevoeiro no Porto, verão mais chuvoso em Caos/Neon.
const SEASONAL = {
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
const EVENT_WEATHER = new Map([[26, "storm"], [33, "snow"], [34, "rain"], [36, "storm"], [37, "fog"], [51, "fog"], [52, "snow"], [53, "clear"]]);

function hashText(text) {
  let h = 2166136261;
  for (const char of text) { h ^= char.charCodeAt(0); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function weatherFor(cityId, day, hour) {
  const normalizedHour = ((hour % 24) + 24) % 24;
  const allDay = hashText(`${cityId}:${day}:whole-day`) < 0.45;
  const block = allDay ? "day" : `block-${Math.floor(normalizedHour / 8)}`;
  const base = WEIGHTS[cityId] ?? WEIGHTS.caos;
  const seasonal = (SEASONAL[cityId] ?? {})[season(day)];
  const entries = Object.entries(base).map(([id, weight]) => [id, weight * (seasonal?.[id] ?? 1)]);
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = hashText(`${cityId}:${day}:${block}`) * total;
  for (const [id, weight] of entries) { roll -= weight; if (roll <= 0) return WEATHER[id]; }
  return WEATHER.clear;
}

function eventWeatherAt(nowMs) {
  const cycle = Math.floor(nowMs / 3_600_000);
  const into = nowMs / 1000 - cycle * 3_600;
  if (into >= 75) return null;
  let hash = (cycle * 2654435761) >>> 0;
  hash = Math.imul(hash ^ (hash >>> 15), 2246822519) >>> 0;
  hash = (hash ^ (hash >>> 13)) >>> 0;
  const weatherId = EVENT_WEATHER.get(hash % 56);
  return weatherId ? WEATHER[weatherId] : null;
}

/** Clima oficial do mundo; o evento global pode substituir o tempo base. */
export function worldEnvironment(cityId, worldDay, worldMinute, nowMs = Date.now()) {
  const base = weatherFor(cityId, 1000 + worldDay, Math.floor(worldMinute / 60));
  const eventWeather = eventWeatherAt(nowMs);
  return { weather: eventWeather ?? base, day: worldDay, minute: worldMinute, eventOverride: Boolean(eventWeather) };
}
