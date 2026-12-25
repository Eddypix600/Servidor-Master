export type EconomyDifficulty = {
  version: number;
  purchases: number;
  gains: number;
  recurring: number;
  needs: {
    hunger: { decay: number; recovery: number; pricePerPoint: number };
    health: { decay: number; recovery: number; pricePerPoint: number };
    fun: { decay: number; recovery: number; pricePerPoint: number };
    energy: { decay: number; recovery: number; pricePerPoint: number };
  };
};
export const ECONOMY_DIFFICULTY_DEFAULT: Readonly<EconomyDifficulty>;
export function defaultEconomyDifficulty(): EconomyDifficulty;
export function sanitizeEconomyDifficulty(input?: Partial<EconomyDifficulty> | null): EconomyDifficulty;
export function purchaseCost(base: number, rules?: EconomyDifficulty): number;
export function earnedMoney(base: number, rules?: EconomyDifficulty): number;
export function recurringCost(base: number, rules?: EconomyDifficulty): number;
export function needDecay(basePerTick: number, bar: keyof EconomyDifficulty["needs"], rules?: EconomyDifficulty): number;
export function needRecovery(basePoints: number, bar: keyof EconomyDifficulty["needs"], rules?: EconomyDifficulty): number;
export function restorationPrice(effects: Partial<Record<keyof EconomyDifficulty["needs"], number>>, rules?: EconomyDifficulty): number;
export function priceDemandFactor(price: number, referencePrice: number): number;
export declare const PACE_NEGOCIOS: number;
