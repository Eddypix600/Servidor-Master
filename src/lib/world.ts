import { feiraGeo } from "./feira.mjs";
import { PACE_NEGOCIOS } from "./economy-difficulty.mjs";
import MANSIONS83 from './mansions83.json';
// Definição das quatro cidades: ruas, edifícios, casas, lotes, tesouros e temas visuais.
import CLOTHING_SHOPS from "./clothing-shops.json";
import LOT_DATA from "./lots.json";
import { CITY_TRAFFIC, expandCity, originOffset, quadOf, ROAD_GAP, ORIGIN_QUAD, WORLD_HALF } from "./cityplan";
import { landPrice } from "./land95.mjs";

export type CityId = "caos" | "porto" | "serra" | "neon";
export const CITY_IDS: CityId[] = ["caos", "porto", "serra", "neon"];

export type PlaceKind =
  | "mansion" | "clothingstore" | "umbrellashop" | "sportsclub" | "phonestore" | "home" | "market" | "factory" | "office" | "bank" | "park" | "arcade" | "hospital" | "ruins" | "school" | "housing" | "homestore"
  | "station" | "townhall" | "stock" | "lake" | "docks" | "hotel" | "beach" | "lighthouse" | "pier" | "casino" | "mine" | "farm"
  | "sawmill" | "inn" | "observatory" | "restaurant" | "tech" | "stadium" | "club" | "cinema" | "gym" | "dealer" | "garage" | "gas" | "feira"
  | "backpacks";

export type Place = {
  id: string; name: string; icon: string; kind: PlaceKind; x: number; z: number; w: number; d: number; h: number; color: number;
  solid?: boolean; // por omissão: h > 1
};
export type Lot = { kind?: "house" | "plot"; id: string; city: CityId; name: string; icon: string; x: number; z: number; price: number; income: number; color: number };
export const MIN_LOT_PRICE = 10000;
export const upgradeCost = (l: Lot, level: number) => Math.round(l.price * level * 0.8);
export const lotIncome = (l: Lot, level: number) => l.income * (1 + (level - 1) * 0.4) * PACE_NEGOCIOS;

export type RoadDef = { dir: "h" | "v"; at: number; from: number; to: number; w: number };
export type Rect = { x: number; z: number; w: number; d: number };
export type HouseDef = { id: string; x: number; z: number; w: number; d: number; h: number; color: number; roof: number; apt?: boolean };
export type Chest = { id: string; x: number; z: number };
/** Marcos decorativos grandes (roda-gigante, grua, moinho...). */
export type Landmark = { type: "ferris" | "crane" | "windmill" | "billboard" | "statue" | "garden"; x: number; z: number; w?: number; d?: number };
export type Theme = {
  ground: number; ground2: number; ground3: "grass" | "sand" | "snow" | "concrete"; sidewalk: number; tree: "oak" | "pine" | "palm" | "none";
  trees: number; neon: boolean; sea: boolean; mountains: boolean; traffic: number; fogFar: number; lamps: boolean;
};
export type CityDef = {
  id: CityId; name: string; icon: string; tagline: string; half: number; theme: Theme;
  roads: RoadDef[]; places: Place[]; houses: HouseDef[]; chests: Chest[]; water: Rect[]; piers: Rect[];
  spawn: { x: number; z: number }; hospitalId: string; stationId: string; marketIds: string[]; landmarks?: Landmark[];
};

const P = (id: string, name: string, icon: string, kind: PlaceKind, x: number, z: number, w: number, d: number, h: number, color: number, solid?: boolean): Place =>
  ({ id, name, icon, kind, x, z, w, d, h, color, solid });
const H = (id: string, x: number, z: number, color = 0xe9d8c4, roof = 0x9a3412, apt = false): HouseDef =>
  ({ id, x, z, w: apt ? 10 : 7, d: apt ? 10 : 7, h: apt ? 18 : 4.6, color, roof, apt });

