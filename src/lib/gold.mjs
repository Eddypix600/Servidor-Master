// Urbanix GOLD — perfil premium por código individual (9.9.9i)
//
// Como funciona (9.9.9i, arquitetura com SERVIÇO PRIVADO):
//  • O criador (Eddypix600_) gere tudo no KeyServ Urbanix (keyserv/server.mjs):
//    cria um passe individual por pessoa, vê quem ativou, desbloqueia aparelhos
//    e revoga quem partilhou. A build NÃO tem códigos nem hashes — só o serviço
//    sabe a verdade, e ele corre na máquina que só o criador tem.
//  • A build GOLD (npm run build:gold) mostra o painel «👑 Ativar GOLD», onde a
//    pessoa escreve o código + o endereço do serviço. O serviço devolve um token
//    assinado único para ESTE aparelho — partilhar o código não dá GOLD a mais ninguém.
//  • Quem ativa: começa com MUITO dinheiro e desbloqueia as skins raras/lendárias
//    (coroa dourada + pacote Wayne visíveis a todos no online).
import { env } from "./envFlags.mts";

/** Dinheiro inicial de um cidadão GOLD num jogo novo. */
export const GOLD_START_MONEY = 250000;

/** Cores lendárias — só existem na build GOLD (roupa). */
export const GOLD_COLORS = ["#ffd166", "#f59e0b", "#facc15", "#fbbf24", "#ef4444", "#22d3ee", "#a855f7", "#f472b6"];
/** Cores lendárias de cabelo. */
export const GOLD_HAIR = ["#ffd166", "#fde68a", "#e11d48", "#8b5cf6", "#06b6d4", "#f97316"];

/** Formato GOLD-XXXX-XXXX (sem caracteres ambíguos: 0/O/1/I/L). */
export const goldFormatOk = (code) =>
  typeof code === "string" && /^GOLD-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/.test(code.trim().toUpperCase());

// ── A validação agora é feita PELO SERVIÇO PRIVADO do criador (KeyServ Urbanix). ──
// Na build não ficam códigos nem hashes: quem roubar o zip não descobre nada e
// não consegue ativar nada sem o serviço do Eddypix600_ (ver keyserv/server.mjs).

/** Só na build GOLD é que existe ativação. */
export const GOLD_BUILD = env.VITE_GOLD === "1";

/** Formato + build (a verdade final de cada código está no serviço do criador). */
export function goldCodeOk(code) {
  return GOLD_BUILD && goldFormatOk(code);
}
