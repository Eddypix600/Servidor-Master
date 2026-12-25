export const STARTER_HOUSE_CAPACITY: number;
export const INVITE_TTL_MS: number;
export function crowdFactor(occupants: number): number;
export type VisitCheck = { ok: true } | { ok: false; reason: string };
export function visitCheck(o: { ownerInside: boolean; access: "private" | "friends" | "all"; isFriend: boolean; invited: boolean }): VisitCheck;
