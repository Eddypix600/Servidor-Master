import { hash01 } from "./economy";
import { weekday } from "./weather";
import { shopSalesMultiplier995 } from "./shop-sales995.mjs";
import type { Goods } from "./market";

export type Worker = { id: string; name: string; skill: number; morale: number; unpaid: number };
export type ShopPlacement = { itemId: string; cell: number; rot?: number };
export type ShopIssueId = "pests" | "breakdown" | "leak" | "blackout";
export type BusinessOperations = {
  employees: number; stock: number; reputation: number;
  dining?:Record<string,{x:number;z:number;rot:number}>;baseMoves?:Record<string,{cell:number;rot:number}>; workers?: Worker[]; /** Tamanho do interior da loja (0 a MAX_SHOP_SIZE). */ size?: number; wage?: number; clean?: number; condition?: number; decor?: ShopPlacement[]; issues?: ShopIssueId[]; walkIns?: number;
  /** Mercadoria em stock (só modo offline; online o servidor guarda-a e vende-a aos outros jogadores). */
  goods?: Goods; /** Custo acumulado do consumo passivo (clientes NPC) ainda por abater em unidades. */ useAcc?: number;
};

export const SHOP_COLS = 10;
export const SHOP_ROWS = 6;
export const SHOP_DOOR_CELL = 5 * SHOP_COLS + 4;
export const MAX_WORKERS = 5;

// ---------- tamanho do interior (ampliações) ----------
// Tamanho 0 = a loja original (10x6). Cada ampliação acrescenta fundo e laterais; a porta fica sempre no centro da parede da frente.
export const SHOP_SIZES = [{ cols: 10, rows: 6 }, { cols: 12, rows: 8 }, { cols: 14, rows: 10 }, { cols: 16, rows: 12 }] as const;
export const MAX_SHOP_SIZE = SHOP_SIZES.length - 1;
export const SHOP_SIZE_NAMES = ["Original", "Ampliada", "Grande", "Enorme"];
export const clampSize = (n: unknown) => (Number.isFinite(n) ? Math.max(0, Math.min(MAX_SHOP_SIZE, Math.floor(n as number))) : 0);
export function shopDims(size = 0) {
  const sz = clampSize(size); const { cols, rows } = SHOP_SIZES[sz];
  return { size: sz, cols, rows, dx: (cols - SHOP_COLS) / 2, dy: rows - SHOP_ROWS, doorCell: (rows - 1) * cols + 4 + (cols - SHOP_COLS) / 2 };
}
/** Converte uma célula da grelha original 10x6 para a grelha do tamanho indicado (o canto da porta mantém-se na frente). */
export function shiftCell(cell: number, size = 0) { const d = shopDims(size); return (Math.floor(cell / SHOP_COLS) + d.dy) * d.cols + (cell % SHOP_COLS) + d.dx; }
/** Migra uma célula de um tamanho para outro (preserva x,y relativos à porta). */
export function migrateCell(cell: number, from: number, to: number) {
  const a = shopDims(from), b = shopDims(to); const x = (cell % a.cols) - a.dx, y = Math.floor(cell / a.cols) - a.dy;
  return (y + b.dy) * b.cols + x + b.dx;
}
/** Custo da próxima ampliação (sumidouro de dinheiro que cresce com o valor do negócio). */
export const expandCost = (price: number, size: number) => { const n = clampSize(size) + 1; return Math.round(Math.max(600 * n * n, price * 0.35 * n)); };
/** Nível mínimo do negócio para a próxima ampliação. */
export const expandMinLevel = (size: number) => clampSize(size) + 2;
export const MAX_COUNTERS = 4;

export type ShopTheme = "food" | "retail" | "tech" | "office" | "hotel" | "industrial" | "creative";
export type BaseItem = { e: string; cell: number; label: string; cap: number; appeal: number; counter?: boolean };
export type ShopItem = { id: string; e: string; name: string; price: number; cap: number; appeal: number };

