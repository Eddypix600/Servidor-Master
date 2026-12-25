// 🎪 Feira da Serra — espaço de lazer e turismo na Vila Serra.
// Área: quadrado entre o Cine Pinhal (norte), o Hospital da Serra (leste) e os terrenos 15/18 (sul).
// Conceito (decisões do utilizador, 40 perguntas): bancadas mistas, shows23h-4h, relíquias,
// roleta diária, arrendamento de bancada por dia, turistas das 4 cidades, missões + conquistas.
import { earnedMoney } from "./economy-difficulty.mjs";
import { season } from "./calendar999.mjs";

/** Geometria da feira no mundo (borda externa — a via de contorno fica por fora). */
export const FEIRA = Object.freeze({
  id: "feira_serra",
  name: "Feira da Serra",
  icon: "🎪",
  city: "serra",
  // bloco vazio SE: x(50,150) z(60,150) — 4 quarteirões sem estradas no centro
  x0: 50, x1: 150, z0: 60, z1: 150,
  get x() { return (this.x0 + this.x1) / 2; },
  get z() { return (this.z0 + this.z1) / 2; },
  get w() { return this.x1 - this.x0; },
  get d() { return this.z1 - this.z0; },
});

/** Produtos nativos da serra (comida, artesanato, bebidas) — preço misto (barato/premium). */
export const NATIVOS = Object.freeze([
  // 🧀 Comida da serra (barata)
  { id: "queijo_serra",   icon: "🧀", name: "Queijo da Serra",        kind: "comida",     price: 18,  fx: { hunger: 22 } },
  { id: "mel_pinhal",     icon: "🍯", name: "Mel do Pinhal",          kind: "comida",     price: 15,  fx: { hunger: 14, fun: 4 } },
  { id: "pao_rustico",    icon: "🥖", name: "Pão Rústico",            kind: "comida",     price: 8,   fx: { hunger: 18 } },
  { id: "castanhas",      icon: "🌰", name: "Castanhas Assadas",      kind: "comida",     price: 12,  fx: { hunger: 16, energy: 4 } },
  { id: "compota_castanha", icon: "🫙", name: "Compota de Castanha",  kind: "comida",     price: 14,  fx: { hunger: 12, fun: 6 } },
  { id: "enchidos",       icon: "🌭", name: "Enchidos da Serra",      kind: "comida",     price: 22,  fx: { hunger: 26 } },
  { id: "sopa_caldo",    icon: "🍲", name: "Sopa de Caldo",          kind: "comida",     price: 16,  fx: { hunger: 20, energy: 3 } },
  // 🍷 Bebidas alcoólicas da serra
  { id: "vinho_serra",    icon: "🍷", name: "Vinho da Serra",         kind: "bebida",     price: 26,  fx: { fun: 10, hunger: 4 } },
  { id: "licor_castanha", icon: "🥃", name: "Licor de Castanha",      kind: "bebida",     price: 30,  fx: { fun: 14, energy: 3 } },
  { id: "cerveja_art",    icon: "🍺", name: "Cerveja Artesanal",      kind: "bebida",     price: 20,  fx: { fun: 9, hunger: 3 } },
  // 🍵 Bebidas sem álcool
  { id: "cha_serra",      icon: "🍵", name: "Chá da Serra",           kind: "bebida",     price: 7,   fx: { energy: 8, fun: 3 } },
  { id: "sumo_castanha",  icon: "🧃", name: "Sumo de Castanha",       kind: "bebida",     price: 9,   fx: { hunger: 6, energy: 6 } },
  { id: "agua_fonte",     icon: "💧", name: "Água da Fonte",          kind: "bebida",     price: 3,   fx: { energy: 5 } },
  // 🎨 Artesanato local (premium)
  { id: "cesto_palha",    icon: "🧺", name: "Cesto de Palha",         kind: "artesanato", price: 45,  fx: { fun: 8 } },
  { id: "vela_oleo",      icon: "🕯️", name: "Vela de Óleo",           kind: "artesanato", price: 38,  fx: { fun: 7, energy: 2 } },
  { id: "ceramica",       icon: "🏺", name: "Cerâmica da Serra",      kind: "artesanato", price: 60,  fx: { fun: 12 } },
  { id: "tapete_lana",    icon: "🧶", name: "Tapete de Lã",           kind: "artesanato", price: 85,  fx: { fun: 15 } },
  { id: "entala_madeira", icon: "🪵", name: "Entalhe em Madeira",     kind: "artesanato", price: 70,  fx: { fun: 13 } },
  { id: "coroa_flores",   icon: "💐", name: "Coroa de Flores",        kind: "artesanato", price: 35,  fx: { fun: 11 } },
  // 🌱 Plantas
  { id: "muda_pinheiro",  icon: "🌲", name: "Muda de Pinheiro",       kind: "planta",     price: 25,  fx: { fun: 6 } },
  { id: "buceta_vaselina", icon: "🪴", name: "Planta de Interior",    kind: "planta",     price: 20,  fx: { fun: 5 } },
]);

// 🌱 Sementes da serra (9.9.9n — categoria nova)
export const SEMENTES = Object.freeze([
  { id: "semente_tomate",   icon: "🍅", name: "Sementes de Tomate",   kind: "semente", price: 12, fx: { fun: 4 } },
  { id: "semente_cenoura",  icon: "🥕", name: "Sementes de Cenoura",  kind: "semente", price: 10, fx: { hunger: 4 } },
  { id: "semente_abobora",  icon: "🎃", name: "Sementes de Abóbora",  kind: "semente", price: 14, fx: { energy: 4, fun: 4 } },
  { id: "semente_mirtilo",  icon: "🫐", name: "Sementes de Mirtilo",  kind: "semente", price: 18, fx: { health: 5, fun: 5 } },
  { id: "semente_pinheiro", icon: "🌲", name: "Sementes de Pinheiro", kind: "semente", price: 9,  fx: { fun: 3 } },
]);

