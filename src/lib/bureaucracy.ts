// Burocracia para comprar terrenos: quanto mais caro o terreno, mais etapas, taxas, esperas e recusas.
// 9.5 — as regras vivem em bureaucracy95.mjs para o servidor e o cliente usarem exatamente as mesmas.
import type { Lot } from "./world";
import {
  PERMIT_STEPS, PERMIT_VALID_DAYS, OFFICE_OPEN_H, OFFICE_CLOSE_H, permitTier, permitTierLabel, permitStepsFor,
  permitFeeFor, permitTotalFees, permitEstimatedDays, permitRejectChance, permitRollWait, permitRollReject,
  permitRejectionReason, permitOfficeStatus, newPermit, permitExpired,
} from "./bureaucracy95.mjs";

export type PermitPhase = "submit" | "review" | "done";
export type Permit = {
  lotId: string; startedDay: number;
  step: number;            // índice da etapa atual
  phase: PermitPhase;      // submit = falta pagar/submeter · review = em análise · done = tudo aprovado
  readyDay: number;        // dia a partir do qual a etapa pode avançar
  attempts: number;        // recusas nesta etapa
  refile: boolean;         // true = resubmissão (taxa reduzida)
  paid: number;            // total gasto em taxas
  expiresDay?: number;     // validade da documentação completa
};
export type PermitStepDef = { id: string; name: string; icon: string; tier: number; feePct: number; wait: [number, number] };

export const officeStatus = permitOfficeStatus;
export { PERMIT_VALID_DAYS, OFFICE_OPEN_H, OFFICE_CLOSE_H, permitTier, permitTierLabel, permitOfficeStatus, newPermit, permitExpired, permitRejectChance };

/** As etapas do processo deste terreno (já filtradas pelo escalão de preço). */
export const permitSteps = (lot: Lot): PermitStepDef[] => permitStepsFor(lot) as PermitStepDef[];
export const stepFee = (lot: Lot, st: PermitStepDef) => permitFeeFor(lot, st);
export const totalFees = (lot: Lot) => permitTotalFees(lot);
export const estimatedDays = (lot: Lot) => permitEstimatedDays(lot);
export const rejectChance = (lot: Lot) => permitRejectChance(lot);
export const rollWait = (lot: Lot, p: Permit) => permitRollWait(lot, p);
export const rollReject = (lot: Lot, p: Permit) => permitRollReject(lot, p);
export const rejectionReason = (lot: Lot, p: Permit) => permitRejectionReason(lot, p);
export const PERMIT_ALL_STEPS = PERMIT_STEPS;
