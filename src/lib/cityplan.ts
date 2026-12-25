// Mapa 2x2 (v5.5): cada cidade passa de 1 área (200×200 m) para 4 áreas (400×400 m).
// A área original fica num dos quadrantes (as coordenadas dela são só deslocadas) e as outras 3 são geradas aqui,
// com ruas contínuas, quarteirões, edifícios alinhados à rua com margem de passeio, estacionamentos e mobiliário urbano.
import type { CityDef, CityId, HouseDef, Landmark, Lot, Place, PlaceKind, RoadDef } from "./world";
import { CITY_ROADS as ROADS_DATA, CITY_TRAFFIC as TRAFFIC_DATA, WORLD_HALF as WH } from "./map-roads.mjs";

export type QuadId = "NW" | "NE" | "SW" | "SE";
export const QUAD_IDS: QuadId[] = ["NW", "NE", "SW", "SE"];
export const WORLD_HALF: number = WH;
export const MAP_REV = 2;
const QC: Record<QuadId, { x: number; z: number }> = { NW: { x: -100, z: -100 }, NE: { x: 100, z: -100 }, SW: { x: -100, z: 100 }, SE: { x: 100, z: 100 } };
/** Quadrante onde vive a área original de cada cidade. */
export const ORIGIN_QUAD: Record<CityId, QuadId> = { caos: "NW", porto: "SW", serra: "NW", neon: "NW" };
/** Deslocamento aplicado às coordenadas antigas (saves e posições de jogadores antes da v5.5 usam o sistema antigo). */
export const originOffset = (id: CityId) => QC[ORIGIN_QUAD[id]];
export const quadOf = (x: number, z: number): QuadId => (z < 0 ? (x < 0 ? "NW" : "NE") : x < 0 ? "SW" : "SE");

// ---- medidas de rua (todas em metros) ----
/** Largura do passeio: 3 m de estacionamento + 2,4 m livres para peões. */
export const SIDEWALK = 5.4;
/** Distância do asfalto à fachada: passeio + 1 m de relva/canteiro. */
export const ROAD_GAP = 7.4;
const SIDE_GAP = 5; // folga mínima entre edifícios vizinhos na mesma fila

// ---- ruas: uma grelha contínua por cidade (src/lib/map-roads.mjs, partilhada com o servidor) ----
export const CITY_ROADS = ROADS_DATA as Record<CityId, RoadDef[]>;
export const CITY_TRAFFIC = TRAFFIC_DATA as Record<CityId, number>;

// ---- catálogo de edifícios para as áreas novas ----
type Spec = { id: string; name: string; icon: string; kind: PlaceKind; w: number; d: number; h: number; color: number };
const S = (id: string, name: string, icon: string, kind: PlaceKind, w: number, d: number, h: number, color: number): Spec => ({ id, name, icon, kind, w, d, h, color });
type QuadPlan = { name: string; rows: Spec[]; features?: Spec[]; houses?: number; apts?: boolean; lots: { plots: number; houses: number } };
type CityPlan = Partial<Record<QuadId, QuadPlan>>;
const HOUSE_COLORS: [number, number][] = [[0xf5d0c5, 0x9a3412], [0xe7e5c4, 0x7c2d12], [0xd6e4cf, 0x365314], [0xc7d2fe, 0x3730a3], [0xfde68a, 0x92400e], [0xbae6fd, 0x1e3a8a], [0xe9d5ff, 0x581c87], [0xfecaca, 0x7f1d1d]];