/** Definições originais (v5.4) de cada cidade, em coordenadas locais -100..100. `buildWorld` desloca-as para o quadrante certo. */
function rawCities(): Record<CityId, CityDef> {
// ----------------------------------------------------------------------------------------------
// Urbanix (a cidade original, com tudo o que já existia)
// ----------------------------------------------------------------------------------------------
const CAOS: CityDef = {
  id: "caos", name: "Urbanix", icon: "🏙️", tagline: "A cidade original: fábricas, escritórios, parque e eventos caóticos.", half: 100,
  theme: { ground: 0x527d43, ground2: 0x486f3b, ground3: "grass", sidewalk: 0xc2c5c2, tree: "oak", trees: 90, neon: false, sea: false, mountains: false, traffic: 8, fogFar: 170, lamps: true },
  roads: [-20, 20, 45].flatMap((v) => [{ dir: "h" as const, at: v, from: -100, to: 100, w: 6 }, { dir: "v" as const, at: v, from: -100, to: 100, w: 6 }]),
  places: [
    P("casa", "Sua Casa", "🏠", "home", -30, -30, 10, 10, 7, 0xf9a8d4),
    P("mercado", "Mercado", "🛒", "market", 0, -32, 14, 9, 6, 0x86efac),
    P("fabrica", "Fábrica", "🏭", "factory", 32, -30, 16, 12, 10, 0x94a3b8),
    P("escritorio", "Escritório", "🏢", "office", 32, 2, 10, 10, 22, 0x7dd3fc),
    P("banco", "Banco", "🏦", "bank", -32, 2, 12, 10, 12, 0xfde68a),
    P("parque", "Parque", "🌳", "park", 0, 0, 16, 16, 0.3, 0x4ade80),
    P("arcade", "Arcade da Cidade", "🕹️", "arcade", -32, 32, 12, 10, 9, 0xc084fc),
    P("hospital", "Hospital", "🏥", "hospital", 32, 32, 12, 10, 11, 0xffffff),
    P("ruinas", "Ruínas Antigas", "🗿", "ruins", 0, 60, 12, 12, 4, 0x78716c),
    P("escola", "Escola Municipal", "🏫", "school", -60, 12, 14, 12, 8, 0xfbbf24),
    P("bairro", "Bairro Residencial", "🏘️", "housing", 80, 72, 16, 14, 7, 0xfca5a5),
    P("loja_casa", "Casa & Companhia", "🛋️", "homestore", 76, -62, 16, 12, 8, 0xf0abfc),
    P("estacao", "Estação Central", "🚉", "station", -62, -42, 12, 10, 7, 0x93c5fd),
    P("prefeitura", "Prefeitura", "🏛️", "townhall", 62, 34, 12, 10, 12, 0xe7e5e4),
    P("bolsa", "Bolsa de Valores", "📈", "stock", 64, 4, 10, 10, 16, 0x6ee7b7),
    P("lago", "Lago Azul", "🎣", "lake", -34, 62, 16, 12, 0.2, 0x38bdf8, true),
    P("restaurante", "Restaurante Sabor", "🍽️", "restaurant", -8, -47, 10, 8, 6, 0xfdba74),
    P("academia", "Academia Ferro", "🏋️", "gym", 58, -48, 10, 10, 6, 0xfca5a5),
    P("cinema", "Cine Estrela", "🎬", "cinema", 58, 78, 12, 10, 9, 0xa5b4fc),
  ],
  houses: [
    H("familia_ada", -72, 30, 0xf5d0c5, 0x9a3412), H("familia_rosa", -84, 30, 0xe7e5c4, 0x7c2d12), H("familia_celso", -82, -4, 0xd6e4cf, 0x365314),
    H("familia_tomas", -84, 12, 0xc7d2fe, 0x3730a3), H("familia_gil", -94, -4, 0xfde68a, 0x92400e),
    H("familia_bento", 72, 56, 0xfecaca, 0x7f1d1d), H("familia_joao", 84, 56, 0xbae6fd, 0x1e3a8a), H("familia_vera", 84, 30, 0xe9d5ff, 0x581c87),
  ],
  chests: [
    { id: "c1", x: -60, z: -60 }, { id: "c2", x: 60, z: -62 }, { id: "c3", x: -62, z: 58 }, { id: "c4", x: 62, z: 60 },
    { id: "c5", x: 0, z: 66 }, { id: "c6", x: -45, z: 45 }, { id: "c7", x: 48, z: -45 }, { id: "c8", x: 0, z: -62 },
  ],
  water: [], piers: [], spawn: { x: -22, z: -22 }, hospitalId: "hospital", stationId: "estacao", marketIds: ["mercado"],
};

// ----------------------------------------------------------------------------------------------
// Porto Marítimo
// ----------------------------------------------------------------------------------------------
const PORTO: CityDef = {
  id: "porto", name: "Porto Marítimo", icon: "⚓", tagline: "Docas, pesca, praias, casino e um farol sobre o mar.", half: 100,
  theme: { ground: 0x6f8f55, ground2: 0x5f7f49, ground3: "grass", sidewalk: 0xd2cfc4, tree: "palm", trees: 46, neon: false, sea: true, mountains: false, traffic: 6, fogFar: 150, lamps: true },
  roads: [
    ...[-40, 0, 40].map((x) => ({ dir: "v" as const, at: x, from: -100, to: 52, w: 7 })),
    { dir: "h", at: -10, from: -100, to: 100, w: 8 }, { dir: "h", at: 30, from: -100, to: 100, w: 8 }, { dir: "h", at: 52, from: -100, to: 100, w: 6 },
  ],
  places: [
    P("p_estacao", "Estação Rodoviária", "🚉", "station", -70, 10, 12, 10, 7, 0x93c5fd),
    P("p_peixe", "Mercado do Peixe", "🐟", "market", -20, 12, 14, 10, 6, 0x7dd3fc),
    P("p_prefeitura", "Prefeitura do Porto", "🏛️", "townhall", 20, 12, 12, 10, 11, 0xe7e5e4),
    P("p_banco", "Banco do Porto", "🏦", "bank", 70, 12, 12, 10, 10, 0xfde68a),
    P("p_hotel", "Hotel Maré Alta", "🏨", "hotel", -20, -35, 14, 12, 18, 0xfbcfe8),
    P("p_hospital", "Hospital do Porto", "🏥", "hospital", 20, -35, 12, 10, 10, 0xffffff),
    P("p_cassino", "Casa da Sorte", "🎰", "casino", -70, -35, 12, 10, 9, 0xfca5a5),
    P("p_restaurante", "Taberna do Mar", "🍽️", "restaurant", 70, -35, 12, 8, 6, 0xfdba74),
    P("p_escola", "Escola do Porto", "🏫", "school", -70, -65, 14, 12, 8, 0xfbbf24),
    P("p_mercado", "Mercearia Central", "🛒", "market", 20, -65, 14, 9, 6, 0x86efac),
    P("p_doca", "Doca de Carga", "🏗️", "docks", 62, 42, 18, 9, 8, 0x64748b),
    P("p_farol", "Farol da Ponta", "🗼", "lighthouse", 92, 45, 5, 5, 22, 0xf8fafc),
    P("p_praia", "Praia Dourada", "🏖️", "beach", -20, 59, 44, 6, 0.1, 0xfde68a, false),
    P("p_cais", "Cais de Pesca", "🎣", "pier", 30, 75, 6, 30, 0.3, 0x92400e, false),
  ],
  houses: [
    H("pf_marta", -90, 6, 0xbfdbfe, 0x1e3a8a), H("pf_ruben", -90, 18, 0xfed7aa, 0x9a3412), H("pf_santos", -54, 4, 0xfecdd3, 0x9f1239),
    H("pf_lopes", 90, 6, 0xd9f99d, 0x3f6212), H("pf_diana", 90, 18, 0xe9d5ff, 0x6b21a8), H("pf_rocha", -90, -45, 0xfef08a, 0x854d0e),
    H("pf_vaz", 90, -45, 0xa7f3d0, 0x065f46), H("pf_neves", 90, -60, 0xfbcfe8, 0x9d174d),
  ],
  chests: [{ id: "pc1", x: -92, z: -80 }, { id: "pc2", x: 92, z: -80 }, { id: "pc3", x: -60, z: 48 }, { id: "pc4", x: 0, z: -90 }, { id: "pc5", x: 90, z: 58 }, { id: "pc6", x: 45, z: -60 }],
  water: [{ x: 0, z: 84, w: 240, d: 44 }], piers: [{ x: 30, z: 75, w: 6, d: 30 }, { x: 70, z: 62, w: 12, d: 6 }],
  spawn: { x: -70, z: 18 }, hospitalId: "p_hospital", stationId: "p_estacao", marketIds: ["p_peixe", "p_mercado"],
};

// ----------------------------------------------------------------------------------------------
// Vila Serra
// ----------------------------------------------------------------------------------------------
const SERRA: CityDef = {
  id: "serra", name: "Vila Serra", icon: "⛰️", tagline: "Minas, quintas, serração, lago gelado e céus estrelados.", half: 100,
  theme: { ground: 0xc4d4df, ground2: 0x9fb7c8, ground3: "snow", sidewalk: 0xd8e0e5, tree: "pine", trees: 140, neon: false, sea: false, mountains: true, traffic: 3, fogFar: 140, lamps: true },
  roads: [
    { dir: "v", at: 0, from: -100, to: 100, w: 6 }, { dir: "v", at: 50, from: -100, to: 100, w: 6 },
    { dir: "h", at: -5, from: -100, to: 100, w: 6 }, { dir: "h", at: 40, from: -100, to: 100, w: 6 },
  ],
  places: [
    P("s_estacao", "Estação da Serra", "🚉", "station", -16, -20, 12, 10, 7, 0x93c5fd),
    P("s_mercado", "Mercado Rural", "🛒", "market", 18, -22, 12, 9, 5, 0x86efac),
    P("s_estalagem", "Estalagem do Pinhal", "🛏️", "inn", 18, 14, 14, 10, 8, 0xfcd9a8),
    P("s_prefeitura", "Casa do Povo", "🏛️", "townhall", -18, 14, 12, 10, 9, 0xe7e5e4),
    P("s_hospital", "Posto de Saúde", "🏥", "hospital", 18, 62, 10, 8, 6, 0xffffff),
    P("s_mina", "Mina do Vale", "⛏️", "mine", -70, -50, 14, 10, 6, 0x78716c),
    P("s_fazenda", "Fazenda Verdejante", "🌾", "farm", -60, 72, 16, 12, 5, 0xdc9a6c),
    P("s_serracao", "Serração Pinheiro", "🪚", "sawmill", 75, -40, 14, 10, 6, 0xb45309),
    P("s_obs", "Observatório Estelar", "🔭", "observatory", 75, 15, 8, 8, 12, 0xe2e8f0),
    P("s_escola", "Escola da Serra", "🏫", "school", -60, 10, 12, 10, 6, 0xfbbf24),
    P("s_lago", "Lago Gélido", "🎣", "lake", 72, 72, 22, 16, 0.2, 0x7dd3fc, true),
  ],
  houses: [
    H("sf_pires", -35, 16, 0xe7d1b5, 0x7c2d12), H("sf_alves", -35, 62, 0xd9e2c4, 0x365314), H("sf_cruz", 35, 62, 0xf1d5d0, 0x7f1d1d),
    H("sf_matos", 36, 25, 0xc8d6e5, 0x1e3a8a), H("sf_gomes", -90, 30, 0xf3e0a8, 0x92400e), H("sf_dias", 90, 28, 0xd4c1e8, 0x581c87),
  ],
  chests: [{ id: "sc1", x: -90, z: -85 }, { id: "sc2", x: 90, z: -85 }, { id: "sc3", x: -90, z: 90 }, { id: "sc4", x: 30, z: 85 }, { id: "sc5", x: -30, z: -70 }, { id: "sc6", x: 40, z: -75 }],
  water: [], piers: [], spawn: { x: 6, z: -12 }, hospitalId: "s_hospital", stationId: "s_estacao", marketIds: ["s_mercado"],
};

// ----------------------------------------------------------------------------------------------
// Metrópole Neon
// ----------------------------------------------------------------------------------------------
const NEON: CityDef = {
  id: "neon", name: "Metrópole Neon", icon: "🌃", tagline: "Arranha-céus, Bolsa, tecnologia, casino, estádio e vida noturna.", half: 100,
  theme: { ground: 0x3b4252, ground2: 0x343a49, ground3: "concrete", sidewalk: 0x9aa0ad, tree: "none", trees: 16, neon: true, sea: false, mountains: false, traffic: 12, fogFar: 150, lamps: true },
  roads: [-50, 0, 50].flatMap((v) => [{ dir: "h" as const, at: v, from: -100, to: 100, w: 8 }, { dir: "v" as const, at: v, from: -100, to: 100, w: 8 }]),
  places: [
    P("n_terminal", "Terminal Neon", "🚉", "station", -25, -77, 14, 10, 10, 0x93c5fd),
    P("n_bolsa", "Bolsa Neon", "📈", "stock", 25, -77, 14, 12, 30, 0x34d399),
    P("n_techhub", "TechHub", "💻", "tech", -25, -25, 14, 12, 26, 0x60a5fa),
    P("n_cassino", "Casino Dragão", "🎰", "casino", 25, -25, 16, 12, 14, 0xf87171),
    P("n_banco", "Banco Central", "🏦", "bank", -75, -25, 12, 10, 20, 0xfde68a),
    P("n_hospital", "Hospital Central", "🏥", "hospital", 75, -25, 12, 10, 12, 0xffffff),
    P("n_prefeitura", "Prefeitura Neon", "🏛️", "townhall", -75, -77, 12, 10, 16, 0xe7e5e4),
    P("n_estadio", "Estádio Neon", "🏟️", "stadium", 75, -77, 20, 16, 12, 0xc4b5fd),
    P("n_clube", "Clube Pulsar", "🪩", "club", -25, 25, 14, 10, 8, 0xe879f9),
    P("n_cinema", "Cinema IMAX", "🎬", "cinema", 25, 25, 14, 10, 10, 0xa5b4fc),
    P("n_mall", "Shopping Neon", "🛍️", "market", 75, 25, 18, 12, 10, 0xfda4af),
    P("n_restaurante", "Restaurante Estrela", "🍽️", "restaurant", -75, 25, 12, 8, 6, 0xfdba74),
    P("n_ginasio", "Ginásio Titan", "🏋️", "gym", -75, 77, 12, 10, 7, 0xfca5a5),
    P("n_parque", "Parque Central", "🌳", "park", -25, 77, 20, 16, 0.3, 0x4ade80),
    P("n_hotel", "Hotel Aurora", "🏨", "hotel", 25, 77, 14, 12, 28, 0xfbcfe8),
    P("n_escola", "Universidade Neon", "🏫", "school", 75, 77, 14, 12, 8, 0xfbbf24),
  ],
  houses: [
    H("nf_apt1", -92, -10, 0xcbd5e1, 0x334155, true), H("nf_apt2", 92, -10, 0xd1d5db, 0x374151, true),
    H("nf_apt3", -92, 35, 0xc7d2fe, 0x312e81, true), H("nf_apt4", 92, 38, 0xfecdd3, 0x881337, true),
  ],
  chests: [{ id: "nc1", x: -96, z: -96 }, { id: "nc2", x: 96, z: -96 }, { id: "nc3", x: -96, z: 96 }, { id: "nc4", x: 96, z: 96 }, { id: "nc5", x: -62, z: -48 }, { id: "nc6", x: 62, z: 48 }],
  water: [], piers: [], spawn: { x: -25, z: -66 }, hospitalId: "n_hospital", stationId: "n_terminal", marketIds: ["n_mall"],
};

return { caos: CAOS, porto: PORTO, serra: SERRA, neon: NEON };
}

