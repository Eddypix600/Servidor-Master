// Aparência dos personagens (jogador + NPCs). O corpo 3D é o mesmo para todos (ver components/city/character.ts);
// aqui ficam os dados: roupas, físico, cores, presets das referências e geração de variantes.
import { ACCESSORIES, ACC_COUNT, ACC_SLOT, accSlotOf, isAccessory } from "./accessories.mjs";
export { ACCESSORIES };
export type Gender = "m" | "f";
export type Look = {
  bottomQuality?:number; shoeQuality?:number; hatQuality?:number; accessoryQuality?:number; height?:number; quality?: number; shoeStyle?: number;
  shoulderWidth?:number; shoulderHeight?:number;
  gender: Gender; skin: number; hair: number; hairColor: string;
  top: string; bottom: string; shoes: string; accessory: number;
  // 9.2.0: vários acessórios ao mesmo tempo. `accs` são os estilos vestidos (um por zona) e `accQ`
  // guarda a qualidade de cada estilo (0 essencial · 1 superior · 2 atelier), indexada pelo estilo.
  accs?: number[]; accQ?: number[];
  outfit: number;    // índice em OUTFITS
  build: number;     // 0 magro · 1 normal · 2 robusto
  accent: string;    // cor secundária da roupa (mangas, avental, gravata, mochila...)
  legs: number;      // 0 normais · 1 largas · 2 calções · 3 saia
  headwear: number;  // índice em HEADWEAR
  hat: string;       // cor do chapéu/boné/gorro
  armGap: number;    // espaçamento dos braços ao corpo: 0 colados · 2 normal · 4 bem afastados
  legGap: number;    // espaçamento entre as pernas: 0 juntas · 2 normal · 4 bem afastadas
  gold?: boolean;    // 9.9.9i: perfil GOLD — coroa dourada visível a todos no online (viaja no look)
  dono?: boolean;    // 9.9.9j: distintivo 👑 DONO — só sobrevive se o passe GOLD for do criador
  rare?: string;     // 9.9.9i: skin rara equipada (RaraId do pacote Wayne) — substitui a roupa
  rareCor?: string;  // 9.9.9i: variante de cor da skin rara
};
export const GAP_LEVELS = ["Junto", "Pouco", "Normal", "Largo", "Muito largo"];
export const DEFAULT_GAP = 2;

export const SKIN_TONES = ["#f6d7c3", "#ecc19c", "#d9a273", "#b97c50", "#8d5a3a", "#5e3b26", "#dc8b50", "#b8693a"];
export const HAIR_STYLES: Record<Gender, string[]> = {
  m: ["Curto", "Cacheado", "Espetado", "Raspado", "Desgrenhado", "Careca", "Médio", "Mullet", "Afro", "Rastas", "Ondas", "Coque alto", "Risca ao lado", "Juba", "Undercut", "Pompadour", "Longo atado", "Rastas longas"],
  f: ["Longo", "Rabo de cavalo", "Coque", "Curto", "Tranças", "Franja", "Longo ondulado", "Trança dupla", "Pixie", "Coque duplo", "Cacheado volumoso", "Franja comprida", "Rabo alto", "Trança lateral", "Cacheado curto", "Trança coroa", "Ondas ao vento", "Coque desfeito"],
};
export const HAIR_COLORS = ["#1b1b1b", "#4a2f1b", "#8b5a2b", "#d4a017", "#c2410c", "#9ca3af", "#7c3aed", "#2563eb"];
export const TOP_COLORS = ["#ef4444", "#f97316", "#facc15", "#22c55e", "#06b6d4", "#3b82f6", "#8b5cf6", "#ec4899", "#f8fafc", "#475569", "#111827", "#92400e"];
export const BOTTOM_COLORS = ["#1e293b", "#263247", "#3f3a35", "#4b5563", "#1d4ed8", "#7f1d1d", "#166534", "#f1f5f9", "#92400e", "#0f172a", "#6d3fb0"];
export const SHOE_COLORS = ["#111827", "#f8fafc", "#b91c1c", "#1d4ed8", "#92400e", "#facc15", "#ec4899", "#8a8a92"];
export const ACCENT_COLORS = ["#f8fafc", "#111827", "#1d4ed8", "#b91c1c", "#facc15", "#22c55e", "#8b5cf6", "#ec4899", "#475569", "#92400e"];
export const HAT_COLORS = ["#111827", "#f8fafc", "#b91c1c", "#1d4ed8", "#facc15", "#22c55e", "#1e2f6b", "#d9b45a"];

