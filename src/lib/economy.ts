import type { CityId } from "./world";
import { eventStockShock } from "./events";
// Economia da Urbanix: preços, itens, equipamento, empregos, bolsa, crédito e contratos.
import { weatherFor } from "./weather";

export type SkillId = "labor" | "tech" | "fishing" | "mining" | "farming" | "fitness" | "social";
export const SKILLS: Record<SkillId, { name: string; icon: string; hint: string }> = {
  labor: { name: "Trabalho", icon: "🔧", hint: "Fábrica, docas e serração pagam mais." },
  tech: { name: "Tecnologia", icon: "💻", hint: "Desbloqueia freelances e a Bolsa." },
  fishing: { name: "Pesca", icon: "🎣", hint: "Peixes mais raros e valiosos." },
  mining: { name: "Mineração", icon: "⛏️", hint: "Mais minério e gemas." },
  farming: { name: "Agricultura", icon: "🌾", hint: "Colheitas maiores." },
  fitness: { name: "Condição física", icon: "💪", hint: "Menos cansaço nos trabalhos." },
  social: { name: "Carisma", icon: "🤝", hint: "Melhora relações e contratos." },
};
export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];
export const skillLevel = (xp: number | undefined) => Math.floor(Math.sqrt(Math.max(0, xp ?? 0) / 10));
export const emptySkills = (): Record<SkillId, number> => ({ labor: 0, tech: 0, fishing: 0, mining: 0, farming: 0, fitness: 0, social: 0 });

