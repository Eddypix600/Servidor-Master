// 9.5 — burocracia dos terrenos (regras partilhadas entre o cliente e o servidor).
// Os terrenos baratos ficam como estavam; os caros passam a arrastar-se: licença ambiental,
// parecer jurídico e auditoria fiscal levam semanas e a papelada ainda é recusada mais vezes.

export const PERMIT_VALID_DAYS = 6;
export const OFFICE_OPEN_H = 9;
export const OFFICE_CLOSE_H = 17;

export const PERMIT_STEPS = [
  { id: "req", name: "Requerimento na Prefeitura", icon: "📝", tier: 1, feePct: 0.004, wait: [0, 1] },
  { id: "cert", name: "Certidão do Registo Predial", icon: "📜", tier: 1, feePct: 0.003, wait: [0, 2] },
  { id: "vist", name: "Vistoria Técnica", icon: "📐", tier: 2, feePct: 0.006, wait: [1, 3] },
  { id: "amb", name: "Licença Ambiental", icon: "🌿", tier: 3, feePct: 0.008, wait: [4, 7] },
  { id: "jur", name: "Parecer Jurídico", icon: "⚖️", tier: 4, feePct: 0.01, wait: [5, 9] },
  { id: "audit", name: "Auditoria Fiscal", icon: "🧾", tier: 5, feePct: 0.012, wait: [7, 12] },
  { id: "itbi", name: "Imposto de Transmissão", icon: "🏛️", tier: 1, feePct: 0.02, wait: [0, 1] },
  { id: "esc", name: "Escritura no Cartório", icon: "🖋️", tier: 1, feePct: 0.01, wait: [1, 2] },
];

export const PERMIT_REJECTIONS = [
  "Falta um carimbo.", "Documento com a assinatura errada.", "O funcionário foi almoçar e perdeu o processo.",
  "Formulário preenchido na cor errada de tinta.", "Falta uma cópia autenticada.", "O sistema caiu — voltar amanhã.",
  "Precisa de reconhecimento de firma.",
];

/** 1 (barato) a 5 (caríssimo) — 9.5: os escalões apertam mais cedo para os terrenos grandes custarem tempo. */
export function permitTier(price) {
  const p = Number(price) || 0;
  return p <= 12000 ? 1 : p <= 20000 ? 2 : p <= 32000 ? 3 : p <= 60000 ? 4 : 5;
}
export function permitTierLabel(tier) {
  return ["", "Simples", "Moderada", "Complexa", "Muito complexa", "Máxima"][tier] ?? "Simples";
}
export const permitStepsFor = (lot) => PERMIT_STEPS.filter((s) => s.tier <= permitTier(lot?.price));
export const permitFeeFor = (lot, step, refile = false) => {
  const base = Math.max(150, Math.round(((Number(lot?.price) || 0) * step.feePct) / 10) * 10);
  return refile ? Math.round(base * 0.25) : base;
};
export const permitTotalFees = (lot) => permitStepsFor(lot).reduce((t, s) => t + permitFeeFor(lot, s), 0);
export const permitEstimatedDays = (lot) => Math.round(permitStepsFor(lot).reduce((t, s) => t + (s.wait[0] + s.wait[1]) / 2, 0));
/** 9.5 — a papelada é recusada mais vezes nos terrenos caros (5% → 27,5%). */
export const permitRejectChance = (lot) => 0.05 + 0.045 * permitTier(lot?.price);

/** Sorteio determinístico: o mesmo processo, no mesmo dia e etapa, dá sempre o mesmo resultado. */
export function permitRnd(seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export function permitRollWait(lot, p) {
  const st = permitStepsFor(lot)[p.step];
  if (!st) return 0;
  return st.wait[0] + Math.floor(permitRnd(`w|${lot.id}|${p.startedDay}|${p.step}|${p.attempts}`) * (st.wait[1] - st.wait[0] + 1));
}
export const permitRollReject = (lot, p) => permitRnd(`r|${lot.id}|${p.startedDay}|${p.step}|${p.attempts}`) < permitRejectChance(lot);
export const permitRejectionReason = (lot, p) => PERMIT_REJECTIONS[Math.floor(permitRnd(`m|${lot.id}|${p.step}|${p.attempts}`) * PERMIT_REJECTIONS.length)];

/** A repartição: dias úteis, das 9h às 17h. */
export function permitOfficeStatus(day, minute) {
  const weekday = (((Number(day) || 1) - 1) % 7 + 7) % 7;
  const hour = (Number(minute) || 0) / 60;
  if (weekday >= 5) return { open: false, reason: "🏛️ A repartição está fechada ao fim de semana. Volta na segunda-feira." };
  if (hour < OFFICE_OPEN_H) return { open: false, reason: `🏛️ A repartição só abre às ${OFFICE_OPEN_H}h.` };
  if (hour >= OFFICE_CLOSE_H) return { open: false, reason: `🏛️ A repartição fechou às ${OFFICE_CLOSE_H}h. Volta amanhã.` };
  return { open: true, reason: "" };
}
export const newPermit = (lotId, day) => ({ lotId, startedDay: day, step: 0, phase: "submit", readyDay: day, attempts: 0, refile: false, paid: 0 });
export const permitExpired = (p, day) => p?.phase === "done" && day > (p?.expiresDay ?? 0);
