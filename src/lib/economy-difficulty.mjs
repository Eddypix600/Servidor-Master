/** 9.9.9j — VELOCIDADE DOS NEGÓCIOS: escala TODOS os rendimentos por minuto
 *  (lojas, construções em plots). Calibrado para a curva do criador:
 *  ~$10k em ~14 h de jogo · ~$100k em 1–3 dias · milhões ao fim de ~1–2 semanas
 *  de jogo ativo. Antes: um lote de income 220 rendia $220–440/min ($13k–26k/h!)
 *  → "$100 mil em 30 minutos". Agora o mesmo lote rende ~$132/min no pico. */
export const PACE_NEGOCIOS = 0.1;

/** Economy policy for new solo worlds and multiplayer servers. Existing balances are never rewritten. */
export const ECONOMY_DIFFICULTY_DEFAULT = Object.freeze({
  version: 2,
  purchases: 3,
  gains: 1,
  recurring: 3,
  needs: Object.freeze({
    hunger: Object.freeze({ decay: 1 / 3, recovery: 1 / 2, pricePerPoint: 6 }),
    health: Object.freeze({ decay: 1 / 3, recovery: 1 / 2, pricePerPoint: 8 }),
    fun: Object.freeze({ decay: 1 / 3, recovery: 1 / 2, pricePerPoint: 4 }),
    energy: Object.freeze({ decay: 1 / 3, recovery: 1 / 2, pricePerPoint: 7 }),
  }),
});

const BAR_KEYS = ["hunger", "health", "fun", "energy"];
const finiteClamp = (n, fallback, lo, hi) => Number.isFinite(Number(n)) ? Math.max(lo, Math.min(hi, Number(n))) : fallback;

/** Sanitizes player/server-provided settings; absent or legacy rules use the 9.9.9c defaults.
 * v1 → v2 migration: need prices go to the per-unit formula; exactly-5/5/5 legacy rules become 3/1/3;
 * genuinely custom multipliers are preserved (servers keep their own difficulty). */
export function sanitizeEconomyDifficulty(input) {
  let src = input && typeof input === "object" ? input : {};
  const ver = Number.isFinite(Number(src.version)) ? Number(src.version) : 1;
  if (ver < 2) {
    const old = src;
    const legacyDefault = old.purchases === 5 && old.gains === 5 && old.recurring === 5;
    if (legacyDefault) {
      // Exactly the old 5/5/5 default → drop the fields so the new 3/1/3 defaults apply.
      const { purchases: _p, gains: _g, recurring: _r, ...rest } = old;
      src = { ...rest, version: 2, needs: {} };
    } else {
      // Genuinely custom rules are preserved (servers keep their own difficulty).
      src = { ...old, version: 2, needs: {} };
    }
  }
  const needs = {};
  for (const key of BAR_KEYS) {
    const base = ECONOMY_DIFFICULTY_DEFAULT.needs[key];
    const raw = src.needs?.[key] ?? {};
    needs[key] = Object.freeze({
      decay: finiteClamp(raw.decay, base.decay, 0, 10),
      recovery: finiteClamp(raw.recovery, base.recovery, 0, 10),
      pricePerPoint: finiteClamp(raw.pricePerPoint, base.pricePerPoint, 0, 1_000_000),
    });
  }
  return Object.freeze({
    version: 2,
    purchases: finiteClamp(src.purchases, 3, 0, 1000),
    gains: finiteClamp(src.gains, 1, 0.01, 1000),
    recurring: finiteClamp(src.recurring, 3, 0, 1000),
    needs: Object.freeze(needs),
  });
}

/** Player-facing debit multiplier. Use only for new purchases/expenses, never balances. */
export const purchaseCost = (base, rules) => Math.max(0, Math.round(Number(base) * sanitizeEconomyDifficulty(rules).purchases));
/** Scales newly earned currency. gains 1 pays the base value; gains < 1 (prestige bonus) multiplies gains by inverse. */
export const earnedMoney = (base, rules) => {
  const divisor = sanitizeEconomyDifficulty(rules).gains;
  // Preserve fractional passive income so small per-second streams accumulate instead of rounding to zero.
  return Math.max(0, Number(base) / divisor);
};
/** Recurring charges are separate from one-off purchases and may be customized independently. */
export const recurringCost = (base, rules) => Math.max(0, Math.round(Number(base) * sanitizeEconomyDifficulty(rules).recurring));
export const needDecay = (basePerTick, bar, rules) => Number(basePerTick) * sanitizeEconomyDifficulty(rules).needs[bar].decay;
export const needRecovery = (basePoints, bar, rules) => Number(basePoints) * sanitizeEconomyDifficulty(rules).needs[bar].recovery;

/** Price to restore multiple needs: points × per-unit price. The per-unit price IS the final price (no purchase scale). */
export function restorationPrice(effects, rules) {
  const clean = sanitizeEconomyDifficulty(rules);
  let base = 0;
  for (const bar of BAR_KEYS) base += Math.max(0, Number(effects?.[bar] ?? 0)) * clean.needs[bar].pricePerPoint;
  return Math.max(0, Math.round(base));
}

/** Price elasticity: demand is unchanged at/below reference price, then falls as markup grows. */
export function priceDemandFactor(price, referencePrice) {
  const p = Number(price), ref = Number(referencePrice);
  if (!Number.isFinite(p) || !Number.isFinite(ref) || ref <= 0) return 1;
  const markup = Math.max(0, p / ref - 1);
  return Math.max(0.05, Math.min(1, 1 / (1 + markup * 1.5)));
}

/** A mutable copy for editors; avoid exposing references to frozen defaults. */
export function defaultEconomyDifficulty() {
  return { version: 2, purchases: 3, gains: 1, recurring: 3, needs: {
    hunger: { decay: 1 / 3, recovery: 1 / 2, pricePerPoint: 6 },
    health: { decay: 1 / 3, recovery: 1 / 2, pricePerPoint: 8 },
    fun: { decay: 1 / 3, recovery: 1 / 2, pricePerPoint: 4 },
    energy: { decay: 1 / 3, recovery: 1 / 2, pricePerPoint: 7 },
  } };
}
