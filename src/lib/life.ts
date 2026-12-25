import {sanitizeMansion83}from './mansion83.mjs';
import { defaultEconomyDifficulty, sanitizeEconomyDifficulty } from './economy-difficulty.mjs';
import {HOME_EXTRAS,sanitizePlan,sanitizeSpatialPlacement,upgradeLegacyHome} from './home-design.mjs';
// Núcleo partilhado da Urbanix: tipos do save, casa, missões, eventos e migração de saves antigos.
// Reexporta os módulos de mundo, economia e NPCs para manter as importações existentes.
import type { CityId } from "./world";
import { CITIES, CITY_IDS, originOffset } from "./world";
import { mergePopulation, createNpcPopulation } from "./npc";
import type { NpcJob, NpcRecord } from "./npc";
import { emptySkills, portfolioValue, skillLevel } from "./economy";
import type { Contract, Delivery, CarModel, GearId, Portfolio, SkillId } from "./economy";

export * from "./world";
export * from "./economy";
export * from "./npc";
export * from "./weather";
export * from "./shops";
export * from "./market";
export * from "./backpack.mjs";
export * from "./events";
export * from "./travel";
import type { BusinessOperations } from "./shops";
import { EXCLUSIVE_HOME_ITEMS } from "./market";
import { migrateBagFromGear, sanitizeBag } from "./backpack.mjs";
import { newUmbrellaState, sanitizeUmbrellaState } from "./umbrellas.mjs";
import { createHousing, sanitizeHousing, type HousingState } from "./housing";
export { CREATOR } from "./brand";
export type Stats = Record<string, number>;

export type HomePlacement = { uid: string; itemId: string; slot: number; rotation: number; x?:number; z?:number; supportId?:string; wallId?:string };
export type PublicHomeDesign = { layout: HomePlacement[]; theme: string; expansion: number; plan?:{id:string;walls:{id:string;axis:string;x:number;z:number;door:boolean}[]}; lightsOn?:boolean; devices?:Record<string,boolean> };
export type HomeDesign = PublicHomeDesign & { inventory: string[]; ownedStyles: string[];ownedPlans?:string[];spatialVersion?:number };
export const HOME_EXPANSIONS = [
  { level: 0, name: "Casa compacta", capacity: 30, price: 0 },
  { level: 1, name: "Casa ampliada", capacity: 36, price: 1800 },
  { level: 2, name: "Casa espaçosa", capacity: 42, price: 6500 },
  { level: 3, name: "Residência deluxe", capacity: 48, price: 16000 },
] as const;
export function homeCapacity(expansion: number | undefined) {
  const level = Math.max(0, Math.min(HOME_EXPANSIONS.length - 1, Math.floor(Number(expansion) || 0)));
  return HOME_EXPANSIONS[level].capacity;
}
const BASE_HOME_ITEMS = [
  { id: "plant", name: "Planta de interior", icon: "🪴", price: 65, category: "Decoração", comfort: 1 },
  { id: "lamp", name: "Candeeiro", icon: "🛋️", price: 120, category: "Iluminação", comfort: 2 },
  { id: "rug", name: "Tapete", icon: "🧶", price: 140, category: "Decoração", comfort: 2 },
  { id: "chair", name: "Cadeira", icon: "🪑", price: 90, category: "Mobiliário", comfort: 1 },
  { id: "painting", name: "Quadro", icon: "🖼️", price: 170, category: "Decoração", comfort: 2 },
  { id: "table", name: "Mesa", icon: "🪵", price: 180, category: "Mobiliário", comfort: 2 },
  { id: "bookshelf", name: "Estante", icon: "📚", price: 280, category: "Mobiliário", comfort: 3 },
  { id: "bed", name: "Cama", icon: "🛏️", price: 300, category: "Conforto", comfort: 8 },
  { id: "wardrobe", name: "Guarda-roupa", icon: "🚪", price: 350, category: "Mobiliário", comfort: 3 },
  { id: "sofa", name: "Sofá", icon: "🛋️", price: 450, category: "Conforto", comfort: 6 },
  { id: "fridge", name: "Frigorífico", icon: "🧊", price: 500, category: "Eletrodomésticos", comfort: 4 },
  { id: "shower", name: "Chuveiro", icon: "🚿", price: 550, category: "Eletrodomésticos", comfort: 5 },
  { id: "tv", name: "Televisão", icon: "📺", price: 700, category: "Entretenimento", comfort: 8 },
  { id: "computer", name: "Computador", icon: "💻", price: 900, category: "Entretenimento", comfort: 7 },
  { id: "console", name: "Consola de jogos", icon: "🎮", price: 1100, category: "Entretenimento", comfort: 10 },
] as const;
/** Móveis da loja Casa & Companhia + objetos exclusivos que só se compram em negócios de jogadores (ver market.ts). */
export const HOME_ITEMS = [...BASE_HOME_ITEMS, ...EXCLUSIVE_HOME_ITEMS,...HOME_EXTRAS];
/**
 * 9.6.2 — cada estilo deixa de ser só tinta: muda o chão, a parede e a luz do interior **e**
 * dá um bónus real ao sono (`sleep`, em fração) e ao valor da casa (`value`, multiplicador).
 */
