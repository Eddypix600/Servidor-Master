// Regras puras da conta bancária Urbanix 9.9.6.
export const BANK_ACCOUNT_TIERS = [
  { id: 'basic', name: 'Básica', cap: 1_000, upgradeFee: 0 },
  { id: 'standard', name: 'Standard', cap: 10_000, upgradeFee: 250 },
  { id: 'premium', name: 'Premium', cap: 100_000, upgradeFee: 1_000 },
  { id: 'empresa', name: 'Empresa', cap: 1_000_000, upgradeFee: 5_000 },
];
export const BANK_ACCOUNT_DAYS = 30;
export const BANK_EXPIRED_DAILY_LOSS = 0.04;
export const bankTier = (id) => BANK_ACCOUNT_TIERS.find((t) => t.id === id) ?? BANK_ACCOUNT_TIERS[0];
const capFor = (tier, extra) => bankTier(tier).cap * Math.pow(2, Math.max(0, Number(extra) || 0));
export const bankCap = (account) => capFor(account?.tier, account?.extra);
/** Próxima atualização: níveis nomeados ou níveis extra ilimitados (limite dobra, taxa cresce). */
export function nextBankUpgrade(account) {
  const i = BANK_ACCOUNT_TIERS.findIndex((t) => t.id === account?.tier);
  const t = BANK_ACCOUNT_TIERS[Math.max(0, i)];
  const named = BANK_ACCOUNT_TIERS[i + 1];
  if (named) return { name: named.name, fee: named.upgradeFee, cap: named.cap, tier: named.id, extra: 0 };
  const extra = Math.max(0, Number(account?.extra) || 0) + 1;
  const cur = capFor(t.id, extra - 1);
  return { name: `${t.name} · nível ${extra}`, fee: Math.max(5_000, Math.round(cur * 0.05)), cap: cur * 2, tier: t.id, extra };
}
export const bankExpired = (account, day) => !!account && Number(day) >= Number(account.expiresDay ?? Infinity);
export function openBankAccount({ code, day = 1, now = Date.now() }) {
  return { code, tier: 'basic', status: 'active', openedAt: now, cardIssuedAt: now, expiresDay: Math.floor(Number(day) || 1) + BANK_ACCOUNT_DAYS, lastDecayDay: Math.floor(Number(day) || 1) + BANK_ACCOUNT_DAYS };
}
export function upgradeBankAccount(account, money, balance, day) {
  if (!account) return { error: 'Abre primeiro uma conta bancária.' };
  if (bankExpired(account, day)) return { error: 'Renova a conta antes de a atualizar.' };
  const i = BANK_ACCOUNT_TIERS.findIndex((t) => t.id === account.tier);
  const next = BANK_ACCOUNT_TIERS[i + 1];
  if (!next) {
    // Sem teto: cada nível extra dobra o limite e cobra 5% do limite atual (mín. $5 000).
    const nx = nextBankUpgrade(account);
    if ((Number(money) || 0) < nx.fee) return { error: `A atualização para ${nx.name} custa $${nx.fee}.` };
    return { account: { ...account, tier: nx.tier, extra: nx.extra }, fee: nx.fee, cap: nx.cap };
  }
  if ((Number(money) || 0) < next.upgradeFee) return { error: `A atualização para ${next.name} custa $${next.upgradeFee}.` };
  return { account: { ...account, tier: next.id }, fee: next.upgradeFee, cap: next.cap };
}
export function depositToBank(account, balance, amount, day) {
  if (!account) return { error: 'Abre primeiro uma conta bancária.' };
  if (bankExpired(account, day)) return { error: 'A conta expirou. Renova-a para voltar a movimentar dinheiro.' };
  const n = Math.floor(Number(amount) || 0), current = Math.max(0, Math.floor(Number(balance) || 0));
  if (n < 1) return { error: 'Indica um valor de depósito válido.' };
  if (n > bankCap(account) - current) return { error: `A conta ${bankTier(account.tier).name} aceita no máximo mais $${Math.max(0, bankCap(account) - current)}. Atualiza a conta para guardar mais.` };
  return { amount: n, balance: current + n };
}
export function withdrawFromBank(account, balance, amount, day) {
  if (!account) return { error: 'Abre primeiro uma conta bancária.' };
  if (bankExpired(account, day)) return { error: 'A conta expirou. Renova-a para voltar a movimentar dinheiro.' };
  const n = Math.floor(Number(amount) || 0), current = Math.max(0, Math.floor(Number(balance) || 0));
  if (n < 1 || n > current) return { error: 'Valor de levantamento inválido.' };
  return { amount: n, balance: current - n };
}
export function renewBankAccount(account, day) {
  if (!account) return { error: 'Abre primeiro uma conta bancária.' };
  const nowDay = Math.max(1, Math.floor(Number(day) || 1));
  if (!bankExpired(account, nowDay)) return { error: 'A conta ainda está válida.' };
  const expiresDay = nowDay + BANK_ACCOUNT_DAYS;
  return { account: { ...account, status: 'active', expiresDay, lastDecayDay: nowDay } };
}
/** Charge exactly 4% per elapsed in-game day after expiry; never runs twice for a saved day. */
export function applyExpiredBankLoss(account, balance, day) {
  if (!account) return { account, balance: Math.max(0, Math.floor(Number(balance) || 0)), days: 0, loss: 0 };
  const nowDay = Math.max(1, Math.floor(Number(day) || 1));
  const start = Math.max(Math.floor(Number(account.lastDecayDay ?? account.expiresDay) || nowDay), Math.floor(Number(account.expiresDay) || nowDay));
  const days = bankExpired(account, nowDay) ? Math.max(0, nowDay - start) : 0;
  const before = Math.max(0, Math.floor(Number(balance) || 0));
  const after = Math.floor(before * Math.pow(1 - BANK_EXPIRED_DAILY_LOSS, days));
  return { account: { ...account, lastDecayDay: Math.max(start, nowDay) }, balance: after, days, loss: before - after };
}
export function preserveLegacyBankTier(account, balance) {
  if (!account) return null;
  const amount = Math.max(0, Math.floor(Number(balance) || 0));
  const tier = [...BANK_ACCOUNT_TIERS].reverse().find((t) => t.cap >= amount) ?? BANK_ACCOUNT_TIERS.at(-1);
  const oldIndex = BANK_ACCOUNT_TIERS.findIndex((t) => t.id === account.tier);
  const minIndex = BANK_ACCOUNT_TIERS.findIndex((t) => t.id === tier.id);
  return { ...account, tier: oldIndex >= minIndex && oldIndex >= 0 ? account.tier : tier.id };
}
