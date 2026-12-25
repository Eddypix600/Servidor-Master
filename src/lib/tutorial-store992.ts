// 9.9.2 — onde é que o progresso dos tutoriais vive no aparelho.
// Chave própria (fora do save do jogo): os tutoriais são sobre a interface, não sobre a partida —
// assim sobrevivem a um «novo jogo» e não engordam o save que vai para o servidor.
import { comecar992, desligar992, esquecer992, lerEstado992, marcarVisto992, novoEstado992, reiniciar992, guardarPasso992, type EstadoTutorial992 } from "./tutorial992.mjs";

export const CHAVE_TUTORIAL992 = "city_tutorial992";

export function lerEstadoTut992(): EstadoTutorial992 {
  try {
    const bruto = localStorage.getItem(CHAVE_TUTORIAL992);
    return lerEstado992(bruto ? JSON.parse(bruto) : null);
  } catch {
    return novoEstado992();
  }
}

export function gravarEstadoTut992(estado: EstadoTutorial992): EstadoTutorial992 {
  try { localStorage.setItem(CHAVE_TUTORIAL992, JSON.stringify(estado)); } catch { /* sem armazenamento */ }
  return estado;
}

/** true quando o jogador nunca respondeu ao painel «como queres começar?». */
export function precisaPergunta992(): boolean {
  const e = lerEstadoTut992();
  return !e.trilha && e.vistos.length === 0;
}

export const acoesTut992 = {
  escolher(trilha: string | null) { return gravarEstadoTut992(comecar992(lerEstadoTut992(), trilha)); },
  visto(id: string) { return gravarEstadoTut992(marcarVisto992(lerEstadoTut992(), id)); },
  passo(id: string, n: number) { return gravarEstadoTut992(guardarPasso992(lerEstadoTut992(), id, n)); },
  esquecer(id: string) { return gravarEstadoTut992(esquecer992(lerEstadoTut992(), id)); },
  recomecar() { return gravarEstadoTut992(reiniciar992(lerEstadoTut992())); },
  desligar(valor: boolean) { return gravarEstadoTut992(desligar992(lerEstadoTut992(), valor)); },
};