export const getCity = (id: string | undefined): CityDef => CITIES[(id as CityId)] ?? CITIES.caos;
export const lotsOf = (cityId: string) => LOTS.filter((lot) => lot.city === cityId);

export const placeSolid = (p: Place) => p.solid ?? p.h > 1;
export function findPlace(city: CityDef, id: string) { return city.places.find((p) => p.id === id); }
export function houseOf(city: CityDef, familyId: string) { return city.houses.find((h) => h.id === familyId); }
/** Ponto à porta do edifício (as portas estão sempre voltadas para +Z). */
export function doorOf(p: { x: number; z: number; d: number }) { return { x: p.x, z: p.z + p.d / 2 + 1.5 }; }
/** Ponto de destino de um local: porta (edifícios), centro/zona (espaços abertos) ou margem (lagos). */
export function placeTarget(p: Place, seed = 0): { x: number; z: number } {
  const a = (seed % 628) / 100;
  if (p.kind === "pier") return { x: p.x, z: p.z - p.d / 2 + 3 + (seed % 7) };
  if (p.kind === "beach" || p.kind === "park") return { x: p.x + Math.cos(a) * p.w * 0.38, z: p.z + Math.sin(a) * p.d * 0.38 };
  if (p.kind === "lake") return { x: p.x + Math.cos(a) * (p.w / 2 + 1.6), z: p.z + p.d / 2 + 1.6 };
  if (p.kind === "ruins") return { x: p.x + Math.cos(a) * (p.w / 2 + 2), z: p.z + Math.sin(a) * (p.d / 2 + 2) };
  // 9.9.9f — na feira os NPCs espalham-se pelas bancas e bancos, sem cair dentro do palco/atrações
  if (p.kind === "feira") {
    const g = feiraGeo(p.x, p.z);
    for (let i = 0; i < 10; i++) {
      const ang = a + i * 2.39996, rad = 8 + ((seed >> i) % 5) * 6;
      const x = p.x + Math.cos(ang) * rad, z = p.z + Math.sin(ang) * rad;
      const dentro = Math.abs(x - p.x) < p.w / 2 - 2.5 && Math.abs(z - p.z) < p.d / 2 - 2.5;
      const noPalco = Math.abs(x - g.palco.x) < g.palco.w / 2 + 2 && Math.abs(z - g.palco.z) < g.palco.d / 2 + 2;
      const naRussa = Math.abs(x - g.russa.x) < g.russa.w / 2 + 2 && Math.abs(z - g.russa.z) < g.russa.d / 2 + 2;
      const naFonte = Math.hypot(x - g.fonte.x, z - g.fonte.z) < g.fonte.r + 2.2;
      const noCarro = Math.hypot(x - g.carrossel.x, z - g.carrossel.z) < g.carrossel.r + 2.2;
      if (dentro && !noPalco && !naRussa && !naFonte && !noCarro) return { x, z };
    }
    return { x: p.x, z: p.z + p.d / 2 - 4 }; // corredor do portão
  }
  return doorOf(p);
}
export function houseDoor(h: HouseDef) { return { x: h.x, z: h.z + h.d / 2 + 1.5 }; }
export function lotDoor(l: Lot) { return { x: l.x, z: l.z + 5 }; }
export function waterRects(city: CityDef): Rect[] {
  return [...city.water, ...city.places.filter((p) => p.kind === "lake").map((p) => ({ x: p.x, z: p.z, w: p.w, d: p.d }))];
}

