import{CLUBS}from'./sports-core.mjs';
import{RESTAURANTS}from'./restaurant-layouts.mjs';
import{MUNICIPAL_PROFILES}from'./municipal-layouts.mjs';
import{residentName,knownNameGender}from'./resident-names.mjs';
import { EVENT_BY_ID } from "./events";
// Habitantes: dados, necessidades, Utility-AI, memória, rumores, vida social e evolução diária.
import type { CityDef, CityId, PlaceKind } from "./world";
import { CITIES, CITY_IDS, getCity, houseDoor, houseOf, isOpenAt } from "./world";
import { hash01, stockTrend, STOCKS } from "./economy";
import type { WeatherInfo } from "./weather";
import { isWeekend, isWetWeather, weatherFor } from "./weather";

export type NpcProfession =
  | "Estudante" | "Comerciante" | "Operário" | "Médica" | "Motorista" | "Professor" | "Reformado" | "Programador" | "Polícia"
  | "Funcionário municipal" | "Pescador" | "Mineiro" | "Agricultor" | "Lenhador" | "Hoteleira" | "Chef" | "Banqueiro" | "Barista" | "Atleta" | "Marinheiro" | "Segurança";
export type NpcPersonality = { curiosity: number; sociability: number; discipline: number; generosity: number; ambition: number; caution: number };
export type NpcMemory = { type: string; day: number; text: string; importance: number };
export type NpcJob = { npcId: string; npcName: string; title: string; description: string; targetPlaceId: string; reward: number; expiresDay: number; status: "active" | "completed" | "expired" };
export type NpcPlan = { placeId: string | null; goal: string; reason: string; urgency: number };
export type NpcRecord = {
  id: string; name: string; ageYears: number; ageProgress: number; alive: boolean;
  profession: NpcProfession; homeX: number; homeZ: number; workPlace: string;
  color: string; salary: number; hunger: number; energy: number; fun: number; health: number;
  money: number; partnerId?: string; familyId: string; cityId?: CityId; social?: number;
  personality?: NpcPersonality; memories?: NpcMemory[]; socialLinks?: Record<string, number>;
  currentGoal?: string; currentReason?: string; mood?: string; socialPlaceId?: string; socialUntilDay?: number; socialUntilMinute?: number;
  followUntilDay?: number; followUntilMinute?: number;
  lastSocialDay?: number; lastSocialHour?: number; skillLevel?: number; employerLotId?: string; lastMealAbs?: number; lastCareAbs?: number; lastShopAbs?: number;
};

export const npcLifeStage = (age: number): "Criança" | "Adolescente" | "Adulto" | "Idoso" => age < 13 ? "Criança" : age < 18 ? "Adolescente" : age < 65 ? "Adulto" : "Idoso";
export const npcCity = (npc: { cityId?: CityId }): CityDef => getCity(npc.cityId);
export const isWorker = (npc: NpcRecord) => npc.ageYears >= 18 && npc.profession !== "Reformado" && npc.profession !== "Estudante";
const MALE_NAMES = /^(Mateus|Bento|Noah|João|Celso|Tomás|Gil|Rúben|Duarte|Hugo|Lopes|Leo|Rocha|Vaz|Neves|Pires|Zé|Alves|Dias|Kai|Viktor|Lucas|Omar|Rex|Yuki|Seu Ben)/;
const isFemaleName = (name: string) => /^(Dona|Dra\.)/.test(name) || (/(a|ê)$/i.test(name) && !MALE_NAMES.test(name)) || /^(Inês|Cíntia|Mei)$/.test(name);
export const npcGenderFeminine = (npc: { name: string }) => (knownNameGender(npc.name)??(isFemaleName(npc.name)?'f':'m'))==='f';

// ------------------------------------------------------------------------------------------------
// População inicial (as 10 originais + moradores novos em cada cidade)
// ------------------------------------------------------------------------------------------------
type Seed = [id: string, name: string, age: number, prof: NpcProfession, city: CityId, family: string, work: string, color: string, salary: number, money: number, partner?: string];
const SEEDS: Seed[] = [
  // Urbanix — originais
  ["npc_ada", "Ada", 34, "Comerciante", "caos", "familia_ada", "mercado", "#f472b6", 42, 420, "npc_mateus"],
  ["npc_mateus", "Mateus", 37, "Operário", "caos", "familia_ada", "fabrica", "#38bdf8", 55, 610, "npc_ada"],
  ["npc_lia", "Lia", 11, "Estudante", "caos", "familia_ada", "escola", "#a78bfa", 0, 35],
  ["npc_bento", "Bento", 29, "Motorista", "caos", "familia_bento", "escritorio", "#f59e0b", 48, 380],
  ["npc_sara", "Sara", 42, "Médica", "caos", "familia_bento", "hospital", "#34d399", 85, 1250],
  ["npc_noah", "Noah", 16, "Estudante", "caos", "familia_bento", "escola", "#fb7185", 0, 60],
  ["npc_dona_rosa", "Dona Rosa", 72, "Reformado", "caos", "familia_rosa", "parque", "#c4b5fd", 20, 950],
  ["npc_joao", "João", 25, "Professor", "caos", "familia_joao", "escola", "#22d3ee", 68, 520],
  ["npc_ines", "Inês", 8, "Estudante", "caos", "familia_rosa", "escola", "#fda4af", 0, 25],
  ["npc_celso", "Celso", 53, "Motorista", "caos", "familia_celso", "mercado", "#a3e635", 52, 1750],
  // Urbanix — novos
  ["npc_tomas", "Tomás", 31, "Programador", "caos", "familia_tomas", "escritorio", "#818cf8", 95, 900, "npc_bia"],
  ["npc_bia", "Bia", 28, "Polícia", "caos", "familia_tomas", "prefeitura", "#60a5fa", 70, 640, "npc_tomas"],
  ["npc_gil", "Gil", 22, "Barista", "caos", "familia_gil", "restaurante", "#fbbf24", 44, 210],
  ["npc_vera", "Vera", 45, "Banqueiro", "caos", "familia_vera", "banco", "#c084fc", 110, 2600],
  // Porto Marítimo
  ["pn_marta", "Marta", 38, "Pescador", "porto", "pf_marta", "p_cais", "#38bdf8", 46, 360, "pn_ruben"],
  ["pn_ruben", "Rúben", 41, "Marinheiro", "porto", "pf_marta", "p_doca", "#0ea5e9", 58, 480, "pn_marta"],
  ["pn_duarte", "Duarte", 14, "Estudante", "porto", "pf_marta", "p_escola", "#f97316", 0, 40],
  ["pn_hugo", "Hugo", 33, "Chef", "porto", "pf_ruben", "p_restaurante", "#fb7185", 62, 540, "pn_clara"],
  ["pn_clara", "Clara", 30, "Hoteleira", "porto", "pf_ruben", "p_hotel", "#f0abfc", 54, 470, "pn_hugo"],
  ["pn_alzira", "Dona Alzira", 70, "Reformado", "porto", "pf_santos", "p_praia", "#d8b4fe", 22, 820],
  ["pn_lopes", "Lopes", 47, "Comerciante", "porto", "pf_lopes", "p_peixe", "#4ade80", 50, 980, "pn_tania"],
  ["pn_tania", "Tânia", 39, "Médica", "porto", "pf_lopes", "p_hospital", "#2dd4bf", 88, 1400, "pn_lopes"],
  ["pn_leo", "Leo", 9, "Estudante", "porto", "pf_lopes", "p_escola", "#fde047", 0, 20],
  ["pn_diana", "Diana", 35, "Polícia", "porto", "pf_diana", "p_prefeitura", "#6366f1", 68, 590],
  ["pn_rocha", "Rocha", 52, "Banqueiro", "porto", "pf_rocha", "p_banco", "#a78bfa", 105, 2300],
  ["pn_vaz", "Vaz", 44, "Motorista", "porto", "pf_vaz", "p_doca", "#facc15", 50, 410],
  ["pn_neves", "Neves", 36, "Professor", "porto", "pf_neves", "p_escola", "#34d399", 66, 520],
  // Vila Serra
  ["sn_pires", "Pires", 45, "Mineiro", "serra", "sf_pires", "s_mina", "#a8a29e", 60, 520, "sn_rita"],
  ["sn_rita", "Rita", 43, "Agricultor", "serra", "sf_pires", "s_fazenda", "#86efac", 52, 430, "sn_pires"],
  ["sn_ze", "Zé", 12, "Estudante", "serra", "sf_pires", "s_escola", "#fdba74", 0, 25],
  ["sn_alves", "Alves", 50, "Lenhador", "serra", "sf_alves", "s_serracao", "#b45309", 56, 480],
  ["sn_cruz", "Dona Cruz", 55, "Hoteleira", "serra", "sf_cruz", "s_estalagem", "#fca5a5", 50, 880],
  ["sn_cintia", "Cíntia", 15, "Estudante", "serra", "sf_cruz", "s_escola", "#f9a8d4", 0, 35],
  ["sn_helena", "Dra. Helena", 40, "Médica", "serra", "sf_matos", "s_hospital", "#5eead4", 82, 1100],
  ["sn_olga", "Dona Olga", 74, "Reformado", "serra", "sf_gomes", "s_estalagem", "#cbd5e1", 20, 700],
  ["sn_dias", "Dias", 30, "Mineiro", "serra", "sf_dias", "s_mina", "#78716c", 58, 300, "sn_teresa"],
  ["sn_teresa", "Teresa", 29, "Professor", "serra", "sf_dias", "s_escola", "#c4b5fd", 64, 380, "sn_dias"],
  // Metrópole Neon
  ["nn_kai", "Kai", 27, "Programador", "neon", "nf_apt1", "n_techhub", "#22d3ee", 130, 1500, "nn_mei"],
  ["nn_mei", "Mei", 29, "Programador", "neon", "nf_apt1", "n_techhub", "#f472b6", 135, 1650, "nn_kai"],
  ["nn_viktor", "Viktor", 48, "Banqueiro", "neon", "nf_apt2", "n_banco", "#fcd34d", 150, 4200],
  ["nn_zara", "Zara", 24, "Atleta", "neon", "nf_apt3", "n_estadio", "#4ade80", 90, 800],
  ["nn_lucas", "Lucas", 36, "Chef", "neon", "nf_apt3", "n_restaurante", "#fb923c", 78, 640],
  ["nn_amara", "Amara", 41, "Médica", "neon", "nf_apt4", "n_hospital", "#2dd4bf", 120, 2400],
  ["nn_omar", "Omar", 39, "Segurança", "neon", "nf_apt4", "n_cassino", "#94a3b8", 74, 520],
  ["nn_nina", "Nina", 33, "Polícia", "neon", "nf_apt2", "n_prefeitura", "#60a5fa", 82, 700],
  ["nn_rex", "Rex", 45, "Motorista", "neon", "nf_apt1", "n_mall", "#fde047", 64, 430],
  ["nn_yuki", "Yuki", 19, "Estudante", "neon", "nf_apt3", "n_escola", "#e879f9", 0, 90],
  ["nn_ben", "Seu Ben", 70, "Reformado", "neon", "nf_apt4", "n_parque", "#a5b4fc", 26, 1200],
];

