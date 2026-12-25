/**
 * 8.9 — campanha de missões.
 *
 * Objectivo: cada missão obriga o jogador a **usar uma coisa diferente que o jogo
 * tem** (trabalho, casa, banco, bolsa, negócios, mochila, viagens, pesca, mina,
 * caos, relações, telefone, ruínas…), por capítulos, para que ninguém chegue ao fim
 * sem ter experimentado o jogo todo.
 *
 * Cada missão declara:
 *  · `chapter` — o capítulo a que pertence (mostrado no HUD);
 *  · `desc`    — o que fazer, com o sítio exacto;
 *  · `tip`     — a dica curta de como lá chegar;
 *  · `check(s, owned)` — [progresso, objectivo], exactamente como antes.
 *
 * IMPORTANTE: só se podem usar contadores que o jogo **realmente incrementa**.
 * Os trabalhos escrevem em `stats.job_<id>` (ex.: `job_factory`), não em `factory` —
 * era esse o erro da campanha antiga, que deixava a missão 2 impossível de concluir
 * e prendia a cadeia toda logo no segundo passo.
 * Há um teste automático (`tools/test-missions890.mjs`) que verifica isto.
 */
import { portfolioValue, skillLevel } from "./economy";
import type { Portfolio } from "./economy";

export type Mission = {
  id: string;
  chapter: string;
  title: string;
  desc: string;
  tip?: string;
  reward: number;
  check: (s: MissionSave, owned: number) => [number, number];
};

export type SpecialMission = {
  id: string;
  title: string;
  desc: string;
  tip?: string;
  reward: number;
  /** Só aparece quando isto for verdade (missão «especial», não anda em fila). */
  when: (s: MissionSave, owned: number) => boolean;
  check: (s: MissionSave, owned: number) => [number, number];
};

/** Forma mínima do save que as missões precisam (evita import circular com life.ts). */
export type MissionSave = {
  money: number; bank: number; day: number; clockMinute?: number;
  stats: Record<string, number>;
  chests: string[];
  visited?: string[];
  fame?: number;
  debt?: number;
  car?: unknown;
  home?: { layout: unknown[]; expansion?: number; lightsOn?: boolean };
  skills?: Record<string, number>;
  portfolio?: Portfolio;
  bag?: { owned?: string[]; items?: unknown[] };
  mission?: number;
};

const st = (s: MissionSave, k: string) => s.stats[k] ?? 0;
const skills = (s: MissionSave) => Object.values(s.skills ?? {}).reduce((a, xp) => a + skillLevel(xp), 0);
const worth = (s: MissionSave) => s.money + s.bank + portfolioValue(s.portfolio, s.day, s.clockMinute ?? 480) - (s.debt ?? 0);
const jobs = (s: MissionSave) => Object.entries(s.stats).reduce((a, [k, v]) => a + (k.startsWith("job_") ? v : 0), 0);
const friends = (s: MissionSave, min = 60) => Object.entries(s.stats).filter(([k, v]) => k.startsWith("relation_") && v >= min).length;

/**
 * Ordem antiga (v1), guardada só para migrar saves: `s.mission` era um índice
 * nesta lista. Ao abrir um save antigo, o índice converte-se no id equivalente.
 */
export const LEGACY_MISSION_IDS = [
  "m1", "m2", "m3", "m4", "m5", "m6", "m7", "m8", "m9", "m10", "m11", "m12",
  "m13", "m14", "m15", "m16", "m17", "m18", "m19", "m20", "m21", "m22", "m23",
];

