// Terrenos: o jogador compra o terreno no mapa e decide o que construir (negócio, arrendamento, empresa, lazer, indústria, agro...).
// 9.5 — economia revista: manutenção a 35% da receita, retorno de ~26-33 dias de jogo e construções exclusivas por cidade.
import BUILD_DATA from "./plot-builds.json";
import { weekday } from "./weather";
import type { Lot } from "./world";
import { buildsForCity, buildIsExclusive, dayGross, landIncomeMult, landPrice, landZone, UPKEEP_RATIO } from "./land95.mjs";
import { purchaseCost, recurringCost, earnedMoney, defaultEconomyDifficulty, PACE_NEGOCIOS } from "./economy-difficulty.mjs";
import type { EconomyDifficulty } from "./economy-difficulty.mjs";

export type PlotWeek = "retail" | "office" | "flat";
export type PlotShape = "shop" | "block" | "tower" | "house" | "factory" | "solar" | "field" | "flat";
export type PlotBuild = {
  id: string; name: string; icon: string; group: string; price: number; income: number; upkeep: number; minDay: number;
  color: number; shape: PlotShape; week: PlotWeek; blurb: string; cities?: string[];
};

export const PLOT_BUILDS = BUILD_DATA as PlotBuild[];
export const PLOT_MAX_LEVEL = 5;
export const GROUP_NAMES: Record<string, string> = { negocio: "🏪 Negócios", lazer: "🎡 Lazer e turismo", arrendamento: "🏘️ Arrendamento", empresa: "💼 Empresas", industria: "🏭 Indústria e energia", agro: "🌾 Agricultura", servicos: "🅿️ Serviços" };

export const isPlot = (l?: { kind?: string } | null) => l?.kind === "plot";
export const plotBuildOf = (id?: string | null) => (id ? PLOT_BUILDS.find((b) => b.id === id) : undefined);

/** Construções que se podem erguer nesta cidade (as exclusivas só aparecem na sua cidade). */
export const plotBuildsForCity = (cityId?: string | null): PlotBuild[] => buildsForCity(PLOT_BUILDS, cityId ?? "caos") as PlotBuild[];
export { buildIsExclusive };

/** Versão "efetiva" do lote: um terreno construído passa a ter o nome, ícone, cor, rendimento e preço da construção. */
export function lotEffective(l: Lot, buildId?: string | null): Lot {
  const b = isPlot(l) ? plotBuildOf(buildId) : undefined;
  return b ? { ...l, name: b.name, icon: b.icon, income: b.income, price: b.price, color: b.color } : l;
}

/** Rendimento depende do dia da semana: lojas/lazer ganham ao fim de semana, empresas e indústria quase param ao domingo. */
export function plotDayFactor(b: PlotBuild, day: number) {
  const wd = weekday(day); // 0 = segunda ... 5 = sábado, 6 = domingo
  if (b.week === "retail") return wd >= 5 ? 1.25 : 1;
  if (b.week === "office") return wd === 6 ? 0.2 : wd === 5 ? 0.5 : 1;
  return 1;
}

/** Média do fator dia-da-semana ao longo de uma semana — a base para as despesas mensais
 *  calculadas consoante a média dos dias (os rendimentos diários variam). */
export function plotDayFactorAvg(week: PlotWeek): number {
  if (week === "retail") return (5 * 1 + 2 * 1.25) / 7; // seg-sex 1 · sáb-dom 1.25
  if (week === "office") return (5 * 1 + 0.5 + 0.2) / 7; // sáb 0.5 · dom 0.2
  return 1;
}

/** Rendimento por minuto de uma construção já melhorada, com o bónus da localização do terreno. */
export function plotIncomePerMin(b: PlotBuild, level: number, lot?: Lot | null) {
  const base = b.income * (1 + (Math.max(1, level) - 1) * 0.4) * PACE_NEGOCIOS;
  return lot ? base * landIncomeMult(lot) : base;
}

/** Manutenção diária. Sobe com o nível, mas menos do que o rendimento (melhorar compensa sempre). */
export const plotUpkeep = (b: PlotBuild, level: number) => Math.round(b.upkeep * (1 + (Math.max(1, level) - 1) * 0.25));
/** Despesa mensal do terreno (v9.9.9f): 40% do rendimento bruto mensal do próprio terreno,
 *  cobrada no dia 1 de cada mês (dayOfMonth === 1). O rendimento bruto mensal usa a MÉDIA
 *  dos dias (fator dia-da-semana médio), porque os rendimentos diários variam —
 *  conforme decisão do utilizador. Não leva recurringCost por cima — os 40% já são o valor final. */
export const plotMonthlyUpkeep = (b: PlotBuild, level: number, lot?: Lot | null) =>
  Math.round(0.4 * dayGross(plotIncomePerMin(b, level, lot)) * plotDayFactorAvg(b.week) * 30);
export const plotUpgradeCost = (b: PlotBuild, level: number) => Math.round(b.price * level * 0.8);
/** Valor de venda ao sistema: metade do terreno e metade do que foi construído/melhorado. */
export const plotRefund = (terrain: Lot, b: PlotBuild | undefined, level: number) => Math.round(terrain.price * 0.5 + (b ? b.price * 0.5 * level : 0));
export const plotDemolishRefund = (b: PlotBuild | undefined, level: number) => (b ? Math.round(b.price * 0.25 * level) : 0);

/** Ficha rápida da economia de uma construção: o que rende, o que custa e em quanto tempo se paga. */
export function plotEconomy(b: PlotBuild, level: number, lot?: Lot | null, rules: EconomyDifficulty = defaultEconomyDifficulty()) {
  const income = Math.round(plotIncomePerMin(b, level, lot));
  // 9.9.9c — contas mensais: a despesa do terreno passou a ser cobrada no dia 1
  // de cada mês e equivale a 40% do rendimento bruto mensal do próprio terreno
  // (decisão do utilizador — ver questionário). Bruto/lucro contam 30 dias.
  const gross = dayGross(income) * 30;
  const upkeep = plotMonthlyUpkeep(b, level, lot);
  const net = gross - upkeep;
  // capital investido: terreno + obra + todas as melhorias já feitas
  let capital = (lot ? landPrice(lot) : 0) + purchaseCost(b.price, rules);
  for (let lv = 1; lv < Math.max(1, level); lv++) capital += purchaseCost(plotUpgradeCost(b, lv), rules);
  return { income, upkeep, gross, net, capital, payback: net > 0 ? capital / (net / 30) : Infinity, upkeepRatio: gross > 0 ? upkeep / gross : 0.4 };
}

/** Valor recebido ao vender ao sistema (ganhos do jogo). */
export const plotSalePayout = (refund: number, rules: EconomyDifficulty = defaultEconomyDifficulty()) => earnedMoney(refund, rules);

export { landPrice, landZone, landIncomeMult };