export const HOME_STYLES = [
  { id: "basic", name: "Simples", price: 0, wall: "#d9d1c5", floor: "#9a7552", accent: "#f5d0a9", sleep: 0, value: 1, blurb: "O que a casa já tem. Sem bónus." },
  { id: "cozy", name: "Acolhedor", price: 350, wall: "#ead7bd", floor: "#815b3d", accent: "#e7a66b", sleep: 0.06, value: 1.05, blurb: "Madeira e tons quentes · sono +6% · valor +5%" },
  { id: "modern", name: "Moderno", price: 850, wall: "#dbe4ee", floor: "#64748b", accent: "#38bdf8", sleep: 0.1, value: 1.12, blurb: "Linhas limpas e luz fria · sono +10% · valor +12%" },
  { id: "neon", name: "Neon", price: 1400, wall: "#24213b", floor: "#3c315d", accent: "#d946ef", sleep: 0.14, value: 1.2, blurb: "Noite violeta de metrópole · sono +14% · valor +20%" },
] as const;
/** Bónus de sono do estilo equipado (0–1). */
export function homeStyleSleep(theme: string | undefined) {
  return HOME_STYLES.find((s) => s.id === theme)?.sleep ?? 0;
}
/** Multiplicador de valor do estilo equipado. */
export function homeStyleValue(theme: string | undefined) {
  return HOME_STYLES.find((s) => s.id === theme)?.value ?? 1;
}
/** 9.6.2 — rotações aceites: passos de 45° (0, 45, 90, …, 315). */
export const HOME_ROTATIONS = [0, 45, 90, 135, 180, 225, 270, 315] as const;
export function sanitizeHomeRotation(value: unknown) {
  const deg = Math.round(Number(value) / 45) * 45;
  if (!Number.isFinite(deg)) return 0;
  return ((deg % 360) + 360) % 360;
}
export function createHomeDesign(): HomeDesign {
  return {
    inventory: [],
    ownedStyles: ["basic"],
    expansion: 0,
    layout: [
      { uid: "starter_bed", itemId: "bed", slot: 8, rotation: 0 },
      { uid: "starter_chair", itemId: "chair", slot: 22, rotation: 0 },
    ],
    theme: "basic",
  };
}
export function sanitizePublicHomeDesign(input: unknown): PublicHomeDesign {
  const raw = input && typeof input === "object" ? input as Partial<HomeDesign> : {};
  const allowed = new Set<string>(HOME_ITEMS.map((item) => item.id));
  const expansion = Math.max(0, Math.min(HOME_EXPANSIONS.length - 1, Math.floor(Number(raw.expansion) || 0)));
  const capacity = homeCapacity(expansion);
  const usedSlots = new Set<number>();
  const layout = Array.isArray(raw.layout) ? raw.layout.slice(0, capacity+10).flatMap((item, index) => {
    if (!item || typeof item !== "object") return [];
    const p = item as Partial<HomePlacement>;
    if (typeof p.itemId !== "string" || !allowed.has(p.itemId)) return [];
    const slot = Number(p.slot);
    if (!Number.isInteger(slot) || slot < 0 || slot >= capacity || (!Number.isFinite(p.x)&&usedSlots.has(slot))) return [];
    if(!Number.isFinite(p.x))usedSlots.add(slot);
    return [{ uid: String(p.uid ?? `visit_${index}`).slice(0, 48), itemId: p.itemId, slot, rotation: sanitizeHomeRotation(p.rotation),...sanitizeSpatialPlacement(p,expansion) }];
  }) : [];
  const theme = HOME_STYLES.some((style) => style.id === raw.theme) ? String(raw.theme) : "basic";
  return { layout, theme, expansion,...(raw.plan?{plan:sanitizePlan(raw.plan,expansion)}:{}),...(typeof raw.lightsOn==='boolean'?{lightsOn:raw.lightsOn}:{}),...(raw.devices?{devices:Object.fromEntries(Object.entries(raw.devices).slice(0,100).filter(([k,v])=>k.length<=48&&typeof v==='boolean'))}:{}) };
}

