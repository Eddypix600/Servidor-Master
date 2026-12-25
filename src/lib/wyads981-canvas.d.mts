// Tipos do desenho de cartazes de jogador (9.8.1) — usado pela app WyAds e pelo motor 3D.
import type { Campanha981 } from "./wyads981.mjs";

export function filtroCss981(id: string | null | undefined): string;
export function cortar981(g: CanvasRenderingContext2D, texto: string, max: number): string;
export function pintarCartaz981(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  campanha: Partial<Campanha981> | null | undefined,
  imagem?: HTMLImageElement | null,
): CanvasRenderingContext2D;