export const PLANS: Record<CityId, CityPlan> = {
  caos: {
    NE: { name: "Distrito Industrial", lots: { plots: 3, houses: 2 }, rows: [
      S("c2_fabrica", "Metalúrgica Ferro-Velho", "🏭", "factory", 18, 12, 11, 0x9ca3af), S("c2_armazem", "Armazém Central", "📦", "factory", 16, 11, 8, 0xa8a29e),
      S("c2_garagem", "Oficina Pneu Rápido", "🔧", "garage", 12, 9, 5, 0xfb923c), S("c2_mercado", "Supermercado Preço Certo", "🛒", "market", 16, 10, 6, 0x86efac),
      S("c2_banco", "Banco Industrial", "🏦", "bank", 12, 10, 12, 0xfde68a), S("c2_restaurante", "Cantina do Operário", "🍽️", "restaurant", 11, 8, 6, 0xfdba74),
      S("c2_posto", "Posto Rota 66", "⛽", "gas", 11, 7, 4.5, 0xef4444), S("c2_academia", "Academia Músculo", "🏋️", "gym", 12, 10, 6, 0xfca5a5),
      S("c2_escritorio", "Torre Logística", "🏢", "office", 11, 11, 20, 0x7dd3fc), S("c2_ferramentas", "Casa das Ferramentas", "🛠️", "homestore", 14, 10, 7, 0xfcd34d), S("c2_escola", "Escola Técnica Industrial", "🏫", "school", 15, 11, 8, 0xfbbf24), S("c2_cinema", "Cine Operário", "🎬", "cinema", 14, 10, 9, 0xa5b4fc), S("c2_pensao", "Pensão do Operário", "🛏️", "inn", 13, 10, 8, 0xfcd9a8), S("c2_clube", "Clube dos Trabalhadores", "🪩", "club", 12, 9, 7, 0xe879f9)], features: [S("c2_lago", "Lagoa do Distrito", "🎣", "lake", 24, 16, 0.2, 0x38bdf8)] },
    SW: { name: "Bairro dos Estudantes", lots: { plots: 3, houses: 3 }, houses: 7, rows: [
      S("c3_escola", "Colégio do Caos", "🏫", "school", 16, 12, 8, 0xfbbf24), S("c3_cinema", "Cine Aurora", "🎬", "cinema", 14, 10, 9, 0xa5b4fc),
      S("c3_arcade", "Arcade Pixel", "🕹️", "arcade", 12, 10, 8, 0xc084fc), S("c3_restaurante", "Pizzaria Bella", "🍕", "restaurant", 11, 8, 6, 0xfdba74),
      S("c3_mercado", "Mercearia da Esquina", "🛒", "market", 13, 9, 5, 0x86efac), S("c3_tech", "Laboratório Tech", "💻", "tech", 14, 11, 16, 0x60a5fa),
      S("c3_clube", "Clube Universitário", "🪩", "club", 13, 10, 7, 0xe879f9),
      S("c3_ginasio", "Pavilhão Desportivo", "🏋️", "gym", 15, 11, 8, 0xfca5a5), S("c3_biblioteca", "Biblioteca Municipal", "📚", "school", 14, 10, 8, 0xfde68a), S("c3_banco", "Banco Estudantil", "🏦", "bank", 12, 9, 10, 0xfde68a), S("c3_saude", "Posto de Saúde Sul", "🏥", "hospital", 12, 9, 7, 0xffffff), S("c3_gas", "Posto Campus", "⛽", "gas", 11, 7, 4.5, 0xef4444)], features: [S("c3_parque", "Parque dos Estudantes", "🌳", "park", 26, 20, 0.3, 0x4ade80)] },
    SE: { name: "Centro Financeiro e Lazer", lots: { plots: 4, houses: 2 }, rows: [
      S("c4_bolsa", "Torre Financeira", "📈", "stock", 12, 12, 26, 0x6ee7b7), S("c4_hotel", "Hotel Grande Caos", "🏨", "hotel", 16, 12, 22, 0xfbcfe8),
      S("c4_cassino", "Cassino Rei do Caos", "🎰", "casino", 15, 12, 12, 0xfca5a5), S("c4_prefeitura", "Tribunal e Cartório", "🏛️", "townhall", 14, 11, 12, 0xe7e5e4),
      S("c4_hospital", "Clínica Santa Luzia", "🏥", "hospital", 14, 11, 10, 0xffffff), S("c4_escritorio", "Centro Empresarial", "🏢", "office", 14, 12, 24, 0x93c5fd),
      S("c4_restaurante", "Restaurante Vista Alta", "🍽️", "restaurant", 12, 9, 7, 0xfdba74), S("c4_stand", "Stand Premium", "🚘", "dealer", 15, 9, 5.5, 0x60a5fa),
      S("c4_cinema", "Multiplex Caos", "🎬", "cinema", 15, 11, 10, 0xa5b4fc), S("c4_academia", "Fit Center", "🏋️", "gym", 12, 10, 7, 0xfca5a5), S("c4_obs", "Observatório Celeste", "🔭", "observatory", 9, 9, 14, 0xe2e8f0), S("c4_mercado", "Mercado Gourmet", "🛒", "market", 14, 9, 6, 0x86efac), S("c4_clube", "Clube Náutico", "🪩", "club", 13, 10, 8, 0xe879f9), S("c4_banco", "Banco do Centro", "🏦", "bank", 13, 10, 14, 0xfde68a)], features: [S("c4_praca", "Praça do Caos", "⛲", "park", 24, 20, 0.3, 0x4ade80), S("c4_lago", "Lago Dourado", "🎣", "lake", 22, 15, 0.2, 0x38bdf8)] },
  },
  porto: {
    NW: { name: "Colina Residencial", lots: { plots: 3, houses: 3 }, houses: 9, rows: [
      S("p2_escola", "Escola Náutica", "🏫", "school", 15, 12, 8, 0xfbbf24),
      S("p2_mercado", "Mercearia da Colina", "🛒", "market", 13, 9, 5, 0x86efac), S("p2_restaurante", "Tasca do Pescador", "🍽️", "restaurant", 11, 8, 6, 0xfdba74),
      S("p2_obs", "Observatório da Maré", "🔭", "observatory", 9, 9, 13, 0xe2e8f0), S("p2_clinica", "Posto Médico da Colina", "🏥", "hospital", 12, 9, 7, 0xffffff), S("p2_banco", "Caixa Económica", "🏦", "bank", 12, 9, 8, 0xfde68a), S("p2_posto", "Posto da Colina", "⛽", "gas", 11, 7, 4.5, 0xef4444), S("p2_gym", "Ginásio dos Marujos", "🏋️", "gym", 12, 10, 6, 0xfca5a5), S("p2_cinema", "Cine Farol", "🎬", "cinema", 13, 10, 8, 0xa5b4fc)], features: [S("p2_parque", "Jardim da Colina", "🌳", "park", 26, 20, 0.3, 0x4ade80), S("p2_lago", "Açude da Colina", "🎣", "lake", 20, 14, 0.2, 0x7dd3fc)] },
    NE: { name: "Zona Industrial Portuária", lots: { plots: 4, houses: 1 }, rows: [
      S("p3_fabrica", "Conserveira do Porto", "🏭", "factory", 18, 12, 10, 0x94a3b8), S("p3_armazem", "Armazém Frigorífico", "📦", "factory", 17, 11, 8, 0xa8a29e),
      S("p3_serracao", "Estaleiro Naval", "🪚", "sawmill", 16, 11, 7, 0xb45309), S("p3_garagem", "Oficina Naval", "🔧", "garage", 12, 9, 5, 0xf97316),
      S("p3_posto", "Posto da Estrada", "⛽", "gas", 11, 7, 4.5, 0xef4444), S("p3_banco", "Banco Comercial", "🏦", "bank", 12, 10, 10, 0xfde68a),
      S("p3_mercado", "Entreposto do Peixe", "🐟", "market", 15, 10, 6, 0x7dd3fc), S("p3_escritorio", "Agência Marítima", "🏢", "office", 12, 11, 16, 0x7dd3fc), S("p3_restaurante", "Cantina do Estivador", "🍽️", "restaurant", 11, 8, 6, 0xfdba74), S("p3_gym", "Ginásio do Estaleiro", "🏋️", "gym", 12, 10, 6, 0xfca5a5)], features: [S("p3_lago", "Tanque de Criação", "🎣", "lake", 24, 16, 0.2, 0x38bdf8)] },
    SE: { name: "Marginal e Turismo", lots: { plots: 4, houses: 2 }, rows: [
      S("p4_hotel", "Resort Praia Azul", "🏨", "hotel", 18, 13, 16, 0xfbcfe8), S("p4_cassino", "Casino da Marginal", "🎰", "casino", 14, 11, 10, 0xfca5a5),
      S("p4_restaurante", "Marisqueira do Cais", "🦞", "restaurant", 13, 9, 6, 0xfdba74), S("p4_clube", "Beach Club Maré", "🪩", "club", 14, 10, 7, 0xe879f9),
      S("p4_cinema", "Cine Esplanada", "🎬", "cinema", 14, 10, 9, 0xa5b4fc), S("p4_gym", "Academia Costa", "🏋️", "gym", 12, 10, 6, 0xfca5a5),
      S("p4_prefeitura", "Capitania do Porto", "🏛️", "townhall", 13, 10, 11, 0xe7e5e4), S("p4_stand", "Stand Marítimo", "🚘", "dealer", 14, 9, 5.5, 0x60a5fa), S("p4_escola", "Escola de Mergulho", "🏫", "school", 13, 10, 7, 0xfbbf24), S("p4_hospital", "Clínica Marítima", "🏥", "hospital", 13, 10, 8, 0xffffff), S("p4_mercado", "Mercado da Marginal", "🛒", "market", 14, 9, 5, 0x86efac)], features: [S("p4_praca", "Esplanada do Porto", "⛲", "park", 24, 18, 0.3, 0x4ade80)] },
  },
  serra: {
    NE: { name: "Vale das Minas", lots: { plots: 3, houses: 2 }, rows: [
      S("s2_mina", "Mina do Cobre", "⛏️", "mine", 15, 10, 6, 0x78716c), S("s2_serracao", "Serração do Vale", "🪚", "sawmill", 15, 10, 6, 0xb45309),
      S("s2_armazem", "Armazém de Minério", "📦", "factory", 15, 10, 7, 0xa8a29e), S("s2_mercado", "Venda do Mineiro", "🛒", "market", 12, 9, 5, 0x86efac),
      S("s2_garagem", "Oficina da Serra", "🔧", "garage", 11, 8, 5, 0xf97316), S("s2_banco", "Banco Rural", "🏦", "bank", 12, 9, 7, 0xfde68a), S("s2_restaurante", "Tasca do Mineiro", "🍽️", "restaurant", 11, 8, 6, 0xfdba74), S("s2_posto", "Posto do Vale", "⛽", "gas", 11, 7, 4.5, 0xef4444), S("s2_gym", "Ginásio do Vale", "🏋️", "gym", 12, 9, 6, 0xfca5a5)], features: [S("s2_lago", "Lago da Mina", "🎣", "lake", 24, 16, 0.2, 0x7dd3fc)] },
    SW: { name: "Quintas e Pomares", lots: { plots: 4, houses: 2 }, houses: 6, rows: [
      S("s3_fazenda", "Quinta dos Pomares", "🌾", "farm", 18, 12, 5, 0xdc9a6c), S("s3_mercado", "Mercado dos Produtores", "🛒", "market", 14, 10, 5, 0x86efac),
      S("s3_inn", "Pousada Lareira", "🛏️", "inn", 14, 10, 8, 0xfcd9a8), S("s3_escola", "Escola do Pinhal", "🏫", "school", 13, 10, 6, 0xfbbf24),
      S("s3_restaurante", "Restaurante Lenha", "🍽️", "restaurant", 11, 8, 6, 0xfdba74), S("s3_serracao", "Serração dos Pomares", "🪚", "sawmill", 14, 10, 6, 0xb45309), S("s3_banco", "Banco dos Produtores", "🏦", "bank", 12, 9, 7, 0xfde68a)], features: [S("s3_parque", "Prado das Cabras", "🌳", "park", 26, 20, 0.3, 0x4ade80)] },
    SE: { name: "Estância de Montanha", lots: { plots: 3, houses: 3 }, rows: [
      S("s4_hotel", "Estância Alpina", "🏨", "hotel", 16, 12, 12, 0xfbcfe8), S("s4_obs", "Telescópio do Cume", "🔭", "observatory", 9, 9, 14, 0xe2e8f0),
      S("s4_clube", "Taverna da Neve", "🪩", "club", 12, 9, 7, 0xe879f9), S("s4_gym", "Ginásio de Montanha", "🏋️", "gym", 12, 10, 6, 0xfca5a5),
      S("s4_hospital", "Hospital da Serra", "🏥", "hospital", 13, 10, 8, 0xffffff), S("s4_cinema", "Cine Pinhal", "🎬", "cinema", 13, 10, 8, 0xa5b4fc), S("s4_mercado", "Mercado da Estância", "🛒", "market", 13, 9, 5, 0x86efac), S("s4_restaurante", "Chalé do Queijo", "🍽️", "restaurant", 11, 8, 6, 0xfdba74), S("s4_banco", "Banco da Estância", "🏦", "bank", 12, 9, 8, 0xfde68a)], features: [S("s4_lago", "Lago Espelho", "🎣", "lake", 26, 18, 0.2, 0x7dd3fc), S("s4_parque", "Parque do Pinhal", "🌳", "park", 22, 18, 0.3, 0x4ade80)] },
  },
  neon: {
    NE: { name: "Distrito Financeiro", lots: { plots: 3, houses: 1 }, apts: true, houses: 3, rows: [
      S("n2_bolsa", "Torre Quantum", "📈", "stock", 14, 12, 34, 0x34d399), S("n2_banco", "Banco Horizonte", "🏦", "bank", 13, 11, 24, 0xfde68a),
      S("n2_escritorio", "Torre Zenith", "🏢", "office", 13, 12, 32, 0x7dd3fc), S("n2_tech", "Data Center Nexus", "💻", "tech", 15, 12, 20, 0x60a5fa),
      S("n2_hotel", "Hotel Platinum", "🏨", "hotel", 15, 12, 30, 0xfbcfe8), S("n2_restaurante", "Sky Dining", "🍽️", "restaurant", 12, 9, 8, 0xfdba74),
      S("n2_prefeitura", "Tribunal Neon", "🏛️", "townhall", 14, 11, 18, 0xe7e5e4), S("n2_mall", "Galeria Cristal", "🛍️", "market", 18, 12, 12, 0xfda4af), S("n2_clube", "Lounge Ouro", "🪩", "club", 13, 10, 10, 0xe879f9), S("n2_gym", "Fitness Skyline", "🏋️", "gym", 13, 10, 10, 0xfca5a5), S("n2_cinema", "Cine Skyline", "🎬", "cinema", 14, 10, 12, 0xa5b4fc)], features: [S("n2_praca", "Plaza Holográfica", "⛲", "park", 24, 18, 0.3, 0x4ade80)] },
    SW: { name: "Distrito da Noite", lots: { plots: 3, houses: 2 }, apts: true, houses: 3, rows: [
      S("n3_clube", "Clube Eclipse", "🪩", "club", 15, 11, 9, 0xe879f9), S("n3_cassino", "Casino Lótus", "🎰", "casino", 16, 12, 15, 0xf87171),
      S("n3_cinema", "Cinema Holo", "🎬", "cinema", 15, 11, 11, 0xa5b4fc), S("n3_arcade", "Arcade Cyber", "🕹️", "arcade", 13, 10, 9, 0xc084fc),
      S("n3_restaurante", "Ramen Neon", "🍜", "restaurant", 11, 8, 6, 0xfdba74), S("n3_gym", "Ginásio Pulse", "🏋️", "gym", 13, 10, 8, 0xfca5a5),
      S("n3_mercado", "Conveniência 24h", "🛒", "market", 13, 9, 6, 0x86efac), S("n3_hotel", "Hotel Cápsula", "🏨", "hotel", 14, 11, 20, 0xfbcfe8), S("n3_banco", "Banco Néon Sul", "🏦", "bank", 13, 10, 14, 0xfde68a), S("n3_escola", "Academia de Artes", "🏫", "school", 14, 11, 10, 0xfbbf24), S("n3_tech", "Fábrica de Robôs", "💻", "tech", 14, 11, 16, 0x60a5fa)], features: [S("n3_parque", "Jardim Néon", "🌳", "park", 22, 18, 0.3, 0x4ade80)] },
    SE: { name: "Campus e Estádio", lots: { plots: 4, houses: 2 }, apts: true, houses: 2, rows: [
      S("n4_estadio", "Arena Titan", "🏟️", "stadium", 24, 18, 14, 0xc4b5fd), S("n4_escola", "Instituto de Robótica", "🏫", "school", 16, 12, 10, 0xfbbf24),
      S("n4_hospital", "Hospital Quantum", "🏥", "hospital", 14, 11, 14, 0xffffff), S("n4_tech", "Laboratório IA", "💻", "tech", 14, 12, 24, 0x60a5fa),
      S("n4_stand", "Stand Futuro", "🚘", "dealer", 15, 9, 5.5, 0x60a5fa), S("n4_gym", "Dojo Neon", "🏋️", "gym", 12, 10, 7, 0xfca5a5),
      S("n4_restaurante", "Cantina Universitária", "🍽️", "restaurant", 12, 9, 6, 0xfdba74), S("n4_mercado", "Shopping Campus", "🛍️", "market", 16, 11, 9, 0xfda4af), S("n4_hotel", "Residência Universitária", "🏨", "hotel", 14, 11, 18, 0xfbcfe8), S("n4_banco", "Banco do Campus", "🏦", "bank", 12, 10, 12, 0xfde68a)], features: [S("n4_parque", "Parque do Campus", "🌳", "park", 24, 18, 0.3, 0x4ade80)] },
  },
};

