/**
 * 9.7.0 — WyPress: conta virtual a sério.
 *
 * Regras puras (sem React, sem rede) para poderem ser testadas em Node:
 *  · tipos de conta com limites de entrada diferentes (mínimo de abertura $15.000);
 *  · o tipo de telemóvel manda nas funcionalidades e nos limites (min(conta, aparelho));
 *  · carregar só pelo banco (0% de taxa) e levantar para o banco com 7% (com teto, para ser justo);
 *  · transferências entre jogadores sem taxa nenhuma, com comprovativo assinado por hash;
 *  · cartão com validade: saves antigos entram em «renovar o cartão» e ficam congelados até tratar dele.
 */

export const OPENING_MIN = 15000;
export const WITHDRAW_FEE = 0.07;
/** Teto da taxa de levantamento: em cima de $21.428 a taxa para de crescer (justiça para quem move muito). */
export const WITHDRAW_FEE_CAP = 1500;
/** Transferências entre jogadores não têm taxa. Nunca. */
export const P2P_FEE = 0;
/** Compras pagas com WyPress têm 5% de desconto — igual para todos os tipos de conta. */
export const PURCHASE_DISCOUNT = 0.05;
/** Até este valor, nenhum limite de conta ou de telemóvel bloqueia uma transferência. */
export const SMALL_TRANSFER = 500;
export const CARD_DAYS = 30;
export const CARD_RENEW_FEE = 150;

export const ACCOUNT_TIERS = [
  { id: "basic", name: "Conta Básica", openingMin: 15000, keepMin: 2000, inPerTransfer: 5000, inPerDay: 15000, balCap: 60000, blurb: "Para começar. Recebe até $15.000 por dia." },
  { id: "standard", name: "Conta Standard", openingMin: 40000, keepMin: 5000, inPerTransfer: 20000, inPerDay: 60000, balCap: 250000, blurb: "O dia a dia de quem trabalha. Até $60.000 por dia." },
  { id: "premium", name: "Conta Premium", openingMin: 120000, keepMin: 15000, inPerTransfer: 80000, inPerDay: 250000, balCap: 1000000, blurb: "Negócios grandes. Até $250.000 por dia." },
  { id: "empresa", name: "Conta Empresa", openingMin: 400000, keepMin: 50000, inPerTransfer: 300000, inPerDay: 1000000, balCap: 5000000, blurb: "Empresas e frotas. Até $1.000.000 por dia." },
];
export const tierOf = (id) => ACCOUNT_TIERS.find((t) => t.id === id) ?? null;

/** Classe do aparelho: um telemóvel de teclas não faz o que um topo de gama faz. */
export const PHONE_CLASS = {
  tecla: "basic", pocket: "basic",
  nova: "smart", brisa: "smart", arco: "smart",
  ultra: "pro", vertice: "pro", horizonte: "pro", cume: "pro", estrela: "pro",
};
export const phoneClassOf = (model) => PHONE_CLASS[model] ?? "basic";

/**
 * O que cada classe de aparelho permite. A conta pode ser Premium e o telemóvel de teclas:
 * fica com o que o aparelho consegue fazer (e a app diz porquê).
 */
export const PHONE_FEATURES = {
  basic: { label: "Telemóvel simples", transfers: false, receipts: false, chatReceipts: false, withdraw: false, nfc: false, schedule: false, maxTransfer: 0, note: "Só consulta de saldo e extrato. As transferências precisam de um smartphone." },
  smart: { label: "Smartphone", transfers: true, receipts: true, chatReceipts: true, withdraw: false, nfc: false, schedule: false, maxTransfer: 50000, note: "Transferências, comprovativos e mensagens. Levantamentos só na agência." },
  pro: { label: "Smartphone avançado", transfers: true, receipts: true, chatReceipts: true, withdraw: true, nfc: true, schedule: true, maxTransfer: 300000, note: "Tudo, incluindo levantamento com NFC e transferências agendadas." },
};

/** Limites efectivos = o mais restritivo entre a conta e o aparelho. */
export function limitsFor(tierId, model) {
  const t = tierOf(tierId) ?? ACCOUNT_TIERS[0];
  const f = PHONE_FEATURES[phoneClassOf(model)] ?? PHONE_FEATURES.basic;
  return {
    tier: t.id,
    phone: phoneClassOf(model),
    label: f.label,
    transfers: f.transfers,
    receipts: f.receipts,
    chatReceipts: f.chatReceipts,
    withdraw: f.withdraw,
    nfc: f.nfc,
    schedule: f.schedule,
    inPerTransfer: Math.min(t.inPerTransfer, f.maxTransfer || t.inPerTransfer),
    inPerDay: t.inPerDay,
    balCap: t.balCap,
    note: f.note,
  };
}