// New households are merged by stable ID; never rename or replace existing residents.
for(const cityId of CITY_IDS){const city=CITIES[cityId];const roles:[NpcProfession,PlaceKind][]=[['Professor','school'],['Hoteleira','hotel'],['Banqueiro','bank'],['Programador','tech']];for(let i=0;i<roles.length;i++){const[profession,kind]=roles[i],place=city.places.find(p=>p.kind===kind);if(!place)continue;const id=`resident77_${cityId}_${i}`;SEEDS.push([id,residentName(id,i%2===1),26+i*9,profession,cityId,`family77_${cityId}_${i}`,place.id,['#61958c','#a482a3','#7398b0','#bd9b68'][i],40+i*5,260+i*65]);}}

// Municipal staff become actual residents with stable IDs, households and city routines.
for(const [placeId,p]of Object.entries(MUNICIPAL_PROFILES) as [string,any][]){for(let i=0;i<4;i++){const id=`municipal77_${placeId}_${i}`;SEEDS.push([id,p.staff[i],28+i*6,'Funcionário municipal',p.city,CITIES[p.city as CityId].houses[i%CITIES[p.city as CityId].houses.length]?.id??`family_${id}`,placeId,p.accent,58+i*4,450+i*80]);}}

// Staff are city residents, not anonymous restaurant-only actors.
for(const p of RESTAURANTS.filter((p:any)=>!p.owned)){for(let i=0;i<3;i++){const id=`dining77_${p.id}_${i}`,city=CITIES[p.city as CityId];SEEDS.push([id,i===0?'Marta':i===1?'Nuno':residentName(id,true),29+i*7,i===2?'Chef':'Barista',p.city as CityId,city.houses[(i+2)%city.houses.length]?.id??`family_${id}`,p.id,['#a57663','#628899','#ad8b62'][i],48+i*8,380+i*60]);}}

for(const cityId of CITY_IDS){const city=CITIES[cityId],club=city.places.find(p=>p.kind==='sportsclub')??city.places.find(p=>p.kind==='stadium');if(!club)continue;SEEDS.push([`coach77_${cityId}`,CLUBS[cityId].coach,38,'Atleta',cityId,city.houses[0]?.id??`family_coach77_${cityId}`,club.id,'#55758f',72,700]);}

export const NPC_SEED_IDS = new Set(SEEDS.map((seed) => seed[0]));
function seedToNpc([id, name, age, prof, city, family, work, color, salary, money, partner]: Seed): NpcRecord {
  return { id, name, ageYears: age, ageProgress: 0, alive: true, profession: prof, cityId: city, familyId: family, workPlace: work, color, salary, money, partnerId: partner,
    hunger: 70 + (hash01(id + "h") * 25 | 0), energy: 78 + (hash01(id + "e") * 20 | 0), fun: 62 + (hash01(id + "f") * 30 | 0), health: 100, homeX: 0, homeZ: 0 };
}

function npcHash(id: string) {
  let hash = 2166136261;
  for (const char of id) { hash ^= char.charCodeAt(0); hash = Math.imul(hash, 16777619); }
  return hash >>> 0;
}

/** Posição da porta de casa; membros da mesma família partilham a mesma casa. */
export function assignHome(npc: NpcRecord) {
  const city = npcCity(npc);
  // Families added by generated jobs sometimes have synthetic IDs rather than a
  // predeclared house ID. Falling back to the city spawn clustered every such
  // resident in one plaza; assign a stable, deterministic home across the city's
  // existing residential districts instead. Members of one family stay together.
  const house = houseOf(city, npc.familyId) ?? (city.houses.length
    ? city.houses[npcHash(npc.familyId) % city.houses.length]
    : undefined);
  const door = house ? houseDoor(house) : { x: city.spawn.x, z: city.spawn.z };
  npc.homeX = door.x; npc.homeZ = door.z;
  return npc;
}

export function ensureNpcProfile(npc: NpcRecord): NpcRecord {
  const seed = npcHash(npc.id);
  const trait = (shift: number) => 25 + ((seed >>> shift) % 76);
  npc.cityId = npc.cityId ?? "caos";
  npc.personality = npc.personality ?? { curiosity: trait(0), sociability: trait(5), discipline: trait(10), generosity: trait(15), ambition: trait(20), caution: trait(25) };
  npc.memories = Array.isArray(npc.memories) ? npc.memories.slice(-12) : [];
  npc.socialLinks = npc.socialLinks && typeof npc.socialLinks === "object" ? npc.socialLinks : {};
  npc.currentGoal = npc.currentGoal ?? "A organizar o dia";
  npc.mood = npc.mood ?? "Tranquilo";
  npc.skillLevel = Number.isFinite(npc.skillLevel) ? npc.skillLevel : 1;
  npc.social = Number.isFinite(npc.social) ? npc.social : 60 + (seed % 30);
  return npc;
}

