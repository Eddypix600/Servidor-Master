// Mercado de produtos: cada negócio tem um catálogo (20+ produtos). O dono compra a granel (custo) e revende
// aos outros jogadores pelo preço que definir. Só vende o que realmente comprou.
import DATA from "./products.json";
import { recurringCost, defaultEconomyDifficulty, type EconomyDifficulty } from "./economy-difficulty.mjs";

export type ProductFx = { hunger?: number; fun?: number; energy?: number; health?: number };
export type Product = { id: string; name: string; icon: string; wholesale: number; retail: number; fx?: ProductFx; home?: string };
export type HomeHelp = { hunger?: number; health?: number; fun?: number; bill?: number; money?: number };
export type ItemSpec = { shape: string; w: number; d: number; h: number; color: number; glow?: number; solid?: boolean };
export type ExclusiveHomeItem = { id: string; name: string; icon: string; price: number; category: string; comfort: number };

/** Stock de um negócio: id do produto -> unidades (q) e preço de venda (p). */
export type Goods = Record<string, { q: number; p: number }>;

export const MAX_UNITS = 999;
export const MAX_BUY = 20;
/** Fração do rendimento passivo (clientes NPC) gasta em mercadoria: o stock esgota-se e é preciso repor. */
export const PASSIVE_COGS = 0.12;

export const PRODUCTS: Record<string, Product[]> = DATA.lots as unknown as Record<string, Product[]>;
export const productsOf = (lotId: string): Product[] => PRODUCTS[lotId] ?? [];
export const productOf = (lotId: string, productId: string): Product | undefined => productsOf(lotId).find((p) => p.id === productId);

type RawHome = ExclusiveHomeItem & { spec: ItemSpec; help?: HomeHelp };
const RAW_HOME = DATA.homeItems as unknown as RawHome[];
/** Objetos de casa que só se compram em negócios de jogadores (robôs, troféus, tecnologia...). */
export const EXCLUSIVE_HOME_ITEMS: ExclusiveHomeItem[] = RAW_HOME.map(({ id, name, icon, price, category, comfort }) => ({ id, name, icon, price, category, comfort }));
export const EXCLUSIVE_HOME_IDS = new Set(EXCLUSIVE_HOME_ITEMS.map((i) => i.id));
export const EXCLUSIVE_SPECS: Record<string, ItemSpec> = Object.fromEntries(RAW_HOME.map((i) => [i.id, i.spec]));
export const HOME_HELP: Record<string, HomeHelp> = Object.fromEntries(RAW_HOME.filter((i) => i.help).map((i) => [i.id, i.help as HomeHelp]));

export function priceBounds(p: Product) {
  // 9.9.9j: teto retail*2 (era *6) — ninguém enriquece a vender a 6× a tabela.
  return { min: Math.max(1, Math.ceil(p.wholesale * 0.3)), max: Math.max(20, p.retail * 2, p.wholesale * 2) };
}
export const clampPrice = (p: Product, price: number) => { const b = priceBounds(p); return Math.max(b.min, Math.min(b.max, Math.round(price))); };

export const goodsUnits = (g: Goods | undefined) => Object.values(g ?? {}).reduce((t, e) => t + Math.max(0, e.q), 0);
/** Valor a custo (preço de compra ao fornecedor) da mercadoria em stock. */
export const goodsCostValue = (lotId: string, g: Goods | undefined) => Object.entries(g ?? {}).reduce((t, [id, e]) => t + Math.max(0, e.q) * (productOf(lotId, id)?.wholesale ?? 0), 0);
export const forSale = (g: Goods | undefined) => Object.entries(g ?? {}).filter(([, e]) => e.q > 0);

export function addGoods(lotId: string, g: Goods, productId: string, qty: number): Goods {
  const p = productOf(lotId, productId); if (!p) return g;
  const cur = g[productId];
  return { ...g, [productId]: { q: Math.min(MAX_UNITS, (cur?.q ?? 0) + qty), p: p.retail } };
}
export function setGoodsPrice(lotId: string, g: Goods, productId: string, price: number): Goods {
  const p = productOf(lotId, productId); if (!p || !g[productId]) return g;
  return { ...g, [productId]: { ...g[productId], p: clampPrice(p, price) } };
}
/** Escolhe ao acaso uma unidade em stock (peso = unidades) para o consumo passivo dos clientes NPC. */
export function pickConsumable(g: Goods, rnd: () => number): string | null {
  const list = Object.entries(g).filter(([, e]) => e.q > 0);
  const total = list.reduce((t, [, e]) => t + e.q, 0); if (total <= 0) return null;
  let r = rnd() * total;
  for (const [id, e] of list) { r -= e.q; if (r <= 0) return id; }
  return list[list.length - 1][0];
}
export function removeUnits(g: Goods, productId: string, units: number): Goods {
  const cur = g[productId]; if (!cur) return g;
  return { ...g, [productId]: { ...cur, q: Math.max(0, cur.q - units) } };
}

/** Soma dos ajudantes (robôs e outros objetos) colocados na casa, com limites para não desequilibrar a economia. */
export function homeHelpOf(layout: { itemId: string }[] | undefined): Required<HomeHelp> {
  const t = { hunger: 0, health: 0, fun: 0, bill: 0, money: 0 };
  for (const pl of layout ?? []) { const h = HOME_HELP[pl.itemId]; if (!h) continue; t.hunger += h.hunger ?? 0; t.health += h.health ?? 0; t.fun += h.fun ?? 0; t.bill += h.bill ?? 0; t.money += h.money ?? 0; }
  return { hunger: Math.min(30, t.hunger), health: Math.min(20, t.health), fun: Math.min(25, t.fun), bill: Math.min(40, t.bill), money: Math.min(60, t.money) };
}
export const helpText = (h: HomeHelp | undefined, econ?: EconomyDifficulty) => {
  if (!h) return "";
  const out: string[] = [];
  if (h.hunger) out.push(`🍽️ +${h.hunger} fome ao acordar`); if (h.health) out.push(`❤️ +${h.health} saúde`); if (h.fun) out.push(`🎈 +${h.fun} diversão`);
  if (h.bill) out.push(`💡 −$${recurringCost(h.bill, econ)} nas contas da casa`); if (h.money) out.push(`💵 +$${h.money} por noite`);
  return out.join(" · ");
};
export const fxText = (fx: ProductFx | undefined) => {
  if (!fx) return "";
  const out: string[] = []; const f = (n: number | undefined, e: string) => { if (n) out.push(`${e}${n > 0 ? "+" : ""}${n}`); };
  f(fx.hunger, "🍔"); f(fx.energy, "⚡"); f(fx.fun, "🎈"); f(fx.health, "❤️");
  return out.join(" ");
};