export const LOT_THEME: Record<string, ShopTheme> = {
  limonada: "food", foodtruck: "food", cafe: "food", padaria: "food", grelhados: "food", queijaria: "food", cervejaria: "food", foodbike: "food",
  loja: "retail", concessao: "retail", barcos: "retail",
  robos: "industrial", armazem: "industrial", eolica: "industrial", cripto: "tech",
  torre: "office", startup: "tech", torrecorp: "office",
  pousada: "hotel", resort: "hotel",
  estudio: "creative",
};
export const themeOf = (lotId: string): ShopTheme => LOT_THEME[lotId] ?? "retail";

export const THEME_INFO: Record<ShopTheme, { floor: string; wall: string; work: string; capLabel: string }> = {
  food: { floor: "#7c5a3a", wall: "#3b2a1d", work: "mesas", capLabel: "lugares" },
  retail: { floor: "#9aa3ad", wall: "#334155", work: "prateleiras", capLabel: "capacidade" },
  tech: { floor: "#334155", wall: "#0f172a", work: "estações", capLabel: "estações" },
  office: { floor: "#cbd5e1", wall: "#475569", work: "secretárias", capLabel: "postos" },
  hotel: { floor: "#b9a07a", wall: "#57432b", work: "quartos", capLabel: "quartos" },
  industrial: { floor: "#71717a", wall: "#27272a", work: "máquinas", capLabel: "linhas" },
  creative: { floor: "#4c1d95", wall: "#1e1b4b", work: "sets", capLabel: "sets" },
};

const c = (x: number, y: number) => y * SHOP_COLS + x;

export const BASE_LAYOUT: Record<ShopTheme, BaseItem[]> = {
  food: [
    { e: "🧾", cell: c(1, 0), label: "Caixa", cap: 0, appeal: 1, counter: true }, { e: "🍰", cell: c(2, 0), label: "Vitrine", cap: 0, appeal: 2 },
    { e: "🍳", cell: c(6, 0), label: "Cozinha", cap: 0, appeal: 0 }, { e: "🧊", cell: c(7, 0), label: "Frigorífico", cap: 0, appeal: 0 },
    { e: "🍽️", cell: c(2, 2), label: "Mesa", cap: 2, appeal: 0 }, { e: "🍽️", cell: c(5, 2), label: "Mesa", cap: 2, appeal: 0 }, { e: "🍽️", cell: c(8, 2), label: "Mesa", cap: 2, appeal: 0 },
  ],
  retail: [
    { e: "🛒", cell: c(8, 4), label: "Caixa", cap: 0, appeal: 1, counter: true },
    { e: "🗄️", cell: c(1, 1), label: "Prateleira", cap: 2, appeal: 0 }, { e: "🗄️", cell: c(3, 1), label: "Prateleira", cap: 2, appeal: 0 }, { e: "🗄️", cell: c(5, 1), label: "Prateleira", cap: 2, appeal: 0 },
    { e: "🪟", cell: c(8, 1), label: "Montra", cap: 0, appeal: 2 },
  ],
  tech: [
    { e: "🖥️", cell: c(1, 1), label: "Estação", cap: 2, appeal: 0 }, { e: "🖥️", cell: c(3, 1), label: "Estação", cap: 2, appeal: 0 },
    { e: "🗄️", cell: c(8, 0), label: "Servidor", cap: 0, appeal: 0 }, { e: "☕", cell: c(8, 4), label: "Copa", cap: 0, appeal: 1, counter: true },
  ],
  office: [
    { e: "🗂️", cell: c(1, 1), label: "Secretária", cap: 2, appeal: 0 }, { e: "🗂️", cell: c(3, 1), label: "Secretária", cap: 2, appeal: 0 },
    { e: "🛎️", cell: c(5, 4), label: "Receção", cap: 0, appeal: 1, counter: true }, { e: "🖨️", cell: c(8, 0), label: "Impressora", cap: 0, appeal: 0 },
  ],
  hotel: [
    { e: "🛎️", cell: c(4, 4), label: "Receção", cap: 0, appeal: 1, counter: true },
    { e: "🛏️", cell: c(1, 1), label: "Quarto", cap: 2, appeal: 0 }, { e: "🛏️", cell: c(4, 1), label: "Quarto", cap: 2, appeal: 0 }, { e: "🛏️", cell: c(7, 1), label: "Quarto", cap: 2, appeal: 0 },
  ],
  industrial: [
    { e: "⚙️", cell: c(1, 1), label: "Máquina", cap: 3, appeal: 0 }, { e: "⚙️", cell: c(4, 1), label: "Máquina", cap: 3, appeal: 0 },
    { e: "📦", cell: c(8, 1), label: "Armazém", cap: 0, appeal: 0 }, { e: "🦺", cell: c(8, 4), label: "Segurança", cap: 0, appeal: 1, counter: true },
  ],
  creative: [
    { e: "🎬", cell: c(2, 1), label: "Set", cap: 3, appeal: 1 }, { e: "💡", cell: c(5, 1), label: "Iluminação", cap: 0, appeal: 2 },
    { e: "🎙️", cell: c(8, 1), label: "Cabine", cap: 0, appeal: 1, counter: true },
  ],
};