export const OUTFITS = ["Capuz", "Camisola de manga", "T-shirt", "Crop top", "Polo", "Moletom bicolor", "Polícia", "Avental", "Macacão", "Entregador", "Cardigã", "Estudante", "Jaleco", "Fato", "Chef",
  "Sobretudo", "Capa de herói", "Armadura de placas", "Blusão de couro", "Túnica de mercador", "Fato espacial", "Fato de mergulhador", "Roupão de combate"];
export const SHOE_STYLES = ["Sapatilhas", "Botas", "Sapatos clássicos", "Cano alto"];
export const BUILDS = ["Magro", "Normal", "Robusto"];
export const LEG_STYLES = ["Normais", "Largas", "Calções", "Saia"];
export const HEADWEAR = ["Nenhum", "Boné", "Boné ao contrário", "Gorro", "Boné de polícia", "Capacete", "Chapéu de chef", "Chapéu de palha"];
export { ACC_SLOT, accSlotOf, isAccessory };
export type Accessory = { style: number; tier: number };
/** Acessórios vestidos, um por zona, prontos a desenhar. Aceita também o formato antigo (`accessory`). */
export function accList(look: Look): Accessory[] {
  const seen = new Set<string>(); const out: Accessory[] = [];
  const tierOf = (style: number) => {
    const t = Array.isArray(look.accQ) ? look.accQ[style] : look.accessoryQuality ?? 0;
    return t === 2 ? 2 : t === 1 ? 1 : 0;
  };
  const push = (style: number) => {
    if (!isAccessory(style)) return; const zone = accSlotOf(style);
    if (seen.has(zone)) return; seen.add(zone);
    out.push({ style, tier: tierOf(style) });
  };
  const list = Array.isArray(look.accs) ? look.accs : [];
  for (const style of list) push(style);
  if (!out.length) push(look.accessory);
  return out;
}
/** Escreve a lista de acessórios no look, mantendo `accessory` (primeiro) por compatibilidade. */
export function setAccList(look: Look, styles: number[]): Look {
  const clean: number[] = []; const zones = new Set<string>();
  for (const style of styles) { if (!isAccessory(style)) continue; const zone = accSlotOf(style); if (zones.has(zone)) continue; zones.add(zone); clean.push(style); }
  const accQ = Array.isArray(look.accQ) ? [...look.accQ] : [];
  return { ...look, accs: clean, accQ, accessory: clean[0] ?? 0 };
}

const OUTFIT_COUNT = OUTFITS.length;
// Roupas cujas cores o jogador pode escolher livremente ao gerar variantes (as restantes são uniformes).
const FREE_COLOR_OUTFITS = new Set([0, 1, 2, 3, 4, 5, 10]);

export const defaultLook = (gender: Gender = "m"): Look => gender === "m"
  ? { gender, skin: 6, hair: 0, hairColor: HAIR_COLORS[0], top: TOP_COLORS[5], accent: ACCENT_COLORS[0], bottom: BOTTOM_COLORS[0], shoes: SHOE_COLORS[1], accessory: 0, accs: [], accQ: [], outfit: 2, build: 1, legs: 0, headwear: 0, hat: HAT_COLORS[0], armGap: DEFAULT_GAP, legGap: DEFAULT_GAP }
  : { gender, skin: 6, hair: 1, hairColor: HAIR_COLORS[0], top: TOP_COLORS[7], accent: "#1b2a52", bottom: BOTTOM_COLORS[10], shoes: SHOE_COLORS[6], accessory: 4, accs: [4], accQ: [], outfit: 3, build: 1, legs: 1, headwear: 0, hat: HAT_COLORS[0], armGap: DEFAULT_GAP, legGap: DEFAULT_GAP };

