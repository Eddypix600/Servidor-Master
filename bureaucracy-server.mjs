import {
  PERMIT_STEPS as STEPS, PERMIT_VALID_DAYS, permitTier, permitStepsFor, permitFeeFor, permitOfficeStatus,
  permitRejectChance, permitRollWait, permitRollReject, permitRejectionReason,
} from "./src/lib/bureaucracy95.mjs";

export { PERMIT_VALID_DAYS, permitTier, permitStepsFor, permitFeeFor, permitOfficeStatus };

export function startPermit(lot, existingLot, existingPermit, day, minute) {
  if (!lot || lot.kind !== "plot") return { ok: false, status: 400, error: "A burocracia só se aplica à compra de terrenos livres." };
  if (existingLot) return { ok: false, status: 409, error: "Este terreno já tem dono." };
  if (existingPermitActive(existingPermit, day)) return { ok: false, status: 409, error: "Já existe um processo aberto para este terreno." };
  const office = permitOfficeStatus(day, minute);
  if (!office.open) return { ok: false, status: 409, error: office.reason };
  return { ok: true, permit: { lotId: lot.id, startedDay: day, step: 0, phase: "submit", readyDay: day, attempts: 0, refile: false, paid: 0 } };
}
function existingPermitActive(permit, day) {
  return Boolean(permit && !(permit.phase === "done" && day > (permit.expiresDay ?? 0)));
}
export function advancePermit(lot, permit, day, minute, expectedFee) {
  if (!lot || lot.kind !== "plot") return { ok: false, status: 400, error: "A burocracia só se aplica à compra de terrenos livres." };
  if (!permit || permit.lotId !== lot.id) return { ok: false, status: 404, error: "Não existe processo para este terreno." };
  if (permit.phase === "done") return { ok: false, status: 409, error: day > (permit.expiresDay ?? 0) ? "A documentação expirou. Abre um novo processo." : "Documentação completa. Já podes comprar." };
  const office = permitOfficeStatus(day, minute);
  if (!office.open) return { ok: false, status: 409, error: office.reason };
  const steps = permitStepsFor(lot); const step = steps[permit.step];
  if (!step) return { ok: false, status: 409, error: "Etapa inválida no processo." };
  const next = { ...permit };
  if (next.phase === "submit") {
    if (day < next.readyDay) return { ok: false, status: 409, error: `O funcionário pediu para voltares no dia ${next.readyDay}.` };
    const fee = permitFeeFor(lot, step, next.refile);
    if (Math.floor(Number(expectedFee)) !== fee) return { ok: false, status: 400, error: "A taxa enviada não corresponde à etapa atual." };
    next.paid = Math.max(0, Number(next.paid) || 0) + fee;
    next.refile = false; next.phase = "review"; next.readyDay = day + permitRollWait(lot, next);
    return { ok: true, permit: next, chargedFee: fee, message: `${step.icon} ${step.name}: submetido (-$${fee}). Resposta no dia ${next.readyDay}.` };
  }
  if (day < next.readyDay) return { ok: false, status: 409, error: `Ainda em análise. Resposta no dia ${next.readyDay}.` };
  if (permitRollReject(lot, next)) {
    const reason = permitRejectionReason(lot, next);
    next.attempts += 1; next.phase = "submit"; next.refile = true; next.readyDay = day + 1;
    return { ok: true, permit: next, chargedFee: 0, message: `❌ ${step.name} recusado: ${reason} Volta amanhã.` };
  }
  if (next.step + 1 >= steps.length) {
    next.phase = "done"; next.expiresDay = day + PERMIT_VALID_DAYS; next.attempts = 0;
    return { ok: true, permit: next, chargedFee: 0, message: `🎉 Escritura pronta! Tens até ao dia ${next.expiresDay} para pagar o terreno.` };
  }
  next.step += 1; next.attempts = 0; next.phase = "submit"; next.readyDay = day;
  return { ok: true, permit: next, chargedFee: 0, message: `✅ ${step.name} aprovado. Próxima etapa: ${steps[next.step].name}.` };
}
export function canBuyPlot(lot, permit, day) {
  if (!lot || lot.kind !== "plot") return { ok: true };
  if (!permit || permit.lotId !== lot.id || permit.phase !== "done") return { ok: false, status: 403, error: "Antes de comprar este terreno livre, conclui o processo burocrático." };
  if (day > (permit.expiresDay ?? 0)) return { ok: false, status: 409, error: "A documentação expirou. Abre um novo processo." };
  return { ok: true };
}