const COMMON: ShopItem[] = [
  { id: "plant", e: "🪴", name: "Planta", price: 40, cap: 0, appeal: 3 },
  { id: "painting", e: "🖼️", name: "Quadro", price: 90, cap: 0, appeal: 5 },
  { id: "lamp", e: "💡", name: "Candeeiro", price: 60, cap: 0, appeal: 4 },
  { id: "rug", e: "🟫", name: "Tapete", price: 70, cap: 0, appeal: 4 },
  { id: "ac", e: "❄️", name: "Ar condicionado", price: 220, cap: 0, appeal: 7 },
  { id: "neon", e: "🪧", name: "Letreiro neon", price: 180, cap: 0, appeal: 8 },
  { id: "balcao", e: "🧾", name: "Balcão de atendimento (+1 atendente)", price: 450, cap: 0, appeal: 1 },
];
export const COUNTER_ITEM_ID = "balcao";
const BY_THEME: Record<ShopTheme, ShopItem[]> = {
  food: [
    { id: "table", e: "🍽️", name: "Mesa", price: 120, cap: 2, appeal: 0 }, { id: "stool", e: "🪑", name: "Banco de balcão", price: 80, cap: 1, appeal: 0 },
    { id: "booth", e: "🛋️", name: "Sofá reservado", price: 260, cap: 4, appeal: 2 }, { id: "jukebox", e: "🎵", name: "Jukebox", price: 240, cap: 0, appeal: 6 },
  ],
  retail: [{ id: "shelf", e: "🗄️", name: "Prateleira", price: 140, cap: 2, appeal: 0 }, { id: "display", e: "🪟", name: "Expositor", price: 220, cap: 3, appeal: 3 }],
  tech: [{ id: "desk", e: "🖥️", name: "Estação de trabalho", price: 180, cap: 2, appeal: 0 }, { id: "rack", e: "🗄️", name: "Rack de servidores", price: 320, cap: 3, appeal: 0 }],
  office: [{ id: "desk", e: "🗂️", name: "Secretária", price: 160, cap: 2, appeal: 0 }, { id: "meeting", e: "🪑", name: "Sala de reuniões", price: 300, cap: 3, appeal: 2 }],
  hotel: [{ id: "bed", e: "🛏️", name: "Quarto extra", price: 260, cap: 2, appeal: 1 }, { id: "minibar", e: "🍾", name: "Minibar", price: 150, cap: 0, appeal: 4 }],
  industrial: [{ id: "machine", e: "⚙️", name: "Máquina", price: 420, cap: 4, appeal: 0 }, { id: "belt", e: "🏭", name: "Linha de montagem", price: 650, cap: 6, appeal: 0 }],
  creative: [{ id: "set", e: "🎬", name: "Set de filmagem", price: 380, cap: 3, appeal: 1 }, { id: "mixer", e: "🎛️", name: "Mesa de edição", price: 260, cap: 2, appeal: 1 }],
};
export const shopCatalog = (lotId: string): ShopItem[] => [...BY_THEME[themeOf(lotId)], ...COMMON];
export const shopItem = (lotId: string, itemId: string) => shopCatalog(lotId).find((i) => i.id === itemId);