// ---- marcos (landmarks) decorativos: ligados a um local gerado ----
const LANDMARKS: Record<CityId, { type: Landmark["type"]; near: string; dx: number; dz: number }[]> = {
  caos: [{ type: "ferris", near: "c4_praca", dx: 0, dz: 0 }, { type: "statue", near: "c3_parque", dx: 0, dz: 0 }],
  porto: [{ type: "crane", near: "p3_serracao", dx: 17, dz: 2 }, { type: "crane", near: "p3_fabrica", dx: -19, dz: 3 }, { type: "statue", near: "p4_praca", dx: 0, dz: 0 }],
  serra: [{ type: "windmill", near: "s3_fazenda", dx: 16, dz: -2 }, { type: "statue", near: "s3_parque", dx: 0, dz: 0 }],
  neon: [{ type: "billboard", near: "n2_praca", dx: 0, dz: -12 }, { type: "billboard", near: "n3_parque", dx: 0, dz: -11 }, { type: "ferris", near: "n4_parque", dx: 0, dz: 0 }],
};

// ---- utilitários ----
const roadEdge = (r: RoadDef) => ({ lo: r.at - r.w / 2, hi: r.at + r.w / 2 });
type Block = { x0: number; x1: number; z0: number; z1: number; southRoad: RoadDef | null; q: QuadId };
type Box = { x: number; z: number; w: number; d: number };
const hit = (a: Box, b: Box, gap = 0) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 + gap && Math.abs(a.z - b.z) < (a.d + b.d) / 2 + gap;
const hash = (s: string) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };


// ---- 8.8 · Loja de mochilas: uma por cidade, no primeiro espaço vazio livre ----
const BACKPACK_SHOP: Record<CityId, { name: string; color: number }> = {
  caos: { name: "Mochilas & Bagagens", color: 0xd6b98b },
  porto: { name: "Mochilas da Marginal", color: 0xa9c1c9 },
  serra: { name: "Mochilas da Serra", color: 0x9fb08a },
  neon: { name: "Mochilas Neon", color: 0xb3a0d8 },
};
export const BACKPACK_SHOP_SIZE = { w: 11, d: 8.5, h: 5.4 };

/**
 * Procura o espaço vazio mais perto do centro da cidade e devolve o edifício da loja de mochilas.
 * Respeita ruas (margem ROAD_GAP), edifícios, casas, terrenos, lagos e o ponto de nascimento.
 */
export function placeBackpackShop(city: CityDef, blocks: Block[], taken: Box[], water: Box[]): Place | null {
  const size = BACKPACK_SHOP_SIZE;
  const meta = BACKPACK_SHOP[city.id];
  const dist = (b: Block) => Math.hypot((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2);
  const ordered = blocks.filter((b) => b.southRoad).sort((a, b) => dist(a) - dist(b) || a.x0 - b.x0 || a.z0 - b.z0);
  for (const b of ordered) {
    const usable = b.x1 - b.x0 - 2 * ROAD_GAP, depth = b.z1 - b.z0 - 2 * ROAD_GAP;
    if (usable < size.w + 2 || depth < size.d + 2) continue;
    for (let z = b.z1 - ROAD_GAP - size.d / 2; z >= b.z0 + ROAD_GAP + size.d / 2; z -= 2.5) {
      for (let x = b.x0 + ROAD_GAP + size.w / 2; x <= b.x1 - ROAD_GAP - size.w / 2; x += 2.5) {
        const box = { x, z, w: size.w, d: size.d };
        if (Math.hypot(x - city.spawn.x, z - city.spawn.z) < 18) continue;
        if (taken.some((t) => hit(t, box, 4))) continue;
        if (water.some((w) => hit(w, box, 1))) continue;
        return { id: `${city.id}_mochilas88`, name: meta.name, icon: "🎒", kind: "backpacks", x, z, w: size.w, d: size.d, h: size.h, color: meta.color };
      }
    }
  }
  return null;
}

/** Blocos: o espaço (asfalto a asfalto) entre ruas consecutivas, dentro de cada quadrante. */
export function blocksOf(roads: RoadDef[]): Block[] {
  const vs = roads.filter((r) => r.dir === "v").sort((a, b) => a.at - b.at), hs = roads.filter((r) => r.dir === "h").sort((a, b) => a.at - b.at);
  const xs: { lo: number; hi: number }[] = []; let prevX = -WORLD_HALF;
  for (const v of vs) { const e = roadEdge(v); xs.push({ lo: prevX, hi: e.lo }); prevX = e.hi; } xs.push({ lo: prevX, hi: WORLD_HALF });
  const zs: { lo: number; hi: number; south: RoadDef | null }[] = []; let prevZ = -WORLD_HALF;
  for (const h of hs) { const e = roadEdge(h); zs.push({ lo: prevZ, hi: e.lo, south: h }); prevZ = e.hi; } zs.push({ lo: prevZ, hi: WORLD_HALF, south: null });
  const out: Block[] = [];
  for (const z of zs) for (const x of xs) out.push({ x0: x.lo, x1: x.hi, z0: z.lo, z1: z.hi, southRoad: z.south, q: quadOf((x.lo + x.hi) / 2, (z.lo + z.hi) / 2) });
  return out;
}

const blockArea = (b: Block) => (b.x1 - b.x0) * (b.z1 - b.z0);
const qBlocks = (blocks: Block[], q: QuadId) => blocks.filter((b) => b.q === q && b.x1 - b.x0 >= 2 * ROAD_GAP + 9 && b.z1 - b.z0 >= 2 * ROAD_GAP + 9)
  .sort((a, b) => blockArea(b) - blockArea(a) || a.x0 - b.x0 || a.z0 - b.z0);

/**
 * Desloca a área original para o seu quadrante, aplica a grelha nova e gera as outras 3 áreas (edifícios em fila
 * virados para a rua, casas, baús e marcos). Com `genLots` devolve também os terrenos/casas novos (usado para criar o lots.json).
 */
export function expandCity(city: CityDef, originalLots: Lot[], genLots = false, lotsAreFinal = true): Lot[] {
  const id = city.id; const off = originOffset(id); const oq = ORIGIN_QUAD[id];
  const mv = <T extends { x: number; z: number }>(o: T) => { o.x += off.x; o.z += off.z; return o; };
  city.places.forEach(mv); city.houses.forEach(mv); city.chests.forEach(mv); city.water.forEach(mv); city.piers.forEach(mv); mv(city.spawn);
  const lots = originalLots.map((l) => ({ ...l })); if (!lotsAreFinal) lots.forEach(mv);
  city.half = WORLD_HALF; city.roads = CITY_ROADS[id].map((r) => ({ ...r })); city.landmarks = [];
  if (id === "porto") city.water = [{ x: 0, z: 184, w: 440, d: 44 }]; // o mar ocupa toda a margem sul
  const plan = PLANS[id]; const blocks = blocksOf(city.roads);
  const taken: Box[] = [...city.places.filter((p) => (p.solid ?? p.h > 1)), ...city.houses, ...city.water].map((b) => ({ x: b.x, z: b.z, w: b.w, d: b.d }));
  const newLots: Lot[] = [];

  for (const q of QUAD_IDS) {
    const qp = plan[q]; if (q === oq || !qp) continue;
    const qb = qBlocks(blocks, q);
    const queue = qp.rows.filter(Boolean); const feats = (qp.features ?? []).filter(Boolean);
    let houseCount = qp.houses ?? 0; let plots = qp.lots.plots, hl = qp.lots.houses;
    const backRooms: { b: Block; z0: number; z1: number }[] = [];
    for (const b of qb) {
      if (!b.southRoad) continue;
      const rowZ = b.z1 - ROAD_GAP; const depth = b.z1 - b.z0 - 2 * ROAD_GAP; const usable = b.x1 - b.x0 - 2 * ROAD_GAP;
      const chosen: Spec[] = []; let used = 0; let maxD = 0; let skipped = 0;
      while (queue.length && skipped <= queue.length) {
        const nx = queue[0];
        if (nx.d > depth || nx.w > usable || used + nx.w + (chosen.length ? SIDE_GAP : 0) > usable) { queue.push(queue.shift()!); skipped++; continue; }
        chosen.push(queue.shift()!); used += nx.w + (chosen.length > 1 ? SIDE_GAP : 0); maxD = Math.max(maxD, nx.d); skipped = 0;
        if (chosen.length >= 6) break;
      }
      if (chosen.length) {
        const total = chosen.reduce((s2, i) => s2 + i.w, 0);
        const gap = chosen.length > 1 ? Math.min(14, (usable - total) / (chosen.length - 1)) : 0;
        let cx = b.x0 + ROAD_GAP + (usable - (total + gap * (chosen.length - 1))) / 2;
        for (const it of chosen) {
          const x = cx + it.w / 2, z = rowZ - it.d / 2; cx += it.w + gap; taken.push({ x, z, w: it.w, d: it.d });
          city.places.push({ id: it.id, name: it.name, icon: it.icon, kind: it.kind, x, z, w: it.w, d: it.d, h: it.h, color: it.color, solid: it.kind === "lake" ? true : undefined });
        }
      }
      // zona de trás da fila: espaços abertos (parque/lago), casas em fila e, depois, terrenos
      const backZ1 = chosen.length ? rowZ - maxD - 6 : rowZ; const backD = backZ1 - (b.z0 + ROAD_GAP);
      if (backD >= 12 && usable >= 14) {
        backRooms.push({ b, z0: b.z0 + ROAD_GAP, z1: backZ1 });
        const ft = feats.findIndex((f) => f.w <= usable && f.d <= backD);
        if (ft >= 0) {
          const f = feats.splice(ft, 1)[0]; const x = (b.x0 + b.x1) / 2, z = backZ1 - f.d / 2 - (backD - f.d) / 2;
          taken.push({ x, z, w: f.w, d: f.d });
          city.places.push({ id: f.id, name: f.name, icon: f.icon, kind: f.kind, x, z, w: f.w, d: f.d, h: f.h, color: f.color, solid: f.kind === "lake" ? true : undefined });
          backRooms.pop();
        } else if (houseCount > 0 && backD >= 18) {
          const apt = !!qp.apts; const hw = apt ? 10 : 7; const n = Math.min(houseCount, Math.max(1, Math.floor(usable / (hw + 7))), 4);
          for (let i = 0; i < n; i++) {
            const [col, roof] = HOUSE_COLORS[Math.floor(hash(`${id}${q}${houseCount}`) * HOUSE_COLORS.length)];
            const x = b.x0 + ROAD_GAP + (usable / n) * (i + 0.5), z = backZ1 - hw / 2;
            const hs: HouseDef = { id: `${id}_${q}_casa${houseCount}`, x, z, w: hw, d: hw, h: apt ? 18 : 4.6, color: col, roof, apt };
            city.houses.push(hs); taken.push({ x, z, w: hw, d: hw }); houseCount--;
          }
          backRooms.pop();
        }
      }
    }
    // baús escondidos: nos cantos de dois blocos (afastados das ruas)
    qb.filter((b) => b.z1 - b.z0 > 40).slice(0, 2).forEach((b, i) => city.chests.push({ id: `${id}_${q}_bau${i + 1}`, x: b.x0 + ROAD_GAP + 2.5, z: b.z0 + ROAD_GAP + 2.5 }));

  }

  // ---- vestir os quarteirões: casas/prédios em fila virados para a rua e jardins nos espaços livres (todas as áreas) ----
  for (const l of [...lots, ...newLots]) taken.push({ x: l.x, z: l.z, w: 10, d: 10 });
  const water = city.water.map((w) => ({ x: w.x, z: w.z, w: w.w + 6, d: w.d + 6 }));
  let rowN = 0;
  for (const b of blocks) {
    if (!b.southRoad) continue;
    const usable = b.x1 - b.x0 - 2 * ROAD_GAP, depth = b.z1 - b.z0 - 2 * ROAD_GAP;
    if (usable < 14 || depth < 12) continue;
    if (hash(`${id}${b.x0}${b.z0}r`) < 0.62) {
      const apt = id === "neon"; const hw = apt ? 10 : 7; const gap = apt ? 6 : 5.5;
      const n = Math.min(5, Math.floor((usable + gap) / (hw + gap)));
      for (let i = 0; i < n; i++) {
        const x = b.x0 + ROAD_GAP + (usable / n) * (i + 0.5), z = b.z1 - ROAD_GAP - hw / 2 - (apt ? 0 : 2.8);
        const box = { x, z, w: hw, d: hw };
        if (taken.some((t) => hit(t, box, 3)) || water.some((w) => hit(w, box, 0))) continue;
        const k = hash(`${id}${rowN}c`); const [col, roof] = HOUSE_COLORS[Math.floor(k * HOUSE_COLORS.length)];
        city.houses.push({ id: `${id}_r${rowN++}`, x, z, w: hw, d: hw, h: apt ? 16 + Math.floor(hash(`${id}${rowN}h`) * 18) : 4.6, color: col, roof, apt });
        taken.push(box);
      }
    }
    if (hash(`${id}${b.x0}${b.z0}g`) < 0.65) {
      const gw = Math.min(22, usable), gd = Math.min(15, depth - 2); let done = false;
      for (let z = b.z0 + ROAD_GAP + gd / 2; z <= b.z1 - ROAD_GAP - gd / 2 && !done; z += 3) for (let dx = 0; dx <= (usable - gw) && !done; dx += 4) {
        const box = { x: b.x0 + ROAD_GAP + gw / 2 + dx, z, w: gw, d: gd };
        if (gw < 12 || gd < 10 || taken.some((t) => hit(t, box, 3)) || water.some((w) => hit(w, box, 0))) continue;
        city.landmarks!.push({ type: "garden", x: box.x, z: box.z, w: gw, d: gd }); taken.push(box); done = true;
      }
    }
  }
  if (genLots) {
    // terrenos e casas à venda nas áreas novas (a seguir ao vestir, nos espaços livres de cada quarteirão)
    for (const q of QUAD_IDS) {
      const qp = plan[q]; if (q === oq || !qp) continue;
      let plots = qp.lots.plots, hl = qp.lots.houses, n = 0;
      for (const b of qBlocks(blocks, q)) {
        const usable = b.x1 - b.x0 - 2 * ROAD_GAP;
        for (let z = b.z0 + ROAD_GAP + 5; z <= b.z1 - ROAD_GAP - 9 && (plots > 0 || hl > 0); z += 5) for (let x = b.x0 + ROAD_GAP + 5; x <= b.x1 - ROAD_GAP - 5 && (plots > 0 || hl > 0); x += 5) {
          if (usable < 12) break;
          if (taken.some((t) => hit(t, { x, z: z + 2, w: 10, d: 14 }, 2.5)) || city.water.some((w) => hit(w, { x, z, w: 10, d: 10 }, 2))) continue;
          const kind: "house" | "plot" = hl > 0 && (plots === 0 || n % 2 === 1) ? "house" : "plot"; n++;
          if (kind === "house") hl--; else plots--;
          const sample = originalLots.find((l) => l.kind === kind && l.city === id);
          const idx = originalLots.filter((l) => l.kind === kind && l.city === id).length + newLots.filter((l) => l.kind === kind).length + 1;
          const r = hash(`${id}${kind}${idx}`);
          const price = kind === "house" ? Math.round(((sample?.price ?? 3500) * (1.2 + r * 0.9)) / 100) * 100 : Math.round(((sample?.price ?? 10000) * (1.1 + r * 1.2)) / 500) * 500;
          newLots.push({ kind, id: kind === "house" ? `casa_${id}_${idx}` : `terreno_${id}_${idx}`, city: id, name: kind === "house" ? `Casa ${qp.name.split(" ")[0]} ${idx}` : `Terreno ${idx} · ${city.name}`, icon: kind === "house" ? "🏡" : "🟫", x, z, price, income: 0, color: sample?.color ?? 0x9aa0a6 });
          taken.push({ x, z, w: 10, d: 10 });
        }
      }
    }
  }
  if (id === "porto") {
    // o mar ocupa toda a margem sul das duas áreas inferiores
    city.piers.push({ x: 130, z: 175, w: 6, d: 30 }, { x: 160, z: 162, w: 12, d: 6 });
    city.places.push({ id: "p_praia2", name: "Praia do Sul", icon: "🏖️", kind: "beach", x: 100, z: 159, w: 44, d: 6, h: 0.1, color: 0xfde68a });
    city.places.push({ id: "p_cais2", name: "Cais Turístico", icon: "⛵", kind: "pier", x: 130, z: 175, w: 6, d: 30, h: 0.3, color: 0x92400e });
  }
  for (const m of LANDMARKS[id]) { const p = city.places.find((q2) => q2.id === m.near); if (p) city.landmarks!.push({ type: m.type, x: p.x + m.dx, z: p.z + m.dz }); }
  // 8.8: a loja de mochilas ocupa o primeiro espaço vazio que sirva, em cada cidade.
  if (!city.places.some((p) => p.kind === "backpacks")) {
    const shop = placeBackpackShop(city, blocks, taken, water);
    if (shop) city.places.push(shop);
  }
  city.marketIds = Array.from(new Set([...city.marketIds, ...city.places.filter((p) => p.kind === "market").map((p) => p.id)]));
  return genLots ? [...lots, ...newLots] : lots;
}