// ---------- horários de funcionamento ----------
const HOURS: Partial<Record<PlaceKind, [number, number]>> = {
  market: [7, 22], restaurant: [8, 23], factory: [6, 20], office: [8, 18], bank: [8, 17], arcade: [10, 26], school: [7, 15],
  docks: [5, 19], mine: [6, 20], farm: [6, 19], sawmill: [6, 19], tech: [8, 22], casino: [16, 28], townhall: [8, 18], stock: [9, 17],
  cinema: [12, 26], club: [21, 29], gym: [6, 22], homestore: [9, 20], observatory: [19, 30], stadium: [14, 23], station: [5, 24],
};
export function placeHours(kind: PlaceKind): [number, number] | null { return HOURS[kind] ?? null; }
/** Locais que só abrem de segunda a sexta. */
const WEEKDAYS_ONLY = new Set<PlaceKind>(["school", "office", "bank", "townhall", "stock"]);
export const closesOnWeekend = (kind: PlaceKind) => WEEKDAYS_ONLY.has(kind);
const normHour = (hourFloat: number) => { const v = Number.isFinite(hourFloat) ? hourFloat : 12; return ((v % 24) + 24) % 24; };
export function isOpenAt(kind: PlaceKind, hourFloat: number, weekendDay = false) {
  const hours = HOURS[kind];
  if (!hours) return true;
  if (weekendDay && WEEKDAYS_ONLY.has(kind)) return false;
  const [open, close] = hours;
  const h = normHour(hourFloat);
  return close > 24 ? h >= open || h < close - 24 : h >= open && h < close;
}
const hh = (n: number) => `${String(Math.floor(n) % 24).padStart(2, "0")}h`;
/** Explica porque é que um local está fechado agora (ou devolve null se estiver aberto). */
export function closedReason(kind: PlaceKind, hourFloat: number, weekendDay = false): { why: "weekend" | "early" | "late"; text: string } | null {
  if (isOpenAt(kind, hourFloat, weekendDay)) return null;
  const hours = HOURS[kind]; if (!hours) return null;
  const [open, close] = hours;
  if (weekendDay && WEEKDAYS_ONLY.has(kind)) return { why: "weekend", text: `está fechado ao fim de semana (abre de Seg a Sex, ${hh(open)}–${hh(close)})` };
  const h = normHour(hourFloat);
  if (h < open) return { why: "early", text: `ainda está fechado (abre às ${hh(open)})` };
  return { why: "late", text: `já fechou às ${hh(close)} (abre amanhã às ${hh(open)})` };
}
export const formatHours = (kind: PlaceKind) => { const h = HOURS[kind]; return h ? `${hh(h[0])}–${hh(h[1])}${WEEKDAYS_ONLY.has(kind) ? " (Seg–Sex)" : ""}` : "24h"; };