export const createNpcPopulation = (): NpcRecord[] => SEEDS.map((seed) => assignHome(ensureNpcProfile(seedToNpc(seed))));

/** Junta uma população guardada (possivelmente da versão antiga) com os novos moradores. */
export function mergePopulation(saved: NpcRecord[] | undefined): NpcRecord[] {
  const byId = new Map((saved ?? []).map((npc) => [npc.id, npc] as const));
  const out: NpcRecord[] = [];
  for (const seed of SEEDS) {
    const base = seedToNpc(seed);
    const old = byId.get(seed[0]);
    const merged = old ? { ...base, ...old, cityId: old.cityId ?? seed[4], familyId: seed[5] } : base;
    out.push(assignHome(ensureNpcProfile(merged)));
  }
  for (const npc of saved ?? []) if (!NPC_SEED_IDS.has(npc.id)) out.push(assignHome(ensureNpcProfile({ ...npc })));
  return out;
}

export function rememberNpc(npc: NpcRecord, type: string, day: number, text: string, importance = 1) {
  ensureNpcProfile(npc);
  npc.memories = [...(npc.memories ?? []), { type, day, text: text.slice(0, 140), importance: Math.max(1, Math.min(5, importance)) }].slice(-12);
}

export function npcMoodLabel(npc: NpcRecord) {
  const base = moodBase(npc);
  return npcGenderFeminine(npc) && base.endsWith("o") ? base.slice(0, -1) + "a" : base;
}
function moodBase(npc: NpcRecord) {
  if (npc.health < 30) return "Doente";
  if (npc.hunger < 22) return "Faminto";
  if (npc.energy < 20) return "Exausto";
  if (npc.fun < 22) return "Entediado";
  if ((npc.social ?? 60) < 18) return "Solitário";
  const needs = (npc.health + npc.hunger + npc.energy + npc.fun + (npc.social ?? 60)) / 5;
  const sociability = npc.personality?.sociability ?? 50;
  if (needs > 78 && sociability > 70) return "Animado";
  if (needs > 68) return "Bem-disposto";
  if (needs < 45) return "Preocupado";
  return "Tranquilo";
}
export function personalityTags(npc: NpcRecord) {
  const p = npc.personality ?? ensureNpcProfile(npc).personality!;
  const labels: [keyof NpcPersonality, string][] = [["curiosity", "Curioso"], ["sociability", "Sociável"], ["discipline", "Disciplinado"], ["generosity", "Generoso"], ["ambition", "Ambicioso"], ["caution", "Cauteloso"]];
  return labels.filter(([key]) => p[key] >= 68).sort((a, b) => p[b[0]] - p[a[0]]).slice(0, 3).map(([, label]) => label);
}

// ------------------------------------------------------------------------------------------------
// Utility-AI
// ------------------------------------------------------------------------------------------------
export type AiContext = {
  city: CityDef; population: NpcRecord[]; minute: number; day: number; weather: WeatherInfo; eventId?: string | null;
  playerLots?: { id: string; reputation: number }[]; abs: number;
};
type Shift = [number, number];
const SHIFTS: Partial<Record<NpcProfession, Shift>> = {
 'Funcionário municipal':[8,18],
  Pescador: [5, 13], Mineiro: [6, 15], Agricultor: [6, 14], Lenhador: [6, 15], Chef: [10, 22], Barista: [7, 15], Segurança: [20, 28],
  Polícia: [8, 17], Médica: [7, 19], Hoteleira: [8, 17], Marinheiro: [5, 14], Atleta: [9, 14], Programador: [9, 18], Banqueiro: [9, 17],
  Motorista: [7, 16], Comerciante: [8, 18], Operário: [7, 16], Professor: [7, 15],
};
const WEEKEND_WORK = new Set<NpcProfession>(["Chef", "Médica", "Polícia", "Segurança", "Hoteleira", "Pescador", "Comerciante", "Barista", "Agricultor", "Atleta"]);
export function onShift(npc: NpcRecord, minute: number, day: number): boolean {
  if (!isWorker(npc)) return false;
  if (isWeekend(day) && !WEEKEND_WORK.has(npc.profession)) return false;
  const [start, end] = SHIFTS[npc.profession] ?? [8, 17];
  const hour = minute / 60;
  return end > 24 ? hour >= start || hour < end - 24 : hour >= start && hour < end;
}

const OUTDOOR: PlaceKind[] = ["park", "beach", "lake", "pier", "ruins", "stadium", "lighthouse"];
// 9.9.9f — a feira é o ponto de encontro da cidade: entra no lazer e no ar livre
const LEISURE_KINDS: PlaceKind[] = ["park", "arcade", "cinema", "club", "beach", "gym", "restaurant", "stadium", "observatory", "pier", "lake", "feira"];
const lc = (value: number) => Math.max(0, Math.min(120, value));

