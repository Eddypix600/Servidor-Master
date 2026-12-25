// ── 8.9.4 · Guarda-chuvas: tipos (forma), tamanhos (raio) e valores ──────────────────────────
// Antes havia um só guarda-chuva genérico. Agora há uma loja em cada cidade e 10 modelos
// diferentes, com copa, cor, tamanho e preço próprios. Este módulo é puro (sem three.js nem
// React) para o motor, o painel da loja e os testes partilharem as mesmas regras.

/** Formas de copa: cada uma tem geometria própria no motor (engine.ts → buildUmbrella). */
export const UMBRELLA_SHAPES = ["dome", "compact", "pagoda", "square", "bubble", "golf"];

export const UMBRELLAS = [
  { id: "plastico", name: "Plástico de esquina", icon: "☂️", price: 0, shape: "dome", radius: 0.72, height: 3.12, colors: [0xef4444], stick: 0x334155, glow: 0, desc: "O que todos têm. Tapa a cabeça e pouco mais." },
  { id: "dobravel", name: "Dobrável de bolso", icon: "🌂", price: 18, shape: "compact", radius: 0.66, height: 3.06, colors: [0x3b82f6], stick: 0x1f2937, glow: 0, desc: "Cabe na mochila. Apanha menos chuva do que promete." },
  { id: "classico", name: "Clássico de rua", icon: "☂️", price: 38, shape: "dome", radius: 0.92, height: 3.16, colors: [0x111827], stick: 0x78350f, glow: 0, desc: "Preto, madeira, para sempre. O guarda-chuva a sério." },
  { id: "transparente", name: "Transparente", icon: "🫧", price: 62, shape: "bubble", radius: 0.88, height: 3.14, colors: [0xdbeafe], stick: 0x94a3b8, glow: 0, desc: "Vê-se por cima da copa. Bom para atravessar a cidade." },
  { id: "listrado", name: "Listrado de feira", icon: "🎨", price: 78, shape: "dome", radius: 0.98, height: 3.18, colors: [0xef4444, 0xfde68a, 0x22c55e, 0x3b82f6, 0xf97316, 0xa855f7], stick: 0x78350f, glow: 0, desc: "Seis painéis, seis cores. Ninguém fica indiferente." },
  { id: "pagode", name: "Pagode de bambu", icon: "⛩️", price: 112, shape: "pagoda", radius: 1.02, height: 3.24, colors: [0xdc2626, 0xf59e0b], stick: 0x78350f, glow: 0, desc: "Dois andares de copa, feito à mão em bambu." },
  { id: "praia", name: "Praia XL", icon: "🏖️", price: 148, shape: "square", radius: 1.42, height: 3.26, colors: [0x22c55e, 0xfde68a, 0x3b82f6, 0xf97316], stick: 0x334155, glow: 0, desc: "Quadrado e enorme. Leva três pessoas de uma vez." },
  { id: "golfe", name: "Golfe de prova", icon: "⛳", price: 205, shape: "golf", radius: 1.62, height: 3.3, colors: [0xf8fafc, 0x1e293b], stick: 0x111827, glow: 0, desc: "O maior que se vende. Cobre uma mesa de esplanada." },
  { id: "neon", name: "Neon de Neon", icon: "🕶️", price: 268, shape: "bubble", radius: 1.06, height: 3.2, colors: [0x22d3ee], stick: 0x0f172a, glow: 0x22d3ee, desc: "Copa em plástico com luz própria. Brilha na chuva." },
  { id: "imperial", name: "Imperial", icon: "👑", price: 460, shape: "pagoda", radius: 1.28, height: 3.28, colors: [0xfacc15, 0x1c1917], stick: 0x7c2d12, glow: 0xf59e0b, desc: "Ouro e cetim. Quem o abre, manda na rua." },
];

/** 8.9.4 — as personagens do jogo são estilizadas (adulto ≈ 3 m). A copa é desenhada 35% maior
 *  do que o raio nominal para ficar proporcional ao corpo; a loja mostra já este valor. */