export const ISSUES: Record<ShopIssueId, { name: string; icon: string; base: number; hint: string }> = {
  pests: { name: "Pragas", icon: "🐀", base: 60, hint: "Falta de limpeza atrai pragas." },
  breakdown: { name: "Avaria de equipamento", icon: "🔧", base: 120, hint: "Mau estado geral estraga equipamento." },
  leak: { name: "Infiltração", icon: "💧", base: 150, hint: "Edifício degradado." },
  blackout: { name: "Falha elétrica", icon: "⚡", base: 90, hint: "Instalação elétrica fraca." },
};

export const fairWage = (income: number) => Math.min(150, Math.round(20 + income * 0.03));
export const hireCost = (income: number) => fairWage(income) * 3;
export const cleanCost = (price: number) => Math.round(10 + price * 0.003);
export const repairCost = (price: number) => Math.round(40 + price * 0.02);
export const fixCost = (issue: ShopIssueId, price: number) => Math.round(ISSUES[issue].base + price * 0.015);

export function ensureOps(ops: Partial<BusinessOperations> | undefined, income = 50): BusinessOperations {
  const o = (ops ?? {}) as BusinessOperations;
  o.stock = Number.isFinite(o.stock) ? o.stock : 200;
  o.reputation = Number.isFinite(o.reputation) ? o.reputation : 50;
  o.employees = Number.isFinite(o.employees) ? o.employees : 0;
  if (!Array.isArray(o.workers)) {
    o.workers = Array.from({ length: Math.min(MAX_WORKERS, o.employees) }, (_, i) => ({ id: `legacy_${i}`, name: `Funcionário ${i + 1}`, skill: 2, morale: 70, unpaid: 0 }));
  }
  o.wage = Number.isFinite(o.wage) ? (o.wage as number) : fairWage(income);
  o.clean = Number.isFinite(o.clean) ? (o.clean as number) : 80;
  o.condition = Number.isFinite(o.condition) ? (o.condition as number) : 85;
  o.decor = Array.isArray(o.decor) ? o.decor : [];
  o.issues = Array.isArray(o.issues) ? o.issues : [];
  o.employees = o.workers.length;
  return o;
}
export const addWorker = (ops: BusinessOperations, w: Worker) => { ops.workers = [...(ops.workers ?? []), w]; ops.employees = ops.workers.length; };
export const removeWorker = (ops: BusinessOperations, id: string) => { ops.workers = (ops.workers ?? []).filter((w) => w.id !== id); ops.employees = ops.workers.length; };

// ---------- folga ao domingo ----------
// O jogo chama setShopDay(dia) sempre que o dia muda; os funcionários folgam ao domingo (weekday 6).
let SHOP_DAY = 1;
export const setShopDay = (d: number) => { if (Number.isFinite(d)) SHOP_DAY = d; };
export const isRestDay = (day: number = SHOP_DAY) => weekday(day) === 6;

export type WorkerStatus = "working" | "lowpay" | "unpaid" | "unhappy" | "dayoff";
export function workerStatus(w: Worker, ops: BusinessOperations, fair: number): WorkerStatus {
  if (isRestDay()) return "dayoff";
  if (w.unpaid >= 2) return "unpaid";
  if ((ops.wage ?? fair) < fair * 0.6) return "lowpay";
  if (w.morale < 30) return "unhappy";
  return "working";
}
export const STATUS_TEXT: Record<WorkerStatus, string> = { dayoff: "😴 De folga (domingo)", working: "✅ A trabalhar", lowpay: "🛑 Recusa trabalhar (salário baixo)", unpaid: "🛑 Parou (salários em atraso)", unhappy: "😞 Desmotivado, a render pouco" };
export const workingCount = (ops: BusinessOperations, fair: number) => (ops.workers ?? []).filter((w) => workerStatus(w, ops, fair) === "working").length;

