// 9.2.1 — Planos de água: que rectângulos se desenham e com que tamanho.
// Regra simples e que já causou um bug (9.2.0 e anteriores): só o MAR pode crescer para lá da sua
// área — é ele que faz o horizonte. As lagoas ficam exactamente onde estão; antes levavam o mesmo
// acrescento de 300 m e transformavam-se em lençóis de água por cima dos quarteirões.
export type WaterRect = { x: number; z: number; w: number; d: number };
export type WaterPlane = WaterRect & { sea: boolean };

/** Margem extra do mar (metros) para o horizonte não acabar num corte visível. */
export const SEA_MARGIN = 300;

/**
 * @param sea    rectângulos do mar (city.water)
 * @param lakes  rectângulos das lagoas (places com kind "lake")
 * @param theme  se a cidade tem mar
 */
export function waterPlanes(sea: WaterRect[], lakes: WaterRect[], themeSea: boolean, margin = SEA_MARGIN): WaterPlane[] {
  const out: WaterPlane[] = [];
  for (const w of sea) {
    // Só o mar é alargado, e só para o lado de fora da cidade (sul, +z), para o horizonte continuar cheio.
    const grow = themeSea ? margin : 0;
    out.push({ x: w.x, z: w.z + grow / 2, w: w.w + grow, d: w.d + grow, sea: themeSea });
  }
  for (const l of lakes) out.push({ x: l.x, z: l.z, w: l.w, d: l.d, sea: false });
  return out;
}