export function chooseNpcPlan(npcInput: NpcRecord, ctx: AiContext): NpcPlan {
  const npc = ensureNpcProfile(npcInput);
  const { city, population, minute, day, weather } = ctx;
  const hour = Math.floor(minute / 60), hourF = minute / 60;
  const stage = npcLifeStage(npc.ageYears);
  const t = npc.personality!;
  const wet = isWetWeather(weather);
  const weekend = isWeekend(day);
  const family = population.filter((c) => c.alive && c.id !== npc.id && c.familyId === npc.familyId);
  const candidates: NpcPlan[] = [];
  const add = (placeId: string | null, goal: string, reason: string, urgency: number) => {
    const continuity = npc.currentGoal === goal ? 8 : 0;
    candidates.push({ placeId, goal, reason, urgency: lc(urgency + continuity) });
  };
  const open = (p: { kind: PlaceKind }) => isOpenAt(p.kind, hourF, weekend);
  const byKind = (kinds: PlaceKind[]) => city.places.filter((p) => kinds.includes(p.kind) && open(p));
  const pickStable = <T>(list: T[], salt = ""): T | undefined => list.length ? list[Math.floor(hash01(`${npc.id}:${salt}:${day}`) * list.length)] : undefined;

  // compromissos já combinados
  const followActive = npc.followUntilDay === day && (npc.followUntilMinute ?? -1) >= minute && npc.hunger > 18 && npc.energy > 18;
  if (followActive) add("player", "Acompanhar o jogador", "Combinou passar tempo contigo", 94);
  if (npc.socialUntilDay === day && (npc.socialUntilMinute ?? -1) >= minute && npc.socialPlaceId) add(npc.socialPlaceId, "Cumprir encontro combinado", "Não quer deixar um compromisso social à espera", 86 + t.sociability * 0.08);

  // saúde
  const hospital = city.places.find((p) => p.id === city.hospitalId);
  if (hospital) {
    if (npc.health < 28) add(hospital.id, "Procurar cuidados médicos", "A saúde está numa situação urgente", 120);
    else if (npc.health < 58 && npc.money >= 25) add(hospital.id, "Fazer um check-up", "Prefere tratar do problema antes que piore", 66 + (58 - npc.health) * 0.55 + t.caution * 0.08);
  }

  // descanso: turnos nocturnos dormem de manhã
  const nightWorker = npc.profession === "Segurança";
  const sleepHour = nightWorker ? hour >= 7 && hour < 16 : hour >= 22 || hour < 6;
  if (npc.energy < 23 || sleepHour) add(null, "Regressar a casa e descansar", "Precisa de recuperar energia", 92 + Math.max(0, 23 - npc.energy) * 0.7);

  // fome
  const eateries = byKind(["restaurant"]);
  const markets = city.places.filter((p) => city.marketIds.includes(p.id) && open(p));
  if (npc.hunger < 30) {
    if (npc.money >= 12) {
      const place = (npc.money > 80 && t.ambition > 50 ? pickStable(eateries, "eat") : undefined) ?? pickStable(markets, "mk") ?? pickStable(eateries);
      if (place) add(place.id, place.kind === "restaurant" ? "Ir comer a um restaurante" : "Comprar alimentos", "A fome é uma necessidade imediata", 82 + (30 - npc.hunger) * 0.55);
    }
    if (npc.money < 12) add(null, "Procurar apoio da família", "Está sem dinheiro para comprar comida", 83 + (30 - npc.hunger) * 0.5);
  } else if (npc.hunger < 50 && npc.money >= 12 && hour >= 11 && hour < 15) {
    const place = pickStable(eateries, "lunch") ?? pickStable(markets);
    if (place) add(place.id, "Fazer pausa para almoçar", "É a hora habitual da refeição", 50 + (50 - npc.hunger) * 0.35);
  }

  // escola
  if ((stage === "Criança" || stage === "Adolescente") && !weekend && hour >= 7 && hour < 14) {
    const school = city.places.find((p) => p.id === npc.workPlace) ?? byKind(["school"])[0];
    if (school) add(school.id, "Frequentar a escola", "A educação faz parte dos seus objetivos", 78 + t.discipline * 0.12);
  }
  if (npc.profession === "Estudante" && stage === "Adulto" && !weekend && hour >= 8 && hour < 16) add(npc.workPlace, "Ir às aulas", "Quer terminar os estudos", 70 + t.discipline * 0.1);

  // trabalho
  if (onShift(npc, minute, day) && npc.energy > 25 && stage !== "Idoso") {
    const target = npc.employerLotId ? `lot:${npc.employerLotId}` : npc.workPlace;
    const wage = npc.employerLotId ? "Trabalhar no negócio onde foi contratado" : "Cumprir o turno profissional";
    const rainPenalty = wet && OUTDOOR.includes(city.places.find((p) => p.id === npc.workPlace)?.kind as PlaceKind) ? 12 : 0;
    const poor = npc.money < 120 ? 8 : 0;
    add(target, wage, "Quer manter o emprego e receber o salário", 68 + t.discipline * 0.22 + t.ambition * 0.08 + poor - rainPenalty);
  }

  // 9.9.9f — comer nas bancas da feira quando a fome aperta e não quer restaurante
  const feiraPlace = city.places.find((p) => p.kind === "feira" && open(p));
  if (feiraPlace && npc.hunger < 55 && npc.money >= 10 && !(hour >= 22 || hour < 6)) add(feiraPlace.id, "Comer nas bancas da feira", "O cheiro das bancas abriu-lhe o apetite", 62 + (55 - npc.hunger) * 0.5);

  // lazer — pontuado por necessidade, personalidade, tempo e horário
  const leisure = byKind(LEISURE_KINDS).filter((p) => !(p.kind === "restaurant" && npc.money < 25)).filter((p) => !((p.kind === "cinema" || p.kind === "club" || p.kind === "arcade") && stage === "Criança" && p.kind !== "arcade"));
  const funGap = Math.max(0, 70 - npc.fun);
  if (leisure.length && hour >= 7) {
    let best: { p: typeof leisure[number]; score: number } | null = null;
    for (const p of leisure) {
      let score = 16 + funGap * 0.7 + (weekend ? 12 : 0);
      const pref = hash01(`${npc.id}:${p.kind}`);
      score += pref * 14 + (p.kind === "park" ? 4 : 0);
      if (p.kind === "arcade" || p.kind === "cinema") score += t.curiosity * 0.1;
      if (p.kind === "club") score += t.sociability * 0.14 - (stage === "Adolescente" ? 30 : 0) - (stage === "Idoso" ? 18 : 0);
      if (p.kind === "gym") score += t.discipline * 0.12 - (stage === "Idoso" ? 8 : 0);
      if (p.kind === "pier" || p.kind === "lake") score += (npc.profession === "Pescador" ? 6 : t.curiosity * 0.06) - 2;
      if (p.kind === "observatory") score += t.curiosity * 0.14;
      if (p.kind === "feira") { score += 30 + t.sociability * 0.16 + (weekend ? 20 : 0); if (hour >= 23 || hour < 4) score += 22; } // 9.9.9f: a feira vence a continuidade de ficar em casa
      if (OUTDOOR.includes(p.kind)) score -= wet ? 28 + t.caution * 0.25 : 0; else score += wet ? 8 : 0;
      if (hour >= 21 && !["club", "cinema", "arcade"].includes(p.kind)) score -= 18;
      if (stage === "Criança" && ["gym", "club", "cinema", "stadium", "observatory"].includes(p.kind)) score -= 40;
      if (!best || score > best.score) best = { p, score };
    }
    if (best) {
      const base = npc.fun < 28 ? 62 + (28 - npc.fun) * 0.7 : 28;
      add(best.p.id, npc.fun < 28 ? "Procurar lazer" : "Aproveitar o tempo livre", "Tem algum tempo livre e vontade de se divertir", base + best.score * 0.28 + t.sociability * 0.05);
    }
  }

  // vida social: família, amigos e negócios do jogador
  if (family.length > 0 && hour >= 17 && hour < 21) add(null, "Passar tempo com a família", "Quer manter os laços familiares", 44 + t.generosity * 0.18 + t.sociability * 0.08);
  const social = npc.social ?? 60;
  if (social < 45 && stage !== "Criança" && hour >= 15 && hour < 22) {
    const friend = Object.entries(npc.socialLinks ?? {}).filter(([id]) => population.some((c) => c.id === id && c.alive && c.familyId !== npc.familyId && npcCity(c).id === city.id)).sort((a, b) => b[1] - a[1])[0];
    if (friend && friend[1] >= 8 && !wet) add(`friend:${friend[0]}`, "Visitar um amigo", "Sente falta de companhia", 54 + (45 - social) * 0.6 + t.sociability * 0.1);
    else { const spot = pickStable(byKind(["park", "club", "restaurant", "beach"])); if (spot) add(spot.id, "Procurar companhia", "Sente-se sozinho e quer conviver", 50 + (45 - social) * 0.6); }
  }
  // 9.9.9f — o show nocturno da feira arrasta gente (23h–4h)
  if (feiraPlace && (hour >= 23 || hour < 4) && t.sociability > 25 && npc.energy > 30) add(feiraPlace.id, "Ver o show da feira", "A música do palco ouviu-se até à rua", 70 + t.sociability * 0.2);
  if (hour >= 16 && hour < 20 && t.sociability > 55 && npc.fun < 80) { const park = byKind(["park", "beach"])[0]; if (park) add(park.id, "Encontrar conhecidos", "Gosta de conviver depois das suas obrigações", 42 + t.sociability * 0.28 - (wet ? 24 : 0)); }
  if (ctx.playerLots?.length && npc.money >= 25 && hour >= 9 && hour < 21 && stage !== "Criança" && (npc.lastShopAbs ?? -9999) + 360 < ctx.abs) {
    const lots = ctx.playerLots;
    const lot = lots[Math.floor(hash01(`${npc.id}:lot:${day}:${Math.floor(hour / 3)}`) * lots.length)];
    add(`lot:${lot.id}`, "Comprar num negócio do bairro", "Gosta de apoiar o comércio local", 36 + lot.reputation * 0.12 + t.generosity * 0.08 + (weekend ? 8 : 0));
  }
  if (t.curiosity > 70 && hour >= 10 && hour < 17 && npc.energy > 45 && npc.hunger > 45) { const spot = pickStable(city.places.filter((p) => p.kind !== "home" && open(p))); if (spot) add(spot.id, "Explorar algo novo", "A curiosidade incentiva a conhecer a cidade", 30 + t.curiosity * 0.22 - (wet ? 14 : 0)); }

  // meteorologia: abrigar-se
  if (wet && weather.rain + weather.snow > 0.6) add(null, "Abrigar-se da chuva", "O tempo está mau e prefere ficar a salvo", 30 + t.caution * 0.3 + (stage === "Idoso" ? 12 : 0));

  if (hour >= 20) add(null, "Regressar a casa", "Está a preparar o descanso noturno", 48 + (hour - 20) * 8);
  const stroll = byKind(["park", "beach"])[0];
  if (stroll && !wet) add(stroll.id, "Passear pela cidade", "Tem algum tempo livre", 18 + t.curiosity * 0.08);

  candidates.sort((a, b) => b.urgency - a.urgency);
  return candidates[0] ?? { placeId: null, goal: "Ficar em casa", reason: "Não há compromissos urgentes", urgency: 10 };
}
const weekday7 = (day: number) => ((day - 1) % 7 + 7) % 7;