export function decorStats(lotId: string, ops: BusinessOperations) {
  const theme = themeOf(lotId);
  let cap = 0, appeal = 0, baseCap = 0;
  for (const b of BASE_LAYOUT[theme]) { baseCap += b.cap; appeal += b.appeal; }
  cap = baseCap;
  for (const p of ops.decor ?? []) { const it = shopItem(lotId, p.itemId); if (it) { cap += it.cap; appeal += it.appeal; } }
  return { cap, baseCap, appeal };
}

/** Pontuação 0..100 mostrada ao jogador. */
export function shopScore(lotId: string, ops: BusinessOperations, fair: number) {
  const d = decorStats(lotId, ops);
  const cond = ((ops.clean ?? 0) + (ops.condition ?? 0)) / 2;
  const amb = Math.min(100, d.appeal * 3);
  const staff = Math.min(100, workingCount(ops, fair) * 30);
  const score = cond * 0.4 + amb * 0.2 + ops.reputation * 0.2 + (ops.stock > 0 ? 100 : 0) * 0.1 + staff * 0.1 - (ops.issues?.length ?? 0) * 8;
  return Math.max(0, Math.min(100, score));
}

/** Multiplicador total de rendimento (stock, equipa, estado, ambiente, capacidade, problemas, reputação). */
export function shopIncomeMult(lotId: string, ops: BusinessOperations, fair: number) {
  const d = decorStats(lotId, ops);
  const cond = ((ops.clean ?? 0) + (ops.condition ?? 0)) / 2;
  const ws = (ops.workers ?? []).filter((w) => workerStatus(w, ops, fair) === "working");
  // A business cannot sell without stock or an active attendant; low stock also throttles sales.
  return shopSalesMultiplier995({
    stock: ops.stock, workers: ws.length, skill: ws.reduce((t, w) => t + w.skill, 0),
    capacityBonus: d.cap - d.baseCap, appeal: d.appeal, condition: cond,
    issues: ops.issues?.length ?? 0, reputation: ops.reputation,
  });
}

/** Desgaste por segundo de jogo real. */
export function shopTick(ops: BusinessOperations, fair: number) {
  const w = workingCount(ops, fair);
  ops.clean = Math.max(0, Math.min(100, (ops.clean ?? 0) - 0.01 + 0.006 * w));
  ops.condition = Math.max(0, (ops.condition ?? 0) - 0.003);
  const target = ops.stock > 0 ? 40 + ((ops.clean + ops.condition) / 2) * 0.5 + w * 4 - (ops.issues?.length ?? 0) * 12 : 20;
  ops.reputation = Math.max(0, Math.min(100, ops.reputation + (target - ops.reputation) * 0.0006));
}

/** Pagamento diário. Devolve mensagens. */
export function payDay(ops: BusinessOperations, money: number, fair: number, dayEnded?: number, costMultiplier = 1) {
  const wage = Math.round((ops.wage ?? fair) * (Number.isFinite(costMultiplier) ? Math.max(0, costMultiplier) : 1)); let paid = 0; const unpaidNames: string[] = [];
  // Domingo é dia de folga: ninguém trabalhou, não há salário e a equipa descansa (+moral).
  if (dayEnded !== undefined && isRestDay(dayEnded)) { for (const w of ops.workers ?? []) w.morale = Math.min(100, w.morale + 3); return { money, paid, unpaidNames, rest: true }; }
  for (const w of ops.workers ?? []) {
    if (money >= wage) { money -= wage; paid += wage; w.unpaid = 0; } else { w.unpaid++; unpaidNames.push(w.name); }
  }
  return { money, paid, unpaidNames, rest: false };
}