// 🧶 Roupas de lã (9.9.9n — categoria nova)
export const ROUPAS_LA = Object.freeze([
  { id: "camisola_la", icon: "🧥", name: "Camisola de Lã", kind: "roupa", price: 65, fx: { fun: 10, health: 3 } },
  { id: "cachecol_la", icon: "🧣", name: "Cachecol de Lã", kind: "roupa", price: 38, fx: { fun: 8 } },
  { id: "gorro_la",    icon: "🎿", name: "Gorro de Lã",    kind: "roupa", price: 32, fx: { fun: 7 }, season: "inverno" },
  { id: "meias_la",    icon: "🧦", name: "Meias de Lã",    kind: "roupa", price: 22, fx: { fun: 5 } },
  { id: "casaco_la",   icon: "🥼", name: "Casaco de Lã",   kind: "roupa", price: 95, fx: { fun: 14, health: 4 } },
  { id: "luvas_la",    icon: "🧤", name: "Luvas de Lã",    kind: "roupa", price: 28, fx: { fun: 6 }, season: "inverno" },
]);

// 📜 Receitas tradicionais (9.9.9n — categoria nova)
export const RECEITAS = Object.freeze([
  { id: "receita_queijo",  icon: "📜", name: "Receita do Queijo Curado", kind: "receita", price: 45, fx: { fun: 12 } },
  { id: "receita_compota", icon: "🫙", name: "Receita da Compota",       kind: "receita", price: 35, fx: { fun: 10 } },
  { id: "receita_licor",   icon: "🍶", name: "Receita do Licor de Castanha", kind: "receita", price: 40, fx: { fun: 11 } },
  { id: "receita_sopa",    icon: "🍲", name: "Receita da Sopa da Serra", kind: "receita", price: 30, fx: { fun: 9, hunger: 8 } },
]);

// ☀️❄️ Produtos de estação (9.9.9n — só aparecem no inverno/verão, via season())
export const SAZONAIS_VERAO = Object.freeze([
  { id: "sumo_morango",   icon: "🍓", name: "Sumo de Morango",      kind: "bebida", price: 11, fx: { hunger: 8, energy: 8 }, season: "verao" },
  { id: "melancia_fatia", icon: "🍉", name: "Fatia de Melancia",    kind: "comida", price: 9,  fx: { hunger: 14, energy: 5 }, season: "verao" },
  { id: "gelado_melao",   icon: "🍦", name: "Gelado de Melão",      kind: "comida", price: 12, fx: { fun: 10, energy: 4 }, season: "verao" },
]);
export const SAZONAIS_INVERNO = Object.freeze([
  { id: "chocolate_quente", icon: "🍫", name: "Chocolate Quente",    kind: "bebida", price: 12, fx: { energy: 10, fun: 6 }, season: "inverno" },
  { id: "castanhas_mel",    icon: "🌰", name: "Castanhas com Mel",   kind: "comida", price: 13, fx: { hunger: 16, energy: 6 }, season: "inverno" },
  { id: "sopa_cebola",      icon: "🧅", name: "Sopa de Cebola",      kind: "comida", price: 13, fx: { hunger: 18, energy: 4 }, season: "inverno" },
]);

/** Relíquias da serra — itens raros exclusivos da feira. */
export const RELIQUIAS = Object.freeze([
  { id: "reliquia_minerio", icon: "⛏️", name: "Minério Lendário",      price: 220, fx: { fun: 25, energy: 10 } },
  { id: "reliquia_bandeira", icon: "🚩", name: "Bandeira da Estância", price: 180, fx: { fun: 30 } },
  { id: "reliquia_livro",   icon: "📖", name: "Crónicas da Serra",     price: 200, fx: { fun: 22, health: 5 } },
  { id: "reliquia_moeda",   icon: "🪙", name: "Moeda Antiga",          price: 260, fx: { fun: 18, energy: 8 } },
  { id: "reliquia_sino",    icon: "🔔", name: "Sino da Feira",         price: 300, fx: { fun: 35 } },
  { id: "reliquia_mapa",    icon: "🗺️", name: "Mapa do Tesouro",       price: 240, fx: { fun: 20, energy: 12 } },
]);

/** 👑 Relíquia LENDÁRIA secreta — só do passaporte (30 carimbos). Nunca está à venda. */
export const RELIQUIA_LENDARIA = Object.freeze({ id: "reliquia_coroa", icon: "👑", name: "Coroa da Serra", price: 1000, fx: { fun: 60, energy: 20, health: 10 } });

/** Vendedor itinerante — produtos de fora (muda todos os dias). */
export const PRODUTOS_FORA = Object.freeze([
  { id: "fora_peixe",     icon: "🐟", name: "Bacalhau do Porto",   price: 34, fx: { hunger: 30 } },
  { id: "fora_tecido",    icon: "🧵", name: "Tecido Neon",         price: 55, fx: { fun: 14 } },
  { id: "fora_cafe",      icon: "☕", name: "Café do Caos",        price: 16, fx: { energy: 14, fun: 4 } },
  { id: "fora_brinquedo", icon: "🧸", name: "Brinquedo do Caos",   price: 42, fx: { fun: 18 } },
  { id: "fora_perfume",   icon: "🌸", name: "Perfume do Porto",    price: 48, fx: { fun: 12, health: 3 } },
  { id: "fora_chip",      icon: "💾", name: "Chip Neon",           price: 65, fx: { fun: 16, energy: 6 } },
  { id: "fora_mel_porto", icon: "🐝", name: "Mel do Porto",        price: 19, fx: { hunger: 10, fun: 5 } },
  { id: "fora_livraria",  icon: "📚", name: "Livro Raro",          price: 75, fx: { fun: 20 } },
]);

/** Catálogo completo da feira (nativos + relíquias + fora). */
export function feiraCatalog() {
  return [...NATIVOS, ...SEMENTES, ...ROUPAS_LA, ...RECEITAS, ...SAZONAIS_VERAO, ...SAZONAIS_INVERNO, ...RELIQUIAS, ...PRODUTOS_FORA];
}

/** Procura um produto do catálogo por id (inclui a relíquia lendária). */
export function produtoPorId(pid) {
  return feiraCatalog().find((x) => x.id === pid) ?? (pid === RELIQUIA_LENDARIA.id ? RELIQUIA_LENDARIA : undefined);
}

/** O produto tem restrição de estação e estamos nela? */
export function emEstacao(prod, day) {
  return !prod?.season || prod.season === season(day);
}