export const MISSIONS: Mission[] = [
  // ── Capítulo 1 · Sobreviver ao primeiro dia ────────────────────────────────
  { id: "m1", chapter: "Sobreviver", title: "Primeiro dia na cidade", desc: "Estás com fome. Vai ao 🛒 Mercado e compra comida.", tip: "Mercado no centro · botão 🛒 na rua", reward: 40, check: (s) => [st(s, "food"), 1] },
  { id: "m2", chapter: "Sobreviver", title: "Ganhar a vida", desc: "Faz 3 turnos na 🏭 Fábrica.", tip: "Trabalhos · Fábrica · minijogo do ritmo", reward: 90, check: (s) => [st(s, "job_factory"), 3] },
  { id: "m3", chapter: "Sobreviver", title: "Descanso merecido", desc: "Trabalho cansa. Dorme na 🏠 tua casa uma vez.", tip: "Casa · cama · tecla de dormir", reward: 40, check: (s) => [st(s, "sleep"), 1] },
  { id: "m4", chapter: "Sobreviver", title: "Cabeça leve", desc: "Vai ao 🌳 Parque e recupera a diversão.", tip: "Parque · bancos e relva à volta da rotunda", reward: 40, check: (s) => [st(s, "park"), 1] },
  { id: "m24", chapter: "Sobreviver", title: "Despensa cheia", desc: "Compra comida 3 vezes — a fome não espera.", tip: "Mercado, restaurantes e food trucks contam", reward: 70, check: (s) => [st(s, "food"), 3] },
  { id: "m25", chapter: "Sobreviver", title: "Primeira viagem", desc: "Vai à 🚉 Estação e viaja para outra cidade.", tip: "Estação · escolhe um destino · bilhete", reward: 150, check: (s) => [st(s, "travel"), 1] },

  // ── Capítulo 2 · Ofícios e competências ───────────────────────────────────
  { id: "m26", chapter: "Ofícios", title: "Estivador", desc: "Faz 2 turnos no 🏗️ Porto.", tip: "Trabalhos · Porto · para a grua no ponto", reward: 120, check: (s) => [st(s, "job_docks"), 2] },
  { id: "m27", chapter: "Ofícios", title: "Estudar compensa", desc: "Estuda 3 vezes para subir competências.", tip: "Biblioteca/escola · botão 📚 Estudar", reward: 120, check: (s) => [st(s, "study"), 3] },
  { id: "m28", chapter: "Ofícios", title: "Primeira competência", desc: "Chega a 2 níveis de competência somados.", tip: "Trabalhar e estudar sobem competências", reward: 150, check: (s) => [skills(s), 2] },
  { id: "m7", chapter: "Ofícios", title: "Promoção!", desc: "Com experiência geral 5+, faz 3 reuniões no 🏢 Escritório.", tip: "Escritório · minijogo das contas", reward: 320, check: (s) => [st(s, "job_office"), 3] },
  { id: "m18", chapter: "Ofícios", title: "Mãos na rocha", desc: "Extrai 5 minérios na ⛏️ Mina.", tip: "Mina do Vale (Vila Serra) · trabalho de escavar", reward: 400, check: (s) => [st(s, "ore"), 5] },
  { id: "m30", chapter: "Ofícios", title: "Freelancer", desc: "Faz 2 trabalhos de 💻 programação.", tip: "Precisas de nível 2 de tecnologia", reward: 450, check: (s) => [st(s, "job_tech"), 2] },
  { id: "m31", chapter: "Ofícios", title: "Colheita", desc: "Colhe 5 vezes na 🌾 Fazenda.", tip: "Fazenda · cortar no momento certo", reward: 380, check: (s) => [st(s, "crops"), 5] },

  // ── Capítulo 3 · Casa ─────────────────────────────────────────────────────
  { id: "m13", chapter: "Casa", title: "A minha casa", desc: "Compra e coloca 3 móveis na tua casa.", tip: "Casa · painel Planta e mobília (arrasta os móveis)", reward: 250, check: (s) => [st(s, "homePlaced"), 3] },
  { id: "m14", chapter: "Casa", title: "Casa acolhedora", desc: "Decora 5 espaços da tua casa.", tip: "Cada móvel colocado ocupa um espaço", reward: 450, check: (s) => [s.home?.layout.length ?? 0, 5] },
  { id: "m32", chapter: "Casa", title: "Mais espaço", desc: "Amplia a casa para o nível 1.", tip: "Modo decoração · botão de expansão", reward: 600, check: (s) => [s.home?.expansion ?? 0, 1] },
  { id: "m33", chapter: "Casa", title: "Entrar em casa", desc: "Entra na tua casa pelo menos uma vez.", tip: "Porta da tua casa · modo interior", reward: 200, check: (s) => [st(s, "homeVisits"), 1] },
  { id: "m34", chapter: "Casa", title: "Boas noites", desc: "Dorme 5 vezes na tua casa.", tip: "Dormir repõe energia — sem abusar", reward: 300, check: (s) => [st(s, "sleep"), 5] },

  // ── Capítulo 4 · Dinheiro ─────────────────────────────────────────────────
  { id: "m8", chapter: "Dinheiro", title: "Poupança", desc: "Guarda $1.500 no 🏦 Banco (rende juros).", tip: "Banco · depositar", reward: 200, check: (s) => [Math.min(s.bank, 4500), 4500] },
  { id: "m19", chapter: "Dinheiro", title: "Investidor", desc: "Faz 3 operações na 📈 Bolsa.", tip: "Bolsa de Valores · comprar e vender", reward: 500, check: (s) => [st(s, "stockTrades"), 3] },
  { id: "m35", chapter: "Dinheiro", title: "Transferência feita", desc: "Faz uma transferência de dinheiro pelo telefone.", tip: "Telefone · app de pagamentos", reward: 250, check: (s) => [st(s, "transfers_sent"), 1] },
  { id: "m36", chapter: "Dinheiro", title: "Contrato assinado", desc: "Assina 1 contrato de trabalho.", tip: "Trabalhos · contratos com prazo", reward: 400, check: (s) => [st(s, "contracts"), 1] },
  { id: "m37", chapter: "Dinheiro", title: "Rende mais", desc: "Chega a $4.500 no banco e deixa os juros trabalhar.", tip: "Banco · depositar", reward: 350, check: (s) => [Math.min(s.bank, 4500), 4500] },

  // ── Capítulo 5 · Negócios ─────────────────────────────────────────────────
  { id: "m5", chapter: "Negócios", title: "Empreendedor", desc: "Compra o teu primeiro negócio (começa pela 🍋 Limonada).", tip: "Lotes à venda · painel do lote", reward: 150, check: (_s, o) => [o, 1] },
  { id: "m38", chapter: "Negócios", title: "Stock no sítio", desc: "Reabastece um negócio 2 vezes.", tip: "Painel do negócio · stock", reward: 300, check: (s) => [st(s, "shop_restock"), 2] },
  { id: "m39", chapter: "Negócios", title: "Primeiro empregado", desc: "Contrata 1 empregado.", tip: "Painel do negócio · trabalhadores", reward: 500, check: (s) => [Math.max(st(s, "hired"), st(s, "npc_hired")), 1] },
  { id: "m40", chapter: "Negócios", title: "Clientes a entrar", desc: "Chega a 3 clientes atendidos.", tip: "Os habitantes entram se o negócio estiver aberto", reward: 450, check: (s) => [st(s, "customers"), 3] },
  { id: "m41", chapter: "Negócios", title: "Decoração do negócio", desc: "Compras 2 peças de decoração para o negócio.", tip: "Painel do negócio · decoração", reward: 400, check: (s) => [st(s, "shop_decor"), 2] },
  { id: "m11", chapter: "Negócios", title: "Magnata", desc: "Possui 3 negócios ao mesmo tempo.", tip: "Diversifica: comida, roupa, serviços", reward: 1500, check: (_s, o) => [o, 3] },

  // ── Capítulo 6 · Mochila e estilo ─────────────────────────────────────────
  { id: "m42", chapter: "Estilo", title: "Mochila nova", desc: "Compra uma mochila na loja de mochilas.", tip: "Entra numa loja 🎒 Mochilas", reward: 200, check: (s) => [st(s, "bag_buys"), 1] },
  { id: "m43", chapter: "Estilo", title: "Colecionador", desc: "Possui 2 modelos de mochila diferentes.", tip: "Modelos diferentes na mesma loja", reward: 400, check: (s) => [Math.max(st(s, "bag_models"), s.bag?.owned?.length ?? 0), 2] },
  { id: "m44", chapter: "Estilo", title: "Uso diário", desc: "Usa a mochila 3 vezes (guardar ou tirar coisas).", tip: "Painel da mochila · tecla B", reward: 250, check: (s) => [st(s, "bag_used"), 3] },
  { id: "m45", chapter: "Estilo", title: "Roupa nova", desc: "Compra 2 peças de roupa ou equipamento.", tip: "Lojas de roupa e equipamento", reward: 350, check: (s) => [st(s, "gearBought"), 2] },

  // ── Capítulo 7 · Mundo ────────────────────────────────────────────────────
  { id: "m6", chapter: "Mundo", title: "Explorador", desc: "Encontra 2 baús 📦 escondidos na cidade.", tip: "Cantos de quarteirões, telhados, traseiras", reward: 180, check: (s) => [s.chests.length, 2] },
  { id: "m16", chapter: "Mundo", title: "Pescador do domingo", desc: "Apanha 5 peixes (Lago Azul, cais ou lagos).", tip: "Trabalho de pesca ou lago com cana", reward: 300, check: (s) => [st(s, "fish"), 5] },
  { id: "m17", chapter: "Mundo", title: "Entregador expresso", desc: "Faz 3 entregas dentro do prazo.", tip: "Estação · entregas com prazo", reward: 400, check: (s) => [st(s, "deliveries"), 3] },
  { id: "m46", chapter: "Mundo", title: "Condutor", desc: "Compra o teu primeiro carro.", tip: "Stand de automóveis · financiamento no banco", reward: 600, check: (s) => [s.car ? 1 : 0, 1] },
  { id: "m15", chapter: "Mundo", title: "Turista", desc: "Visita 2 cidades diferentes.", tip: "Estação · 4 cidades no mundo", reward: 500, check: (s) => [s.visited?.length ?? 1, 2] },
  { id: "m20", chapter: "Mundo", title: "Cidadão do mundo", desc: "Visita as 4 cidades do mundo.", tip: "Caos, Vila Serra, Porto Azul e Vale Verde", reward: 1400, check: (s) => [s.visited?.length ?? 1, 4] },

  // ── Capítulo 8 · Caos ─────────────────────────────────────────────────────
  { id: "m9", chapter: "Caos", title: "Sobrevivente do Caos", desc: "Durante um evento caótico, apanha 5 itens (moedas, galinhas, o que vier).", tip: "Os eventos acontecem sozinhos a cada 2 minutos", reward: 350, check: (s) => [st(s, "chaos"), 5] },
  { id: "m47", chapter: "Caos", title: "Sorte grande", desc: "Joga 3 vezes nos jogos de sorte.", tip: "Arcade e máquinas de sorte", reward: 300, check: (s) => [st(s, "gamble"), 3] },
  { id: "m48", chapter: "Caos", title: "Viciado em arcada", desc: "Joga 3 vezes na 🕹️ Arcada.", tip: "Arcada · minijogos", reward: 250, check: (s) => [st(s, "arcade"), 3] },
  { id: "m10", chapter: "Caos", title: "Os segredos das Ruínas", desc: "Visite as 🗿 Ruínas Antigas e decifra o enigma.", tip: "Sul do mapa · enigma de 3 fases", reward: 700, check: (s) => [st(s, "ruins"), 1] },
  { id: "m49", chapter: "Caos", title: "Caos a sério", desc: "Apanha 20 itens em eventos caóticos.", tip: "Quanto mais eventos, mais depressa", reward: 900, check: (s) => [st(s, "chaos"), 20] },

  // ── Capítulo 9 · Gente ────────────────────────────────────────────────────
  { id: "m50", chapter: "Gente", title: "Bom vizinho", desc: "Ajuda 2 habitantes.", tip: "Conversas na rua · pedidos de ajuda", reward: 300, check: (s) => [st(s, "helped_npc"), 2] },
  { id: "m51", chapter: "Gente", title: "Vida social", desc: "Tem 3 conversas sociais com habitantes.", tip: "Fala com quem encontras na rua", reward: 350, check: (s) => [st(s, "social"), 3] },
  { id: "m22", chapter: "Gente", title: "Rede de contactos", desc: "Chega a amizade forte (60+) com 3 habitantes.", tip: "Conversa sempre com as mesmas pessoas", reward: 900, check: (s) => [friends(s, 60), 3] },
  { id: "m52", chapter: "Gente", title: "Patrão de gente", desc: "Contrata 1 habitante para trabalhar para ti.", tip: "Painel do negócio · habitantes contratáveis", reward: 700, check: (s) => [st(s, "npc_hired"), 1] },
  { id: "m53", chapter: "Gente", title: "Boa equipa", desc: "Os teus empregados completam 3 trabalhos.", tip: "Contrata e deixa-os trabalhar", reward: 800, check: (s) => [st(s, "npc_jobs_completed"), 3] },

  // ── Capítulo 10 · Lenda ───────────────────────────────────────────────────
  { id: "m21", chapter: "Lenda", title: "Mestre de ofícios", desc: "Soma 12 níveis de competências.", tip: "Trabalha em ofícios diferentes", reward: 1800, check: (s) => [skills(s), 12] },
  { id: "m54", chapter: "Lenda", title: "Casa cheia", desc: "Decora 10 espaços da casa.", tip: "Compra móveis e decora", reward: 1200, check: (s) => [s.home?.layout.length ?? 0, 10] },
  { id: "m55", chapter: "Lenda", title: "Fama local", desc: "Chega a 30 de fama.", tip: "Eventos, ruínas e negócios dão fama", reward: 2000, check: (s) => [Math.floor(s.fame ?? 0), 30] },
  { id: "m12", chapter: "Lenda", title: "Lenda da Cidade", desc: "Alcança um património de $90.000.", tip: "Carteira + banco + investimentos", reward: 5000, check: (s) => [Math.min(s.money + s.bank, 90000), 90000] },
  { id: "m23", chapter: "Lenda", title: "Magnata do mundo", desc: "Alcança um património líquido de $450.000.", tip: "Negócios, bolsa, imóveis e casa", reward: 15000, check: (s) => [Math.min(worth(s), 450000), 450000] },
];