/** Atualização diária: moral, demissões, problemas. */
export function dailyShopUpdate(lotId: string, name: string, ops: BusinessOperations, fair: number, rnd: () => number) {
  const msgs: string[] = []; const wage = ops.wage ?? fair; const ratio = wage / fair;
  const cond = ((ops.clean ?? 0) + (ops.condition ?? 0)) / 2;
  for (const w of [...(ops.workers ?? [])]) {
    let d = ratio >= 1.1 ? 4 : ratio >= 0.85 ? 1 : ratio >= 0.6 ? -4 : -9;
    d -= w.unpaid * 6; if (cond < 35) d -= 3; if ((ops.issues?.length ?? 0) > 1) d -= 2;
    w.morale = Math.max(0, Math.min(100, w.morale + d));
    if (w.morale <= 0 || w.unpaid >= 4) { removeWorker(ops, w.id); msgs.push(`🚪 ${w.name} demitiu-se de ${name}.`); }
  }
  const has = (i: ShopIssueId) => (ops.issues ?? []).includes(i);
  const add = (i: ShopIssueId, p: number) => { if ((ops.issues?.length ?? 0) < 3 && !has(i) && rnd() < p) { ops.issues = [...(ops.issues ?? []), i]; msgs.push(`${ISSUES[i].icon} ${name}: ${ISSUES[i].name}!`); } };
  if ((ops.clean ?? 0) < 40) add("pests", 0.35);
  if ((ops.condition ?? 0) < 40) add("breakdown", 0.3);
  if ((ops.condition ?? 0) < 30) add("leak", 0.2);
  if ((ops.condition ?? 0) < 60) add("blackout", 0.05);
  if (cond < 35) ops.reputation = Math.max(0, ops.reputation - 3);
  return msgs;
}

export type Candidate = { id: string; name: string; skill: number; profession?:string };
export function candidates(lotId: string, day: number, population?:{id:string;name:string;alive:boolean;ageYears:number;profession:string;employerLotId?:string;personality?:{discipline:number}}[]): Candidate[] {
  if(population)return population.filter(n=>n.alive&&n.ageYears>=18&&!n.employerLotId).sort((a,b)=>hash01(lotId+':'+day+':'+a.id)-hash01(lotId+':'+day+':'+b.id)).slice(0,8).map(n=>({id:n.id,name:n.name,profession:n.profession,skill:Math.max(1,Math.min(5,Math.round((n.personality?.discipline??50)/20)))}));
  return [];
}

export const FOOD_OF: Record<string, string> = { limonada: "🍋", foodtruck: "🌭", cafe: "☕", padaria: "🥐", grelhados: "🍤", queijaria: "🧀", cervejaria: "🍺", foodbike: "🌮" };
export const counterOf = (lotId: string): BaseItem | undefined => BASE_LAYOUT[themeOf(lotId)].find((b) => b.counter);
export const countCounters = (lotId: string, ops: BusinessOperations) => BASE_LAYOUT[themeOf(lotId)].filter((b) => b.counter).length + (ops.decor ?? []).filter((d) => d.itemId === COUNTER_ITEM_ID).length;
/** Itens base da loja já posicionados para o tamanho atual do interior. */
export const baseLayoutFor = (theme: ShopTheme, size = 0): BaseItem[] => BASE_LAYOUT[theme].map((b) => ({ ...b, cell: shiftCell(b.cell, size) }));
export const roomDims = (expansion: number) => (expansion >= 3 ? { cols: 8, rows: 6 } : expansion === 2 ? { cols: 7, rows: 6 } : expansion === 1 ? { cols: 6, rows: 6 } : { cols: 6, rows: 5 });

export function arrangedBase(theme:ShopTheme,ops:BusinessOperations){return baseLayoutFor(theme,ops.size).map((b,index)=>({...b,baseIndex:index,cell:ops.baseMoves?.[index]?.cell??b.cell,rot:ops.baseMoves?.[index]?.rot??0}));}
