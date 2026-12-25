// 9.5 — mercado de terrenos entre jogadores: pôr à venda, retirar e comprar.
// Regras puras (sem HTTP) para o servidor as usar e os testes as poderem correr em segundos.
import { canListLot, resaleNet, salePriceBounds, sanitizeSalePrice } from "./land95.mjs";

const ok = (extra = {}) => ({ ok: true, ...extra });
const erro = (status, error) => ({ ok: false, status, error });

/** Põe um terreno à venda. Só o dono, só terrenos livres, preço dentro dos limites de mercado. */
export function marketList({ entry, def, price, meId, now = Date.now() }) {
  if (!def || def.kind !== "plot") return erro(400, "Só os terrenos livres podem ser vendidos entre jogadores.");
  if (!entry) return erro(404, "Este terreno ainda não tem dono.");
  if (!meId || entry.ownerId !== meId) return erro(403, "Este terreno não é teu.");
  if (!canListLot(entry)) return erro(409, "Este terreno já está à venda. Retira-o primeiro.");
  const salePrice = sanitizeSalePrice(def, price);
  const b = salePriceBounds(def);
  if (!(salePrice > 0)) return erro(400, `Preço inválido (entre $${b.min} e $${b.max}).`);
  entry.salePrice = salePrice; entry.saleAt = now; entry.saleBy = meId;
  return ok({ salePrice, net: resaleNet(salePrice), fee: salePrice - resaleNet(salePrice) });
}

/** Retira o anúncio. Só o dono. */
export function marketUnlist({ entry, meId }) {
  if (!entry) return erro(404, "Este terreno ainda não tem dono.");
  if (!meId || entry.ownerId !== meId) return erro(403, "Este terreno não é teu.");
  if (!(Number(entry.salePrice) > 0)) return erro(409, "Este terreno não está à venda.");
  delete entry.salePrice; delete entry.saleAt; delete entry.saleBy;
  return ok();
}

/**
 * Compra um terreno anunciado. O comprador paga o preço pedido; o vendedor recebe o valor
 * menos 5% de escritura, na caixa de entrada (como as transferências entre amigos).
 * A construção e o nível passam com o terreno.
 */
export function marketPurchase({ entry, def, buyerId, buyerName, seller, sellerData, now = Date.now() }) {
  if (!def || def.kind !== "plot") return erro(400, "Só os terrenos livres podem ser vendidos entre jogadores.");
  if (!entry) return erro(404, "Este terreno ainda não tem dono.");
  const price = Math.floor(Number(entry.salePrice) || 0);
  if (!(price > 0)) return erro(409, "Este terreno não está à venda.");
  if (!buyerId) return erro(400, "Comprador inválido.");
  if (entry.ownerId === buyerId) return erro(400, "O terreno já é teu.");
  if (!seller || !sellerData) return erro(404, "O dono deste terreno já não está neste mundo.");
  const inbox = Array.isArray(sellerData.inbox) ? sellerData.inbox : [];
  if (inbox.length >= 50) return erro(409, "A caixa de entrada do vendedor está cheia. Tenta mais tarde.");
  const net = resaleNet(price);
  const build = entry.build ?? null;
  const level = entry.level ?? 1;
  inbox.push({
    id: `sale_${entry.lotId}_${now}_${buyerId}`.slice(0, 120),
    fromId: buyerId, fromName: buyerName ?? "Jogador", amount: net, at: now,
    note: `Venda de ${def.name}${build ? " (com construção)" : ""}`,
  });
  sellerData.inbox = inbox;
  if (seller.homeProperty === "lot:" + entry.lotId) { seller.homeRevoked = seller.homeProperty; seller.homeProperty = null; seller.insideHome = false; seller.indoors = false; }
  entry.ownerId = buyerId; entry.ownerName = buyerName ?? "Jogador";
  delete entry.salePrice; delete entry.saleAt; delete entry.saleBy;
  return ok({ price, net, fee: price - net, sellerName: seller.name ?? "Jogador", build, level });
}

/** Terrenos anunciados (opcionalmente só de um dono). */
export function marketListings(lots, ownerId = null) {
  return (Array.isArray(lots) ? lots : []).filter((l) => Number(l?.salePrice) > 0 && (!ownerId || l.ownerId === ownerId));
}

/** Resumo do mercado de um mundo (para o HUD e para os testes). */
export function marketSummary(lots) {
  const list = marketListings(lots);
  const prices = list.map((l) => Number(l.salePrice)).sort((a, b) => a - b);
  return { count: list.length, cheapest: prices[0] ?? null, dearest: prices[prices.length - 1] ?? null };
}
