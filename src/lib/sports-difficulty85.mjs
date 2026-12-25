// 8.5 — Níveis de adversário.
// A dificuldade das equipas controladas pelo jogo deixa de ser fixa: começa acessível,
// sobe com a carreira do atleta e pode ser escolhida antes de cada partida.
// Tudo determinista (usa o gerador da partida) para que servidor e cliente não divirjam.

export const AI_LEVEL_MIN = 1;
export const AI_LEVEL_MAX = 5;

/** Perfis de adversário. Valores normalizados: 0 = incompetente, 1 = competitivo. */
export const AI_LEVELS = [
  {
    id: 1, name: 'Iniciante', tag: 'Aprender',
    summary: 'Adversários lentos, com erros de passe e defesa folgada. Feito para as primeiras partidas.',
    skillMin: 10, skillMax: 22,   // remate/passe/recuperação
    speed: 0.74,                  // multiplicador de velocidade
    react: 0.72,                  // segundos entre decisões
    noise: 0.55,                  // desvio do alvo de posicionamento
    mark: 0.46,                   // aperto na marcação
    chase: 0.52,                  // quantos jogadores vão à bola
    keeper: -10,                  // guarda-redes mais lento
    badPass: 0.34, badDecision: 0.30, freeze: 0.16, accuracy: -0.15, shootRange: 0,
    stamina: 0.86,                // desgaste (mais baixo = mais fôlego)
    movement: 0.35, creativity: 0.18, // 9.9.9k · subida em bloco e variedade de ideias
  },
  {
    id: 2, name: 'Amador', tag: 'Evoluir',
    summary: 'Equipas organizadas mas com falhas. Já pressionam, ainda deixam espaço.',
    skillMin: 18, skillMax: 32,
    speed: 0.84, react: 0.55, noise: 0.42, mark: 0.62, chase: 0.66,
    keeper: -5, badPass: 0.26, badDecision: 0.22, freeze: 0.11, accuracy: -0.05, stamina: 0.93, shootRange: 2,
    movement: 0.5, creativity: 0.32,
  },
  {
    id: 3, name: 'Regional', tag: 'Competir',
    summary: 'Marcação séria e troca de bola rápida. Erros custam caro.',
    skillMin: 26, skillMax: 42,
    speed: 0.93, react: 0.40, noise: 0.28, mark: 0.80, chase: 0.80,
    keeper: 0, badPass: 0.17, badDecision: 0.14, freeze: 0.07, accuracy: 0.05, stamina: 1, shootRange: 4,
    movement: 0.66, creativity: 0.5,
  },
  {
    id: 4, name: 'Nacional', tag: 'Difícil',
    summary: 'Pressão alta, poucos espaços e finalização certeira.',
    skillMin: 34, skillMax: 52,
    speed: 1.0, react: 0.28, noise: 0.18, mark: 0.96, chase: 0.92,
    keeper: 5, badPass: 0.1, badDecision: 0.08, freeze: 0.04, accuracy: 0.14, stamina: 1.06, shootRange: 6,
    movement: 0.8, creativity: 0.68,
  },
  {
    id: 5, name: 'Elite', tag: 'Máximo',
    summary: 'Ritmo alto e marcação cerrada. Só com táticas e treino a sério.',
    skillMin: 42, skillMax: 62,
    speed: 1.06, react: 0.18, noise: 0.1, mark: 1.1, chase: 1,
    keeper: 10, badPass: 0.05, badDecision: 0.03, freeze: 0.02, accuracy: 0.22, stamina: 1.12, shootRange: 9,
    movement: 0.92, creativity: 0.86, // Elite: sobe em bloco coordenado e quase não repete ideia
  },
];

const clamp = (v, a = AI_LEVEL_MIN, b = AI_LEVEL_MAX) => Math.max(a, Math.min(b, v));

export function clampLevel(level) {
  const n = Math.round(Number(level));
  return Number.isFinite(n) ? clamp(n) : 2;
}

export function levelProfile(level) {
  return AI_LEVELS[clampLevel(level) - 1];
}

/** Nível sugerido pela carreira: média dos atributos e sessões feitas. */
export function levelFromCareer(career) {
  if (!career) return 1;
  const attrs = ['endurance', 'technique', 'speed', 'positioning', 'teamwork']
    .map((k) => Number(career[k]))
    .filter((n) => Number.isFinite(n));
  const avg = attrs.length ? attrs.reduce((a, b) => a + b, 0) / attrs.length : 18;
  const sessions = Number(career.sessions) || 0;
  const score = (avg - 18) / 14 + Math.min(2.2, sessions / 12);
  const div = Number(career.division) || 7; // 9.9.9m: 7 divisões — 1ª/2ª mais duras, 6ª/7ª mais fáceis
  return clamp(Math.floor(score) + 1 + (div === 1 ? 1 : div >= 6 ? -1 : 0));
}

/**
 * Nível final da partida.
 * - treino/tutorial: 1 (só o atleta, sem adversário)
 * - amigável: nível da carreira, ou escolha manual
 * - Taça/jornada oficial: nível da carreira + 1 (é competição)
 * - espectador: 3 por omissão
 */
export function resolveLevel({ mode = 'friendly', official = false, career = null, override = null, spectator = false } = {}) {
  if (mode === 'training' || mode === 'tutorial') return 1;
  if (override !== null && override !== undefined && override !== '' && override !== 'auto') {
    return clampLevel(override);
  }
  if (spectator) return 3;
  const base = levelFromCareer(career);
  return clamp(official ? base + 1 : base);
}

/** Nível dos colegas de equipa: um pouco acima do adversário para o atleta não jogar sozinho. */
export function mateLevel(level) {
  return clamp(clampLevel(level) + 1);
}

/** Junta o perfil com os efeitos de uma tática da equipa. */
export function withTactic(profile, effects = {}) {
  if (!effects || !Object.keys(effects).length) return { ...profile };
  const p = { ...profile };
  const add = (key, delta, min, max) => {
    if (!Number.isFinite(delta)) return;
    p[key] = Math.max(min, Math.min(max, (p[key] ?? 0) + delta));
  };
  add('mark', (effects.press ?? 0) * 0.22, 0, 1.35);
  add('chase', (effects.press ?? 0) * 0.18, 0, 1.2);
  add('react', -(effects.tempo ?? 0) * 0.05, 0.1, 1);
  add('noise', -(effects.discipline ?? 0) * 0.09, 0, 0.8);
  add('skillMin', (effects.quality ?? 0) * 3, 4, 80);
  add('skillMax', (effects.quality ?? 0) * 3, 4, 90);
  add('stamina', (effects.stamina ?? 0) * 0.08, 0.5, 1.4);
  return p;
}

/** Utilidades para o motor: usam o gerador da partida (seed) e não Math.random. */
export function roll(m) {
  m.seed = (Math.imul(m.seed, 1664525) + 1013904223) >>> 0;
  return m.seed / 4294967296;
}

export function profileFor(m, p) {
  const d = m?.diff;
  if (!d) return null;
  if (d.opponent && d.mate) {
    if (!m.players?.some((q) => q.human)) return d.both ?? d.opponent;
    return p?.team === 0 ? d.mate : d.opponent;
  }
  return d.opponent ?? d.both ?? null;
}

export function labelLevel(level) {
  const p = levelProfile(level);
  return `${p.name} (nível ${p.id})`;
}