export type ContractBoard = { day: number; list: Contract[] };
export type Permit = import("./bureaucracy").Permit;
export type SaveState = {
  /** 9.7.0 — conta bancária (o WyPress liga-se a este código). */
  bankAccount?: { code: string; tier: string; status: string; openedAt: number; cardIssuedAt: number | null } | null;
  /** 9.9.9i — perfil GOLD ativo neste save (código individual validado no menu). */
  gold?: { code: string; since: number; dono?: boolean };
  /** 9.9.9i — skin rara do pacote Wayne equipada (só GOLD). */
  skinRara?: string; skinRaraCor?: string;
  mansion83?:any;mansionReceipts83?:string[];mansionResidence83?:string;
  lastTaxiReceipt?:string;
  lastTaxiRefund?:string;
  wardrobe?:any; wardrobeReceiptSeq?:number;
  /** Economy profile is applied only to future transactions; existing money and the $100 start remain untouched. */
  economyDifficulty?: ReturnType<typeof sanitizeEconomyDifficulty>;
  prestigeLevel?: number;
  /** 8.8: mochila do jogador (modelo, coisas guardadas e modelos que possui). */
  bag?: import("./backpack.mjs").Bag;
  /** 8.9.4: guarda-chuvas comprados na loja e o que está equipado. */
  umbrella?: import("./umbrellas.mjs").UmbrellaState;
  sports?: Record<string, import("./sports-core.mjs").Career>;
  sportsReceipts?: string[];
  phone?: import("./telecom.mjs").PhoneState;
  phoneReceipts?: string[];
  mobileSystem80?: any;
  /** 9.8 — fotografias tiradas com a câmara do jogo (galeria, máx. 50). */
  /** 9.9.9e — lembretes do jogador na app Calendário (dia contínuo → nota). */
  calNotes?: Record<string, string>;
  gallery98?: { id: string; dataUrl: string; w: number; h: number; at: number; city: string; by: string; byName: string; caption: string; free: boolean }[];
  mobileRewards80?: string[];
  /** 9.6: encomendas da WyEntrega já contabilizadas e o que ainda não coube na mochila. */
  deliverySeen?: string[];
  deliveryPending?: Record<string, { id: string; qty: number }[]>;
  money: number; bank: number; hunger: number; energy: number; fun: number; health: number; skill: number;
  stats: Stats; chests: string[]; mission: number; day: number; x: number; z: number;
  /** Último dia em que as 3 estrelas cadentes do observatório foram buscadas (q79). */
  stargazeDay?: number;
  /** 8.9: missão principal corrente por id (o índice `mission` fica como espelho). */
  missionId?: string; missionsDone?: string[];
  /** 8.9: missão especial activa e as já concluídas. */
  specialActive?: string | null; specialDone?: string[];
  /** 9.3: campanha por cidade — passos feitos, títulos de ouro e especiais concluídas. */
  quests?: { done?: string[]; gold?: string[]; specials?: string[] };
  clockMinute?: number; npcPopulation?: NpcRecord[]; businessOps?: Record<string, BusinessOperations>;
  permits?: Record<string, Permit>;
  offlineLots?: Record<string, number>;
  /** Construções dos terrenos no modo offline (lotId → id da construção). */
  offlineBuilds?: Record<string, string>;
  home?: HomeDesign;
  homes?:Record<string,HomeDesign>;activeHomeId?:string|null;propertyHomesVersion?:number;legacyHome?:HomeDesign;legacyHomeImportedTo?:string;
  /** Renda e tipo de moradia (casa padrão de iniciante ou casa própria). */
  housing?: HousingState;
  npcJob?: NpcJob | null;
  recruitedNpcIds?: string[];
  // --- remake ---
  mapRev?: number;
  version?: number; city?: CityId; visited?: CityId[]; skills?: Record<SkillId, number>; inv?: Record<string, number>;
  gear?: Record<GearId, number>; portfolio?: Portfolio; debt?: number; contracts?: Partial<Record<CityId, ContractBoard>>;
  worldDayAck?: number; car?: { model: CarModel; color: number; fuel?: number; cond?: number }; delivery?: Delivery | null; news?: string[]; lastTipDay?: number; fame?: number;
};
export const SAVE_VERSION = 2;
/** Revisão do mapa: 2 = mundo 2x2 (v5.5). Saves sem este campo usam as coordenadas antigas (200×200). */
export const MAP_REV = 2;

