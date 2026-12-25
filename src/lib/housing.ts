// Habitação: casa padrão rosa (inquilino iniciante), renda diária, qualidade do sono e regras de visita.
// Módulo puro (sem React nem three) para poder ser testado em Node.

import { crowdFactor, STARTER_HOUSE_CAPACITY, visitCheck, INVITE_TTL_MS } from "./housing-rules.mjs";
export { crowdFactor, STARTER_HOUSE_CAPACITY, visitCheck, INVITE_TTL_MS };

export type Tenure = "starter" | "owned";
export type HousingState = {
  tenure: Tenure;
  /** Dia em que o jogador se mudou para a casa padrão. */
  moveInDay: number;
  /** Último dia cuja renda já foi processada. */
  paidDay: number;
  /** Renda em atraso (separada da dívida bancária). */
  debt: number;
};

/** Renda básica de iniciante ($ por dia de jogo). */
export const STARTER_RENT_BASE = 18;
/** Dias com a renda básica; depois dela, a renda sobe por semana. */
export const RENT_GRACE_DAYS = 14;
export const RENT_STEP_PER_WEEK = 6;
export const RENT_MAX = 90;
/** Dias de renda em atraso a partir dos quais o dono da casa deixa de te deixar dormir lá. */
export const EVICTION_DAYS = 5;
/**
 * Para o futuro: depois destes dias na casa padrão o jogador é OBRIGADO a comprar uma casa.
 * 0 = desligado (por agora só a renda sobe). Para ligar, põe por exemplo 60.
 */
export const FORCE_BUY_AFTER_DAYS = 0;
/** Máximo de dias de renda processados de uma vez (evita contas absurdas após longas ausências). */
const MAX_CATCHUP_DAYS = 30;

export const createHousing = (day = 1): HousingState => ({ tenure: "starter", moveInDay: day, paidDay: day, debt: 0 });

export function sanitizeHousing(input: unknown, day: number): HousingState {
  const raw = (input && typeof input === "object" ? input : {}) as Partial<HousingState>;
  const num = (v: unknown, d: number) => (Number.isFinite(Number(v)) ? Number(v) : d);
  return {
    tenure: raw.tenure === "owned" ? "owned" : "starter",
    moveInDay: Math.max(1, Math.floor(num(raw.moveInDay, day))),
    paidDay: Math.max(1, Math.floor(num(raw.paidDay, day))),
    debt: Math.max(0, Math.round(num(raw.debt, 0))),
  };
}

/** Renda de um dia concreto (0 se o jogador for dono de uma casa). */
export function rentForDay(h: HousingState, day: number, occupants = 1): number {
  if (h.tenure === "owned") return 0;
  const age = Math.max(0, day - h.moveInDay);
  const weeksOver = Math.max(0, Math.floor((age - RENT_GRACE_DAYS) / 7) + (age >= RENT_GRACE_DAYS ? 1 : 0));
  const base = Math.min(RENT_MAX, STARTER_RENT_BASE + weeksOver * RENT_STEP_PER_WEEK);
  return Math.round(base * crowdFactor(occupants));
}

export type RentResult = { housing: HousingState; days: number; due: number; paid: number; added: number };

/** Processa as rendas dos dias pendentes até `today`. Paga o que o dinheiro deixa; o resto vai para renda em atraso. */
export function chargeRent(h: HousingState, today: number, money: number, occupants = 1, costMultiplier = 1): RentResult {
  const next: HousingState = { ...h };
  if (h.tenure === "owned") { next.paidDay = Math.max(h.paidDay, today); return { housing: next, days: 0, due: 0, paid: 0, added: 0 }; }
  const from = Math.max(h.paidDay + 1, today - MAX_CATCHUP_DAYS + 1);
  let due = 0; let days = 0;
  const multiplier = Number.isFinite(costMultiplier) ? Math.max(0, costMultiplier) : 1;
  for (let d = from; d <= today; d++) { due += Math.round(rentForDay(h, d, occupants) * multiplier); days++; }
  const paid = Math.min(Math.max(0, Math.floor(money)), due);
  const added = due - paid;
  next.paidDay = Math.max(h.paidDay, today); next.debt = h.debt + added;
  return { housing: next, days, due, paid, added };
}

/** Paga (parte da) renda em atraso. */
export function payDebt(h: HousingState, money: number): { housing: HousingState; paid: number } {
  const paid = Math.min(Math.max(0, Math.floor(money)), h.debt);
  return { housing: { ...h, debt: h.debt - paid }, paid };
}

