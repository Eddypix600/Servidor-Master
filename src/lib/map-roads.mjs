// Rede de ruas e trânsito do mundo 2x2 (v5.5). Fonte única partilhada pelo cliente (world.ts / cityplan.ts) e pelo servidor (traffic.mjs).
// Coordenadas do mundo: cada cidade vai de -200 a 200 nos dois eixos; as ruas atravessam o mapa de ponta a ponta.
export const WORLD_HALF = 200;
const full = (dir, at, w, from = -WORLD_HALF, to = WORLD_HALF) => ({ dir, at, from, to, w });
const grid = (vs, hs, w, wMain = w, mainAt = 0) => [
  ...hs.map((h) => full("h", h, h === mainAt ? wMain : w)),
  ...vs.map((v) => full("v", v, v === mainAt ? wMain : w)),
];

export const CITY_ROADS = {
  // Caos: a grelha original (-20/20/45) vira (-120/-80/-55) na área NW e é espelhada; o eixo central (0) é uma avenida larga.
  caos: grid([-120, -80, -55, 0, 55, 80, 120], [-120, -80, -55, 0, 55, 80, 120], 6, 8),
  // Porto: o mar fica a sul; as ruas verticais acabam na marginal (z = 152) e a área original está em SW.
  porto: [
    ...[-140, -100, -60, 0, 60, 100, 140].map((x) => full("v", x, x === 0 ? 8 : 7, -WORLD_HALF, 152)),
    ...[-150, -110, -60, 0].map((z) => full("h", z, z === 0 ? 8 : 7)),
    full("h", 90, 8), full("h", 130, 8), full("h", 152, 6),
  ],
  serra: grid([-100, -50, 0, 50, 100, 150], [-105, -60, 0, 60, 105, 150], 6, 8),
  neon: grid([-150, -100, -50, 0, 50, 100, 150], [-150, -100, -50, 0, 50, 100, 150], 8, 10),
};

/** Número de carros do trânsito (as cidades tinham 8/6/3/12 com 1/4 da área). */
export const CITY_TRAFFIC = { caos: 22, porto: 16, serra: 9, neon: 30 };

/** 🎪 Feira da Serra (x 53..147, z 63..147): nenhuma estrada atravessa a feira —
 * os troços que a cruzam são cortados (ficam só as vias de contorno nas bordas). */
export const FEIRA_RECT = { x0: 53, x1: 147, z0: 63, z1: 147 };
export function cutRoadsThroughRect(roads, rect) {
  const out = [];
  for (const r of roads) {
    const along0 = r.dir === "v" ? rect.z0 : rect.x0, along1 = r.dir === "v" ? rect.z1 : rect.x1;
    const across0 = r.at - r.w / 2, across1 = r.at + r.w / 2;
    const rectA0 = r.dir === "v" ? rect.x0 : rect.z0, rectA1 = r.dir === "v" ? rect.x1 : rect.z1;
    const overlap = Math.min(across1, rectA1) - Math.max(across0, rectA0);
    if (overlap <= 0.01 || r.to <= along0 || r.from >= along1) { out.push(r); continue; }
    if (r.from < along0 - 0.01) out.push({ ...r, to: along0 });
    if (r.to > along1 + 0.01) out.push({ ...r, from: along1 });
  }
  return out;
}
CITY_ROADS.serra = cutRoadsThroughRect(CITY_ROADS.serra, FEIRA_RECT);