export const newSave = (): SaveState => ({
  money: 500, bank: 0, hunger: 80, energy: 80, fun: 70, health: 100, skill: 0,
  economyDifficulty: defaultEconomyDifficulty(), prestigeLevel: 0,
  stats: {}, chests: [], mission: 0, day: 1, x: CITIES.caos.spawn.x, z: CITIES.caos.spawn.z, mapRev: MAP_REV,
  missionId: MISSIONS[0]?.id, missionsDone: [], specialActive: null, specialDone: [],
  clockMinute: 8 * 60, npcPopulation: createNpcPopulation(), businessOps: {}, home: createHomeDesign(), housing: createHousing(1),
  version: SAVE_VERSION, city: "caos", visited: ["caos"], skills: emptySkills(), inv: {}, gear: { rod: 0, pick: 0, bike: 0, pack: 0 },
  bag: migrateBagFromGear(0), umbrella: newUmbrellaState(),
  portfolio: {}, debt: 0, contracts: {}, delivery: null, news: ["Bem-vindo(a) à Urbanix! Explora as 4 cidades do mundo."], fame: 0,
});

/** Prêmio de prestígio (q43/q84): +10% nos ganhos por nível, até +50%. Compras e despesas ficam sempre em ×3. */
export const PRESTIGE_GAIN_STEP = 0.1;
export const PRESTIGE_GAIN_MAX = 0.5;
export const prestigeGainRate = (level: number) =>
  1 / (1 + Math.min(PRESTIGE_GAIN_MAX, PRESTIGE_GAIN_STEP * Math.max(0, Math.floor(Number(level) || 0))));
/** Recomeça património e compras, mantendo campanhas, conquistas e cosméticos explicitamente ganhos. */
export function resetForPrestige(input: Partial<SaveState> | null | undefined): SaveState {
  const old = migrateSave(input);
  const level = Math.max(0, Math.floor(old.prestigeLevel ?? 0)) + 1;
  const fresh = newSave();
  fresh.prestigeLevel = level;
  // Dificuldade fixa (×3); só os ganhos sobem com o prestígio (+10%/nível, até +50%).
  fresh.economyDifficulty = sanitizeEconomyDifficulty({ ...defaultEconomyDifficulty(), gains: prestigeGainRate(level) });
  // Campaign completion, achievements/badges and earned social progress stay with the player.
  fresh.stats = { ...old.stats, prestige: (Number(old.stats.prestige) || 0) + 1, popularity: (Number(old.stats.popularity) || 0) + 100 };
  fresh.mission = old.mission; fresh.missionId = old.missionId; fresh.missionsDone = [...(old.missionsDone ?? [])];
  fresh.specialDone = [...(old.specialDone ?? [])]; fresh.quests = structuredClone(old.quests ?? { done: [], gold: [], specials: [] });
  fresh.visited = [...(old.visited ?? ["caos"])];
  fresh.fame = (old.fame ?? 0) + 100;
  // These are earned unlocks or personal collections, not property or purchasable stock.
  fresh.sports = old.sports ? structuredClone(old.sports) : undefined;
  fresh.sportsReceipts = old.sportsReceipts ? [...old.sportsReceipts] : undefined;
  fresh.mobileRewards80 = old.mobileRewards80 ? [...old.mobileRewards80] : undefined;
  fresh.wardrobe = old.wardrobe ? structuredClone(old.wardrobe) : undefined;
  fresh.wardrobeReceiptSeq = old.wardrobeReceiptSeq;
  fresh.umbrella = old.umbrella ? structuredClone(old.umbrella) : fresh.umbrella;
  fresh.gallery98 = old.gallery98 ? [...old.gallery98] : [];
  const extended = old as SaveState & { badges?: unknown; cosmetics?: unknown; achievements?: unknown };
  const next = fresh as SaveState & { badges?: unknown; cosmetics?: unknown; achievements?: unknown };
  if (extended.badges != null) next.badges = structuredClone(extended.badges);
  if (extended.cosmetics != null) next.cosmetics = structuredClone(extended.cosmetics);
  if (extended.achievements != null) next.achievements = structuredClone(extended.achievements);
  return next;
}