// ----------------------------------------------------------------------------------------------
// Montagem do mundo 2x2 (v5.5)
// ----------------------------------------------------------------------------------------------
type Box = { x: number; z: number; w: number; d: number };

/** Afasta edifícios, casas e terrenos das estradas (passeio de 5,4 m + canteiro: ROAD_GAP do asfalto à fachada). */
function spaceFromRoads(cities: Record<CityId, CityDef>, lots: Lot[]) {
  for (const id of CITY_IDS) {
    const c = cities[id]; const half = c.half;
    const items: Box[] = [...c.places.filter(placeSolid) as unknown as Box[], ...c.houses as unknown as Box[]];
    const lotBoxes = lots.filter((l) => l.city === id).map((l) => ({ ref: l, box: { x: l.x, z: l.z, w: 5, d: 5 } }));
    const all: { get: () => Box; set: (x: number, z: number) => void }[] = [
      ...items.map((b) => ({ get: () => b, set: (x: number, z: number) => { b.x = x; b.z = z; } })),
      ...lotBoxes.map((l) => ({ get: () => ({ x: l.ref.x, z: l.ref.z, w: 5, d: 5 }), set: (x: number, z: number) => { l.ref.x = x; l.ref.z = z; } })),
    ];
    // Para cada eixo: encontra a rua mais próxima de cada lado e mantém a fachada a ROAD_GAP do asfalto.
    // Se o quarteirão for demasiado estreito para a margem completa, o edifício fica centrado entre as ruas.
    const MIN_GAP = 1.4;
    const fit = (center: number, size: number, edges: { lo: number; hi: number }[]) => {
      let lo = -half, hi = half;
      for (const e of edges) { if (e.hi <= center + 0.01 && e.hi > lo) lo = e.hi; if (e.lo >= center - 0.01 && e.lo < hi) hi = e.lo; }
      const gapLo = lo === -half ? 2 : 0, gapHi = hi === half ? 2 : 0; // margem ao limite do mundo
      const free = hi - lo - gapLo - gapHi; const gap = Math.max(MIN_GAP, Math.min(ROAD_GAP, (free - size) / 2));
      const min = lo + gapLo + (lo === -half ? 0 : gap) + size / 2, max = hi - gapHi - (hi === half ? 0 : gap) - size / 2;
      return max < min ? (lo + hi) / 2 : Math.max(min, Math.min(max, center));
    };
    for (let pass = 0; pass < 3; pass++) for (const it of all) {
      const b = it.get();
      const vEdges = c.roads.filter((r) => r.dir === "v" && b.z + b.d / 2 > r.from - 2 && b.z - b.d / 2 < r.to + 2).map((r) => ({ lo: r.at - r.w / 2, hi: r.at + r.w / 2 }));
      const hEdges = c.roads.filter((r) => r.dir === "h" && b.x + b.w / 2 > r.from - 2 && b.x - b.w / 2 < r.to + 2).map((r) => ({ lo: r.at - r.w / 2, hi: r.at + r.w / 2 }));
      it.set(fit(b.x, b.w, vEdges), fit(b.z, b.d, hEdges));
    }
    // desfaz sobreposições criadas pelo deslocamento (afasta a casa/terreno, ou o edifício menor, ao longo do eixo livre)
    for (let pass = 0; pass < 8; pass++) {
      let moved = false;
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
        const a = all[i].get(), b = all[j].get();
        const ox = (a.w + b.w) / 2 + 2.5 - Math.abs(a.x - b.x), oz = (a.d + b.d) / 2 + 2.5 - Math.abs(a.z - b.z);
        if (ox <= 0 || oz <= 0) continue;
        const mover = j >= items.length || (i < items.length && b.w * b.d <= a.w * a.d) ? all[j] : all[i];
        const mb = mover.get(), ob = mover === all[j] ? a : b;
        const other = mover === all[j] ? all[i] : all[j];
        // repartidos pelos dois (o ajuste às ruas pode devolver um deles ao sítio)
        if (ox < oz) { const d = ox / 2 + 0.1; mover.set(mb.x + (mb.x >= ob.x ? d : -d), mb.z); other.set(ob.x + (mb.x >= ob.x ? -d : d), ob.z); }
        else { const d = oz / 2 + 0.1; mover.set(mb.x, mb.z + (mb.z >= ob.z ? d : -d)); other.set(ob.x, ob.z + (mb.z >= ob.z ? -d : d)); }
        moved = true;
      }
      if (!moved) break;
      for (const it of all) { const b = it.get(); const vE = c.roads.filter((r) => r.dir === "v" && b.z + b.d / 2 > r.from - 2 && b.z - b.d / 2 < r.to + 2).map((r) => ({ lo: r.at - r.w / 2, hi: r.at + r.w / 2 })); const hE = c.roads.filter((r) => r.dir === "h" && b.x + b.w / 2 > r.from - 2 && b.x - b.w / 2 < r.to + 2).map((r) => ({ lo: r.at - r.w / 2, hi: r.at + r.w / 2 })); it.set(fit(b.x, b.w, vE), fit(b.z, b.d, hE)); }
    }
    // o ponto de entrada nunca pode ficar dentro de um edifício
    const boxes = all.map((it) => it.get());
    const clash = (x: number, z: number) => boxes.some((b) => Math.abs(x - b.x) < b.w / 2 + 2.5 && Math.abs(z - b.z) < b.d / 2 + 2.5) || c.water.some((w) => Math.abs(x - w.x) < w.w / 2 && Math.abs(z - w.z) < w.d / 2);
    if (clash(c.spawn.x, c.spawn.z)) {
      search: for (let r = 2; r <= 40; r += 2) for (let k = 0; k < 16; k++) { const x = c.spawn.x + Math.cos((k / 16) * Math.PI * 2) * r, z = c.spawn.z + Math.sin((k / 16) * Math.PI * 2) * r; if (!clash(x, z)) { c.spawn = { x, z }; break search; } }
    }
  }
}

