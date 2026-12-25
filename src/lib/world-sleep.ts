// 8.9.4 — Durante uma partida (ou no provador de roupa) o mundo 3D não tem nada para mostrar:
// pára-se a renderização e retoma-se no fim. A câmara e o telefone NÃO dormem, porque precisam
// de responder a qualquer momento.
export const SLEEP_OVERLAYS = ["sports", "wardrobe"] as const;
export type SleepOverlay = (typeof SLEEP_OVERLAYS)[number];

/** Devolve true quando o overlay visível permite parar a renderização do mundo. */
export function shouldSleepWorld(overlay: string | null | undefined): boolean {
  return overlay === "sports" || overlay === "wardrobe";
}