// ---- presets: as 12 personagens da referência + 3 extras com o mesmo corpo ----
export type LookPreset = { name: string; look: Look };
const L = (p: Partial<Look> & { gender: Gender }): Look => ({ ...defaultLook(p.gender), ...p });
export const PRESETS: LookPreset[] = [
  { name: "Capuz preto", look: L({ gender: "m", hair: 1, outfit: 0, top: "#16161b", accent: "#f5f5f5", bottom: "#101014", legs: 1, shoes: "#8a8a92" }) },
  { name: "Boné vermelho", look: L({ gender: "m", hair: 0, outfit: 1, top: "#d42a2f", accent: "#7a2a30", bottom: "#23439c", shoes: "#c9262e", headwear: 2, hat: "#c9262e" }) },
  { name: "Casual branco", look: L({ gender: "m", hair: 2, outfit: 2, top: "#f1f1f5", bottom: "#17171c", shoes: "#f4f4f4", build: 0 }) },
  { name: "Rosa urbana", look: L({ gender: "f", hair: 1, outfit: 3, top: "#ee5fb0", accent: "#1b2a52", bottom: "#6a3aa6", legs: 1, shoes: "#ec4899", accessory: 4 }) },
  { name: "Seguro de óculos", look: L({ gender: "m", skin: 7, hair: 3, outfit: 4, top: "#2f7d3a", accent: "#f5f5f5", bottom: "#17171c", shoes: "#f4f4f4", accessory: 1, build: 2 }) },
  { name: "Moletom azul", look: L({ gender: "m", hair: 0, outfit: 5, top: "#2c4aa6", accent: "#e9e9ef", bottom: "#17171c", shoes: "#2c4aa6", headwear: 3, hat: "#1e2f6b", build: 2 }) },
  { name: "Polícia", look: L({ gender: "m", hair: 0, outfit: 6, top: "#1f4fc4", accent: "#d9a21b", bottom: "#151a3a", shoes: "#0e0e12", headwear: 4, hat: "#14245a" }) },
  { name: "Atendente", look: L({ gender: "m", hair: 0, outfit: 7, top: "#f3f3f6", accent: "#25232b", bottom: "#6b4a3a", shoes: "#1b1b20", headwear: 1, hat: "#1c1c21" }) },
  { name: "Mecânico", look: L({ gender: "m", hair: 0, outfit: 8, top: "#2b3a66", accent: "#2d52c4", bottom: "#2d52c4", shoes: "#7a4a25", headwear: 1, hat: "#2c4fb0" }) },
  { name: "Entregador", look: L({ gender: "m", skin: 7, hair: 0, outfit: 9, top: "#d42a2f", accent: "#c9262e", bottom: "#151518", shoes: "#c9262e", headwear: 2, hat: "#c9262e" }) },
  { name: "Vovó", look: L({ gender: "f", hair: 2, hairColor: "#9a9aa6", outfit: 10, top: "#7a4fb3", accent: "#d8c9bd", bottom: "#26263a", legs: 3, shoes: "#5a3a28", accessory: 2 }) },
  { name: "Estudante", look: L({ gender: "m", hair: 4, outfit: 11, top: "#f3f3f6", accent: "#d42a2f", bottom: "#1e2347", shoes: "#3c4b8f", accessory: 2 }) },
  { name: "Médica", look: L({ gender: "f", hair: 3, outfit: 12, top: "#f3f6f8", accent: "#2bb5b0", bottom: "#2bb5b0", shoes: "#f8fafc" }) },
  { name: "Executivo", look: L({ gender: "m", hair: 0, outfit: 13, top: "#26283a", accent: "#f3f3f6", bottom: "#26283a", shoes: "#111827" }) },
  { name: "Chef", look: L({ gender: "m", hair: 0, outfit: 14, top: "#fafafa", accent: "#262633", bottom: "#3a3f4f", shoes: "#1b1b20", headwear: 6, hat: "#fafafa" }) },
];

