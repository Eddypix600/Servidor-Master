// 9.6 — «tá muito roubado»: quem compra tem de estar na loja certa e o artigo tem de ser dessa loja.
// Funções puras (sem DOM) para o jogo e para os testes usarem exatamente a mesma regra.
import { CARRY_SHOPS, carriedById, shopMaxBuy, shopSellsItem, shopsWithItem } from './backpack.mjs';

/** Margem de aproximação para o balcão (a mesma que a interação com os edifícios usa). */
export const SHOP_REACH = 3;

/** Onde se compra uma mochila (o único sítio com mochilas à venda). */
export const BAG_SHOP_KIND = 'backpacks';

export const shopName = (kind) => CARRY_SHOPS[kind]?.title ?? 'Loja';

/**
 * Em que loja está o jogador, se estiver em alguma.
 * `venue` é o interior onde ele está (quando entra num sítio) e `places` são os edifícios da cidade.
 * Devolve null quando não há balcão ao alcance — aí não se compra nada.
 */
export function shopKindHere({ venue, x, z, places, reach = SHOP_REACH } = {}) {
  const v = typeof venue === 'string' ? venue : venue?.kind;
  if (v && CARRY_SHOPS[v]) return v;
  const list = Array.isArray(places) ? places : [];
  const px = Number(x) || 0; const pz = Number(z) || 0;
  let best = null; let bestD = Infinity;
  for (const p of list) {
    if (!p || !CARRY_SHOPS[p.kind]) continue;
    const dx = Math.abs(px - Number(p.x)) - (Number(p.w) || 0) / 2;
    const dz = Math.abs(pz - Number(p.z)) - (Number(p.d) || 0) / 2;
    if (dx >= reach || dz >= reach) continue;
    const d = Math.hypot(Math.max(0, dx), Math.max(0, dz));
    if (d < bestD) { bestD = d; best = p.kind; }
  }
  return best;
}

/** Pode comprar-se mochila aqui? */
export const canBuyBagModelHere = (kind) => kind === BAG_SHOP_KIND;

/**
 * A regra de ouro de uma compra para a mochila.
 * `atKind` vem de shopKindHere; `venue` é a loja que a interface pediu.
 */
export function bagBuyCheck({ atKind, venue, itemId, qty = 1 } = {}) {
  if (!atKind) {
    return { ok: false, reason: '🛒 Só se compra dentro de uma loja. Vai até ao balcão — ou encomenda pelo telefone (WyEntrega).', need: 'loja' };
  }
  const kind = String(venue || atKind);
  if (kind !== atKind) {
    return { ok: false, reason: `🛒 Aqui estás em ${shopName(atKind)}: só se compra o que é desta loja.`, need: 'loja' };
  }
  if (!shopSellsItem(kind, itemId)) {
    const where = shopsWithItem(itemId).map(shopName);
    const item = carriedById(itemId);
    return {
      ok: false, need: 'artigo',
      reason: `🚫 ${shopName(kind)} não vende ${item?.name ?? 'isso'}.${where.length ? ` Encontras em: ${where.join(', ')}.` : ''}`,
    };
  }
  const max = shopMaxBuy(kind);
  const n = Math.max(1, Math.min(max, Math.floor(Number(qty) || 1)));
  return { ok: true, qty: n, max };
}

/** Preço final de um artigo nessa loja (arredondado, como no catálogo). */
export function shopPrice(kind, itemId) {
  const shop = CARRY_SHOPS[kind];
  const item = carriedById(itemId);
  if (!shop || !item || !shopSellsItem(kind, itemId)) return 0;
  return Math.max(1, Math.round(item.price * shop.markup));
}

/** Horário do balcão (horas do relógio do jogo). */
export function shopOpenHours(kind) {
  const o = CARRY_SHOPS[kind]?.open ?? [0, 24];
  return { from: Number(o[0]) || 0, to: Number(o[1]) || 24 };
}

/** O balcão está aberto a esta hora? (horas que passam da meia-noite são tratadas) */
export function shopOpenNow(kind, hour) {
  const { from, to } = shopOpenHours(kind);
  const h = ((Number(hour) || 0) % 24 + 24) % 24;
  if (from === 0 && to === 24) return true;
  return to < from ? (h >= from || h < to) : (h >= from && h < to);
}

export { shopSellsItem, shopsWithItem, shopMaxBuy };