/**
 * Missões especiais: não entram na fila. Aparecem quando o jogador já está
 * suficientemente metido nesse ramo do jogo, e pagam muito mais.
 */
export const SPECIAL_MISSIONS: SpecialMission[] = [
  { id: "sp_founder", title: "Primeiro milhão", desc: "Chega a um património de $1.000.000.", tip: "Negócios, bolsa, imóveis e casa", reward: 50000, when: (s) => worth(s) >= 100000, check: (s) => [Math.min(worth(s), 1000000), 1000000] },
  { id: "sp_chaosking", title: "Rei do Caos", desc: "Apanha 150 itens em eventos caóticos.", tip: "Não deixes passar um evento", reward: 12000, when: (s) => st(s, "chaos") >= 60, check: (s) => [st(s, "chaos"), 150] },
  { id: "sp_treasure", title: "Caçador de tesouros", desc: "Abre 12 baús espalhados pelo mundo.", tip: "Há baús em todas as cidades", reward: 9000, when: (s) => s.chests.length >= 5, check: (s) => [s.chests.length, 12] },
  { id: "sp_bags", title: "Coleccionador de mochilas", desc: "Possui 5 modelos de mochila diferentes.", tip: "Há modelos em todas as cidades", reward: 6000, when: (s) => st(s, "bag_models") >= 2, check: (s) => [Math.max(st(s, "bag_models"), s.bag?.owned?.length ?? 0), 5] },
  { id: "sp_empire", title: "Império", desc: "Possui 6 negócios ao mesmo tempo.", tip: "Ramos diferentes rendem mais", reward: 20000, when: (_s, o) => o >= 3, check: (_s, o) => [o, 6] },
  { id: "sp_globetrotter", title: "Volta ao mundo", desc: "Visita as 4 cidades e viaja 10 vezes.", tip: "Estação · bilhetes", reward: 7000, when: (s) => (s.visited?.length ?? 1) >= 3, check: (s) => [Math.min(st(s, "travel"), 10), 10] },
  { id: "sp_star", title: "Estrela da cidade", desc: "Chega a 100 de fama.", tip: "Eventos, ruínas e negócios dão fama", reward: 15000, when: (s) => (s.fame ?? 0) >= 40, check: (s) => [Math.floor(s.fame ?? 0), 100] },
  { id: "sp_teacher", title: "Professor", desc: "Dá 5 lições a habitantes.", tip: "Ensina competências a quem te rodeia", reward: 5000, when: (s) => st(s, "npc_lessons") >= 1, check: (s) => [st(s, "npc_lessons"), 5] },
  { id: "sp_boss", title: "Grande patrão", desc: "Tem 5 habitantes a trabalhar para ti.", tip: "Contrata nos teus negócios", reward: 11000, when: (s) => st(s, "npc_hired") >= 2, check: (s) => [st(s, "npc_hired"), 5] },
  { id: "sp_scholar", title: "Sábio da cidade", desc: "Soma 25 níveis de competências.", tip: "Todos os ofícios contam", reward: 12000, when: (s) => skills(s) >= 15, check: (s) => [skills(s), 25] },
  { id: "sp_ruins", title: "Arqueólogo", desc: "Supera 3 fases das Ruínas.", tip: "Ruínas Antigas · enigmas", reward: 8000, when: (s) => st(s, "ruins") >= 1, check: (s) => [st(s, "ruin_phase"), 3] },
  { id: "sp_market", title: "Touro e urso", desc: "Faz 30 operações na bolsa.", tip: "Bolsa de Valores", reward: 9000, when: (s) => st(s, "stockTrades") >= 10, check: (s) => [st(s, "stockTrades"), 30] },
  { id: "sp_worker", title: "Máquina de trabalho", desc: "Faz 50 turnos de trabalho, de qualquer ofício.", tip: "Todos os trabalhos contam", reward: 10000, when: (s) => jobs(s) >= 20, check: (s) => [jobs(s), 50] },
  { id: "sp_endgame", title: "Lenda viva do Caos", desc: "Um património de $500.000 e todos os capítulos concluídos.", tip: "Chegaste ao fim — agora é teu", reward: 40000, when: (s) => worth(s) >= 300000, check: (s) => [Math.min(worth(s), 500000), 500000] },
];