// ---------- determinismo ----------
export function hash01(text: string) {
  let h = 2166136261;
  for (const c of text) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// ---------- preços de mercado (existentes) ----------
export function marketPrice(base: number, day: number, seed = 1) {
  const wave = Math.sin(day * 1.37 + seed * 2.11) * 0.5 + 0.5;
  const trend = Math.sin(day * 0.29 + seed * 0.73) * 0.5 + 0.5;
  return Math.max(1, Math.round(base * (0.88 + wave * 0.2 + trend * 0.12)));
}
export function businessDemand(day: number, lotId: string) {
  let seed = 0;
  for (const char of lotId) seed = (seed * 31 + char.charCodeAt(0)) | 0;
  return 0.78 + (Math.sin(day * 0.43 + (seed >>> 0) / 1000) * 0.5 + 0.5) * 0.44;
}

// ---------- itens ----------
export type ItemKind = "fish" | "ore" | "crop" | "wood" | "rare";
export type ItemDef = { id: string; name: string; icon: string; base: number; kind: ItemKind };
export const ITEMS: ItemDef[] = [
  { id: "bota", name: "Bota velha", icon: "👢", base: 1, kind: "fish" },
  { id: "carpa", name: "Carpa", icon: "🐟", base: 12, kind: "fish" },
  { id: "truta", name: "Truta", icon: "🐟", base: 24, kind: "fish" },
  { id: "sardinha", name: "Sardinha", icon: "🐟", base: 9, kind: "fish" },
  { id: "dourada", name: "Dourada", icon: "🐠", base: 22, kind: "fish" },
  { id: "atum", name: "Atum", icon: "🐠", base: 46, kind: "fish" },
  { id: "espada", name: "Peixe-espada", icon: "🗡️", base: 95, kind: "fish" },
  { id: "lagosta", name: "Lagosta", icon: "🦞", base: 150, kind: "fish" },
  { id: "perola", name: "Pérola", icon: "🦪", base: 320, kind: "rare" },
  { id: "cobre", name: "Cobre", icon: "🟤", base: 14, kind: "ore" },
  { id: "prata", name: "Prata", icon: "⚪", base: 36, kind: "ore" },
  { id: "ouro", name: "Ouro", icon: "🟡", base: 95, kind: "ore" },
  { id: "gema", name: "Gema", icon: "💎", base: 280, kind: "rare" },
  { id: "trigo", name: "Trigo", icon: "🌾", base: 6, kind: "crop" },
  { id: "milho", name: "Milho", icon: "🌽", base: 9, kind: "crop" },
  { id: "tomate", name: "Tomate", icon: "🍅", base: 11, kind: "crop" },
  { id: "uva", name: "Uva", icon: "🍇", base: 16, kind: "crop" },
  { id: "lenha", name: "Lenha", icon: "🪵", base: 10, kind: "wood" },
  { id: "tabua", name: "Tábua", icon: "🪚", base: 24, kind: "wood" },
];
export const ITEM_BY_ID = new Map(ITEMS.map((item) => [item.id, item] as const));

// O mesmo bem vale mais onde é escasso.
const CITY_ITEM_MOD: Record<string, Partial<Record<ItemKind, number>>> = {
  caos: { fish: 1, ore: 1, crop: 1, wood: 1, rare: 1 },
  porto: { fish: 0.78, ore: 1.1, crop: 1.15, wood: 1.1, rare: 1.05 },
  serra: { fish: 1.3, ore: 0.85, crop: 0.8, wood: 0.78, rare: 1 },
  neon: { fish: 1.4, ore: 1.3, crop: 1.35, wood: 1.25, rare: 1.3 },
};
export function itemPrice(itemId: string, cityId: string, day: number) {
  const item = ITEM_BY_ID.get(itemId);
  if (!item) return 0;
  const mod = CITY_ITEM_MOD[cityId]?.[item.kind] ?? 1;
  const wave = 0.85 + hash01(`${itemId}:${day}`) * 0.35;
  return Math.max(1, Math.round(item.base * mod * wave));
}

// ---------- equipamento ----------
export type GearId = "rod" | "pick" | "bike" | "pack";
export const GEAR: Record<GearId, { name: string; icon: string; prices: number[]; desc: string }> = {
  rod: { name: "Vara de pesca", icon: "🎣", prices: [0, 120, 450, 1500], desc: "Melhora a qualidade dos peixes." },
  pick: { name: "Picareta", icon: "⛏️", prices: [0, 150, 600, 2200], desc: "Mais minério raro por golpe." },
  bike: { name: "Bicicleta", icon: "🚲", prices: [0, 350], desc: "+25% de velocidade a pé." },
  pack: { name: "Mochila", icon: "🎒", prices: [0, 200, 700], desc: "Mais espaço para carregar bens." },
};
export const GEAR_IDS = Object.keys(GEAR) as GearId[];
export const packCapacity = (level: number) => [20, 35, 60][Math.max(0, Math.min(2, level))];

// ---------- empregos e mini-tarefas ----------
export type MiniKind = "timing" | "tap" | "math" | "sequence";
export type JobId = "factory" | "office" | "docks" | "mine" | "farm" | "sawmill" | "tech" | "fish";
export type JobDef = {
  id: JobId; name: string; icon: string; game: MiniKind; skill: SkillId; energy: number; hunger: number; fun: number;
  base: number; perLevel: number; general?: boolean; minGeneral?: number; minLevel?: number; produces?: boolean; note: string;
};
/** v9.9.9c — nerf da escala por turno nos jobs «general» (escritório/fábrica):
 *  a experiência deixa de escalar o salário sem limite; conta até 15. */
export const GENERAL_PAY_CAP = 15;

export const JOBS: Record<JobId, JobDef> = {
  factory: { id: "factory", name: "Turno na fábrica", icon: "🏭", game: "tap", skill: "labor", energy: 18, hunger: 10, fun: 8, base: 40, perLevel: 3, general: true, note: "Toca no ritmo para montar peças." },
  office: { id: "office", name: "Reunião no escritório", icon: "💼", game: "math", skill: "labor", energy: 15, hunger: 8, fun: 12, base: 120, perLevel: 5, general: true, minGeneral: 5, note: "Resolve contas rápidas." },
  docks: { id: "docks", name: "Carregar contentores", icon: "🏗️", game: "timing", skill: "labor", energy: 20, hunger: 12, fun: 8, base: 70, perLevel: 6, note: "Para a grua no ponto certo." },
  mine: { id: "mine", name: "Escavar na mina", icon: "⛏️", game: "tap", skill: "mining", energy: 20, hunger: 12, fun: 6, base: 0, perLevel: 0, produces: true, note: "Bate rápido para extrair minério." },
  farm: { id: "farm", name: "Colher na fazenda", icon: "🌾", game: "timing", skill: "farming", energy: 14, hunger: 9, fun: 4, base: 0, perLevel: 0, produces: true, note: "Corta no momento certo." },
  sawmill: { id: "sawmill", name: "Serrar madeira", icon: "🪚", game: "timing", skill: "labor", energy: 16, hunger: 9, fun: 6, base: 48, perLevel: 4, produces: true, note: "Corta madeira e ganha salário." },
  tech: { id: "tech", name: "Freelance de programação", icon: "💻", game: "sequence", skill: "tech", energy: 12, hunger: 6, fun: 10, base: 160, perLevel: 26, minLevel: 2, note: "Repete a sequência sem erros." },
  fish: { id: "fish", name: "Pescar", icon: "🎣", game: "timing", skill: "fishing", energy: 7, hunger: 4, fun: -6, base: 0, perLevel: 0, produces: true, note: "Puxa a linha na zona verde." },
};

type Drop = [string, number];
const FISH_TABLES: Record<string, Drop[]> = {
  lake: [["carpa", 42], ["truta", 30], ["bota", 12], ["perola", 1.2]],
  sea: [["sardinha", 38], ["dourada", 26], ["atum", 15], ["espada", 6], ["lagosta", 5], ["bota", 6], ["perola", 1.2]],
};
const RARE_ITEMS = new Set(["atum", "espada", "lagosta", "perola", "truta"]);
export function rollFish(water: "lake" | "sea", rod: number, level: number, rnd: () => number): string {
  const table = FISH_TABLES[water].map(([id, w]) => [id, w * (RARE_ITEMS.has(id) ? 1 + rod * 0.35 + level * 0.06 : id === "bota" ? Math.max(0.2, 1 - rod * 0.25) : 1)] as Drop);
  return pickWeighted(table, rnd);
}
export function rollOre(pick: number, level: number, rnd: () => number): string {
  const table: Drop[] = [["cobre", 52 - pick * 6], ["prata", 28 + pick * 2 + level], ["ouro", 14 + pick * 3 + level * 0.8], ["gema", 3 + pick * 1.6 + level * 0.4]];
  return pickWeighted(table, rnd);
}
export function rollCrop(city: string, rnd: () => number): string {
  const table: Drop[] = city === "serra" ? [["trigo", 30], ["milho", 28], ["tomate", 22], ["uva", 20]] : [["trigo", 35], ["milho", 30], ["tomate", 25], ["uva", 10]];
  return pickWeighted(table, rnd);
}
function pickWeighted(table: Drop[], rnd: () => number) {
  const total = table.reduce((sum, [, w]) => sum + w, 0);
  let roll = rnd() * total;
  for (const [id, w] of table) { roll -= w; if (roll <= 0) return id; }
  return table[0][0];
}

// ---------- bolsa de valores ----------
export type StockDef = { id: string; name: string; sector: string; base: number; vol: number };
export const STOCKS: StockDef[] = [
  { id: "NTEC", name: "NeonTech", sector: "Tecnologia", base: 120, vol: 1.0 },
  { id: "PORT", name: "Porto Global", sector: "Logística", base: 64, vol: 0.7 },
  { id: "MINA", name: "Serra Minerais", sector: "Mineração", base: 88, vol: 0.9 },
  { id: "FOOD", name: "Sabor & Cia", sector: "Alimentação", base: 38, vol: 0.45 },
  { id: "ENRG", name: "EólicaMax", sector: "Energia", base: 52, vol: 0.6 },
  { id: "CAOS", name: "Caos Holdings", sector: "Diversificada", base: 24, vol: 1.3 },
];
function smooth(a: number, b: number, t: number) { const k = t * t * (3 - 2 * t); return a + (b - a) * k; }
function valueNoise(key: string, t: number) {
  const i = Math.floor(t);
  return smooth(hash01(`${key}:${i}`), hash01(`${key}:${i + 1}`), t - i) * 2 - 1;
}
export function stockPrice(stock: StockDef, day: number, minute: number, eventId?: string | null) {
  const t = day * 24 + minute / 60;
  const n = valueNoise(stock.id + "a", t / 96) * 0.38 + valueNoise(stock.id + "b", t / 24) * 0.26 + valueNoise(stock.id + "c", t / 6) * 0.14 + valueNoise(stock.id + "d", t / 1.5) * 0.04;
  const shock = eventStockShock(eventId);
  return Math.max(stock.base * 0.25, Math.round(stock.base * (1 + n * stock.vol) * shock * 100) / 100);
}
export const stockTrend = (stock: StockDef, day: number, minute: number) => stockPrice(stock, day, minute + 360) / stockPrice(stock, day, minute) - 1;
export type Portfolio = Record<string, { shares: number; cost: number }>;
export function portfolioValue(portfolio: Portfolio | undefined, day: number, minute: number) {
  let total = 0;
  for (const stock of STOCKS) total += (portfolio?.[stock.id]?.shares ?? 0) * stockPrice(stock, day, minute);
  return total;
}

// ---------- crédito ----------
export const LOAN_STEPS = [300, 1500, 6000, 25000];
export const LOAN_DAILY_RATE = 0.10;
export const creditLimit = (netWorth: number) => Math.max(300, Math.min(60000, Math.floor(netWorth * 0.6 / 100) * 100));

// ---------- contratos (Prefeitura) ----------
export type Contract = {
  id: string; type: "bring" | "work" | "talk"; title: string; desc: string; reward: number;
  itemId?: string; qty?: number; jobId?: JobId; need?: number; npcId?: string; npcName?: string;
  base?: number; state: "open" | "accepted" | "done";
};
const CITY_JOBS: Record<string, JobId[]> = { caos: ["factory", "office", "fish"], porto: ["docks", "fish"], serra: ["mine", "farm", "sawmill", "fish"], neon: ["tech", "docks"] };
const CITY_BRING: Record<string, string[]> = {
  caos: ["carpa", "trigo", "cobre", "lenha"], porto: ["sardinha", "dourada", "atum", "milho"],
  serra: ["truta", "cobre", "prata", "tabua"], neon: ["lagosta", "ouro", "uva", "gema"],
};
export function generateContracts(cityId: string, day: number, npcs: { id: string; name: string }[]): Contract[] {
  const out: Contract[] = [];
  const h = (k: string) => hash01(`${cityId}:${day}:${k}`);
  const bringList = CITY_BRING[cityId] ?? CITY_BRING.caos;
  const itemId = bringList[Math.floor(h("item") * bringList.length)];
  const qty = 2 + Math.floor(h("qty") * 4);
  const item = ITEM_BY_ID.get(itemId)!;
  out.push({ id: `${cityId}_${day}_b`, type: "bring", title: `Encomenda: ${item.icon} ${item.name}`, desc: `Entrega ${qty}× ${item.name} à Prefeitura.`, reward: Math.round(qty * item.base * 1.7 + 30), itemId, qty, state: "open" });
  const jobs = CITY_JOBS[cityId] ?? CITY_JOBS.caos;
  const jobId = jobs[Math.floor(h("job") * jobs.length)];
  const job = JOBS[jobId];
  const need = 2 + Math.floor(h("need") * 2);
  out.push({ id: `${cityId}_${day}_w`, type: "work", title: `Serviço: ${job.icon} ${job.name}`, desc: `Completa ${need} tarefas de "${job.name}".`, reward: Math.round(need * (55 + job.energy * 3.5)), jobId, need, state: "open" });
  if (npcs.length) {
    const npc = npcs[Math.floor(h("npc") * npcs.length)];
    out.push({ id: `${cityId}_${day}_t`, type: "talk", title: `Recado para ${npc.name}`, desc: `Vai falar com ${npc.name} e entrega o recado da prefeitura.`, reward: 55, npcId: npc.id, npcName: npc.name, state: "open" });
  }
  return out;
}

// ---------- entregas ----------
export type Delivery = { title: string; targetPlaceId: string; targetName: string; cityId: string; reward: number; deadline: number; tip: number; status: "active" | "done" | "failed" };

// ---------- taxas de viagem ----------
export const FARES: Record<string, number> = {
  "caos-porto": 45, "caos-serra": 60, "caos-neon": 120, "porto-serra": 70, "porto-neon": 90, "serra-neon": 140,
};
export const fareBetween = (a: string, b: string) => FARES[`${a}-${b}`] ?? FARES[`${b}-${a}`] ?? 80;

export { weatherFor };

// ---------------------------------------------------------------- carros próprios
export type CarModel = "carroca" | "furgao" | "hatch" | "sedan" | "pickup" | "suv" | "jipe" | "coupe" | "sport" | "gt" | "hiper" | "eletrico";
export type CarLook = { sx: number; sy: number; sz: number; rust?: boolean; spoiler?: boolean; glow?: number; boxy?: boolean };
export type CarSpec = { name: string; icon: string; price: number; speed: number; seats: number; tank: number; cons: number; desc: string; look: CarLook };
export const CAR_MODELS: Record<CarModel, CarSpec> = {
  carroca: { name: "Carroça Enferrujada", icon: "🛻", price: 900, speed: 12, seats: 4, tank: 40, cons: 1.5, desc: "Feia, lenta e barata. Bebe combustível.", look: { sx: 1, sy: 1.15, sz: 0.95, rust: true, boxy: true } },
  furgao: { name: "Furgão Velho", icon: "🚐", price: 1500, speed: 14, seats: 4, tank: 55, cons: 1.3, desc: "Espaçoso, mas muito antigo.", look: { sx: 1.1, sy: 1.5, sz: 1.2, rust: true, boxy: true } },
  hatch: { name: "Citadino", icon: "🚗", price: 2400, speed: 17, seats: 4, tank: 45, cons: 1, desc: "Barato e fiável.", look: { sx: 1, sy: 1, sz: 1 } },
  sedan: { name: "Sedan Familiar", icon: "🚘", price: 4800, speed: 20, seats: 4, tank: 55, cons: 1, desc: "Confortável para a cidade.", look: { sx: 1.03, sy: 1, sz: 1.15 } },
  pickup: { name: "Pickup", icon: "🛻", price: 6200, speed: 19, seats: 4, tank: 70, cons: 1.2, desc: "Robusta, grande depósito.", look: { sx: 1.12, sy: 1.15, sz: 1.2 } },
  suv: { name: "SUV", icon: "🚙", price: 7400, speed: 22, seats: 4, tank: 65, cons: 1.1, desc: "Robusto e rápido.", look: { sx: 1.1, sy: 1.2, sz: 1.05 } },
  jipe: { name: "Jipe 4x4", icon: "🚙", price: 9800, speed: 23, seats: 4, tank: 75, cons: 1.25, desc: "Aguenta qualquer caminho.", look: { sx: 1.15, sy: 1.3, sz: 1 } },
  coupe: { name: "Coupé Elétrico", icon: "🏎️", price: 18000, speed: 30, seats: 4, tank: 60, cons: 0.6, desc: "Silencioso, moderno e económico.", look: { sx: 1.05, sy: 0.85, sz: 1.12, glow: 0x38bdf8 } },
  sport: { name: "Desportivo", icon: "🏎️", price: 26000, speed: 34, seats: 4, tank: 55, cons: 1.3, desc: "Velocidade e estilo.", look: { sx: 1.05, sy: 0.8, sz: 1.15, spoiler: true } },
  gt: { name: "GT Neon 2030", icon: "🚀", price: 42000, speed: 38, seats: 4, tank: 60, cons: 1.2, desc: "Última geração, luzes de neon.", look: { sx: 1.08, sy: 0.75, sz: 1.2, spoiler: true, glow: 0xe879f9 } },
  eletrico: { name: "Aero Elétrico X", icon: "⚡", price: 55000, speed: 41, seats: 4, tank: 80, cons: 0.5, desc: "Autonomia enorme e design futurista.", look: { sx: 1.08, sy: 0.78, sz: 1.22, glow: 0x22d3ee } },
  hiper: { name: "Hipercarro Quantum", icon: "💎", price: 95000, speed: 48, seats: 4, tank: 60, cons: 1.5, desc: "O mais rápido da cidade.", look: { sx: 1.1, sy: 0.7, sz: 1.25, spoiler: true, glow: 0xfacc15 } },
};
export const CAR_MODEL_IDS = Object.keys(CAR_MODELS) as CarModel[];
export const CAR_STOCK: Record<CityId, CarModel[]> = {
  caos: ["carroca", "furgao", "hatch"],
  porto: ["hatch", "sedan", "pickup"],
  serra: ["pickup", "suv", "jipe"],
  neon: ["coupe", "sport", "gt", "eletrico", "hiper"],
};
export const CAR_PAINTS = [0xef4444, 0x3b82f6, 0xfacc15, 0xf1f5f9, 0x10b981, 0xa855f7, 0x0f172a];
export const FUEL_PRICE = 1.4; // $ por 1% do depósito
export const carRepairCost = (model: CarModel, cond: number) => Math.round((100 - cond) * (6 + CAR_MODELS[model].price / 500));
export const carResale = (model: CarModel, cond: number) => Math.round(CAR_MODELS[model].price * 0.35 * (0.4 + cond / 166));