// ------------------------------------------------------------------------------------------------
// Necessidades (por minuto de jogo) — usado pelo motor e pela simulação de testes
// ------------------------------------------------------------------------------------------------
export type NpcLocation = { kind: PlaceKind | null; atHome: boolean; atWork: boolean; abs: number; marketCost: number; wet: boolean; outdoors: boolean; inside: boolean };
export function tickNpcNeeds(npc: NpcRecord, dtMin: number, loc: NpcLocation) {
  const clamp = (v: number) => Math.max(0, Math.min(100, v));
  npc.hunger = clamp(npc.hunger - 0.02 * dtMin);
  npc.fun = clamp(npc.fun - 0.011 * dtMin);
  npc.social = clamp((npc.social ?? 60) - 0.009 * dtMin);
  npc.energy = clamp(npc.energy - (loc.atWork ? 0.022 : 0.008) * dtMin);
  if (loc.wet && loc.outdoors && !loc.inside) npc.health = clamp(npc.health - 0.004 * dtMin * (1 + (npc.ageYears >= 65 ? 1 : 0)));
  if (npc.hunger < 12 && npc.energy < 15) npc.health = clamp(npc.health - 0.025 * dtMin);
  else if (npc.hunger > 40 && npc.energy > 30 && npc.health < 100) npc.health = clamp(npc.health + 0.004 * dtMin);
  const hour = Math.floor((loc.abs % 1440) / 60);
  if (loc.atHome && loc.inside) {
    npc.energy = clamp(npc.energy + (hour >= 21 || hour < 7 ? 0.32 : 0.12) * dtMin);
    if (npc.hunger < 50 && npc.money >= 4) { npc.hunger = clamp(npc.hunger + 0.07 * dtMin); npc.money -= 0.012 * dtMin; }
  }
  switch (loc.kind) {
    case "market": if (npc.hunger < 62 && npc.money >= loc.marketCost && npc.lastMealAbs !== Math.floor(loc.abs / 90)) { npc.hunger = clamp(npc.hunger + 46); npc.money -= loc.marketCost; npc.lastMealAbs = Math.floor(loc.abs / 90); } break;
    case "restaurant": if (npc.hunger < 70 && npc.money >= loc.marketCost * 1.6 && npc.lastMealAbs !== Math.floor(loc.abs / 90)) { npc.hunger = clamp(npc.hunger + 62); npc.fun = clamp(npc.fun + 8); npc.social = clamp((npc.social ?? 60) + 8); npc.money -= loc.marketCost * 1.6; npc.lastMealAbs = Math.floor(loc.abs / 90); } break;
    case "hospital": if (npc.health < 95 && npc.lastCareAbs !== Math.floor(loc.abs / 180) && npc.money >= 15) { npc.money -= 15; npc.lastCareAbs = Math.floor(loc.abs / 180); } if (npc.lastCareAbs === Math.floor(loc.abs / 180)) npc.health = clamp(npc.health + 0.9 * dtMin); break;
    case "park": case "beach": npc.fun = clamp(npc.fun + 0.3 * dtMin); npc.social = clamp((npc.social ?? 60) + 0.08 * dtMin); break;
    case "arcade": case "cinema": case "stadium": npc.fun = clamp(npc.fun + 0.4 * dtMin); break;
    case "club": npc.fun = clamp(npc.fun + 0.4 * dtMin); npc.social = clamp((npc.social ?? 60) + 0.3 * dtMin); npc.energy = clamp(npc.energy - 0.03 * dtMin); break;
    case "gym": npc.fun = clamp(npc.fun + 0.1 * dtMin); npc.health = clamp(npc.health + 0.03 * dtMin); npc.energy = clamp(npc.energy - 0.04 * dtMin); break;
    case "school": if (npc.ageYears < 18) npc.fun = clamp(npc.fun + 0.06 * dtMin); break;
    default: break;
  }
}

// ------------------------------------------------------------------------------------------------
// Conversas entre habitantes + boatos
// ------------------------------------------------------------------------------------------------
const GOSSIP_TYPES = new Set(["gift", "job_complete", "employment", "mentoring", "advice", "help", "follow"]);
export function npcConverse(a: NpcRecord, b: NpcRecord, day: number) {
  ensureNpcProfile(a); ensureNpcProfile(b);
  const clamp = (v: number) => Math.max(0, Math.min(100, v));
  const family = a.familyId === b.familyId;
  const gain = family ? 1 : 2 + Math.floor(((a.personality!.sociability + b.personality!.sociability) / 2) / 40);
  a.socialLinks![b.id] = Math.min(100, (a.socialLinks![b.id] ?? 0) + gain);
  b.socialLinks![a.id] = Math.min(100, (b.socialLinks![a.id] ?? 0) + gain);
  for (const n of [a, b]) { n.social = clamp((n.social ?? 60) + 9); n.fun = clamp(n.fun + 3); }
  // boato sobre o jogador
  let told = "";
  for (const [from, to] of [[a, b], [b, a]] as const) {
    const known = new Set((to.memories ?? []).map((m) => m.text));
    const memory = (from.memories ?? []).filter((m) => GOSSIP_TYPES.has(m.type) && m.importance >= 3).reverse().find((m) => !known.has(`Ouviu dizer: ${m.text}`));
    if (memory && hash01(`${from.id}:${to.id}:${day}:${memory.text}`) < 0.7) {
      rememberNpc(to, "gossip", day, `Ouviu dizer: ${memory.text}`, 2);
      told = `${from.name} contou a ${to.name} sobre o jogador.`;
    }
  }
  rememberNpc(a, "social", day, `Conversou com ${b.name}.`, 1);
  rememberNpc(b, "social", day, `Conversou com ${a.name}.`, 1);
  return told;
}

// ------------------------------------------------------------------------------------------------
// Diálogo
// ------------------------------------------------------------------------------------------------
export type TalkContext = {
  relation: number; minute: number; day: number; weather: WeatherInfo; eventId?: string | null; city: CityDef; population: NpcRecord[];
  player: { name: string; hunger: number; energy: number; money: number };
};
const pickBy = <T>(list: T[], seed: string) => list[Math.floor(hash01(seed) * list.length) % list.length];