/** Código da conta, mostrado no banco e escrito na app: WP-4821-77. */
export function accountCode(seed) {
  let h = 2166136261;
  for (const ch of String(seed ?? "x")) { h ^= ch.codePointAt(0) ?? 0; h = Math.imul(h, 16777619); }
  const n = (h >>> 0).toString().padStart(10, "0");
  return `WP-${n.slice(0, 4)}-${n.slice(4, 6)}`;
}

/** Hash do comprovativo (djb2 + FNV, hexadecimal). Alterar um único campo muda o hash. */
export function receiptHash(r) {
  const base = [r?.id, r?.fromCode, r?.toCode, r?.amount, r?.at, r?.fee ?? 0, r?.kind ?? "transfer"].join("|");
  let a = 5381, b = 2166136261;
  for (const ch of base) { a = ((a << 5) + a + ch.codePointAt(0)) >>> 0; b = Math.imul(b ^ ch.codePointAt(0), 16777619) >>> 0; }
  return (a.toString(16) + b.toString(16)).padStart(8, "0").slice(-16).toUpperCase();
}
export const verifyReceipt = (r) => !!r && typeof r.hash === "string" && r.hash === receiptHash(r);
/** Assina o comprovativo (devolve uma cópia com hash). */
export const signReceipt = (r) => ({ ...r, hash: receiptHash(r) });

/** Taxa de levantamento WyPress → banco: 7%, com teto. */
export const withdrawFee = (amount) => {
  const n = Math.max(0, Math.floor(Number(amount) || 0));
  return Math.min(Math.round(n * WITHDRAW_FEE), WITHDRAW_FEE_CAP);
};
export const netWithdraw = (amount) => Math.max(1, Math.floor(Number(amount) || 0)) - withdrawFee(amount);
/** Preço com desconto de compra WyPress. */
export const discounted = (price) => Math.max(1, Math.round((Number(price) || 0) * (1 - PURCHASE_DISCOUNT)));

export const DAY_MS = 24 * 60 * 60 * 1000;
export const cardExpiryOf = (issuedAt) => (Number(issuedAt) || 0) + CARD_DAYS * DAY_MS;

/**
 * Estado do cartão:
 *  · `none`    — sem conta no banco;
 *  · `renew`   — conta antiga/backup sem cartão válido: tem de tratar do cartão (taxa $150, cartão novo 30 dias);
 *  · `expired` — passou a validade: renova-se no banco;
 *  · `active`  — tudo funciona.
 * Enquanto não estiver `active`, o WyPress fica em leitura: vê-se o saldo e o extrato, não se move dinheiro.
 */
export function cardStatus(account, now = Date.now()) {
  if (!account) return "none";
  if (!account.cardIssuedAt) return "renew";
  const exp = cardExpiryOf(account.cardIssuedAt);
  if (now > exp) return "expired";
  return "active";
}
export const cardUsable = (account, now = Date.now()) => cardStatus(account, now) === "active";

/** Saves antigos: quem tinha dinheiro no banco mas nunca abriu conta entra em «renovar o cartão». */
export function migrateBankAccount(save, now = Date.now()) {
  const raw = save?.bankAccount;
  if (raw && typeof raw === "object") {
    if (raw.code && raw.tier) return raw;
    const legacyTier = ACCOUNT_TIERS.find((t) => (Number(save?.bank) || 0) >= t.openingMin) ?? ACCOUNT_TIERS[0];
    return { code: accountCode(raw.code ?? "legacy"), tier: legacyTier.id, status: "renew", openedAt: raw.openedAt ?? now, cardIssuedAt: null };
  }
  const hasMoney = Math.floor(Number(save?.bank) || 0) > 0;
  if (!hasMoney) return null;
  return { code: accountCode("legacy-" + (save?.playerId ?? "pc")), tier: ACCOUNT_TIERS[0].id, status: "renew", openedAt: now, cardIssuedAt: null };
}