/** Aceita saves da versão antiga (só Caos) e completa tudo o que falta. */
export function migrateSave(input: Partial<SaveState> | null | undefined): SaveState {
  const base = newSave();
  const s: SaveState = { ...base, ...(input ?? {}), stats: { ...(input?.stats ?? {}) } };
  delete (s as SaveState & { emotes991?: unknown }).emotes991;
  s.chests = Array.isArray(s.chests) ? s.chests : [];
  s.city = CITY_IDS.includes(s.city as CityId) ? s.city : "caos";
  s.visited = Array.from(new Set([...(Array.isArray(s.visited) ? s.visited : []), s.city as CityId]));
  s.skills = { ...emptySkills(), ...(s.skills ?? {}) };
  if (!input?.skills && (input?.skill ?? 0) > 0) s.skills.labor = (input?.skill ?? 0) * 10;
  s.inv = { ...(s.inv ?? {}) };
  s.gear = { rod: 0, pick: 0, bike: 0, pack: 0, ...(s.gear ?? {}) };
  s.portfolio = { ...(s.portfolio ?? {}) };
  s.contracts = { ...(s.contracts ?? {}) };
  s.news = Array.isArray(s.news) ? s.news.slice(-12) : [];
  s.debt = Number.isFinite(s.debt) ? (s.debt as number) : 0;
  // Legacy saves migrate to the requested default for future transactions, without touching balances.
  s.economyDifficulty = sanitizeEconomyDifficulty(input?.economyDifficulty);
  s.prestigeLevel = Math.max(0, Math.floor(Number(s.prestigeLevel) || 0));
  s.businessOps = s.businessOps ?? {};
  s.permits = s.permits && typeof s.permits === "object" ? s.permits : {};
  s.npcPopulation = mergePopulation(input?.npcPopulation);
  s.mansion83=sanitizeMansion83(input?.mansion83);s.mansionReceipts83=Array.isArray(input?.mansionReceipts83)?input.mansionReceipts83.slice(-100):[];
  s.housing = sanitizeHousing(s.housing, s.day ?? 1);
  s.home = s.home ?? createHomeDesign();
  if (!Array.isArray(s.home.inventory)) s.home.inventory = [];
  if (!Array.isArray(s.home.layout)) s.home.layout = [];
  if (!Array.isArray(s.home.ownedStyles)) s.home.ownedStyles = [s.home.theme || "basic"];
  if (!Number.isFinite(s.home.expansion)) s.home.expansion = 0;
  s.home=upgradeLegacyHome(s.home);
  if (!Number.isFinite(s.clockMinute)) s.clockMinute = 8 * 60;
  // v5.5: o mapa passou a 2x2; a área antiga foi deslocada para um quadrante. Converte a posição guardada.
  if (input && (input.mapRev ?? 1) < MAP_REV && Number.isFinite(input.x) && Number.isFinite(input.z)) {
    const off = originOffset(s.city as CityId); s.x = (input.x as number) + off.x; s.z = (input.z as number) + off.z;
  }
  // 8.8: mochila — saves antigos convertem o antigo gear.pack (0..2) num modelo equivalente.
  s.bag = input?.bag ? sanitizeBag(input.bag) : migrateBagFromGear(s.gear?.pack ?? 0);
  s.umbrella = sanitizeUmbrellaState(input?.umbrella);
  // 8.9: a campanha passou a ser identificada por id (com capítulos e missões
  // especiais). Saves antigos só têm o índice numérico `mission`; converte-se pelo
  // id equivalente na lista antiga, para ninguém perder o progresso já feito.
  s.missionsDone = Array.isArray(input?.missionsDone) ? input.missionsDone.filter((x): x is string => typeof x === "string") : (Array.isArray(s.missionsDone) ? s.missionsDone : []);
  s.specialDone = Array.isArray(input?.specialDone) ? input.specialDone.filter((x): x is string => typeof x === "string") : (Array.isArray(s.specialDone) ? s.specialDone : []);
  s.specialActive = typeof s.specialActive === "string" && SPECIAL_MISSIONS.some((m) => m.id === s.specialActive) ? s.specialActive : null;
  // 9.3: campanha por cidade. Os contadores vivem no save para que o progresso de uma
  // cidade não se perca ao viajar; ids e títulos inválidos são descartados.
  {
    const q = (input?.quests ?? s.quests ?? {}) as { done?: unknown; gold?: unknown; specials?: unknown };
    const only = (v: unknown, ok: (x: string) => boolean) => (Array.isArray(v) ? Array.from(new Set(v.filter((x): x is string => typeof x === "string" && ok(x)))) : []);
    s.quests = {
      done: only(q.done, (x) => QUEST_IDS.has(x)),
      gold: only(q.gold, (x) => QUEST_CITY_SET.has(x)),
      specials: only(q.specials, (x) => SPECIAL_QUEST_IDS.has(x)),
    };
  }
  // O save novo já traz o id; se o save antigo não traz `missionId`, converte-se o
  // índice numérico antigo pelo id equivalente (não se olha para o valor por omissão
  // do newSave, senão todos os saves antigos pareciam já migrados).
  const idxNum = Math.floor(Number(input?.mission) || 0);
  const savedRaw = typeof input?.missionId === "string" && MISSIONS.some((m) => m.id === input.missionId) ? input.missionId : null;
  // Um save antigo pode chegar já “misturado” com os valores por omissão (missionId = 1.ª
  // missão) e ainda assim ter um índice antigo > 0: nesse caso o índice manda.
  const savedMissionId = savedRaw && !(idxNum > 0 && savedRaw === MISSIONS[0]?.id) ? savedRaw : null;
  if (savedMissionId) s.missionId = savedMissionId;
  else {
    const legacyIndex = Math.max(0, Math.min(LEGACY_MISSION_IDS.length, Math.floor(Number(input?.mission) || 0)));
    const legacyId = LEGACY_MISSION_IDS[legacyIndex];
    s.missionId = legacyIndex >= LEGACY_MISSION_IDS.length ? MISSIONS[MISSIONS.length - 1]?.id : (legacyId && MISSIONS.some((m) => m.id === legacyId) ? legacyId : MISSIONS[0]?.id);
  }
  s.mission = missionIndex(s.missionId);
  s.mapRev = MAP_REV;
  s.version = SAVE_VERSION;
  return s;
}

