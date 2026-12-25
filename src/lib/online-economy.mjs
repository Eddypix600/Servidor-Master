import { freshBag, sanitizeBag, BACKPACKS, CARRIED } from './backpack.mjs';
import { purchaseCost, restorationPrice } from './economy-difficulty.mjs';

export const ONLINE_ECONOMY_VERSION = 1;
export const ONLINE_STARTING_CASH = 500;
export const ONLINE_MAX_CASH = 1_000_000_000;
export const ONLINE_MAX_BANK = 1_000_000_000;
export const ONLINE_EARN_WINDOW_MS = 60_000;
export const ONLINE_MAX_NET_GAIN_PER_WINDOW = 20_000;
const MAX_RECEIPTS = 500;
const TX_ID = /^[A-Za-z0-9:_-]{8,128}$/;
const ITEM_VALUES = Object.freeze({ bota: 1, carpa: 12, truta: 24, sardinha: 9, dourada: 22, atum: 46, espada: 95, lagosta: 150, perola: 320, cobre: 14, prata: 36, ouro: 95, gema: 280, trigo: 6, milho: 9, tomate: 11, uva: 16, lenha: 10, tabua: 24 });

/** New trusted profile. Legacy client wallet/inventory is deliberately not imported. */
export function createOnlineEconomy(startingCash = ONLINE_STARTING_CASH) {
  const initial = Number.isSafeInteger(Number(startingCash)) ? Math.max(0, Math.min(ONLINE_MAX_CASH, Math.floor(Number(startingCash)))) : ONLINE_STARTING_CASH;
  return { version: ONLINE_ECONOMY_VERSION, revision: 0, cash: initial, bank: 0, inv: {}, gear: { rod: 0, pick: 0, bike: 0, pack: 0 }, bag: freshBag(), earnedWindowAt: 0, earnedWindow: 0, receipts: [] };
}

/** Reset unknown/legacy schemas; clamp only server-persisted fields. Never accepts a client save here. */
export function normalizeOnlineEconomy(raw) {
  if (!raw || typeof raw !== 'object' || raw.version !== ONLINE_ECONOMY_VERSION) return createOnlineEconomy();
  const base = createOnlineEconomy();
  const cash = Number(raw.cash), bank = Number(raw.bank);
  base.revision = Number.isSafeInteger(raw.revision) ? Math.max(0, raw.revision) : 0;
  base.cash = Number.isSafeInteger(cash) ? Math.max(0, Math.min(ONLINE_MAX_CASH, cash)) : ONLINE_STARTING_CASH;
  base.bank = Number.isSafeInteger(bank) ? Math.max(0, Math.min(ONLINE_MAX_BANK, bank)) : 0;
  if (raw.inv && typeof raw.inv === 'object' && !Array.isArray(raw.inv)) {
    for (const [id, qtyRaw] of Object.entries(raw.inv).slice(0, 200)) {
      if (!Object.hasOwn(ITEM_VALUES, id)) continue;
      const qty = Number(qtyRaw);
      if (Number.isSafeInteger(qty) && qty > 0) base.inv[id] = Math.min(999, qty);
    }
  }
  if (raw.gear && typeof raw.gear === 'object') {
    for (const key of ['rod', 'pick', 'bike', 'pack']) {
      const n = Number(raw.gear[key]);
      if (Number.isSafeInteger(n)) base.gear[key] = Math.max(0, Math.min(key === 'bike' ? 1 : key === 'pack' ? 2 : 3, n));
    }
  }
  base.bag = sanitizeBag(raw.bag);
  const at = Number(raw.earnedWindowAt), earned = Number(raw.earnedWindow);
  base.earnedWindowAt = Number.isSafeInteger(at) && at > 0 ? at : 0;
  base.earnedWindow = Number.isSafeInteger(earned) ? Math.max(0, Math.min(ONLINE_MAX_CASH, earned)) : 0;
  base.receipts = Array.isArray(raw.receipts)
    ? [...new Set(raw.receipts.filter((id) => typeof id === 'string' && TX_ID.test(id)))].slice(-MAX_RECEIPTS)
    : [];
  return base;
}