const PROF_LINES: Record<NpcProfession, string[]> = {
 'Funcionário municipal':['Acompanha a chamada no painel e aguarda a tua vez no balcão.','Atendemos os processos existentes, sem taxas por pedir senha.'],
  Estudante: ["Aprender competências abre oportunidades melhores na cidade.", "Tenho um teste em breve. Espero ter estudado o suficiente!", "Quando for grande quero ter o meu próprio negócio."],
  Comerciante: ["A procura muda todos os dias. Compra stock quando o preço está baixo e evita desperdício.", "Quem trata bem os clientes ganha reputação — e a reputação paga contas.", "O melhor negócio é aquele que nunca fica sem stock."],
  Operário: ["O trabalho dá dinheiro, mas não te esqueças de reservar tempo para descansar.", "Um bom ritmo na linha de montagem rende mais do que correr.", "Depois de uns turnos, o corpo já nem sente o cansaço."],
  Médica: ["Cuida da saúde antes que os problemas pequenos se tornem caros.", "Dormir bem e comer a horas resolve metade das consultas.", "Com mau tempo, aparecem mais constipações no hospital."],
  Motorista: ["Agrupa deslocações e conhece os horários: menos viagens vazias, mais dinheiro.", "Conheço cada rua desta cidade. Cuidado ao atravessar!", "Os táxis mais rápidos nem sempre ganham mais."],
  Professor: ["Aprender uma competência de cada vez e praticá-la vale mais do que tentar tudo.", "A curiosidade é o melhor material escolar.", "Podes pedir-me aulas, cobro apenas uma pequena taxa."],
  Reformado: ["Conhece os vizinhos e participa na comunidade. Boas relações abrem portas.", "No meu tempo isto era tudo campo. Agora olha para isto!", "Um passeio ao fim da tarde vale ouro."],
  Programador: ["Quem domina tecnologia nunca fica sem trabalho. Estuda e procura freelances.", "Os mercados seguem padrões... mas só até deixarem de seguir.", "Dormi pouco: aquele bug só apareceu às três da manhã."],
  Polícia: ["Mantém-te nos passeios e atravessa só nas passadeiras. A cidade agradece.", "Quem trabalha de noite vê coisas que o dia esconde.", "Está tudo tranquilo, e eu gosto assim."],
  Pescador: ["Com chuva fina o peixe morde mais. Experimenta a vara nova!", "Atum só aparece a quem tem paciência e boa vara.", "O mar ensina mais do que qualquer escola."],
  Mineiro: ["Na mina, bate depressa e com ritmo: a gema aparece quando menos esperas.", "Uma picareta melhor muda tudo. Investe cedo.", "O ouro é raro, mas o cobre paga as contas."],
  Agricultor: ["As uvas valem mais, mas o trigo nunca falha.", "Colhe na hora certa: nem cedo, nem tarde.", "A terra paga a quem a respeita."],
  Lenhador: ["Madeira cortada devagar dá tábuas melhores.", "O inverno vem aí e a lenha vai valer ouro.", "Cuidado com os pinheiros: caem para onde menos esperas."],
  Hoteleira: ["Um bom colchão vale cada moeda. Dormir bem é um investimento.", "Os viajantes pagam bem por um quarto tranquilo.", "Passam por aqui pessoas de todas as cidades."],
  Chef: ["Ingredientes frescos fazem o prato. O resto é paciência.", "Hoje o prato do dia está especial.", "Quem come bem trabalha melhor."],
  Banqueiro: ["Um empréstimo é uma ferramenta, não uma muleta. Planeia como vais pagar.", "Diversificar é o único almoço grátis nos mercados.", "Os juros trabalham por ti... ou contra ti."],
  Barista: ["Um café bem tirado muda o dia. Queres provar?", "As manhãs são calmas, as tardes são loucas.", "Conheço todos os clientes pelo pedido."],
  Atleta: ["A condição física compensa em tudo: trabalhar, pescar, correr.", "Treinar todos os dias vale mais do que um dia heroico.", "O estádio enche e o coração acelera."],
  Marinheiro: ["O mar é generoso com quem o respeita.", "Já vi tempestades que fariam tremer qualquer um.", "Cada porto tem uma história e uma cerveja."],
  Segurança: ["Noite tranquila é noite bem feita.", "No casino já vi de tudo. Joga apenas o que podes perder.", "Quem trabalha de noite dorme de dia."],
};
const TRAIT_LINES = {
  curiosity: ["Já exploraste todos os cantos da cidade? Corre o boato de que há tesouros escondidos.", "Estou sempre a descobrir algo novo por aqui."],
  sociability: ["Adoro conviver! Passa pelo parque ao fim da tarde.", "A cidade é melhor quando as pessoas se conhecem."],
  discipline: ["Rotina é tudo. Acordar cedo, trabalhar bem, descansar a horas.", "Um plano simples seguido todos os dias vence qualquer sorte."],
  generosity: ["Se precisares de ajuda, é só dizer. Partilhar nunca empobreceu ninguém.", "Hoje ofereci um lanche a um vizinho. Soube mesmo bem."],
  ambition: ["Um dia quero ter o meu próprio negócio aqui na cidade.", "Estou a poupar para dar o próximo passo na carreira."],
  caution: ["Eu prefiro não arriscar: guardo sempre uma reserva no banco.", "Com este tempo, ninguém me tira de casa sem um bom motivo."],
} as const;

export function npcSpeak(npcInput: NpcRecord, ctx: TalkContext, salt = ""): string {
  const npc = ensureNpcProfile(npcInput);
  const { relation, minute, day, weather, player, eventId, city, population } = ctx;
  const hour = Math.floor(minute / 60);
  const seed = `${npc.id}:${day}:${hour}:${salt}`;
  const mood = moodBase(npc);
  const last = (npc.memories ?? []).slice(-1)[0];
  const first = relation < 12 ? pickBy(["Olá, estranho.", `Bem-vindo(a) a ${city.name}.`, "Boas."], seed + "g") : relation < 45 ? pickBy([`Olá, ${player.name}.`, "Boas! Tudo bem?", `Olá outra vez, ${player.name}.`], seed + "g") : pickBy([`${player.name}! Que bom ver-te.`, "Meu(minha) amigo(a)!", `Olá, ${player.name}, já tinha saudades.`], seed + "g");
  const say = (body: string) => `${npc.name}: ${body}`;
  const withFirst = (body: string) => say(`${first} ${body}`);
  if (npc.health < 30) return say("Hoje não me sinto bem. Vou tentar chegar ao hospital.");
  if (npc.hunger < 25) return say("Ainda não consegui comer. Os preços estão a apertar o meu orçamento.");
  if (last?.type === "gossip" && relation >= 20) return withFirst(last.text.replace("Ouviu dizer: ", "Ouvi dizer que ") + ". É verdade?");
  if (relation >= 40 && last?.type === "gift") return say("Ainda me lembro da tua ajuda. Obrigado por não te esqueceres de mim.");
  if (last?.type === "job_complete") return say("Cumpriste aquela tarefa quando eu precisava. É bom saber que posso contar contigo.");
  if (last?.type === "mentoring") return say("Continua a praticar o que aprendeste. A competência melhora com consistência.");
  if (last?.type === "employment") return say("O trabalho no negócio está a correr. Espero que a empresa continue a crescer.");
  if (last?.type === "invitation") return say("Ainda me lembro do passeio combinado. Gosto de manter os compromissos.");
  if (last?.type === "follow") return say("Foi um bom passeio. Podemos repetir quando quiseres.");
  if (player.hunger < 25) return withFirst("Estás com fome. Há um mercado por perto; come algo antes de continuares.");
  if (player.energy < 22) return withFirst("Pareces exausto. Uma pausa pode evitar que desmaies.");
  const pool: string[] = [];
  if (weather.rain > 0.3) pool.push("Este tempo de chuva não perdoa. Já levaste um guarda-chuva?", "Com esta chuva, ninguém quer sair de casa.");
  if (weather.id === "storm") pool.push("Há relâmpagos por todo o lado. Fica longe de zonas abertas!");
  if (weather.id === "snow") pool.push("Neve! Em Vila Serra isto é o normal, mas continua a ser bonito.");
  if (weather.id === "fog") pool.push("Mal se vê a rua com este nevoeiro. Cuidado com os carros.");
  if (weather.id === "clear" && hour >= 8 && hour < 18) pool.push("Está um dia lindo. Nem parece verdade.");
  if (hour >= 21 || hour < 5) pool.push("Já é tarde. Vou regressar a casa para descansar.");
  if (hour >= 5 && hour < 9) pool.push("Madrugar tem as suas vantagens: a cidade ainda é toda nossa.");
  const evLine = eventId ? EVENT_BY_ID[eventId]?.npcLine : undefined; if (evLine) pool.push(evLine);
  const trait = (Object.entries(npc.personality!) as [keyof NpcPersonality, number][]).sort((a, b) => b[1] - a[1])[0];
  pool.push(pickBy([...TRAIT_LINES[trait[0]]], seed + "t"), pickBy(PROF_LINES[npc.profession] ?? ["Estou bem, obrigado."], seed + "p"), pickBy(PROF_LINES[npc.profession] ?? ["Estou bem, obrigado."], seed + "p2"));
  const family = population.filter((c) => c.alive && c.id !== npc.id && c.familyId === npc.familyId);
  if (family.length) { const kin = pickBy(family, seed + "k"); pool.push(`A minha família está bem. ${kin.name} anda ${npcMoodLabel(kin).toLowerCase()} ultimamente.`); }
  const friends = Object.entries(npc.socialLinks ?? {}).filter(([id, v]) => v >= 12 && population.some((c) => c.id === id && c.alive)).sort((a, b) => b[1] - a[1]);
  if (friends.length) { const friend = population.find((c) => c.id === friends[0][0])!; pool.push(`Ando a passar bastante tempo com ${friend.name}. É boa companhia.`); }
  if (mood === "Animado") pool.push("Hoje está a correr bem! Vou aproveitar para passear e encontrar conhecidos.");
  return withFirst(pickBy(pool, seed + "pool" + hour));
}