export const netWorth = (s: SaveState) => s.money + s.bank + portfolioValue(s.portfolio, s.day, s.clockMinute ?? 480) - (s.debt ?? 0);
export const totalSkillLevel = (s: SaveState) => Object.values(s.skills ?? {}).reduce((sum, xp) => sum + skillLevel(xp), 0);

import { MISSIONS, SPECIAL_MISSIONS, LEGACY_MISSION_IDS } from "./missions89";
// 9.3 — campanha por cidade (ver src/lib/cityquests93.ts).
import { CITY_CHAINS, CITY_SPECIALS, QUEST_CITY_ORDER, WORLD_CHAIN } from "./cityquests93";
const QUEST_IDS = new Set<string>([...QUEST_CITY_ORDER.flatMap((c) => CITY_CHAINS[c].map((x) => x.id)), ...WORLD_CHAIN.map((x) => x.id)]);
const QUEST_CITY_SET = new Set<string>(QUEST_CITY_ORDER as string[]);
const SPECIAL_QUEST_IDS = new Set<string>(CITY_SPECIALS.map((x) => x.id));
import type { Mission, SpecialMission } from "./missions89";
export { MISSIONS, SPECIAL_MISSIONS, LEGACY_MISSION_IDS };
export type { Mission, SpecialMission };
/** Índice da missão principal a partir do id (ou 0). */
export const missionIndex = (id: string | undefined) => {
  const i = MISSIONS.findIndex((m) => m.id === id);
  return i < 0 ? MISSIONS.length : i;
};
/** Missão especial activa (objeto) ou null. */
export const specialMissionOf = (id: string | null | undefined): SpecialMission | null =>
  id ? SPECIAL_MISSIONS.find((m) => m.id === id) ?? null : null;