function invValue(inv) {
  return Object.entries(inv ?? {}).reduce((sum, [id, qty]) => sum + Math.max(0, Math.floor(Number(qty) || 0)) * (ITEM_VALUES[id] ?? 1), 0);
}
function bagValue(bag) {
  return (bag?.items ?? []).reduce((sum, item) => sum + Math.max(0, Math.floor(Number(item.qty) || 0)) * Math.max(1, Math.min(100, Math.floor(Number(item.price) || 10))), 0);
}
function assets(e) { return e.cash + e.bank + invValue(e.inv) + bagValue(e.bag); }
function cleanInventory(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [id, value] of Object.entries(raw).slice(0, 200)) {
    if (!Object.hasOwn(ITEM_VALUES, id)) continue;
    const qty = Number(value);
    if (Number.isSafeInteger(qty) && qty > 0) out[id] = Math.min(999, qty);
  }
  return out;
}

/**
 * Reconcile a client snapshot with server-held state. The caller must enforce the current revision.
 * Net asset creation is bounded per minute; exact replay of an old revision is rejected by CAS.
 */
export function reconcileOnlineEconomy(raw, requested, now = Date.now(), economyRules = null) {
  const e = normalizeOnlineEconomy(raw);
  if (!requested || typeof requested !== 'object') return { ok: false, error: 'Perfil económico ausente.', economy: e };
  const cash = Number(requested.money), bank = Number(requested.bank);
  if (!Number.isSafeInteger(cash) || !Number.isSafeInteger(bank) || cash < 0 || bank < 0 || cash > ONLINE_MAX_CASH || bank > ONLINE_MAX_BANK) {
    return { ok: false, error: 'Saldo inválido.', economy: e };
  }
  const inv = cleanInventory(requested.inv);
  const bag = sanitizeBag(requested.bag);
  let requiredDebit = 0;
  const gear = { ...e.gear };
  for (const key of ['rod', 'pick', 'bike', 'pack']) {
    const wanted = Number(requested.gear?.[key] ?? e.gear[key]);
    const maxLevel = key === 'bike' ? 1 : key === 'pack' ? 2 : 3;
    if (!Number.isSafeInteger(wanted) || wanted !== e.gear[key] || wanted > maxLevel) return { ok: false, error: 'O equipamento tem de ser atualizado por uma compra validada no servidor.', economy: e };
    gear[key] = wanted;
  }
  const oldOwned = new Set(e.bag.owned), nextOwned = new Set(bag.owned);
  for (const id of nextOwned) if (!oldOwned.has(id)) {
    const model = BACKPACKS.find((entry) => entry.id === id);
    if (!model) return { ok: false, error: 'Modelo de mochila inválido.', economy: e };
    requiredDebit += purchaseCost(model.price, economyRules);
  }
  if (!nextOwned.has(bag.model)) return { ok: false, error: 'A mochila equipada não pertence ao jogador.', economy: e };
  const oldBagItems = new Map(e.bag.items.map((item) => [item.id, item.qty]));
  for (const item of bag.items) {
    const increase = item.qty - (oldBagItems.get(item.id) ?? 0);
    if (increase <= 0) continue;
    const fixed = CARRIED.find((entry) => entry.id === item.id);
    const unitPrice = fixed?.price ?? Math.max(10, Math.min(1000, Math.floor(Number(item.price) || 10)));
    const chargedUnit = fixed && fixed.fx ? restorationPrice(fixed.fx, economyRules) : purchaseCost(unitPrice, economyRules);
    requiredDebit += chargedUnit * increase;
  }
  if (requiredDebit > 0 && e.cash - cash < requiredDebit) return { ok: false, error: 'A compra de equipamento/artigos não foi paga pelo saldo do servidor.', economy: e };
  const wantedAssets = cash + bank + invValue(inv) + bagValue(bag);
  const currentAssets = assets(e);
  const windowAt = e.earnedWindowAt && now - e.earnedWindowAt < ONLINE_EARN_WINDOW_MS ? e.earnedWindowAt : now;
  const earnedWindow = windowAt === e.earnedWindowAt ? e.earnedWindow : 0;
  const netGain = Math.max(0, wantedAssets - currentAssets);
  if (netGain > ONLINE_MAX_NET_GAIN_PER_WINDOW - earnedWindow) {
    return { ok: false, error: 'Limite temporário de criação de saldo/itens atingido.', economy: e, retryAfterMs: Math.max(1000, ONLINE_EARN_WINDOW_MS - (now - windowAt)) };
  }
  e.cash = cash;
  e.bank = bank;
  e.inv = inv;
  e.bag = bag;
  e.gear = gear;
  e.earnedWindowAt = windowAt;
  e.earnedWindow = earnedWindow + netGain;
  e.revision += 1;
  return { ok: true, economy: e, snapshot: onlineEconomySnapshot(e) };
}