/** Pensamento visível no painel: determinístico para não "piscar" entre actualizações. */
export function npcThought(npc: NpcRecord, ctx: TalkContext) { return npcSpeak(npc, ctx, "panel").replace(`${npc.name}: `, ""); }

export type Rumor = { text: string; kind: "chest" | "stock" | "job" | "weather" | "none" };
export function npcRumor(npcInput: NpcRecord, opts: { relation: number; day: number; minute: number; city: CityDef; chestsLeft: { id: string; x: number; z: number }[]; accuracySkill: number }): Rumor {
  const npc = ensureNpcProfile(npcInput);
  if (opts.relation < 15) return { kind: "none", text: `${npc.name}: Ainda não te conheço bem o suficiente para partilhar segredos.` };
  const roll = hash01(`${npc.id}:rumor:${opts.day}:${Math.floor(opts.minute / 120)}`);
  const smart = npc.profession === "Banqueiro" || npc.profession === "Programador";
  if (roll < 0.34 && opts.chestsLeft.length) {
    const chest = opts.chestsLeft[Math.floor(hash01(npc.id + opts.day) * opts.chestsLeft.length)];
    const near = [...opts.city.places].sort((a, b) => Math.hypot(a.x - chest.x, a.z - chest.z) - Math.hypot(b.x - chest.x, b.z - chest.z))[0];
    return { kind: "chest", text: `${npc.name}: Ouvi falar de um baú escondido perto de ${near.icon} ${near.name}. Não digas que fui eu!` };
  }
  if (roll < 0.62 || smart) {
    const stock = STOCKS[Math.floor(hash01(npc.id + "s" + opts.day) * STOCKS.length)];
    const trend = stockTrend(stock, opts.day, opts.minute);
    const reliable = hash01(`${npc.id}:tip:${opts.day}`) < (smart ? 0.8 : 0.5) + opts.accuracySkill * 0.02;
    const up = reliable ? trend >= 0 : trend < 0;
    return { kind: "stock", text: `${npc.name}: Dizem por aí que as ações da ${stock.name} (${stock.id}) vão ${up ? "subir" : "cair"} nas próximas horas. Mas não é conselho financeiro!` };
  }
  if (roll < 0.82) {
    const next = weatherFor(opts.city.id, opts.day, Math.floor(opts.minute / 60) + 6);
    return { kind: "weather", text: `${npc.name}: A previsão para daqui a umas horas: ${next.icon} ${next.name.toLowerCase()}.` };
  }
  return { kind: "job", text: `${npc.name}: Passa pela Prefeitura: costumam publicar contratos novos todos os dias, e pagam bem.` };
}

// ------------------------------------------------------------------------------------------------
// Tarefas pedidas por habitantes
// ------------------------------------------------------------------------------------------------
type JobTemplate = { kind: PlaceKind; title: string; description: string; reward: number };
const NPC_JOBS: Record<NpcProfession, JobTemplate[]> = {
 'Funcionário municipal':[{kind:'townhall',title:'Entregar expediente',description:'Leva o expediente a {place}.',reward:70}],
  Estudante: [{ kind: "school", title: "Material escolar", description: "Passa por {place} e confirma uma entrega de material.", reward: 55 }, { kind: "market", title: "Recolher lanche da turma", description: "Vai a {place} buscar os mantimentos para a atividade da turma.", reward: 60 }],
  Comerciante: [{ kind: "factory", title: "Recolher fornecimento", description: "Vai a {place} confirmar o fornecimento de mercadoria.", reward: 85 }, { kind: "bank", title: "Depositar receitas", description: "Passa por {place} para confirmar o depósito das receitas.", reward: 78 }],
  Operário: [{ kind: "market", title: "Recolher provisões", description: "Passa por {place} e verifica os mantimentos para o turno.", reward: 75 }, { kind: "factory", title: "Verificar ferramentas", description: "Vai a {place} verificar se as ferramentas chegaram.", reward: 82 }],
  Médica: [{ kind: "hospital", title: "Entregar documentos", description: "Passa por {place} para entregar documentos da equipa médica.", reward: 90 }, { kind: "market", title: "Recolher alimentos para a equipa", description: "Vai a {place} buscar os mantimentos pedidos.", reward: 72 }],
  Motorista: [{ kind: "bank", title: "Confirmar pagamento", description: "Vai a {place} confirmar um pagamento de transporte.", reward: 70 }, { kind: "townhall", title: "Entregar uma encomenda", description: "Passa por {place} e confirma a entrega de documentos.", reward: 76 }],
  Professor: [{ kind: "school", title: "Levar material à escola", description: "Passa por {place} para deixar material de aula.", reward: 80 }, { kind: "market", title: "Preparar atividade escolar", description: "Vai a {place} buscar materiais simples.", reward: 68 }],
  Reformado: [{ kind: "park", title: "Pequena caminhada", description: "Vai a {place} e confirma que o espaço está em boas condições.", reward: 50 }, { kind: "hospital", title: "Visita de rotina", description: "Passa por {place} para levantar uma recomendação de saúde.", reward: 56 }],
  Programador: [{ kind: "market", title: "Café para a equipa", description: "Vai a {place} buscar mantimentos para o escritório.", reward: 74 }, { kind: "bank", title: "Levar contrato", description: "Entrega um contrato assinado em {place}.", reward: 92 }],
  Polícia: [{ kind: "townhall", title: "Entregar relatório", description: "Leva o relatório a {place}.", reward: 80 }, { kind: "hospital", title: "Visita a testemunha", description: "Passa por {place} e confirma um contacto.", reward: 78 }],
  Pescador: [{ kind: "market", title: "Levar a pesca", description: "Entrega uma caixa de peixe em {place}.", reward: 70 }, { kind: "pier", title: "Verificar a rede", description: "Vai a {place} verificar o equipamento.", reward: 66 }],
  Mineiro: [{ kind: "market", title: "Provisões da mina", description: "Vai a {place} buscar comida para o turno.", reward: 76 }, { kind: "mine", title: "Recado na mina", description: "Passa por {place} e confirma as ferramentas.", reward: 80 }],
  Agricultor: [{ kind: "market", title: "Entregar colheita", description: "Leva caixas de legumes a {place}.", reward: 72 }, { kind: "farm", title: "Verificar os campos", description: "Passa por {place} e vê se está tudo regado.", reward: 66 }],
  Lenhador: [{ kind: "sawmill", title: "Recolher lenha", description: "Passa por {place} e confirma a madeira.", reward: 74 }, { kind: "market", title: "Entrega de lenha", description: "Leva uma carga de lenha a {place}.", reward: 78 }],
  Hoteleira: [{ kind: "market", title: "Reabastecer o hotel", description: "Vai a {place} buscar provisões para os hóspedes.", reward: 72 }, { kind: "station", title: "Recolher bagagem", description: "Passa por {place} e confirma uma encomenda.", reward: 80 }],
  Chef: [{ kind: "market", title: "Ingredientes frescos", description: "Vai a {place} buscar ingredientes para o menu.", reward: 84 }, { kind: "restaurant", title: "Levar encomenda", description: "Entrega uma reserva em {place}.", reward: 70 }],
  Banqueiro: [{ kind: "townhall", title: "Entregar licença", description: "Leva uns papéis a {place}.", reward: 96 }, { kind: "bank", title: "Confirmar transferência", description: "Passa por {place} para confirmar uma operação.", reward: 90 }],
  Barista: [{ kind: "market", title: "Reposição de café", description: "Vai a {place} buscar grãos e leite.", reward: 64 }, { kind: "park", title: "Entrega ao parque", description: "Leva uma encomenda de cafés a {place}.", reward: 62 }],
  Atleta: [{ kind: "gym", title: "Entregar equipamento", description: "Leva um saco de treino a {place}.", reward: 70 }, { kind: "market", title: "Proteínas e fruta", description: "Vai a {place} buscar o lanche do treino.", reward: 66 }],
  Marinheiro: [{ kind: "docks", title: "Documentos da carga", description: "Entrega papéis em {place}.", reward: 84 }, { kind: "market", title: "Provisões de bordo", description: "Vai a {place} buscar comida para a tripulação.", reward: 72 }],
  Segurança: [{ kind: "casino", title: "Ronda de verificação", description: "Passa por {place} e confirma a tranquilidade.", reward: 82 }, { kind: "townhall", title: "Entregar ocorrência", description: "Leva o relatório a {place}.", reward: 76 }],
};
export function createNpcJob(npc: NpcRecord, day: number, city: CityDef): NpcJob {
  let seed = day;
  for (const char of npc.id) seed = (seed * 31 + char.charCodeAt(0)) >>> 0;
  const options = NPC_JOBS[npc.profession] ?? NPC_JOBS.Estudante;
  const wanted = options[seed % options.length];
  const place = city.places.find((p) => p.kind === wanted.kind) ?? city.places.find((p) => city.marketIds.includes(p.id)) ?? city.places[0];
  return { npcId: npc.id, npcName: npc.name, title: wanted.title, description: wanted.description.replace("{place}", `${place.icon} ${place.name}`), targetPlaceId: place.id, reward: wanted.reward + (npc.personality?.generosity ?? 50) % 11, expiresDay: day + 1, status: "active" };
}

