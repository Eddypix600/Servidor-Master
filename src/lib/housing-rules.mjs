// Regras de casa partilhadas entre o servidor (Node) e o cliente (TypeScript).

/** Quantos inquilinos a casa padrão aguenta sem confusão. */
export const STARTER_HOUSE_CAPACITY = 3;
/** Quanto tempo um convite para casa fica válido. */
export const INVITE_TTL_MS = 15 * 60 * 1000;

/** Fator de lotação: acima de 3 inquilinos na casa padrão tudo fica mais caro e o sono pior (máx. x1.5). */
export function crowdFactor(occupants) {
  return Math.min(1.5, 1 + 0.1 * Math.max(0, Math.floor(Number(occupants) || 0) - STARTER_HOUSE_CAPACITY));
}

/**
 * Regras de entrada numa casa: o dono TEM de estar lá dentro.
 * Convite do dono, acesso "all", ou acesso "friends" com amizade, deixam entrar.
 */
export function visitCheck({ ownerInside, access, isFriend, invited }) {
  if (!ownerInside) return { ok: false, reason: "🚪 O dono não está em casa. Só podes entrar quando ele estiver lá dentro." };
  if (invited) return { ok: true };
  if (access === "all") return { ok: true };
  if (access === "friends" && isFriend) return { ok: true };
  return { ok: false, reason: access === "private" ? "🔒 Casa privada: o dono só deixa entrar quem convidar." : "🔒 Só os amigos do dono (ou convidados) podem entrar." };
}