/** Abrir conta no banco: precisa do mínimo do tipo escolhido. */
export function openAccount({ tier, deposit, now = Date.now() }) {
  const t = tierOf(tier);
  if (!t) return { error: "Escolhe um tipo de conta." };
  const d = Math.floor(Number(deposit) || 0);
  if (d < Math.max(t.openingMin, OPENING_MIN)) return { error: `A ${t.name} abre com $${Math.max(t.openingMin, OPENING_MIN).toLocaleString("pt-BR")}.` };
  return { account: { code: accountCode(t.id + ":" + now + ":" + Math.random()), tier: t.id, status: "active", openedAt: now, cardIssuedAt: now, deposit: d } };
}

/** Renovar/tratar o cartão. */
export function renewCard(account, money, now = Date.now()) {
  if (!account) return { error: "Não tens conta no banco." };
  if (cardStatus(account, now) === "active") return { error: "O teu cartão ainda está válido." };
  if ((Number(money) || 0) < CARD_RENEW_FEE) return { error: `Tratar do cartão custa $${CARD_RENEW_FEE}.` };
  return { account: { ...account, status: "active", cardIssuedAt: now }, fee: CARD_RENEW_FEE };
}

/**
 * Transferência entre jogadores. Devolve o motivo exacto quando não passa.
 * `receivedToday` é o total já recebido hoje (limite diário do tipo de conta).
 */
export function validateTransfer({ account, model, amount, to, receivedToday = 0, now = Date.now() }) {
  const n = Math.floor(Number(amount) || 0);
  if (!account) return { error: "Sem conta WyPress. Ativa a conta no banco." };
  const card = cardStatus(account, now);
  if (card === "renew") return { error: "Trata do cartão no banco antes de mover dinheiro." };
  if (card === "expired") return { error: "O teu cartão caducou. Renova-o no banco." };
  const lim = limitsFor(account.tier, model);
  if (!lim.transfers) return { error: "Este telemóvel não faz transferências WyPress. " + lim.note };
  if (!(n >= 1)) return { error: "Valor inválido." };
  if (!to || !to.code) return { error: "Escolhe o destinatário pelo ID ou nome completo da conta." };
  if (to.code === account.code) return { error: "Não podes transferir para a tua própria conta." };
  if (n > SMALL_TRANSFER && n > lim.inPerTransfer) return { error: `O teu limite por transferência é $${lim.inPerTransfer.toLocaleString("pt-BR")}.` };
  if (n > SMALL_TRANSFER && receivedToday + n > lim.inPerDay * 4) return { error: "Limite diário de recebimentos atingido." };
  return { amount: n, limits: lim, fee: P2P_FEE, net: n };
}

/** Estado do WyPress dentro do save/telefone, sempre saneado. */
export function sanitizeWypress(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const ledger = (Array.isArray(r.ledger) ? r.ledger : []).slice(0, 200).flatMap((e) => {
    if (!e || !Number.isFinite(Number(e.amount))) return [];
    const item = { id: String(e.id ?? "").slice(0, 48), at: Number(e.at) || 0, amount: Math.round(Number(e.amount)), label: String(e.label ?? "Movimento").slice(0, 80) };
    if (e.kind) item.kind = String(e.kind).slice(0, 24);
    if (e.code) item.code = String(e.code).slice(0, 24);
    if (e.hash) item.hash = String(e.hash).slice(0, 24);
    return [item];
  });
  return {
    balance: Math.max(0, Math.floor(Number(r.balance) || 0)),
    linked: !!r.linked,
    code: typeof r.code === "string" ? r.code.slice(0, 24) : null,
    ledger,
    pending: (Array.isArray(r.pending) ? r.pending : []).slice(0, 50).map((p) => ({
      id: String(p?.id ?? "").slice(0, 48), fromName: String(p?.fromName ?? "").slice(0, 40),
      amount: Math.max(0, Math.floor(Number(p?.amount) || 0)), at: Number(p?.at) || 0,
      hash: String(p?.hash ?? "").slice(0, 24), code: String(p?.fromCode ?? "").slice(0, 24),
    })),
    receivedToday: Math.max(0, Math.floor(Number(r.receivedToday) || 0)),
    day: Math.max(0, Math.floor(Number(r.day) || 0)),
  };
}

/** Soma dos recebimentos de hoje (reinicia com o dia do jogo). */
export function receivedToday(wypress, day) {
  if (!wypress || wypress.day !== day) return 0;
  return Math.max(0, Math.floor(Number(wypress.receivedToday) || 0));
}
