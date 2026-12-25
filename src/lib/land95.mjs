// 9.5 — economia dos terrenos: preço por localização, fator de rendimento e mercado de revenda.
// Este ficheiro é JavaScript puro para o servidor (server.mjs) e o cliente usarem as MESMAS contas.

export const BASE_LAND_PRICE = 10000;      // um terreno básico nunca custa menos que isto
export const RESALE_FEE = 0.05;            // taxa de escritura da Prefeitura na revenda a outro jogador
export const DAY_MINUTES = 24;             // 9.6 — um dia de jogo = 24 minutos reais (1 min de jogo = 1 s real)
export const UPKEEP_RATIO = 0.35;          // a manutenção vale 35% da receita bruta de um dia

/** Zonas quentes de cada cidade: mercados, bancos, casinos, praias e parques. */
const HOTSPOTS = {
  caos: [[0, -32], [-32, 2], [0, 0]],
  porto: [[-20, 12], [70, 12], [-20, -35], [-70, -35], [20, -65], [-20, 59]],
  serra: [[18, -22], [0, 0]],
  neon: [[25, -25], [-75, -25], [75, 25], [-25, 77], [25, 77]],
};

/** Quanto vale o metro quadrado em cada cidade (Neon é a metrópole caríssima). */
const CITY_LAND_FACTOR = { caos: 1, porto: 1.12, serra: 0.88, neon: 1.85 };

/** A cidade também paga melhor (menos que o preço, para o retorno não ser instantâneo). */
const CITY_INCOME_FACTOR = { caos: 1, porto: 1.04, serra: 0.96, neon: 1.12 };

export const LAND_ZONES = [
  { key: "periferia", label: "Periferia", icon: "🏚️", min: 0 },
  { key: "bairro", label: "Bairro tranquilo", icon: "🏘️", min: 0.28 },
  { key: "central", label: "Zona central", icon: "🏙️", min: 0.52 },
  { key: "premium", label: "Zona premium", icon: "💎", min: 0.78 },
];

export function hash01(text) {
  let h = 2166136261;
  for (let i = 0; i < String(text).length; i++) { h ^= String(text).charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

const clamp01 = (n) => Math.max(0, Math.min(1, n));

/** 0 = longe de tudo (periferia) · 1 = junto a um ponto quente (centro, praia, casino…). */
export function landPosition(lot) {
  const city = String(lot?.city ?? "caos");
  const spots = HOTSPOTS[city] ?? HOTSPOTS.caos;
  const x = Number(lot?.x) || 0; const z = Number(lot?.z) || 0;
  let best = Infinity;
  for (const [hx, hz] of spots) best = Math.min(best, Math.hypot(x - hx, z - hz));
  return clamp01(1 - best / 260);
}

/** Zona do terreno (para mostrar ao jogador). */
export function landZone(lot) {
  const p = landPosition(lot);
  let zone = LAND_ZONES[0];
  for (const z of LAND_ZONES) if (p >= z.min) zone = z;
  return { ...zone, position: p };
}

/** Multiplicador bruto de preço: cidade × localização × ruído determinístico. */
export function landMult(lot) {
  const city = String(lot?.city ?? "caos");
  const cityF = CITY_LAND_FACTOR[city] ?? 1;
  const loc = 0.8 + landPosition(lot) * 1.1;               // 0,80 (periferia) → 1,90 (premium)
  const noise = 0.96 + hash01(`land|${lot?.id ?? ""}`) * 0.08; // ±4% para os terrenos não serem todos iguais
  return cityF * loc * noise;
}

/**
 * Preço do terreno. Nunca abaixo de 10 000 (um terreno básico) e arredondado aos 250.
 * O `price` do lots.json só serve de referência quando a conta daria menos que isso.
 */
export function landPrice(lot) {
  const raw = BASE_LAND_PRICE * landMult(lot);
  const rounded = Math.round(raw / 250) * 250;
  const floor = Math.max(BASE_LAND_PRICE, Number(lot?.price) > BASE_LAND_PRICE ? Math.round(Number(lot.price) / 250) * 250 : BASE_LAND_PRICE);
  return Math.max(floor, rounded);
}

/** Terreno bom rende mais: raiz quadrada do rácio de preço (mantém o retorno parecido em toda a cidade). */
export function landIncomeMult(lot) {
  const price = landPrice(lot);
  const cityF = CITY_INCOME_FACTOR[String(lot?.city ?? "caos")] ?? 1;
  return Math.sqrt(price / BASE_LAND_PRICE) * cityF;
}

/** Receita bruta de um dia de jogo a partir da renda por minuto. */
export const dayGross = (incomePerMinute) => Math.max(0, Number(incomePerMinute) || 0) * DAY_MINUTES;

/** Quantos dias de jogo o investimento demora a pagar-se (capital → lucro líquido por dia). */
export function paybackDays(capital, incomePerMinute, upkeepPerDay) {
  const net = dayGross(incomePerMinute) - Math.max(0, Number(upkeepPerDay) || 0);
  if (!(net > 0)) return Infinity;
  return Number((Math.max(0, Number(capital) || 0) / net).toFixed(1));
}

// ---------------------------------------------------------------- revenda entre jogadores

/** Preço que o vendedor recebe depois da taxa da Prefeitura. */
export function resaleNet(price) {
  const p = Math.max(0, Math.round(Number(price) || 0));
  return Math.max(0, Math.round(p * (1 - RESALE_FEE)));
}
export const resaleFee = (price) => Math.max(0, Math.round(Number(price) || 0) - resaleNet(price));

/** Limites do preço pedido: de metade a três vezes o valor de mercado do terreno. */
export function salePriceBounds(lot) {
  const base = landPrice(lot);
  return { min: Math.round(base * 0.5 / 250) * 250, max: Math.round(base * 3 / 250) * 250, base };
}
export function sanitizeSalePrice(lot, price) {
  const b = salePriceBounds(lot);
  const n = Math.round((Number(price) || 0) / 250) * 250;
  return Math.max(b.min, Math.min(b.max, n));
}
/** Um lote pode ser posto à venda (não pode já estar listado por este preço e tem de ter dono). */
export function canListLot(entry) {
  return Boolean(entry && entry.ownerId && !(Number(entry.salePrice) > 0));
}
/** Compara o preço pedido com o valor de mercado: "bom negócio", "justo" ou "caro". */
export function dealOf(lot, salePrice) {
  const base = landPrice(lot);
  const ratio = (Number(salePrice) || 0) / base;
  if (ratio <= 0.8) return { key: "bom", label: "🟢 Bom negócio", tone: "text-emerald-300", ratio };
  if (ratio <= 1.25) return { key: "justo", label: "🟡 Preço justo", tone: "text-amber-300", ratio };
  return { key: "caro", label: "🔴 Caro", tone: "text-rose-300", ratio };
}

/** Construções disponíveis numa cidade (as genéricas dão em todas; as exclusivas só na sua). */
export function buildsForCity(builds, cityId) {
  const city = String(cityId ?? "caos");
  return (Array.isArray(builds) ? builds : []).filter((b) => !Array.isArray(b?.cities) || b.cities.length === 0 || b.cities.includes(city));
}
export const buildIsExclusive = (b) => Array.isArray(b?.cities) && b.cities.length > 0;