/** Dias de renda em atraso (com base na renda atual). */
export function overdueDays(h: HousingState, day: number, occupants = 1): number {
  if (h.debt <= 0) return 0;
  const r = Math.max(1, rentForDay(h, day, occupants));
  return Math.ceil(h.debt / r);
}

export type SleepGate = { ok: true } | { ok: false; reason: string };
/** Pode dormir em casa? Precisa de cama, de não ter a renda muito em atraso e de não ter passado o prazo de iniciante. */
export function canSleepHome(h: HousingState, day: number, hasBed: boolean, occupants = 1): SleepGate {
  if (!hasBed) return { ok: false, reason: "🛏️ Não tens cama em casa. Compra uma na loja Casa & Companhia e coloca-a no quarto." };
  if (h.tenure === "starter" && FORCE_BUY_AFTER_DAYS > 0 && day - h.moveInDay >= FORCE_BUY_AFTER_DAYS)
    return { ok: false, reason: "🏠 O prazo da casa de iniciante acabou: tens de comprar uma casa para continuares a dormir aqui." };
  const late = overdueDays(h, day, occupants);
  if (late >= EVICTION_DAYS) return { ok: false, reason: `🧾 Tens ${late} dias de renda em atraso ($${h.debt}). Paga a renda na porta da casa antes de dormir.` };
  return { ok: true };
}

export type SleepInput = {
  /** Móveis colocados na casa. */
  items: { itemId: string }[];
  comfortOf: (itemId: string) => number;
  categoryOf: (itemId: string) => string;
  tenure: Tenure;
  occupants: number;
  /** 9.6.2 — bónus do estilo de interiores equipado (0–1). */
  styleBonus?: number;
};
export type SleepReport = { score: number; label: string; recovery: number; comfort: number; variety: number; decor: number; crowdPenalty: number; styleBonus: number; tips: string[] };

/**
 * Qualidade do sono 0–100. Conta: cama (base), conforto dos móveis, variedade de categorias,
 * enfeites (decoração/iluminação) e, na casa padrão, a confusão de gente a viver no mesmo sítio.
 */
export function sleepReport(inp: SleepInput): SleepReport {
  const items = inp.items;
  const comfort = items.reduce((t, i) => t + Math.max(0, inp.comfortOf(i.itemId)), 0);
  const cats = new Set(items.map((i) => inp.categoryOf(i.itemId)).filter(Boolean));
  const decor = items.filter((i) => { const c = inp.categoryOf(i.itemId); return c === "Decoração" || c === "Iluminação"; }).length;
  const hasBed = items.some((i) => i.itemId === "bed");
  const comfortPts = Math.min(38, Math.round(comfort * 1.1));
  const varietyPts = Math.min(14, cats.size * 3);
  const decorPts = Math.min(10, decor * 2.5);
  const crowdPenalty = inp.tenure === "starter" ? Math.min(30, Math.round((crowdFactor(inp.occupants) - 1) * 60)) : 0;
  const base = (hasBed ? 28 : 0) + comfortPts + varietyPts + decorPts - crowdPenalty;
  const styleBonus = Math.max(0, Math.min(0.3, Number(inp.styleBonus) || 0));
  // 9.6.2 — o estilo equipado melhora o descanso (até +30%); a casa também rende mais.
  const raw = base * (1 + styleBonus);
  const score = Math.max(0, Math.min(100, Math.round(raw)));
  const label = score >= 85 ? "Sono de rei 👑" : score >= 65 ? "Dormiste muito bem" : score >= 40 ? "Dormiste razoavelmente" : "Noite agitada";
  const tips: string[] = [];
  if (comfortPts < 20) tips.push("mais móveis de conforto (sofá, TV, consola)");
  if (decor < 2) tips.push("enfeites: plantas, tapetes e quadros");
  if (cats.size < 4) tips.push("mais variedade de móveis");
  if (crowdPenalty > 0) tips.push("sair da casa padrão: está muita gente a viver lá");
  if (styleBonus <= 0) tips.push("equipar um estilo de interiores (Acolhedor, Moderno ou Neon) melhora o sono");
  return { score, label, recovery: Math.round((score / 100) * 12), comfort, variety: cats.size, decor, crowdPenalty, styleBonus, tips };
}