/** Produtos de época de hoje (só inverno/verão — 9.9.9n). */
export function produtosSazonais(day) {
  const s = season(day);
  return [...SAZONAIS_VERAO, ...SAZONAIS_INVERNO, ...ROUPAS_LA].filter((x) => x.season === s);
}

/** Preço automático de venda (bancada do jogador / entre jogadores): catálogo +15%. */
export function precoAutomatico(pid) {
  const pr = produtoPorId(pid);
  return pr ? Math.max(1, Math.round(pr.price * 1.15)) : 12;
}

/** Banca temática que vende este produto (para carimbos do passaporte). */
export function bancaDoProduto(pid) {
  return BANCAS_TEMA.find((b) => b.produtos.includes(pid)) ?? null;
}

/** Produtos do vendedor itinerante do dia (rotação diária). */
export function itineranteDoDia(day) {
  const seed = Math.abs(Math.floor(day)) || 1;
  const out = [];
  for (let i = 0; i < 3; i++) out.push(PRODUTOS_FORA[(seed * 7 + i * 3) % PRODUTOS_FORA.length]);
  return out;
}

// ---------------------------------------------------------------- shows / palco
/** Shows ao vivo: das 23h às 4h (horário escolhido pelo utilizador). */
export const SHOW_START = 23;
export const SHOW_END = 4; // 4h da manhã (passa da meia-noite)

/** Está a decorrer um show agora? hourFloat = hora do dia 0..24. */
export function showAoVivo(hourFloat) {
  const h = ((hourFloat % 24) + 24) % 24;
  return h >= SHOW_START || h < SHOW_END;
}

/** Bandas da feira (rotação por dia). */
export const BANDAS = Object.freeze([
  { id: "gaita",   icon: "🪗", name: "Gaita do Vale",        style: "tradicional" },
  { id: "acordeao", icon: "🎹", name: "Acordeão da Serra",   style: "tradicional" },
  { id: "roda",    icon: "🎸", name: "Roda de Fogo",         style: "moderna" },
  { id: "estrelas", icon: "🌟", name: "Coral das Estrelas",  style: "noturna" },
  { id: "trovao",  icon: "🥁", name: "Trovão da Montanha",   style: "épica" },
  { id: "sinos",   icon: "🎐", name: "Sinos do Pinhal",      style: "suave" },
  { id: "rockneon", icon: "⚡", name: "Rock Neon",           style: "rock" },
  { id: "rapcaos",  icon: "🎤", name: "Rap do Caos",         style: "rap" },
  { id: "eletroporto", icon: "🎛️", name: "Eletrónica do Porto", style: "eletrónica" },
]);

export function bandaDoDia(day) {
  const seed = Math.abs(Math.floor(day)) || 1;
  return BANDAS[seed % BANDAS.length];
}

// ---------------------------------------------------------------- roleta diária
/** Prémios da roleta (1 rodada grátis por dia). */
export const ROLETA_PREMIOS = Object.freeze([
  { id: "dinheiro_50",  icon: "💵", label: "$50",        kind: "money", value: 50 },
  { id: "dinheiro_100", icon: "💵", label: "$100",       kind: "money", value: 100 },
  { id: "dinheiro_200", icon: "💰", label: "$200",       kind: "money", value: 200 },
  { id: "desconto_10",  icon: "🏷️", label: "−10% hoje",  kind: "discount", value: 0.1 },
  { id: "item_cha",     icon: "🍵", label: "Chá grátis",  kind: "item", itemId: "cha_serra" },
  { id: "item_mel",     icon: "🍯", label: "Mel grátis",  kind: "item", itemId: "mel_pinhal" },
  { id: "item_vinho",   icon: "🍷", label: "Vinho grátis", kind: "item", itemId: "vinho_serra" },
  { id: "reliquia",     icon: "✨", label: "Relíquia!",   kind: "relic" },
]);