// ---- validação (jogador/servidor/localStorage) ----
const HEX = /^#[0-9a-fA-F]{6}$/;
const int = (v: unknown, max: number, fallback: number) => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v < max ? v : fallback);
const hex = (v: unknown, fallback: string) => (typeof v === "string" && HEX.test(v) ? v : fallback);
export function sanitizeLook(raw: unknown): Look | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>; const gender: Gender = r.gender === "f" ? "f" : "m"; const d = defaultLook(gender);
  const legacy = r.outfit === undefined; // skins guardadas antes desta versão
  let hair = int(r.hair, HAIR_STYLES[gender].length, d.hair); let headwear = int(r.headwear, HEADWEAR.length, 0); let accessory = int(r.accessory, ACC_COUNT, 0);
  if (legacy) {
    if (gender === "m") { const old = typeof r.hair === "number" ? r.hair : 0; hair = [0, 3, 2, 0, 5][old] ?? 0; if (old === 3) headwear = 1; }
    if (r.accessory === 2) { accessory = 0; headwear = 7; } else if (r.accessory === 3) accessory = 0;
  }
  // 9.2.0: lista de acessórios (vários ao mesmo tempo, um por zona) + qualidade por estilo.
  const accQ: number[] = new Array(ACC_COUNT).fill(0);
  const rawQ = Array.isArray(r.accQ) ? (r.accQ as unknown[]) : [];
  for (let i = 0; i < ACC_COUNT; i++) accQ[i] = int(rawQ[i], 3, 0);
  const accs: number[] = [];
  if (Array.isArray(r.accs)) for (const v of r.accs as unknown[]) { if (!isAccessory(v)) continue; const style = v as number; if (accs.some((a) => accSlotOf(a) === accSlotOf(style))) continue; accs.push(style); }
  if (!accs.length && accessory > 0) accs.push(accessory);
  if (accessory > 0 && accQ[accessory] === 0) accQ[accessory] = int(r.accessoryQuality, 3, 0);
  return {
    shoulderWidth:int(r.shoulderWidth,5,2),shoulderHeight:int(r.shoulderHeight,5,2),bottomQuality:int(r.bottomQuality,3,0),shoeQuality:int(r.shoeQuality,3,0),hatQuality:int(r.hatQuality,3,0),accessoryQuality:int(r.accessoryQuality,3,0),height:int(r.height,3,1),quality:int(r.quality,3,0),shoeStyle:int(r.shoeStyle,4,0),
    gender, skin: int(r.skin, SKIN_TONES.length, d.skin), hair, hairColor: hex(r.hairColor, d.hairColor),
    top: hex(r.top, d.top), bottom: hex(r.bottom, d.bottom), shoes: hex(r.shoes, d.shoes), accessory, accs, accQ,
    outfit: int(r.outfit, OUTFIT_COUNT, d.outfit), build: int(r.build, BUILDS.length, 1), accent: hex(r.accent, d.accent),
    legs: int(r.legs, LEG_STYLES.length, legacy ? (gender === "f" ? 3 : 0) : d.legs), headwear, hat: hex(r.hat, d.hat),
    armGap: int(r.armGap, GAP_LEVELS.length, DEFAULT_GAP), legGap: int(r.legGap, GAP_LEVELS.length, DEFAULT_GAP),
    ...(r.gold === true ? { gold: true } : {}), // 9.9.9i: marca GOLD viaja com o look (coroa remota)
  ...(r.dono === true ? { dono: true } : {}), // 9.9.9j: DONO — o servidor só mantém se o passe for do criador
    ...(typeof r.rare === "string" && r.rare.length <= 24 ? { rare: r.rare } : {}),         // skin rara viaja no look
    ...(typeof r.rareCor === "string" && r.rareCor.length <= 16 ? { rareCor: r.rareCor } : {}),
  };
}