/** Serviços automotivos (stand, oficina, posto) na área original; a porta fica virada para uma estrada horizontal. */
function addCarServices(cities: Record<CityId, CityDef>, lots: Lot[]) {
  const specs: [string, string, string, PlaceKind, number, number, number, number][] = [
    ["stand", "Stand de Carros", "🚘", "dealer", 14, 9, 5.5, 0x60a5fa],
    ["oficina", "Oficina", "🔧", "garage", 11, 8, 5, 0xf97316],
    ["posto", "Posto de Combustível", "⛽", "gas", 10, 7, 4.5, 0xef4444],
    ["wytel", "WyTel · Telefones & NET", "📱", "phonestore", 9, 7, 5, 0x06b6d4],
  ];
  for (const id of CITY_IDS) {
    const c = cities[id]; const off = originOffset(id);
    const x0 = off.x - 100 + 6, x1 = off.x + 100 - 6, z0 = off.z - 100 + 6, z1 = off.z + 100 - 6;
    const taken: Box[] = [...c.places.filter(placeSolid) as unknown as Box[], ...c.houses as unknown as Box[], ...c.water, ...lots.filter((l) => l.city === id).map((l) => ({ x: l.x, z: l.z, w: 5, d: 5 }))];
    const placed: Box[] = [];
    for (const [pid, name, icon, kind, w, d, h, color] of specs) {
      const sx0 = kind === "phonestore" ? -c.half + 6 : x0, sx1 = kind === "phonestore" ? c.half - 6 : x1;
      const sz0 = kind === "phonestore" ? -c.half + 6 : z0, sz1 = kind === "phonestore" ? c.half - 6 : z1;
      let best: { x: number; z: number; score: number } | null = null;
      for (const r of c.roads) { if (r.dir !== "h") continue;
        for (let a = Math.max(r.from + 12, sx0 + w / 2); a <= Math.min(r.to - 12, sx1 - w / 2); a += 2) {
          const x = a, z = r.at - r.w / 2 - ROAD_GAP - d / 2;
          if (kind === "phonestore" && Math.hypot(x-c.spawn.x,z-c.spawn.z)<18) continue;
          if (z - d / 2 < sz0 || z + d / 2 > sz1) continue;
          if ([...taken, ...placed].some((b) => Math.abs(b.x - x) < (b.w + w) / 2 + 3 && Math.abs(b.z - z) < (b.d + d) / 2 + 3)) continue;
          if (c.roads.some((o) => { if (o === r) return false; const al = o.dir === "h" ? x : z, ac = o.dir === "h" ? z : x, hl = o.dir === "h" ? w / 2 : d / 2, hc = o.dir === "h" ? d / 2 : w / 2; return al + hl > o.from - 2 && al - hl < o.to + 2 && Math.abs(ac - o.at) < o.w / 2 + hc + ROAD_GAP; })) continue;
          const score = Math.abs(x - off.x) * 0.6 + Math.abs(z - off.z) * 0.6 + placed.reduce((s, b) => s + (Math.hypot(b.x - x, b.z - z) < 45 ? 80 : 0), 0);
          if (!best || score < best.score) best = { x, z, score };
        }
      }
      if (best) { c.places.push(P(pid, name, icon, kind, best.x, best.z, w, d, h, color)); placed.push({ x: best.x, z: best.z, w, d }); }
    }
  }
}