/** Rotação da roleta por dia — a ordem dos prémios muda todos os dias. */
export function roletaDoDia(day) {
  const seed = Math.abs(Math.floor(day)) || 1;
  const arr = [...ROLETA_PREMIOS];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (seed * 13 + i * 7) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ---------------------------------------------------------------- arrendamento de bancada
/** Bancada por dia: paga só para vender nesse dia; produtos não vendidos voltam em dinheiro. */
export const BANCADA_CUSTO_DIA = 40; // taxa diária base (nível 1) da bancada do jogador
export const BANCADA_REFUND_MIN = 0.5;  // refund de sorte: o não vendido volta entre 50% e 120% (9.9.9n)
export const BANCADA_REFUND_MAX = 1.2;

/** 🧾 Bancada em 5 níveis (9.9.9n): mais cara = mais capacidade e mais vendas. */
export const BANCADA_NIVEIS = Object.freeze([
  { nivel: 1, nome: "Simples",        custo: 40,  capacidade: 10, multVendas: 1 },
  { nivel: 2, nome: "Com toldo",      custo: 90,  capacidade: 20, multVendas: 1.3 },
  { nivel: 3, nome: "Grande",         custo: 180, capacidade: 35, multVendas: 1.7 },
  { nivel: 4, nome: "Premium",        custo: 320, capacidade: 55, multVendas: 2.2 },
  { nivel: 5, nome: "Palácio da Feira", custo: 550, capacidade: 80, multVendas: 3 },
]);
export function bancadaNivel(n) {
  return BANCADA_NIVEIS[Math.max(0, Math.min(4, Math.floor(Number(n) || 1) - 1))];
}
/** 🧑‍🍳 Vendedor contratável (9.9.9n): salário diário, vende mesmo quando não estás. */
export const VENDEDOR_SALARIO_DIA = 35;

/** Hash determinístico 0..1 (mesmo resultado no cliente e servidor/testes). */
export function hash01(n) {
  let x = Math.imul(Math.floor(Math.abs(Number(n) || 0)) | 0, 0x9e3779b1);
  x ^= x >>> 16; x = Math.imul(x, 0x21f0aaad); x ^= x >>> 15; x = Math.imul(x, 0x735a2d97); x ^= x >>> 15;
  return (x >>> 0) / 4294967296;
}
function hashStr(s) { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }

/** Refund de sorte do dia: entre 50% e 120% do valor não vendido. */
export function refundRatioDia(day) {
  return BANCADA_REFUND_MIN + hash01(Math.floor(Math.abs(day) || 1) * 13 + 7) * (BANCADA_REFUND_MAX - BANCADA_REFUND_MIN);
}

/** Concorrência das bancas NPC hoje (0.7 fraca … 1.5 fortíssima — divide as vendas do jogador). */
export function concorrenciaDoDia(day) {
  return 0.7 + hash01(Math.floor(Math.abs(day) || 1) * 17 + 3) * 0.8;
}

/**
 * Resolve o fim do dia de uma bancada de jogador.
 * @param {{paid:number, sold:number, items:Record<string,number>}} stock - stock da bancada
 * @param {(productId:string)=>number} priceOf - preço de cada produto
 * @returns {{refund:number, message:string}} dinheiro que volta + mensagem
 */
export function fecharBancada(stock, priceOf, day = 1) {
  if (!stock || !stock.items) return { refund: 0, message: "" };
  const ratio = refundRatioDia(day);
  let refund = 0;
  let left = 0;
  for (const [pid, q] of Object.entries(stock.items)) {
    if (q > 0) { refund += Math.round(q * (priceOf(pid) ?? 0) * ratio); left += q; }
  }
  if (refund <= 0) return { refund: 0, message: "" };
  return { refund, ratio, message: left > 0 ? `🎪 Feira: bancada fechada — ${left} produto(s) devolvido(s) em $${refund} (${Math.round(ratio * 100)}% de sorte).` : "" };
}

// ---------------------------------------------------------------- artistas de rua
/** Artistas de rua que animam a feira (rotação). */
export const ARTISTAS = Object.freeze([
  { id: "malabarista", icon: "🤹", name: "Malabarista",       action: "Malabaristas com tochas!" },
  { id: "pintor_cara", icon: "🎨", name: "Pintor de Cara",    action: "Pintura facial grátis!" },
  { id: "historiador", icon: "🗣️", name: "Contador de Histórias", action: "Uma história da serra..." },
  { id: "mago",        icon: "🎩", name: "Mágico de Feira",   action: "Prestidigitação ao vivo!" },
  { id: "poeta",       icon: "📜", name: "Poeta",             action: "Versos sobre a serra!" },
]);

export function artistaDoDia(day) {
  const seed = Math.abs(Math.floor(day)) || 1;
  return ARTISTAS[seed % ARTISTAS.length];
}

// ---------------------------------------------------------------- cantinho infantil
export const INFANTIL = Object.freeze([
  { id: "baloes",    icon: "🎈", name: "Balões",        desc: "Balões de cores para as crianças." },
  { id: "pintura",   icon: "🖍️", name: "Pintura",       desc: "Desenhar e colorir à vontade." },
  { id: "brinquedos", icon: "🪀", name: "Brinquedos",    desc: "Brinquedos de feira para todas as idades." },
  { id: "pirata",    icon: "🏴", name: "Cofre do Pirata", desc: "Cofre com guloseimas (mini-jogo)." },
]);

// ---------------------------------------------------------------- economia / turismo
/** Empregos que a feira gera na cidade. */
export const EMPREGOS_FEIRA = Object.freeze([
  { id: "vendedor",   icon: "🧑‍🍳", name: "Vendedor(a) da Feira",  wage: 55 },
  { id: "seguranca",  icon: "💂", name: "Segurança da Feira",     wage: 60 },
  { id: "animador",   icon: "🎭", name: "Animador(a) de Feira",   wage: 58 },
  { id: "cozinheiro", icon: "👨‍🍳", name: "Cozinheiro(a) da Feira", wage: 62 },
  { id: "guia",       icon: "🧳", name: "Guia Turístico",         wage: 57 },
]);

/** Turistas NPCs que visitam a feira (das 4 cidades). */
export const CIDADES_TURISTAS = Object.freeze([
  { id: "caos",  icon: "🌀", name: "Caos" },
  { id: "porto", icon: "⚓", name: "Porto" },
  { id: "serra", icon: "⛰️", name: "Serra" },
  { id: "neon",  icon: "🌃", name: "Neon" },
]);

// ---------------------------------------------------------------- missões / conquistas
/** Missões da feira (tudo misturado — decidido pelo utilizador). */
export const MISSOES_FEIRA = Object.freeze([
  { id: "visitar",    icon: "🎪", title: "Primeira visita",     desc: "Visita a Feira da Serra.",              reward: 100 },
  { id: "comprar5",   icon: "🛍️", title: "Compras na feira",   desc: "Compra 5 produtos na feira.",            reward: 150 },
  { id: "arrendar",   icon: "🧾", title: "Bancada do dia",     desc: "Arrende uma bancada por um dia.",        reward: 200 },
  { id: "show",       icon: "🎵", title: "Noite de shows",     desc: "Vê um show ao vivo no palco.",           reward: 120 },
  { id: "reliquia",   icon: "✨", title: "Colecionador",       desc: "Compra uma relíquia da serra.",          reward: 250 },
  { id: "roleta",     icon: "🎰", title: "Sorte da feira",     desc: "Roda a roleta de sorteio.",              reward: 80 },
  { id: "vendedor10", icon: "💰", title: "Grande vendedor",    desc: "Vende 10 produtos na tua bancada.",      reward: 300 },
  { id: "turista",    icon: "🧳", title: "Anfitrião",          desc: "Encontra 3 turistas na feira.",          reward: 180 },
  { id: "andar_russa", icon: "🎢", title: "Cordas frouxas",     desc: "Anda na montanha-russa da feira.",       reward: 150 },
  { id: "volta_carrossel", icon: "🎠", title: "Volta no carrossel", desc: "Anda no carrossel colorido.",      reward: 120 },
  { id: "atirador",   icon: "🎯", title: "Atirador",           desc: "Acerta 3 prémios no tiro ao alvo.",      reward: 220 },
  { id: "cantor",     icon: "🎙️", title: "Microfone aberto",   desc: "Canta no karaoké da feira.",             reward: 180 },
  { id: "palco",      icon: "🌟", title: "Estrela do palco",   desc: "Toca no palco da feira (fama 50+).",     reward: 400 },
  { id: "leiloeiro",  icon: "🔨", title: "Leilão!",            desc: "Vence um leilão de relíquias.",          reward: 300 },
  { id: "regateador", icon: "🤝", title: "Regateador",         desc: "Regateia um desconto de 10% ou mais.",   reward: 150 },
  { id: "online1",    icon: "🌐", title: "Negócio online",     desc: "Compra ou vende a outro jogador na feira.", reward: 250 },
  { id: "carimbos7",  icon: "🛂", title: "Primeiros carimbos", desc: "Junta 7 carimbos no passaporte da feira.", reward: 350 },
  { id: "sazonal",    icon: "🍂", title: "Da época",           desc: "Compra um produto de inverno ou verão.", reward: 200 },
]);

/** Conquistas da feira (medalhas por tudo — decidido pelo utilizador). */
export const CONQUISTAS_FEIRA = Object.freeze([
  { id: "explorador",  icon: "🏅", title: "Explorador da Feira",  desc: "Visita a feira 5 vezes.",          need: 5 },
  { id: "comprador",   icon: "🥇", title: "Comprador Assíduo",    desc: "Compra 25 produtos na feira.",     need: 25 },
  { id: "comerciante", icon: "🥈", title: "Comerciante",          desc: "Arrende bancada 10 dias.",         need: 10 },
  { id: "melomano",    icon: "🎵", title: "Melómano",             desc: "Vê 10 shows.",                    need: 10 },
  { id: "coleccionador", icon: "💎", title: "Colecionador de Relíquias", desc: "Coleciona as 6 relíquias.", need: 6 },
  { id: "sortudo",     icon: "🍀", title: "Sortudo",              desc: "Roda a roleta 30 vezes.",          need: 30 },
  { id: "anfitriao",   icon: "🤝", title: "Anfitrião da Serra",   desc: "Encontra 20 turistas.",           need: 20 },
  { id: "lenda",       icon: "👑", title: "Lenda da Feira",       desc: "Completa todas as missões da feira.", need: 18 },
  { id: "rodinhas",    icon: "🎢", title: "Rodinhas",             desc: "Anda 10 vezes nas atrações.",        need: 10 },
  { id: "atirador_mestre", icon: "🏹", title: "Atirador Mestre", desc: "Acerta 15 prémios no tiro ao alvo.", need: 15 },
  { id: "estrela_palco", icon: "🌟", title: "Estrela do Palco",  desc: "Toca 5 vezes no palco da feira.",     need: 5 },
  { id: "cantor90",    icon: "🎙️", title: "Cantor de Feira",     desc: "Canta 10 vezes no karaoké.",          need: 10 },
  { id: "leiloeiro_mestre", icon: "🔨", title: "Martelo de Ouro", desc: "Vence 5 leilões de relíquias.",     need: 5 },
  { id: "grande_regateador", icon: "💸", title: "Grande Regateador", desc: "Regateia 10 descontos.",         need: 10 },
  { id: "sazonal_fiel", icon: "🍓", title: "Fiel às Estações",   desc: "Compra 15 produtos de época.",       need: 15 },
  { id: "negociante_online", icon: "🌐", title: "Negociante Online", desc: "Faz 5 negócios com jogadores.", need: 5 },
  { id: "viajante",    icon: "🛂", title: "Viajante da Serra",    desc: "Junta 15 carimbos no passaporte.",   need: 15 },
  { id: "coroado",     icon: "👑", title: "Coroado da Serra",     desc: "Conquista a Coroa da Serra lendária.", need: 1 },
]);

// ---------------------------------------------------------------- estado helpers
/** Estado vazio da feira para um jogador. */
export function createFeiraState() {
  return {
    visits: 0,           // visitas à feira
    bought: 0,           // produtos comprados
    roletaDay: -1,       // último dia que rodou a roleta
    roletaSpins: 0,      // total de rodadas
    arrendamentos: 0,    // bancadas arrendadas
    soldByPlayer: 0,     // produtos vendidos pelo jogador
    showsSeen: 0,        // shows vistos
    relicsBought: 0,     // relíquias compradas
    relicsOwned: [],     // ids das relíquias possuídas
    touristsMet: 0,      // turistas encontrados
    missionsDone: [],    // missões concluídas
    achievements: [],    // conquistas desbloqueadas
    bankBancada: null,   // bancada arrendada: {day, nivel, items, prices, vendor, paid}
    discountDay: -1,     // dia com desconto da roleta
    stocks: {},          // stock das bancas por produto: {pid: {day, qty}} (repõe no dia seguinte)
    passport: [],        // carimbos únicos do passaporte da feira
    passportClaimed: [], // marcos do passaporte já pagos (p7/p30)
    rides: 0,            // voltas na montanha-russa
    carrossel: 0,        // voltas no carrossel
    pirata: 0,           // voltas no barco pirata
    tiroWins: 0,         // prémios no tiro ao alvo
    karaoke: 0, karaokeDay: -1,
    playedStage: 0, palcoDay: -1,
    auctions: 0, auctionDay: -1,
    haggleWins: 0,       // descontos regateados >=10%
    tradesPlayer: 0,     // negócios com jogadores online
    seasonalBought: 0,   // produtos de época comprados
    vendorDays: 0,       // dias com vendedor contratado
  };
}

/** Sanitiza o estado da feira (corrupção de save). */
export function sanitizeFeira(raw) {
  const s = createFeiraState();
  if (!raw || typeof raw !== "object") return s;
  for (const k of Object.keys(s)) {
    if (Array.isArray(s[k])) { if (Array.isArray(raw[k])) s[k] = raw[k].filter((x) => typeof x === "string"); }
    else if (typeof s[k] === "number") s[k] = Number.isFinite(raw[k]) ? raw[k] : s[k];
    else if (typeof s[k] === "string") s[k] = typeof raw[k] === "string" ? raw[k] : s[k];
    else if (s[k] === null && raw[k] && typeof raw[k] === "object") s[k] = raw[k];
    else if (s[k] && typeof s[k] === "object" && !Array.isArray(s[k]) && raw[k] && typeof raw[k] === "object" && !Array.isArray(raw[k])) s[k] = { ...raw[k] };
  }
  return s;
}

/** Regista uma visita à feira. */
export function visitFeira(state) {
  state.visits = (state.visits || 0) + 1;
  return checkAchievements(state);
}

/** Compra de produto na feira. */
export function buyFeira(state, productId, price, qty = 1, day = 0) {
  const prod = productId ? produtoPorId(productId) : undefined;
  // 📦 stock limitado por dia (repõe no dia seguinte); prémios (preço 0) não são bloqueados
  if (price > 0 && prod) {
    const d = Math.floor(day) || 1;
    if (stockRestante(state, productId, d) < qty) return false;
    state.stocks[productId].qty -= qty;
  }
  state.bought = (state.bought || 0) + qty;
  if (productId && productId.startsWith("reliquia_")) {
    state.relicsBought = (state.relicsBought || 0) + qty;
    if (!state.relicsOwned.includes(productId)) state.relicsOwned.push(productId);
  }
  if (prod?.season && Math.floor(day) && prod.season === season(day)) {
    state.seasonalBought = (state.seasonalBought || 0) + 1;
    addCarimbo(state, "epoca");
  }
  const banca = productId ? bancaDoProduto(productId) : null;
  if (banca) addCarimbo(state, "banca:" + banca.id);
  return checkAchievements(state);
}

/** Rota da roleta — só 1× grátis por dia. */
export function spinFeira(state, day) {
  if (state.roletaDay === day) return { ok: false, reason: "já rodaste hoje — volta amanhã!" };
  state.roletaDay = day;
  state.roletaSpins = (state.roletaSpins || 0) + 1;
  return checkAchievements(state);
}

// ---------------------------------------------------------------- festas temáticas (9.9.9n)
/** 🎉 Festas temáticas rodando pelo ano (ciclos de 30 dias; festa ativa nos primeiros 3 dias). */
export const FESTAS_TEMATICAS = Object.freeze([
  { id: "castanhas", icon: "🌰", nome: "Festa das Castanhas", desc: "Castanhas assadas, compotas e licor em festa." },
  { id: "queijo",    icon: "🧀", nome: "Festa do Queijo",     desc: "Queijos curados e enchidos da serra em destaque." },
  { id: "reliquias", icon: "👑", nome: "Festa das Relíquias", desc: "Só hoje há LEILÃO de relíquias da serra!" },
]);
export function festaDoCiclo(day) {
  const d = Math.floor(Number(day) || 0);
  return FESTAS_TEMATICAS[(((Math.floor(d / 30) % 3) + 3) % 3)];
}
export function ehDiaDeFesta(day) {
  const d = Math.floor(Number(day) || 0);
  return (((d % 30) + 30) % 30) < 3;
}
export function festaAtual(day) { return ehDiaDeFesta(day) ? festaDoCiclo(day) : null; }
export function proximaFesta(day) {
  const d = Math.floor(Number(day) || 0);
  const falta = (30 - ((((d % 30) + 30) % 30))) % 30;
  return { festa: festaDoCiclo(d + falta), emDias: falta };
}
export function ehFestaReliquias(day) { return festaAtual(day)?.id === "reliquias"; }

/** 📋 Agenda completa dos próximos shows/festas (placa da feira). */
export function agendaShows(day, n = 7) {
  const d = Math.floor(Number(day) || 0);
  const out = [];
  for (let i = 0; i < n; i++) out.push({ day: d + i, banda: bandaDoDia(d + i), artista: artistaDoDia(d + i), festa: festaAtual(d + i) });
  return out;
}

// ---------------------------------------------------------------- stock / passaporte / vendas (9.9.9n)
/** Stock inicial de um produto num dia (determinístico): relíquia 1–2, resto 3–8. */
export function stockInicial(pid, day) {
  const r = hash01(hashStr(pid) + Math.floor(Math.abs(day) || 1) * 97);
  if (pid === RELIQUIA_LENDARIA.id) return 1;
  if (String(pid).startsWith("reliquia_")) return r < 0.72 ? 1 : 2;
  return 3 + Math.floor(r * 6);
}
/** Stock restante hoje (repõe automaticamente no dia seguinte). */
export function stockRestante(state, pid, day) {
  state.stocks = state.stocks && typeof state.stocks === "object" ? state.stocks : {};
  const d = Math.floor(Math.abs(day) || 1);
  let e = state.stocks[pid];
  if (!e || e.day !== d || !Number.isFinite(e.qty)) { e = { day: d, qty: stockInicial(pid, d) }; state.stocks[pid] = e; }
  return e.qty;
}
/** 🛂 Carimbo novo no passaporte (chaves únicas). */
export function addCarimbo(state, key) {
  state.passport = Array.isArray(state.passport) ? state.passport : [];
  if (key && !state.passport.includes(key)) state.passport.push(key);
  return state.passport.length;
}
/** Marcos do passaporte: 7 carimbos = prémio grande; 30 = Coroa da Serra lendária. */
export function recompensasPassaporte(state) {
  const out = [];
  state.passportClaimed = Array.isArray(state.passportClaimed) ? state.passportClaimed : [];
  const n = (state.passport || []).length;
  if (n >= 7 && !state.passportClaimed.includes("p7")) {
    state.passportClaimed.push("p7");
    out.push({ carimbos: 7, money: 500, label: "🛂 7 carimbos! Prémio grande +$500" });
  }
  if (n >= 30 && !state.passportClaimed.includes("p30")) {
    state.passportClaimed.push("p30");
    state.relicsOwned = Array.isArray(state.relicsOwned) ? state.relicsOwned : [];
    if (!state.relicsOwned.includes(RELIQUIA_LENDARIA.id)) state.relicsOwned.push(RELIQUIA_LENDARIA.id);
    state.relicsBought = (state.relicsBought || 0) + 1;
    out.push({ carimbos: 30, money: 2000, coroa: true, label: "👑 30 CARIMBOS! A Coroa da Serra é tua + $2000" });
  }
  return out;
}
/**
 * 💰 Vende um dia de bancada do jogador. Vendas = reputação + sorte + fama,
 * divididas pela concorrência das bancas NPC (e zero se estiver a chover).
 */
export function simularVendasBancada(state, day, ctx = {}) {
  const b = state.bankBancada;
  const d = Math.floor(day) || 1;
  if (!b || b.day !== d) return { vendidos: 0, receita: 0 };
  if (ctx.chuva) return { vendidos: 0, receita: 0, chuva: true };
  if (b.vendasDay === d) return { vendidos: 0, receita: 0, jaFeito: true };
  const niv = bancadaNivel(b.nivel ?? 1);
  const fama = Math.max(0, Number(ctx.fama) || 0);
  const reputacao = ctx.reputacao !== undefined ? Math.max(0, Number(ctx.reputacao) || 0) : (state.touristsMet || 0) + (state.soldByPlayer || 0);
  const sorte = ctx.sorte !== undefined ? Math.max(0, Math.min(1, Number(ctx.sorte) || 0)) : hash01(d * 7 + (state.arrendamentos || 0) * 3);
  const conc = concorrenciaDoDia(d);
  const base = 3 + Math.floor(fama / 20) + Math.floor(reputacao / 8);
  let quer = Math.round(base * niv.multVendas * (0.7 + sorte * 0.6) / conc);
  const entradas = Object.entries(b.items || {}).filter(([, q]) => q > 0)
    .sort((a, z) => ((b.prices?.[z[0]] ?? precoAutomatico(z[0])) - (b.prices?.[a[0]] ?? precoAutomatico(a[0]))));
  const detalhe = [];
  let vendidos = 0, receita = 0;
  for (const [pid, q] of entradas) {
    if (quer <= 0) break;
    const vende = Math.min(q, quer, Math.max(0, niv.capacidade - vendidos));
    if (vende <= 0) continue;
    const preco = b.prices?.[pid] ?? precoAutomatico(pid);
    b.items[pid] = q - vende;
    vendidos += vende; receita += vende * preco; quer -= vende;
    detalhe.push({ pid, q: vende, preco });
  }
  state.soldByPlayer = (state.soldByPlayer || 0) + vendidos;
  b.vendasDay = d;
  return { vendidos, receita, detalhe };
}

/** Arrenda bancada por um dia, num dos 5 níveis (9.9.9n). */
export function rentBancada(state, day, nivel = 1) {
  const niv = bancadaNivel(nivel);
  state.arrendamentos = (state.arrendamentos || 0) + 1;
  state.bankBancada = { day, nivel: niv.nivel, items: {}, prices: {}, vendor: false, paid: true };
  return checkAchievements(state);
}

/** Contrata o vendedor para hoje (salário diário pago pelo chamador). */
export function hireVendor(state, day) {
  if (!state.bankBancada || state.bankBancada.day !== day || state.bankBancada.vendor) return false;
  state.bankBancada.vendor = true;
  state.vendorDays = (state.vendorDays || 0) + 1;
  return true;
}

/** Regista show visto. */
export function seenShow(state) {
  state.showsSeen = (state.showsSeen || 0) + 1;
  return checkAchievements(state);
}

/** Regista turista encontrado. */
export function meetTourist(state) {
  state.touristsMet = (state.touristsMet || 0) + 1;
  return checkAchievements(state);
}

/** Conclui missão. */
export function doneMission(state, id) {
  if (!state.missionsDone.includes(id)) state.missionsDone.push(id);
  return checkAchievements(state);
}

/** Verifica e desbloqueia conquistas. Devolve lista de novas conquistas. */
export function checkAchievements(state) {
  const unlocked = [];
  const has = (id) => state.achievements.includes(id);
  const tryUnlock = (c) => { if (!has(c.id)) { state.achievements.push(c.id); unlocked.push(c); } };
  for (const c of CONQUISTAS_FEIRA) {
    switch (c.id) {
      case "explorador":   if (state.visits >= 5) tryUnlock(c); break;
      case "comprador":    if (state.bought >= 25) tryUnlock(c); break;
      case "comerciante":  if (state.arrendamentos >= 10) tryUnlock(c); break;
      case "melomano":     if (state.showsSeen >= 10) tryUnlock(c); break;
      case "coleccionador": if (state.relicsOwned.length >= 6) tryUnlock(c); break;
      case "sortudo":      if (state.roletaSpins >= 30) tryUnlock(c); break;
      case "anfitriao":    if (state.touristsMet >= 20) tryUnlock(c); break;
      case "lenda":        if (state.missionsDone.length >= MISSOES_FEIRA.length) tryUnlock(c); break;
      case "rodinhas":     if ((state.rides || 0) + (state.carrossel || 0) + (state.pirata || 0) >= 10) tryUnlock(c); break;
      case "atirador_mestre": if ((state.tiroWins || 0) >= 15) tryUnlock(c); break;
      case "estrela_palco": if ((state.playedStage || 0) >= 5) tryUnlock(c); break;
      case "cantor90":     if ((state.karaoke || 0) >= 10) tryUnlock(c); break;
      case "leiloeiro_mestre": if ((state.auctions || 0) >= 5) tryUnlock(c); break;
      case "grande_regateador": if ((state.haggleWins || 0) >= 10) tryUnlock(c); break;
      case "sazonal_fiel": if ((state.seasonalBought || 0) >= 15) tryUnlock(c); break;
      case "negociante_online": if ((state.tradesPlayer || 0) >= 5) tryUnlock(c); break;
      case "viajante":     if ((state.passport || []).length >= 15) tryUnlock(c); break;
      case "coroado":      if ((state.relicsOwned || []).includes(RELIQUIA_LENDARIA.id)) tryUnlock(c); break;
    }
  }
  return unlocked;
}

/** Missões concluíveis agora (progresso automático). */
export function missionProgress(state, id) {
  switch (id) {
    case "visitar":    return state.visits >= 1;
    case "comprar5":   return state.bought >= 5;
    case "arrendar":   return state.arrendamentos >= 1;
    case "show":       return state.showsSeen >= 1;
    case "reliquia":   return state.relicsBought >= 1;
    case "roleta":     return state.roletaSpins >= 1;
    case "vendedor10": return state.soldByPlayer >= 10;
    case "turista":    return state.touristsMet >= 3;
    case "andar_russa": return (state.rides || 0) >= 1;
    case "volta_carrossel": return (state.carrossel || 0) >= 1;
    case "atirador":   return (state.tiroWins || 0) >= 3;
    case "cantor":     return (state.karaoke || 0) >= 1;
    case "palco":      return (state.playedStage || 0) >= 1;
    case "leiloeiro":  return (state.auctions || 0) >= 1;
    case "regateador": return (state.haggleWins || 0) >= 1;
    case "online1":    return (state.tradesPlayer || 0) >= 1;
    case "carimbos7":  return (state.passport || []).length >= 7;
    case "sazonal":    return (state.seasonalBought || 0) >= 1;
    default:           return false;
  }
}

/** Rendimento esperado dos empregos da feira (para a economia da cidade). */
export function empregosFeiraIncome() {
  return EMPREGOS_FEIRA.reduce((s, e) => s + e.wage, 0);
}

// ── 9.9.9f — bancas temáticas: cada banca 3D da feira vende um grupo de produtos ──
// A ordem segue as posições das bancas no engine (oeste de norte→sul, leste de norte→sul, norte de oeste→leste, sul).
export const BANCAS_TEMA = Object.freeze([
  { id: "queijos", nome: "Queijos e Enchidos", icon: "🧀", cor: 0xfbbf24, produtos: ["queijo_serra", "enchidos"] },
  { id: "doces", nome: "Doces e Compotas", icon: "🫙", cor: 0xef4444, produtos: ["mel_pinhal", "compota_castanha"] },
  { id: "padaria", nome: "Padaria Rústica", icon: "🥖", cor: 0xf59e0b, produtos: ["pao_rustico", "cha_serra"] },
  { id: "castanhas", nome: "Castanhas Assadas", icon: "🌰", cor: 0xb45309, produtos: ["castanhas", "sopa_caldo"] },
  { id: "bebidas", nome: "Bebidas da Serra", icon: "🍷", cor: 0x7c3aed, produtos: ["vinho_serra", "licor_castanha", "cerveja_art"] },
  { id: "peixe", nome: "Peixe de Fora", icon: "🐟", cor: 0x38bdf8, produtos: ["fora_peixe"] },
  { id: "tecidos", nome: "Tecidos e Lã", icon: "🧵", cor: 0xec4899, produtos: ["fora_tecido", "tapete_lana"] },
  { id: "cafe", nome: "Café e Sumos", icon: "☕", cor: 0x92400e, produtos: ["fora_cafe", "sumo_castanha", "agua_fonte"] },
  { id: "brinquedos", nome: "Brinquedos", icon: "🧸", cor: 0x22c55e, produtos: ["fora_brinquedo"] },
  { id: "perfumes", nome: "Flores e Perfumes", icon: "🌸", cor: 0xf472b6, produtos: ["fora_perfume", "coroa_flores"] },
  { id: "plantas", nome: "Plantas da Serra", icon: "🌲", cor: 0x16a34a, produtos: ["muda_pinheiro", "buceta_vaselina"] },
  { id: "ceramica", nome: "Cerâmica e Palha", icon: "🏺", cor: 0xd97706, produtos: ["ceramica", "cesto_palha"] },
  { id: "madeira", nome: "Entalhes em Madeira", icon: "🪵", cor: 0x8b5a2b, produtos: ["entala_madeira"] },
  { id: "velas", nome: "Velas e Cestos", icon: "🕯️", cor: 0xffe066, produtos: ["vela_oleo"] },
  { id: "reliquias", nome: "Relíquias da Serra", icon: "⛏️", cor: 0xa855f7, produtos: ["reliquia_minerio", "reliquia_bandeira", "reliquia_livro", "reliquia_moeda", "reliquia_sino", "reliquia_mapa"] },
  { id: "fora", nome: "Novidades de Fora", icon: "💾", cor: 0x0ea5e9, produtos: ["fora_chip", "fora_mel_porto", "fora_livraria"] },
  { id: "livros", nome: "Livros e Histórias", icon: "📚", cor: 0x64748b, produtos: ["fora_livraria"] },
  { id: "sementes", nome: "Sementes da Serra", icon: "🌱", cor: 0x22c55e, produtos: ["semente_tomate", "semente_cenoura", "semente_abobora", "semente_mirtilo", "semente_pinheiro"] },
  { id: "roupasla", nome: "Roupas de Lã", icon: "🧣", cor: 0xfb7185, produtos: ["camisola_la", "cachecol_la", "gorro_la", "meias_la", "casaco_la", "luvas_la"] },
  { id: "receitas", nome: "Receitas Tradicionais", icon: "📜", cor: 0x92400e, produtos: ["receita_queijo", "receita_compota", "receita_licor", "receita_sopa"] },
]);

/** Geometria partilhada da feira (usada pelo engine 3D e pelas colisões do nav). Relativa ao centro (cx, cz). */
export function feiraGeo(cx, cz) {
  return {
    palco: { x: cx, z: cz, w: 14.6, d: 8.6 },
    carrossel: { x: cx + 28, z: cz + 21, r: 4.7 },
    fonte: { x: cx, z: cz + 31, r: 2.8 },
    russa: { x: cx - 30, z: cz + 25, w: 23.5, d: 14.5 },
    postes: [[-45, -41], [45, -41], [-45, 40], [45, 40], [-8, 25], [8, 25], [-8, 11], [8, 11]].map(([dx, dz]) => ({ x: cx + dx, z: cz + dz, r: 0.3 })),
    mesas: [[20, -31], [26, -25], [19, -23], [33, -31], [-20, -31], [-26, -25], [-19, -23], [-33, -31]].map(([dx, dz]) => ({ x: cx + dx, z: cz + dz, r: 1.4 })),
    // [dx, dz, rot] — mesma lista do engine
    bancas: [[-36, -27, Math.PI / 2], [-36, -17, Math.PI / 2], [-36, -7, Math.PI / 2], [-36, 13, Math.PI / 2], [-36, 33, Math.PI / 2],
      [36, -27, -Math.PI / 2], [36, -17, -Math.PI / 2], [36, -7, -Math.PI / 2], [36, 13, -Math.PI / 2], [36, 33, -Math.PI / 2],
      [-24, -35, 0], [-12, -35, 0], [0, -35, 0], [12, -35, 0], [24, -35, 0], [-24, 35, Math.PI], [24, 35, Math.PI]]
      .map(([dx, dz, rot]) => ({ x: cx + dx, z: cz + dz, rot, w: rot === 0 || Math.abs(rot) === Math.PI ? 3.7 : 2.4, d: rot === 0 || Math.abs(rot) === Math.PI ? 2.4 : 3.7 })),
  };
}