// ------------------------------------------------------------------------------------------------
// Evolução diária (idade, carreiras, notícias, romances, nascimentos)
// ------------------------------------------------------------------------------------------------
const CAREERS: Record<CityId, { prof: NpcProfession; work: string; salary: number }[]> = {
  caos: [{ prof: "Operário", work: "fabrica", salary: 55 }, { prof: "Comerciante", work: "mercado", salary: 44 }, { prof: "Barista", work: "restaurante", salary: 44 }],
  porto: [{ prof: "Marinheiro", work: "p_doca", salary: 58 }, { prof: "Pescador", work: "p_cais", salary: 46 }, { prof: "Chef", work: "p_restaurante", salary: 60 }],
  serra: [{ prof: "Mineiro", work: "s_mina", salary: 60 }, { prof: "Agricultor", work: "s_fazenda", salary: 52 }, { prof: "Lenhador", work: "s_serracao", salary: 56 }],
  neon: [{ prof: "Programador", work: "n_techhub", salary: 130 }, { prof: "Atleta", work: "n_estadio", salary: 90 }, { prof: "Chef", work: "n_restaurante", salary: 78 }],
};

export function advanceNpcPopulation(population: NpcRecord[], day: number): { population: NpcRecord[]; news: string[] } {
  const news: string[] = [];
  const next: NpcRecord[] = population.map((original) => {
    if (!original.alive) return original;
    const npc = ensureNpcProfile({ ...original, personality: original.personality, socialLinks: { ...(original.socialLinks ?? {}) }, memories: [...(original.memories ?? [])] });
    const city = npcCity(npc);
    const ageProgress = npc.ageProgress + 1;
    const ageYears = npc.ageYears + (ageProgress >= 4 ? 1 : 0);
    let { profession, workPlace, salary } = npc;
    if (ageYears >= 65 && profession !== "Reformado") { profession = "Reformado"; workPlace = city.places.find((p) => p.kind === "park" || p.kind === "beach")?.id ?? workPlace; salary = 20; news.push(`${npc.name} reformou-se em ${city.name}.`); }
    else if (ageYears >= 18 && profession === "Estudante" && npc.ageYears < 18) {
      const careers = CAREERS[city.id];
      const career = npc.id.includes("lia") ? { prof: "Professor" as NpcProfession, work: "escola", salary: 68 } : careers[Math.floor(hash01(npc.id + "career") * careers.length)];
      profession = career.prof; workPlace = career.work; salary = career.salary;
      news.push(`${npc.name} fez ${ageYears} anos, terminou os estudos e tornou-se ${career.prof.toLowerCase()}.`);
    }
    // promoções e doença
    if (isWorker({ ...npc, profession, ageYears }) && hash01(`${npc.id}:promo:${day}`) < 0.012 * (0.6 + (npc.personality!.ambition / 100)) && salary < 220) {
      salary = Math.round(salary * 1.08); news.push(`${npc.name} foi ${npcGenderFeminine(npc) ? "promovida" : "promovido"} e agora ganha $${salary}/dia.`);
    }
    const weather = weatherFor(city.id, day, 12);
    let health = npc.health;
    if ((weather.id === "storm" || weather.id === "snow") && npc.energy < 55 && hash01(`${npc.id}:ill:${day}`) < 0.12) { health = Math.max(35, health - 22); news.push(`${npc.name} apanhou uma constipação com o mau tempo.`); }
    const starving = npc.hunger < 20 || npc.energy < 20;
    return {
      ...npc, profession, workPlace, salary, ageYears,
      ageProgress: ageProgress >= 4 ? 0 : ageProgress,
      alive: ageYears < 90,
      hunger: Math.max(40, npc.hunger - 5),
      energy: Math.max(45, npc.energy - 3),
      fun: Math.max(38, npc.fun - 3),
      social: Math.max(30, (npc.social ?? 60) - 4),
      health: Math.max(35, health - (starving ? 2 : 0) + (health < 100 && !starving ? 3 : 0)),
      money: npc.money + (isWorker({ ...npc, profession, ageYears }) || profession === "Reformado" ? salary : 0) - 18,
    };
  });
  for (let i = 0; i < next.length; i++) if (population[i].alive && !next[i].alive) news.push(`${next[i].name} concluiu o seu ciclo de vida. A cidade despede-se.`);

  // romances
  for (const cityId of CITY_IDS) {
    const singles = next.filter((n) => n.alive && n.cityId === cityId && !n.partnerId && n.ageYears >= 20 && n.ageYears < 62);
    for (const a of singles) {
      if (a.partnerId) continue;
      const b = singles.find((c) => c.id !== a.id && !c.partnerId && c.familyId !== a.familyId && Math.abs(c.ageYears - a.ageYears) <= 12 && (a.socialLinks?.[c.id] ?? 0) >= 40 && (c.socialLinks?.[a.id] ?? 0) >= 40);
      if (b) { a.partnerId = b.id; b.partnerId = a.id; news.push(`${a.name} e ${b.name} começaram um namoro. 💞`); }
    }
  }
  // nascimentos: casais com idade fértil, limite por cidade
  for (const cityId of CITY_IDS) {
    const cityPop = next.filter((n) => n.alive && n.cityId === cityId);
    if (cityPop.length >= 16) continue;
    for (const mother of cityPop) {
      const father = mother.partnerId ? cityPop.find((n) => n.id === mother.partnerId) : undefined;
      if (!father || mother.id > father.id || mother.ageYears < 22 || mother.ageYears > 42 || day < 6) continue;
      const kids = cityPop.filter((n) => n.familyId === mother.familyId && n.ageYears < 13).length;
      if (kids >= 2 || hash01(`${mother.id}:baby:${Math.floor(day / 12)}`) > 0.55 || day % 12 !== Math.floor(hash01(mother.id) * 12)) continue;
      const id = `npc_filho_${mother.id}_${day}`;
      if (next.some((n) => n.id === id)) continue;
      const school = CITIES[cityId].places.find((p) => p.kind === "school")?.id ?? "parque";
      next.push(assignHome(ensureNpcProfile({ id, name: residentName(id), ageYears: 0, ageProgress: 0, alive: true, profession: "Estudante", cityId, homeX: 0, homeZ: 0, workPlace: school, color: "#fbcfe8", salary: 0,
        hunger: 95, energy: 100, fun: 90, health: 100, money: 5, familyId: mother.familyId, partnerId: undefined })));
      news.push(`Nasceu um bebé na família de ${mother.name} em ${CITIES[cityId].name}! 👶`);
    }
  }
  return { population: next, news };
}