/** 8.9.4 — Uma loja de guarda-chuvas por cidade, num espaço vazio virado para uma rua.
 *  Escolhe o sítio com menos vizinhos num raio de 34 m, para não empurrar casas nem lotes. */
function addUmbrellaShops(cities: Record<CityId, CityDef>, lots: Lot[]) {
  const names: Record<CityId, string> = {
    caos: "Chuva & Cia · Guarda-Chuvas",
    porto: "Casa do Guarda-Chuva",
    serra: "Sombrinha da Serra",
    neon: "Neon Chuva · Guarda-Chuvas",
  };
  const W = 9, D = 7, H = 4.6;
  for (const id of CITY_IDS) {
    const c = cities[id];
    // 8.9.4 — conta com TUDO o que já ocupa o mapa (inclusive parques e decoração), para a loja
    // ficar mesmo num espaço vazio e não dentro de um jardim ou de um edifício.
    const taken: Box[] = [...c.places as unknown as Box[], ...c.houses as unknown as Box[], ...c.water, ...lots.filter((l) => l.city === id).map((l) => ({ x: l.x, z: l.z, w: 5, d: 5 }))];
    let best: { x: number; z: number; score: number } | null = null;
    for (const r of c.roads) {
      if (r.dir !== "h") continue;
      for (let a = Math.max(r.from + 10, -c.half + 8); a <= Math.min(r.to - 10, c.half - 8); a += 2) {
        const x = a, z = r.at - r.w / 2 - ROAD_GAP - D / 2;
        if (Math.abs(z) > c.half - 8) continue;
        if (Math.hypot(x - c.spawn.x, z - c.spawn.z) < 22) continue;
        if (taken.some((b) => Math.abs(b.x - x) < (b.w + W) / 2 + 3 && Math.abs(b.z - z) < (b.d + D) / 2 + 3)) continue;
        if (c.roads.some((o) => { if (o === r) return false; const al = o.dir === "h" ? x : z, ac = o.dir === "h" ? z : x, hl = o.dir === "h" ? W / 2 : D / 2, hc = o.dir === "h" ? D / 2 : W / 2; return al + hl > o.from - 2 && al - hl < o.to + 2 && Math.abs(ac - o.at) < o.w / 2 + hc + ROAD_GAP; })) continue;
        // quanto mais vazio à volta, melhor; e não muito longe do centro
        const near = taken.filter((b) => Math.hypot(b.x - x, b.z - z) < 34).length;
        const score = near * 100 + Math.hypot(x, z) * 0.5;
        if (!best || score < best.score) best = { x, z, score };
      }
    }
    if (!best) throw new Error(`Sem espaço vazio para a loja de guarda-chuvas em ${id}`);
    c.places.push(P("umbrella_shop", names[id], "☂️", "umbrellashop", best.x, best.z, W, D, H, 0x0ea5e9));
  }
}