export const UMBRELLA_VISUAL_SCALE = 1.35;

/** O guarda-chuva que toda a gente tem à nascença. */
export const STARTER_UMBRELLA = "plastico";

/** Um modelo pelo id (nunca devolve nada vazio: cai no de plástico). */
export function umbrellaById(id) {
  return UMBRELLAS.find((u) => u.id === id) ?? UMBRELLAS.find((u) => u.id === STARTER_UMBRELLA);
}

/** Rótulo de tamanho derivado do raio — a loja mostra sempre esta escala. */
export function sizeOf(u) {
  const r = u.radius * UMBRELLA_VISUAL_SCALE;
  const label = r < 1.05 ? "Pequeno" : r < 1.35 ? "Médio" : r < 1.7 ? "Grande" : r < 2.1 ? "Muito grande" : "Gigante";
  return { label, meters: `${(r * 2).toFixed(1)} m` };
}

/** Quantas pessoas cabem debaixo da copa (informativo, para a loja). */
export function coverOf(u) {
  const r = u.radius * UMBRELLA_VISUAL_SCALE;
  const area = Math.PI * r * r;
  if (area < 1.8) return "1 pessoa";
  if (area < 2.8) return "1 pessoa (bem tapada)";
  if (area < 4.2) return "2 pessoas";
  if (area < 7) return "3 pessoas";
  return "4 pessoas";
}

/** Nome da forma, para a loja. */
export function shapeName(shape) {
  return { dome: "Cúpula", compact: "Compacta", pagoda: "Pagode", square: "Quadrada", bubble: "Bolha", golf: "Chapéu-de-sol" }[shape] ?? shape;
}

/** Estado inicial/limpo: o de plástico vem com a personagem; o resto compra-se na loja. */
export function newUmbrellaState() {
  return { owned: [STARTER_UMBRELLA], equipped: STARTER_UMBRELLA };
}

/** Completa o que falta num save antigo (sem guarda-chuvas, com ids inválidos, etc.). */
export function sanitizeUmbrellaState(input) {
  const base = newUmbrellaState();
  const raw = input && typeof input === "object" ? input : {};
  const owned = Array.isArray(raw.owned) ? raw.owned.filter((id) => typeof id === "string" && UMBRELLAS.some((u) => u.id === id)) : [];
  const state = { owned: Array.from(new Set([STARTER_UMBRELLA, ...owned])), equipped: typeof raw.equipped === "string" ? raw.equipped : base.equipped };
  if (!state.owned.includes(state.equipped)) state.equipped = STARTER_UMBRELLA;
  return state;
}

/** Compra: devolve o novo estado e o preço, ou o motivo de recusa. Puro (testável). */
export function buyUmbrella(state, id, money) {
  const u = UMBRELLAS.find((x) => x.id === id);
  if (!u) return { ok: false, error: "Esse guarda-chuva não existe." };
  if (state.owned.includes(id)) return { ok: false, error: "Já tens esse guarda-chuva." };
  if (money < u.price) return { ok: false, error: `Faltam $${u.price - money} para o ${u.name}.` };
  return { ok: true, state: { owned: [...state.owned, id], equipped: id }, price: u.price };
}

/** Equipar um guarda-chuva que se possui (null se não for nosso). */
export function equipUmbrella(state, id) {
  if (!state.owned.includes(id)) return null;
  return { ...state, equipped: id };
}

/** Modelo para um NPC: estável por semente, com os baratos muito mais frequentes. */
export function npcUmbrellaId(seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  const r = Math.abs(h % 1000) / 1000;
  if (r < 0.34) return "plastico";
  if (r < 0.52) return "dobravel";
  if (r < 0.72) return "classico";
  if (r < 0.8) return "transparente";
  if (r < 0.88) return "listrado";
  if (r < 0.93) return "pagode";
  if (r < 0.96) return "praia";
  if (r < 0.98) return "golfe";
  if (r < 0.995) return "neon";
  return "imperial";
}
