export const GAMES = [
  { id: "meteor", name: "Chuva de Meteoros", dim: "2D", icon: "☄️", desc: "Desvie dos meteoros e pegue estrelas! (setas/A-D ou mouse)" },
  { id: "reflex", name: "Reflexo Relâmpago", dim: "2D", icon: "⚡", desc: "Clique nos alvos antes que sumam. Evite as bombas!" },
  { id: "memory", name: "Memória Neon", dim: "2D", icon: "🧠", desc: "Repita a sequência de cores o mais longe que puder." },
  { id: "flappy", name: "Pula-Pula Pixel", dim: "2D", icon: "🐤", desc: "Clique/Espaço para pular entre os canos." },
  { id: "runner", name: "Corrida Cósmica 3D", dim: "3D", icon: "🚀", desc: "Troque de pista (setas/A-D) e colete orbes em 3D!" },
  { id: "shooter", name: "Tiro ao Alvo 3D", dim: "3D", icon: "🎯", desc: "Clique nos cubos flutuantes em 3D. Dourados valem mais!" },
] as const;
export type GameId = (typeof GAMES)[number]["id"];

export const PERKS: Record<string, { name: string; icon: string; desc: string }> = {
  heal: { name: "Poção Vital", icon: "❤️", desc: "Recupera 1 de vida" },
  maxhp: { name: "Coração Extra", icon: "💖", desc: "+1 vida máxima e cura 1" },
  shield: { name: "Escudo Arcano", icon: "🛡️", desc: "Bloqueia o próximo dano" },
  mult: { name: "Multiplicador", icon: "✖️", desc: "+20% de pontos (acumula)" },
  slow: { name: "Ampulheta", icon: "⏳", desc: "Mini jogos 12% mais lentos (acumula)" },
  life: { name: "Segunda Chance", icon: "🍀", desc: "+1 chance de erro nos mini jogos" },
  luck: { name: "Trevo Dourado", icon: "🌟", desc: "Mais itens bônus aparecem" },
};
export const PERK_IDS = Object.keys(PERKS);

export const DIFFICULTIES: Record<string, { name: string; speed: number; damage: number; hp: number; color: string }> = {
  easy: { name: "Fácil", speed: 0.8, damage: 1, hp: 4, color: "#4ade80" },
  normal: { name: "Normal", speed: 1, damage: 1, hp: 3, color: "#60a5fa" },
  hard: { name: "Difícil", speed: 1.25, damage: 1, hp: 3, color: "#f97316" },
  insane: { name: "Insano", speed: 1.5, damage: 2, hp: 3, color: "#ef4444" },
};

export const GAME_SECONDS = 25;
export const RESULTS_SECONDS = 7;
export const PERK_SECONDS = 12;

export type PlayerMods = { speed: number; lives: number; luck: number; mult: number };

export function computeMods(difficulty: string, perks: string[], round: number): PlayerMods {
  const d = DIFFICULTIES[difficulty] ?? DIFFICULTIES.normal;
  const count = (p: string) => perks.filter((x) => x === p).length;
  const roundRamp = 1 + Math.min(round - 1, 10) * 0.05;
  return {
    speed: d.speed * roundRamp * Math.pow(0.88, count("slow")),
    lives: 1 + count("life"),
    luck: count("luck"),
    mult: 1 + 0.2 * count("mult"),
  };
}

export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export const CREATOR = "Eddypix600_";