/** Complexos de 30×22 m, mantendo as ruas, casas, lotes privados e água intactos. */
function addSportsClubs(cities: Record<CityId,CityDef>, lots: Lot[]) {
  const positions: Record<CityId,[number,number]>={caos:[-154,-162],porto:[-34,-34],serra:[-134,-146],neon:[-178,-26]};
  for(const id of CITY_IDS){const c=cities[id];const [x,z]=positions[id];
    const occupied=()=>[...c.places.filter(placeSolid),...c.houses,...c.water,...lots.filter(l=>l.city===id).map(l=>({...l,w:5,d:5}))];
    // Em Neon é necessário deslocar só o ginásio municipal, nunca casas ou propriedades do jogador.
    if(id==='neon'){const gym=c.places.find(p=>p.id==='n_ginasio');if(gym){let best:{x:number;z:number;score:number}|null=null;
      for(let nx=-180;nx<=180;nx+=2)for(let nz=-180;nz<=180;nz+=2){
        if(Math.hypot(nx-c.spawn.x,nz-c.spawn.z)<18)continue;
        const test={x:nx,z:nz,w:gym.w,d:gym.d};const obs=[...occupied().filter(o=>o!==gym),{x,z,w:30,d:22}];
        if(obs.some(b=>Math.abs(nx-b.x)<(test.w+b.w)/2+2&&Math.abs(nz-b.z)<(test.d+b.d)/2+2))continue;
        if(c.roads.some(r=>{const a=r.dir==='h'?nx:nz,b=r.dir==='h'?nz:nx,ha=r.dir==='h'?test.w/2:test.d/2,hb=r.dir==='h'?test.d/2:test.w/2;return a+ha>r.from&&a-ha<r.to&&Math.abs(b-r.at)<r.w/2+hb+ROAD_GAP;}))continue;
        const score=Math.hypot(nx-gym.x,nz-gym.z);if(!best||score<best.score)best={x:nx,z:nz,score};
      }if(!best)throw Error('Sem espaço seguro para deslocar o ginásio');gym.x=best.x;gym.z=best.z;
    }}
    c.places.push(P('sports_club',({caos:'Atlético do Caos',porto:'União do Porto',serra:'Desportivo da Serra',neon:'Neon Clube'})[id]+' · Clube & Arena','🏟️','sportsclub',x,z,30,22,7,0x2563eb));
  }
}

/**
 * 🎪 Feira da Serra — espaço de lazer no quadrado vazio da Estância de Montanha
 * (entre o Cine Pinhal a norte, o Hospital da Serra a leste e os terrenos 15/18 a sul).
 * Remove as estradas internas do quadrado (fica só a via de contorno na borda)
 * e coloca a feira a abranger toda a área.
 */
function addFeiraDaSerra(cities: Record<CityId, CityDef>) {
  const serra = cities.serra;
  if (!serra) return;
  // 9.9.9f — encolhido para NÃO invadir o asfalto das 4 estradas de contorno (w=6):
  // borda interna do asfalto é x=53/x=147 e z=63/z=147; a feira fica 0.4 m dentro.
  const FEIRA = { x0: 53, x1: 147, z0: 63, z1: 147 };
  // 1) recortar TODAS as estradas que cruzam a feira (corte genérico por retângulo,
  //    idempotente — map-roads.mjs já corta a grelha; aqui fica a garantia no mundo)
  const roads: typeof serra.roads = [];
  for (const r of serra.roads) {
    const v = r.dir === "v";
    const along0 = v ? FEIRA.z0 : FEIRA.x0, along1 = v ? FEIRA.z1 : FEIRA.x1;
    const rectA0 = v ? FEIRA.x0 : FEIRA.z0, rectA1 = v ? FEIRA.x1 : FEIRA.z1;
    const overlap = Math.min(r.at + r.w / 2, rectA1) - Math.max(r.at - r.w / 2, rectA0);
    if (overlap <= 0.01 || r.to <= along0 || r.from >= along1) { roads.push(r); continue; }
    if (r.from < along0 - 0.01) roads.push({ ...r, to: along0 });
    if (r.to > along1 + 0.01) roads.push({ ...r, from: along1 });
  }
  serra.roads = roads;
  // 2) colocar a feira (área grande, sem interior — bancadas ao ar livre)
  const cx = (FEIRA.x0 + FEIRA.x1) / 2, cz = (FEIRA.z0 + FEIRA.z1) / 2;
  serra.places.push({
    id: "feira_serra", name: "Feira da Serra", icon: "🎪", kind: "feira",
    x: cx, z: cz, w: FEIRA.x1 - FEIRA.x0, d: FEIRA.z1 - FEIRA.z0,
    h: 0.4, color: 0xf472b6, // baixa = área navegável, cor rosa festiva
  });
}

/**
 * Cria as 4 cidades com as suas 4 áreas. `lotData` já vem em coordenadas do mundo novo (lots.json v5.5).
 * Em modo `gen` aceita o lots.json antigo (coordenadas locais) e devolve também os terrenos/casas novos.
 */
export function buildWorld(lotData: Lot[], gen = false): { cities: Record<CityId, CityDef>; lots: Lot[] } {
  const cities = rawCities(); const lots: Lot[] = [];
  for (const id of CITY_IDS) { lots.push(...expandCity(cities[id], lotData.filter((l) => l.city === id), gen, !gen)); cities[id].theme.traffic = CITY_TRAFFIC[id]; }
  // 9.5 — o preço do terreno depende da cidade e da localização (nunca abaixo de 10 000).
  const fixed = lots.map((l) => (l.kind === "plot" ? { ...l, price: Math.max(MIN_LOT_PRICE, landPrice(l)) } : l));
  if (!gen) { spaceFromRoads(cities, fixed); addCarServices(cities, fixed); addSportsClubs(cities,fixed);for(const shop of CLOTHING_SHOPS){cities[shop.city as CityId].places.push({...shop,kind:"clothingstore"});} }
  if(!gen)for(const m of MANSIONS83)cities[m.city as CityId].places.push(P(m.id,m.name,'🏛️','mansion',m.x,m.z,m.w,m.d,m.h,parseInt(m.wall.slice(1),16)));
  if(!gen)addUmbrellaShops(cities,fixed); // 8.9.4 — depois de tudo o resto: usa os espaços realmente vazios
  if (!gen) addFeiraDaSerra(cities);
  return { cities, lots: fixed };
}

const WORLD = buildWorld(LOT_DATA as Lot[]);
export const CITIES: Record<CityId, CityDef> = WORLD.cities;
export const LOTS: Lot[] = WORLD.lots;
export { ORIGIN_QUAD, WORLD_HALF, originOffset, quadOf };