/** 9.9.9j — operações no SALDO BANCÁRIO (espelho de applyOnlineTransaction para o banco):
 *  usadas pelas transferências bancárias entre jogadores. Recibos deduplicam. */
export function applyOnlineBankTx(raw, { id, kind, amount }) {
  const e = normalizeOnlineEconomy(raw);
  if (typeof id !== 'string' || !TX_ID.test(id)) return { ok: false, error: 'ID de transação inválido.', economy: e };
  if (!['credit', 'debit'].includes(kind) || !Number.isSafeInteger(amount) || amount < 0 || amount > ONLINE_MAX_BANK) {
    return { ok: false, error: 'Transação inválida.', economy: e };
  }
  if (e.receipts.includes(id)) return { ok: true, duplicate: true, economy: e };
  const nextBank = kind === 'credit' ? e.bank + amount : e.bank - amount;
  if (nextBank < 0 || nextBank > ONLINE_MAX_BANK) return { ok: false, error: 'Saldo bancário fora dos limites.', economy: e };
  e.bank = nextBank;
  e.revision += 1;
  e.receipts.push(id);
  e.receipts = e.receipts.slice(-MAX_RECEIPTS);
  return { ok: true, duplicate: false, economy: e, snapshot: onlineEconomySnapshot(e) };
}

export function onlineEconomySnapshot(raw) {
  const e = normalizeOnlineEconomy(raw);
  return { version: e.version, revision: e.revision, cash: e.cash, bank: e.bank, inv: structuredClone(e.inv), gear: { ...e.gear }, bag: structuredClone(e.bag) };
}

/** Server-internal ledger operation. Call only after server-side validation of the game action. */
export function applyOnlineTransaction(raw, { id, kind, amount }) {
  const e = normalizeOnlineEconomy(raw);
  if (typeof id !== 'string' || !TX_ID.test(id)) return { ok: false, error: 'ID de transação inválido.', economy: e };
  if (!['credit', 'debit'].includes(kind) || !Number.isSafeInteger(amount) || amount < 0 || amount > ONLINE_MAX_CASH) {
    return { ok: false, error: 'Transação inválida.', economy: e };
  }
  if (e.receipts.includes(id)) return { ok: true, duplicate: true, economy: e };
  if (kind === 'debit' && e.cash < amount) return { ok: false, error: 'Saldo insuficiente.', economy: e };
  const nextCash = kind === 'credit' ? e.cash + amount : e.cash - amount;
  if (nextCash < 0 || nextCash > ONLINE_MAX_CASH) return { ok: false, error: 'Saldo fora dos limites.', economy: e };
  e.cash = nextCash;
  e.revision += 1;
  e.receipts.push(id);
  e.receipts = e.receipts.slice(-MAX_RECEIPTS);
  return { ok: true, duplicate: false, economy: e, snapshot: onlineEconomySnapshot(e) };
}
