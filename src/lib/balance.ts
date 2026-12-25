// 8.9.2 — os travões por riqueza foram removidos. Os saldos bancários ficam estáveis;
// as regras da conta (limite e validade) vivem em bank996.mjs. Mantêm-se as licenças de compra.

/** Património usado em estatísticas e listas (dinheiro + banco - dívida + valor de venda dos negócios). */
export const netWorthOf = (money: number, bank: number, debt: number, assetValue: number) => Math.max(0, money + bank - debt + assetValue);

/** Juros do banco por segundo de jogo real, por escalões: 2%/min até $2k, 0,5%/min até $20k, 0,08%/min acima (q109: 2% por hora jogada). */
export function bankInterestPerSec(bank: number) {
  const b = Math.max(0, bank);
  const perMin = Math.min(b, 2000) * 0.02 + Math.max(0, Math.min(b, 20000) - 2000) * 0.005 + Math.max(0, b - 20000) * 0.0008;
  return perMin / 60;
}

/** Dia de jogo mínimo para comprar algo deste preço. Um dia de jogo ≈ 24 min reais (9.6). */
const GATES: [number, number][] = [[200000, 24], [90000, 16], [40000, 10], [15000, 6], [6000, 3]];
export function minDayForPrice(price: number) { for (const [p, d] of GATES) if (price >= p) return d; return 1; }
export function purchaseGate(price: number, day: number): { ok: boolean; minDay: number; text: string } {
  const minDay = minDayForPrice(price);
  return day >= minDay ? { ok: true, minDay, text: "" } : { ok: false, minDay, text: `🔒 Ainda não tens licença para investir tanto. Disponível a partir do dia ${minDay} (hoje é o dia ${day}).` };
}