// ---- variantes ----
const rnd = (seed: number) => { let s = (seed * 2654435761) >>> 0; return () => { s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0; return (s >>> 0) / 4294967296; }; };
const darken = (c: string, k: number) => { const n = parseInt(c.slice(1), 16); const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, "0"); return `#${f(n >> 16)}${f((n >> 8) & 255)}${f(n & 255)}`; };
/** Variante de um look: mantém a roupa (e o uniforme), muda pele, cabelo, físico, acessórios e — nas roupas livres — as cores. Determinística para a mesma seed. */
export function variantOf(base: Look, seed: number): Look {
  const r = rnd(seed + 1); const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)];
  const f = base.gender === "f";
  const out: Look = { ...base, skin: Math.floor(r() * SKIN_TONES.length), hair: Math.floor(r() * HAIR_STYLES[base.gender].length), hairColor: pick(HAIR_COLORS), build: Math.floor(r() * 3) };
  if (base.outfit === 11 || base.outfit === 6) out.hair = f ? pick([0, 1, 2, 3, 5]) : pick([0, 3, 4]);
  if (base.headwear !== 0 && base.outfit !== 6) out.hair = base.hair; // com chapéu fixo mantém o penteado
  if (FREE_COLOR_OUTFITS.has(base.outfit)) {
    out.top = pick(TOP_COLORS); out.bottom = pick(BOTTOM_COLORS); out.shoes = pick(SHOE_COLORS); out.accent = base.outfit === 1 ? darken(out.top, 0.62) : pick(ACCENT_COLORS);
    if (base.headwear !== 0) out.hat = pick(HAT_COLORS);
    if (base.outfit === 10) { out.accent = pick(["#d8c9bd", "#f1f5f9", "#fbcfe8", "#e0e7ff"]); }
    if (base.outfit === 5) out.accent = pick(["#e9e9ef", "#fde68a", "#fecaca", "#bfdbfe"]);
    out.legs = pick(f ? [0, 1, 2, 3] : [0, 0, 1, 2]);
    if (base.outfit !== 4 && r() < 0.35) out.headwear = pick([0, 1, 2, 3]);
    if (out.headwear === 0) out.hat = base.hat;
    out.accessory = pick([0, 0, 1, 2, f ? 4 : 3]);
  } else {
    if (base.outfit !== 11) out.accessory = pick([0, 0, 0, 1, 2]);
    if (base.outfit === 11) out.accent = pick(["#d42a2f", "#1d4ed8", "#16a34a", "#7c3aed"]);
    if (base.outfit === 12) { out.accent = pick(["#2bb5b0", "#3b82f6", "#22c55e", "#8b5cf6"]); out.bottom = out.accent; }
    if (base.outfit === 7) out.accent = pick(["#25232b", "#7c2d12", "#14532d", "#1e3a8a"]);
  }
  // variante usa um acessório de cada vez (o guarda-roupa é que decide as combinações do jogador)
  out.accs = isAccessory(out.accessory) ? [out.accessory] : []; out.accQ = [];
  return out;
}
export function randomLook(): Look {
  const base = PRESETS[Math.floor(Math.random() * PRESETS.length)].look;
  return variantOf(base, Math.floor(Math.random() * 1e9));
}

// ---- guardar / carregar (navegador) ----
const KEY_CURRENT = "city_look"; const KEY_SLOTS = "city_looks";
export type LookSlot = { name: string; look: Look };
export function loadLook(): Look | null { try { return sanitizeLook(JSON.parse(localStorage.getItem(KEY_CURRENT) ?? "null")); } catch { return null; } }
export function saveLook(look: Look) { try { localStorage.setItem(KEY_CURRENT, JSON.stringify(look)); } catch { /* ignore */ } }
export function loadSlots(): LookSlot[] {
  try { const raw = JSON.parse(localStorage.getItem(KEY_SLOTS) ?? "[]"); if (!Array.isArray(raw)) return []; return raw.flatMap((x: { name?: unknown; look?: unknown }) => { const look = sanitizeLook(x?.look); return look && typeof x?.name === "string" ? [{ name: x.name.slice(0, 16), look }] : []; }).slice(0, 8); } catch { return []; }
}
export function saveSlot(name: string, look: Look): LookSlot[] {
  const clean = name.trim().slice(0, 16) || "Skin"; const slots = loadSlots().filter((s) => s.name !== clean); slots.unshift({ name: clean, look }); const out = slots.slice(0, 8);
  try { localStorage.setItem(KEY_SLOTS, JSON.stringify(out)); } catch { /* ignore */ } return out;
}
export function deleteSlot(name: string): LookSlot[] {
  const out = loadSlots().filter((s) => s.name !== name); try { localStorage.setItem(KEY_SLOTS, JSON.stringify(out)); } catch { /* ignore */ } return out;
}
