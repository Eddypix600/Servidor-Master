/**
 * 9.3.0 — Campanha por cidade.
 *
 * O que muda em relação à campanha antiga (8.9, `missions89.ts`): deixou de haver
 * uma fila única igual para todo o mundo. Cada cidade tem agora a **sua** cadeia de
 * missões, construída a partir do que essa cidade realmente tem no mapa (o Caos tem
 * fábrica, bolsa, ruínas e cassino; o Porto tem docas, mar, praia e farol; a Serra
 * tem mina, fazenda, serração e observatório; Neon tem tecnologia, estádio e noite).
 *
 * Regras da cadeia:
 *  1. começa sempre no básico — ir ao mercado e comprar qualquer coisa;
 *  2. depois pede vender, trabalhar, estudar, tratar da vida (banco, saúde, casa);
 *  3. depois percorre o que a cidade tem de próprio (visitar cada tipo de sítio);
 *  4. inclui **falar com habitantes** e **tesouros**;
 *  5. termina no **Título de Ouro da cidade**;
 *  6. só depois disso a cadeia manda o jogador à estação e leva-o a conhecer a
 *     cidade seguinte. As cidades seguem a ordem `QUEST_CITY_ORDER`.
 *
 * IMPORTANTE — só se usam contadores que o jogo escreve mesmo:
 *  · `stats.food`, `stats.sold`, `stats.study`, `stats.park`, `stats.social`,
 *    `stats.gamble`, `stats.arcade`, `stats.stockTrades`, `stats.visited`, `stats.travel`,
 *    `stats.job_<id>` (fábrica, escritório, docas, mina, fazenda, serração, tech, pesca),
 *    `stats.fish`, `stats.ore`, `stats.crops`, `stats.chests`…
 *  · `stats.visit_<kind>` — 9.3.0: novo contador escrito em `placeAct()` sempre que o
 *    jogador entra ou usa um sítio (mercado, docas, farol, observatório…). É isto que
 *    permite missões do tipo «vai ao mercado», «sobe ao farol», «entra na discoteca».
 *  · `stats.lh_<dia>` (subir ao farol), `stats.ruins` / `stats.ruin_phase`,
 *    `stats.homePlaced`, `stats.homeVisits`.
 *  O teste `tools/test-missoes93.mjs` verifica no código-fonte que cada contador
 *  usado aqui é realmente incrementado em algum lado do jogo.
 */
import type { CityId } from "./world";

/** Forma mínima do save (evita import circular com life.ts). */
export type QuestSave = {
  money: number;
  bank: number;
  fame?: number;
  stats: Record<string, number>;
  chests: string[];
  visited?: string[];
  home?: { layout: unknown[] };
  bag?: { owned?: string[] };
  quests?: { done?: string[]; gold?: string[]; specials?: string[] };
};

export type QuestCtx = { city: CityId; owned: number };

export type QuestStep = {
  id: string;
  title: string;
  desc: string;
  tip?: string;
  reward: number;
  /** Passo final da cidade: dá o Título de Ouro. */
  gold?: boolean;
  /** Passo de viagem: a cidade que a missão manda conhecer. */
  travel?: CityId;
  check: (s: QuestSave, ctx: QuestCtx) => [number, number];
};

/** Missão especial de cidade — aparece só quando o ramo já está aberto. */
export type QuestSpecial = {
  id: string;
  city: CityId;
  title: string;
  desc: string;
  tip?: string;
  reward: number;
  when: (s: QuestSave, ctx: QuestCtx) => boolean;
  check: (s: QuestSave, ctx: QuestCtx) => [number, number];
};

// ── contadores ────────────────────────────────────────────────────────────────
const st = (s: QuestSave, k: string) => s.stats?.[k] ?? 0;
/** `visit_<kind>` — o jogador entrou/usou um sítio deste tipo. */
const seen = (s: QuestSave, ...kinds: string[]) => kinds.reduce((a, k) => a + st(s, `visit_${k}`), 0);
/** Alguma chave com este prefixo já foi escrita (ex.: `lh_3` = subiu ao farol no dia 3). */
const anyKey = (s: QuestSave, prefix: string) => Object.keys(s.stats ?? {}).some((k) => k.startsWith(prefix) && (s.stats[k] ?? 0) > 0);
/** Quantas chaves distintas com este prefixo já foram escritas (ex.: dias em que subiu ao farol). */
const countKeys = (s: QuestSave, prefix: string) => Object.keys(s.stats ?? {}).filter((k) => k.startsWith(prefix) && (s.stats[k] ?? 0) > 0).length;
const bagModels = (s: QuestSave) => Math.max(st(s, "bag_models"), s.bag?.owned?.length ?? 0);
const min = (v: number, alvo: number) => [Math.min(Math.floor(v), alvo), alvo] as [number, number];

// ── títulos de ouro ───────────────────────────────────────────────────────────
export const GOLD_TITLES: Record<CityId, { title: string; icon: string; line: string }> = {
  caos: { title: "Cidadão de Ouro do Caos", icon: "🏅", line: "Conheces cada canto da cidade original." },
  porto: { title: "Marujo de Ouro do Porto", icon: "🥇", line: "Do cais ao farol, ninguém te conhece melhor o mar." },
  serra: { title: "Guardião de Ouro da Serra", icon: "🎖️", line: "Mina, quintas e o céu estrelado já não têm segredos." },
  neon: { title: "Estrela de Ouro de Neon", icon: "⭐", line: "A metrópole inteira sabe o teu nome." },
};

/** Ordem da campanha: só depois do ouro de uma cidade se viaja para a seguinte. */
export const QUEST_CITY_ORDER: CityId[] = ["caos", "porto", "serra", "neon"];

/** Moeda da cidade — só para texto das recompensas. */
const GOLD_XP: Record<CityId, number> = { caos: 8, porto: 10, serra: 12, neon: 14 };

// ── cadeias ───────────────────────────────────────────────────────────────────
const CAOS: QuestStep[] = [
  { id: "caos01", title: "Primeiro passo", desc: "Vai ao 🛒 Mercado e compra qualquer coisa para comer.", tip: "Mercado no centro · botão 🛒 ou a ação do local", reward: 40, check: (s) => min(st(s, "food"), 1) },
  { id: "caos02", title: "Vender também é preciso", desc: "Vende alguma coisa: abre o mercado e usa «🎒 Vender bens».", tip: "Mercado · «Vender bens»", reward: 60, check: (s) => min(st(s, "sold"), 1) },
  { id: "caos03", title: "Um turno honesto", desc: "Faz 1 turno de trabalho na 🏭 Fábrica.", tip: "Fábrica · minijogo do ritmo", reward: 90, check: (s) => min(st(s, "job_factory"), 1) },
  { id: "caos04", title: "Cabeça no sítio", desc: "Estuda uma vez na 🏫 Escola Municipal.", tip: "Escola · «📚 Estudar»", reward: 60, check: (s) => min(st(s, "study"), 1) },
  { id: "caos05", title: "Confiança no banco", desc: "Deposita $900 no 🏦 Banco (o dinheiro rende juros).", tip: "Banco · depositar", reward: 100, check: (s) => min(s.bank, 900) },
  { id: "caos06", title: "Ar puro", desc: "Relaxa no 🌳 Parque, no meio da cidade.", tip: "Parque · «🧘 Relaxar»", reward: 40, check: (s) => min(st(s, "park"), 1) },
  { id: "caos07", title: "Comer fora de casa", desc: "Vai ao 🍽️ Restaurante Sabor e faz uma refeição.", tip: "Restaurante · «Refeição»", reward: 60, check: (s) => min(seen(s, "restaurant"), 1) },
  { id: "caos08", title: "Saúde primeiro", desc: "Passa no 🏥 Hospital e recebe tratamento.", tip: "Hospital · «💊 Tratamento»", reward: 70, check: (s) => min(seen(s, "hospital"), 1) },
  { id: "caos09", title: "Sessão da tarde", desc: "Vê um filme no 🎬 Cine Estrela.", tip: "Cinema · «🎬 Ver um filme» ($45)", reward: 80, check: (s) => min(seen(s, "cinema"), 1) },
  { id: "caos10", title: "Sorte ou talento", desc: "Joga 2 vezes na 🕹️ Arcada ou no 🎰 Cassino.", tip: "Arcada · desafio grátis · Cassino · apostas", reward: 100, check: (s) => min(st(s, "gamble"), 2) },
  { id: "caos11", title: "Mãos na bolsa", desc: "Faz a primeira operação na 📈 Bolsa de Valores.", tip: "Bolsa · comprar e vender ações", reward: 140, check: (s) => min(st(s, "stockTrades"), 1) },
  { id: "caos12", title: "Os segredos das ruínas", desc: "Vai às 🗿 Ruínas Antigas e decifra o enigma.", tip: "Ruínas · enigma de 3 fases", reward: 180, check: (s) => min(st(s, "ruin_phase") + st(s, "ruins"), 1) },
  { id: "caos13", title: "Gente da terra", desc: "Fala com 3 habitantes da cidade.", tip: "Aproxima-te de quem anda na rua e conversa", reward: 90, check: (s) => min(st(s, "social"), 3) },
  { id: "caos14", title: "Tesouro do bairro", desc: "Encontra um baú 📦 escondido na cidade.", tip: "Cantos de quarteirões e traseiras", reward: 80, check: (s) => min(s.chests?.length ?? 0, 1) },
  { id: "caos15", title: "Casa, doce casa", desc: "Entra na tua casa e põe pelo menos um móvel.", tip: "Casa · painel Planta e mobília", reward: 100, check: (s) => min(st(s, "homeVisits") + st(s, "homePlaced"), 1) },
  { id: "caos16", title: "Casa & Companhia", desc: "Entra na loja 🛋️ Casa & Companhia e vê os móveis.", tip: "Loja de móveis · a nordeste do centro", reward: 60, check: (s) => min(seen(s, "homestore"), 1) },
  { id: "caos17", title: "Mochila às costas", desc: "Entra na loja de 🎒 Mochilas & Bagagens.", tip: "Mochilas · modelos diferentes dão mais capacidade", reward: 60, check: (s) => min(seen(s, "backpacks"), 1) },
  { id: "caos18", title: "Telefone novo", desc: "Passa na 📱 WyTel · Telefones & NET.", tip: "WyTel · comprar telefone ou saldo", reward: 70, check: (s) => min(seen(s, "phonestore"), 1) },
  { id: "caos19", title: "Tratar de papéis", desc: "Entra na 🏛️ Prefeitura e vê o quadro de contratos.", tip: "Prefeitura · «📜 Quadro de contratos»", reward: 90, check: (s) => min(seen(s, "townhall"), 1) },
  { id: "caos20", title: "Suor no ginásio", desc: "Treina na 🏋️ Academia Ferro.", tip: "Academia · «🏋️ Treinar» ($36)", reward: 80, check: (s) => min(seen(s, "gym"), 1) },
  { id: "caos21", title: "Olhar as estrelas", desc: "Sobe ao 🔭 Observatório Celeste.", tip: "Observatório · «🔭 Observar as estrelas»", reward: 90, check: (s) => min(seen(s, "observatory"), 1) },
  { id: "caos22", title: "Sonho sobre rodas", desc: "Entra no 🚘 Stand de Carros e vê os modelos.", tip: "Stand · «🚘 Ver carros à venda»", reward: 90, check: (s) => min(seen(s, "dealer"), 1) },
  { id: "caos23", title: "Um pouco de paz", desc: "Senta-te no 🌳 Parque dos Estudantes e respira.", tip: "Parque · passear e descansar", reward: 70, check: (s) => min(seen(s, "park"), 1) },
  { id: "caos24", title: "Noite da cidade", desc: "Dança num 🪩 clube do Caos.", tip: "Clube dos Trabalhadores · «🪩 Dançar» ($90)", reward: 80, check: (s) => min(seen(s, "club"), 1) },
  { id: "caos25", title: "À porta do palácio", desc: "Vai ao 🏛️ Palácio Aurora e conhece o portão da mansão.", tip: "Mansão · compra-se com escritura na prefeitura", reward: 120, check: (s) => min(seen(s, "mansion"), 1) },
  // ── 9.6.1 — degraus mais duros: a cidade só dá o ouro a quem já trabalha, cumpre
  //    contratos e tem um negócio de seu. (ids com letra para não quebrar saves antigos.)
  { id: "caos25b", title: "Carteira de trabalho", desc: "Conclui 3 tarefas para habitantes (quem pedir ajuda na rua).", tip: "Fala com um habitante · «Precisas de ajuda?»", reward: 220, check: (s) => min(st(s, "npc_jobs_completed"), 3) },
  { id: "caos25c", title: "Papéis em ordem", desc: "Conclui 4 contratos no 🏛️ quadro da Prefeitura.", tip: "Prefeitura · «📜 Quadro de contratos»", reward: 280, check: (s) => min(st(s, "contracts"), 4) },
  { id: "caos25d", title: "Primeiro negócio", desc: "Compra um lote ou um negócio no mapa de lotes.", tip: "Lotes · comprar e abrir ao público", reward: 380, check: (s, ctx) => min(ctx.owned, 1) },
  { id: "caos25e", title: "Caça ao tesouro", desc: "Encontra 5 baús 📦 escondidos pelo mundo.", tip: "Becos, telhados, traseiras de prédios", reward: 240, check: (s) => min(s.chests?.length ?? 0, 5) },
  { id: "caos25f", title: "Estafeta de bairro", desc: "Entrega 3 encomendas 📦 com o telefone.", tip: "Encomendas · aceita e entrega dentro do prazo", reward: 240, check: (s) => min(st(s, "deliveries"), 3) },
  { id: "caos26", title: "🏅 Título de Ouro do Caos", desc: "Chega a 10 de fama: a cidade já fala de ti.", tip: "Trabalho, eventos, ruínas e negócios dão fama", reward: 700, gold: true, check: (s) => min(s.fame ?? 0, 10) },
  { id: "caos27", title: "A estação chama", desc: "Compra um bilhete na 🚉 Estação Central e viaja para o Porto Marítimo.", travel: "porto", reward: 150, check: (s) => min((s.visited ?? []).includes("porto") ? 1 : 0, 1) },
];

const PORTO: QuestStep[] = [
  { id: "porto01", title: "Primeiro passo no Porto", desc: "Vai ao 🐟 Mercado do Peixe e compra qualquer coisa.", tip: "Mercado do Peixe · lanche, banquete ou vender bens", reward: 60, check: (s) => min(seen(s, "market") + st(s, "food"), 1) },
  { id: "porto02", title: "Chegar ao cais", desc: "Entra na 🏗️ Doca de Carga e vê o movimento dos contentores.", tip: "Docas · junto ao mar, a sul", reward: 70, check: (s) => min(seen(s, "docks"), 1) },
  { id: "porto03", title: "Estivador por um dia", desc: "Faz 1 turno de trabalho nas docas.", tip: "Docas · «Carregar contentores»", reward: 130, check: (s) => min(st(s, "job_docks"), 1) },
  { id: "porto04", title: "Linha na água", desc: "Pesca no cais ou no açude da colina.", tip: "Cais de Pesca · «🎣 Pescar»", reward: 120, check: (s) => min(st(s, "fish"), 1) },
  { id: "porto05", title: "Vender a faina", desc: "Vende 2 coisas (peixe, bens, o que trouxeres).", tip: "Mercado · «Vender bens»", reward: 130, check: (s) => min(st(s, "sold"), 2) },
  { id: "porto06", title: "Praia Dourada", desc: "Vai à 🏖️ Praia Dourada e nada um pouco.", tip: "Praia · «🏊 Nadar e relaxar»", reward: 70, check: (s) => min(seen(s, "beach"), 1) },
  { id: "porto07", title: "Subir ao farol", desc: "Sobe ao 🗼 Farol da Ponta e olha o mar de cima.", tip: "Farol · «🗼 Subir ao farol» (uma vez por dia)", reward: 110, check: (s) => min(anyKey(s, "lh_") ? 1 : 0, 1) },
  { id: "porto08", title: "Madeira e maré", desc: "Trabalha no 🪚 Estaleiro Naval uma vez.", tip: "Estaleiro · «Serrar madeira»", reward: 140, check: (s) => min(st(s, "job_sawmill"), 1) },
  { id: "porto09", title: "Taberna do Mar", desc: "Come na 🍽️ Taberna do Mar.", tip: "Taberna · «Refeição»", reward: 70, check: (s) => min(seen(s, "restaurant"), 1) },
  { id: "porto10", title: "Fim de tarde no jardim", desc: "Passa pelo 🌳 Jardim da Colina.", tip: "Jardim · passear ao fim do dia", reward: 70, check: (s) => min(seen(s, "park"), 1) },
  { id: "porto11", title: "Casa da Sorte", desc: "Joga 3 vezes no 🎰 Casino da marginal.", tip: "Casino · apostas e raspadinhas", reward: 130, check: (s) => min(st(s, "gamble"), 3) },
  { id: "porto12", title: "Noite no hotel", desc: "Dorme no 🏨 Hotel Maré Alta ou no Resort Praia Azul.", tip: "Hotel · «🛏️ Dormir no hotel» ($180)", reward: 100, check: (s) => min(seen(s, "hotel"), 1) },
  { id: "porto13", title: "Gente do mar", desc: "Fala com 5 habitantes.", tip: "Conversa com quem encontras no cais e na praia", reward: 100, check: (s) => min(st(s, "social"), 5) },
  { id: "porto14", title: "Baú molhado", desc: "Encontra 2 baús pelo mundo.", tip: "Há baús em todas as cidades", reward: 100, check: (s) => min(s.chests?.length ?? 0, 2) },
  { id: "porto15", title: "Escola Náutica", desc: "Estuda 2 vezes na 📚 Escola Náutica ou na escola do Porto.", tip: "Escola · «📚 Estudar»", reward: 90, check: (s) => min(st(s, "study"), 2) },
  { id: "porto16", title: "Poupança do mar", desc: "Chega a $1.800 no 🏦 Banco do Porto.", tip: "Banco · depositar (rende juros)", reward: 120, check: (s) => min(s.bank, 1800) },
  // ── 9.6.1 — o Porto passa de 18 para 24 passos: faina, contratos, encomendas,
  //    tesouros e fama antes do ouro.
  { id: "porto17b", title: "Faina a dobrar", desc: "Soma 6 turnos entre as 🏗️ docas e o 🪚 estaleiro.", tip: "Docas · contentores · Estaleiro · serrar madeira", reward: 260, check: (s) => min(st(s, "job_docks") + st(s, "job_sawmill"), 6) },
  { id: "porto17c", title: "Maré de contratos", desc: "Conclui 4 contratos na 🏛️ Capitania do Porto.", tip: "Capitania · «📜 Quadro de contratos»", reward: 280, check: (s) => min(st(s, "contracts"), 4) },
  { id: "porto17d", title: "Peixe à farta", desc: "Apanha 12 peixes no cais, na praia ou no açude.", tip: "Cais de Pesca · «🎣 Pescar»", reward: 260, check: (s) => min(st(s, "fish"), 12) },
  { id: "porto17e", title: "Encomendas do cais", desc: "Entrega 5 encomendas 📦 com o telefone.", tip: "WyTáxi/Encomendas · aceita e entrega no prazo", reward: 300, check: (s) => min(st(s, "deliveries"), 5) },
  { id: "porto17f", title: "Fama do mar", desc: "Chega a 14 de fama antes de pensares no ouro.", tip: "Trabalho, casino, eventos e negócios dão fama", reward: 320, check: (s) => min(s.fame ?? 0, 14) },
  { id: "porto17g", title: "Baús molhados", desc: "Encontra 6 baús pelo mundo.", tip: "Há baús em todas as cidades", reward: 220, check: (s) => min(s.chests?.length ?? 0, 6) },
  { id: "porto17h", title: "Ajuda no cais", desc: "Conclui 3 tarefas para habitantes do Porto.", tip: "Fala com quem anda no cais · «Precisas de ajuda?»", reward: 240, check: (s) => min(st(s, "npc_jobs_completed"), 3) },
  { id: "porto17", title: "🥇 Título de Ouro do Porto", desc: "Chega a 18 de fama nas terras do mar.", tip: "Trabalho, casino, eventos e ruínas dão fama", reward: 900, gold: true, check: (s) => min(s.fame ?? 0, 18) },
  { id: "porto18", title: "Estrada para a Serra", desc: "Na 🚉 Estação Rodoviária, viaja para a Vila Serra.", travel: "serra", reward: 180, check: (s) => min((s.visited ?? []).includes("serra") ? 1 : 0, 1) },
];

const SERRA: QuestStep[] = [
  { id: "serra01", title: "Mercado rural", desc: "Vai ao 🛒 Mercado Rural e compra alguma coisa.", tip: "Mercado Rural · lanche ou banquete", reward: 70, check: (s) => min(seen(s, "market") + st(s, "food"), 1) },
  { id: "serra02", title: "Picareta na mão", desc: "Escava uma vez na ⛏️ Mina do Vale.", tip: "Mina · «⛏️ Escavar minério»", reward: 130, check: (s) => min(st(s, "job_mine"), 1) },
  { id: "serra03", title: "Minério à venda", desc: "Vende o que tiraste da mina.", tip: "Mercado · «Vender bens»", reward: 130, check: (s) => min(st(s, "sold"), 3) },
  { id: "serra04", title: "Colheita", desc: "Colhe uma vez na 🌾 Fazenda Verdejante.", tip: "Fazenda · «🌾 Colher na fazenda»", reward: 130, check: (s) => min(st(s, "job_farm") + st(s, "crops"), 1) },
  { id: "serra05", title: "Serração", desc: "Serra madeira 2 vezes na 🪚 Serração Pinheiro.", tip: "Serração · «Serrar madeira»", reward: 150, check: (s) => min(st(s, "job_sawmill"), 2) },
  { id: "serra06", title: "Céu estrelado", desc: "Sobe ao 🔭 Observatório Estelar e observa as estrelas.", tip: "Observatório · «🔭 Observar as estrelas»", reward: 100, check: (s) => min(seen(s, "observatory"), 1) },
  { id: "serra07", title: "Lareira acesa", desc: "Passa a noite na 🛏️ Estalagem do Pinhal.", tip: "Estalagem · «Dormir» ($75)", reward: 100, check: (s) => min(seen(s, "inn", "hotel"), 1) },
  { id: "serra08", title: "Ar puro do vale", desc: "Vai ao 🌳 Prado das Cabras e apanha ar.", tip: "Prado · passear e descansar", reward: 80, check: (s) => min(seen(s, "park"), 1) },
  { id: "serra09", title: "Letras do vale", desc: "Estuda 3 vezes na 🏫 Escola da Serra.", tip: "Escola · «📚 Estudar»", reward: 100, check: (s) => min(st(s, "study"), 3) },
  { id: "serra10", title: "Corpo de montanha", desc: "Treina no 🏋️ Ginásio do Vale.", tip: "Ginásio · «🏋️ Treinar» ($36)", reward: 90, check: (s) => min(seen(s, "gym"), 1) },
  { id: "serra11", title: "Poupança da serra", desc: "Chega a $2.400 no 🏦 Banco Rural.", tip: "Banco · depositar", reward: 140, check: (s) => min(s.bank, 2400) },
  { id: "serra12", title: "Lago gelado", desc: "Pesca 5 vezes no lago ou no açude.", tip: "Lago Gélido · «🎣 Pescar»", reward: 150, check: (s) => min(st(s, "fish"), 5) },
  { id: "serra13", title: "Gente da serra", desc: "Fala com 7 habitantes.", tip: "Fala com as mesmas pessoas para criar amizade", reward: 110, check: (s) => min(st(s, "social"), 7) },
  { id: "serra14", title: "Baú enterrado", desc: "Encontra 3 baús pelo mundo.", tip: "Traseiras de casas, quintas e miradouros", reward: 110, check: (s) => min(s.chests?.length ?? 0, 3) },
  { id: "serra15", title: "Posto de saúde", desc: "Passa no 🏥 Posto de Saúde da serra.", tip: "Hospital · «💊 Tratamento»", reward: 90, check: (s) => min(seen(s, "hospital"), 1) },
  // ── 9.6.1 — a Serra passa de 17 para 23 passos: mina a fundo, quintas, madeira,
  //    gente da terra, cofre e tesouros.
  { id: "serra16b", title: "Veia funda", desc: "Extrai 12 minérios na ⛏️ Mina do Vale / Mina do Cobre.", tip: "Mina · «⛏️ Escavar minério»", reward: 300, check: (s) => min(st(s, "ore"), 12) },
  { id: "serra16c", title: "Quintas a render", desc: "Colhe 10 vezes nas 🌾 quintas da serra.", tip: "Fazenda Verdejante · Quinta dos Pomares", reward: 300, check: (s) => min(st(s, "crops"), 10) },
  { id: "serra16d", title: "Madeira e serra", desc: "Serra madeira 4 vezes nas serrações.", tip: "Serração Pinheiro · Serração do Vale", reward: 280, check: (s) => min(st(s, "job_sawmill"), 4) },
  { id: "serra16e", title: "Gente da montanha", desc: "Fala com 10 habitantes da serra.", tip: "Falar várias vezes com a mesma pessoa cria amizade", reward: 240, check: (s) => min(st(s, "social"), 10) },
  { id: "serra16f", title: "Cofre do vale", desc: "Chega a $6.000 no 🏦 banco da serra.", tip: "Banco Rural · Banco dos Produtores", reward: 300, check: (s) => min(s.bank, 6000) },
  { id: "serra16g", title: "Baús do pinhal", desc: "Encontra 8 baús pelo mundo.", tip: "Traseiras de casas, quintas e miradouros", reward: 240, check: (s) => min(s.chests?.length ?? 0, 8) },
  { id: "serra16h", title: "Vizinhos da serra", desc: "Conclui 4 tarefas para habitantes da serra.", tip: "Quintal, praceta e estrada · conversas com pedidos", reward: 250, check: (s) => min(st(s, "npc_jobs_completed"), 4) },
  { id: "serra16i", title: "Contratos do vale", desc: "Conclui 4 contratos na 🏛️ Casa do Povo.", tip: "Casa do Povo · quadro de contratos", reward: 280, check: (s) => min(st(s, "contracts"), 4) },
  { id: "serra16j", title: "Encomendas ao vale", desc: "Entrega 4 encomendas 📦 na serra.", tip: "Encomendas · aceita e entrega no prazo", reward: 260, check: (s) => min(st(s, "deliveries"), 4) },
  { id: "serra16", title: "🎖️ Título de Ouro da Serra", desc: "Chega a 26 de fama entre montanhas.", tip: "Trabalho, eventos e negócios dão fama", reward: 1100, gold: true, check: (s) => min(s.fame ?? 0, 26) },
  { id: "serra17", title: "Auto-estrada para Neon", desc: "Segue para a 🚉 Estação da Serra e viaja até Metrópole Neon.", travel: "neon", reward: 200, check: (s) => min((s.visited ?? []).includes("neon") ? 1 : 0, 1) },
];

const NEON: QuestStep[] = [
  { id: "neon01", title: "Primeiro passo em Neon", desc: "Vai ao 🛒 mercado da metrópole e compra qualquer coisa.", tip: "Mercado · lanche ou banquete", reward: 80, check: (s) => min(seen(s, "market") + st(s, "food"), 1) },
  { id: "neon02", title: "Bem-vindo à metrópole", desc: "Entra num edifício do centro: escritório, bolsa ou um segundo mercado.", tip: "Centro de Neon · Torre Financeira ou Centro Empresarial", reward: 90, check: (s) => min(seen(s, "office", "stock"), 1) },
  { id: "neon03", title: "Cursos da cidade", desc: "Estuda 4 vezes (escola ou curso de programação).", tip: "Escola · Estudar · Tech · Curso $600", reward: 120, check: (s) => min(st(s, "study"), 4) },
  { id: "neon04", title: "Freelancer de Neon", desc: "Faz 1 trabalho de 💻 programação.", tip: "Laboratório Tech · precisa de tecnologia nível 2", reward: 220, check: (s) => min(st(s, "job_tech"), 1) },
  { id: "neon05", title: "Tubarão da bolsa", desc: "Faz 3 operações na 📈 Bolsa.", tip: "Bolsa · comprar e vender ações", reward: 220, check: (s) => min(st(s, "stockTrades"), 3) },
  { id: "neon06", title: "Noite de sorte", desc: "Joga 5 vezes (cassino, arcada ou raspadinhas).", tip: "Casino Dragão · Arcade Cyber", reward: 160, check: (s) => min(st(s, "gamble"), 5) },
  { id: "neon07", title: "Arcada cyber", desc: "Resolve um desafio na 🕹️ Arcade Cyber.", tip: "Arcada · «🧠 Resolver desafio» (grátis)", reward: 110, check: (s) => min(st(s, "arcade"), 1) },
  { id: "neon08", title: "Sessão IMAX", desc: "Vê um filme no 🎬 Cinema IMAX.", tip: "Cinema · «🎬 Ver um filme» ($45)", reward: 100, check: (s) => min(seen(s, "cinema"), 1) },
  { id: "neon09", title: "Até de manhã", desc: "Dança num 🪩 clube de Neon.", tip: "Discoteca · «🪩 Dançar» ($90)", reward: 110, check: (s) => min(seen(s, "club"), 1) },
  { id: "neon10", title: "Bancada cheia", desc: "Entra no 🏟️ estádio e senta-te na bancada.", tip: "Estádio · «🏟️ Entrar · treinador, arena e bancadas»", reward: 170, check: (s) => min(seen(s, "stadium", "sportsclub"), 1) },
  { id: "neon11", title: "Forma física", desc: "Treina numa academia de Neon.", tip: "Academia · «🏋️ Treinar» ($36)", reward: 90, check: (s) => min(seen(s, "gym"), 1) },
  { id: "neon12", title: "Reunião no alto", desc: "Faz 1 turno no 🏢 escritório.", tip: "Escritório · precisa de experiência 5", reward: 220, check: (s) => min(st(s, "job_office"), 1) },
  { id: "neon13", title: "Jantar de negócios", desc: "Come num restaurante da cidade.", tip: "Restaurante · «Refeição»", reward: 100, check: (s) => min(seen(s, "restaurant"), 1) },
  { id: "neon14", title: "Rede de contactos", desc: "Fala com 10 habitantes.", tip: "Quanto mais conversas, melhor a relação", reward: 130, check: (s) => min(st(s, "social"), 10) },
  { id: "neon15", title: "Caça ao tesouro urbano", desc: "Encontra 4 baús pelo mundo.", tip: "Becos, telhados e traseiras dos prédios", reward: 120, check: (s) => min(s.chests?.length ?? 0, 4) },
  { id: "neon16", title: "Vender em Neon", desc: "Vende 2 coisas num mercado da metrópole.", tip: "Mercado · «Vender bens»", reward: 110, check: (s) => min(st(s, "sold"), 2) },
  { id: "neon17", title: "Conta na metrópole", desc: "Chega a $4.500 no 🏦 Banco Central.", tip: "Banco · depositar", reward: 150, check: (s) => min(s.bank, 4500) },
  // ── 9.6.1 — Neon passa de 19 para 25 passos: bolsa a sério, código, noite,
  //    contactos, logística e fama de estrela.
  { id: "neon18b", title: "Império na bolsa", desc: "Faz 12 operações na 📈 bolsa da metrópole.", tip: "Bolsa Neon · Torre Quantum", reward: 400, check: (s) => min(st(s, "stockTrades"), 12) },
  { id: "neon18c", title: "Código de elite", desc: "Faz 4 trabalhos de 💻 programação.", tip: "Laboratório Tech · Laboratório IA", reward: 400, check: (s) => min(st(s, "job_tech"), 4) },
  { id: "neon18d", title: "Noite sem fim", desc: "10 apostas e 3 desafios na 🕹️ arcada.", tip: "Casino Dragão · Arcade Cyber · raspadinhas", reward: 320, check: (s) => min(st(s, "gamble") + st(s, "arcade"), 13) },
  { id: "neon18e", title: "Nome na metrópole", desc: "Fala com 18 habitantes de Neon.", tip: "Quanto mais conversas, melhor a relação", reward: 300, check: (s) => min(st(s, "social"), 18) },
  { id: "neon18f", title: "Logística Neon", desc: "Entrega 8 encomendas 📦 pela cidade.", tip: "Encomendas · aceita pelo telefone", reward: 380, check: (s) => min(st(s, "deliveries"), 8) },
  { id: "neon18g", title: "Fama de estrela", desc: "Chega a 28 de fama antes do ouro de Neon.", tip: "Eventos, desporto, negócios e ruínas dão fama", reward: 420, check: (s) => min(s.fame ?? 0, 28) },
  { id: "neon18h", title: "Favores na metrópole", desc: "Conclui 5 tarefas para habitantes de Neon.", tip: "Conversas na rua · «Precisas de ajuda?»", reward: 300, check: (s) => min(st(s, "npc_jobs_completed"), 5) },
  { id: "neon18i", title: "Contratos de Neon", desc: "Conclui 6 contratos na 🏛️ Prefeitura Neon.", tip: "Prefeitura / Tribunal Neon · contratos", reward: 360, check: (s) => min(st(s, "contracts"), 6) },
  { id: "neon18", title: "⭐ Título de Ouro de Neon", desc: "Chega a 34 de fama na metrópole.", tip: "Eventos, negócios e desporto dão fama", reward: 1400, gold: true, check: (s) => min(s.fame ?? 0, 34) },
  { id: "neon19", title: "Volta ao mundo", desc: "Passa pelas 4 cidades: Urbanix, Porto, Serra e Neon.", travel: "caos", reward: 400, check: (s) => min((s.visited ?? []).length, 4) },
];

export const CITY_CHAINS: Record<CityId, QuestStep[]> = { caos: CAOS, porto: PORTO, serra: SERRA, neon: NEON };

/** Capítulo final — só se abre com os quatro títulos de ouro. */
export const WORLD_CHAIN: QuestStep[] = [
  { id: "mundo01", title: "Património de respeito", desc: "Chega a $90.000 entre carteira, banco e investimentos.", reward: 800, check: (s) => min(s.money + s.bank, 90000) },
  { id: "mundo02", title: "Nome na rua", desc: "Chega a 50 de fama no mundo inteiro.", reward: 900, check: (s) => min(s.fame ?? 0, 50) },
  { id: "mundo03", title: "Coleccionador de cidades", desc: "Tem os quatro títulos de ouro e 12 baús abertos.", reward: 2000, check: (s) => min(s.chests?.length ?? 0, 12) },
  // ── 9.6.1 — depois dos quatro títulos, quatro provas de verdade.
  { id: "mundo04", title: "Império de bairro", desc: "Chega a $300.000 entre carteira, banco e investimentos.", reward: 2600, check: (s) => min(s.money + s.bank, 300000) },
  { id: "mundo05", title: "Lenda viva", desc: "Chega a 70 de fama no mundo inteiro.", reward: 3200, check: (s) => min(s.fame ?? 0, 70) },
  { id: "mundo06", title: "Contratos e encomendas", desc: "Soma 40 trabalhos fechados (contratos + encomendas).", reward: 2800, check: (s) => min(st(s, "contracts") + st(s, "deliveries"), 40) },
  { id: "mundo07", title: "Memória do mundo", desc: "Abre 24 baús espalhados pelas quatro cidades.", reward: 2400, check: (s) => min(s.chests?.length ?? 0, 24) },
];

// ── missões especiais por cidade ──────────────────────────────────────────────
export const CITY_SPECIALS: QuestSpecial[] = [
  { id: "spc_caos_factory", city: "caos", title: "Operário-modelo", desc: "Faz 8 turnos na fábrica do Caos.", tip: "Fábrica · minijogo do ritmo", reward: 600, when: (s) => st(s, "job_factory") >= 3, check: (s) => min(st(s, "job_factory"), 8) },
  { id: "spc_caos_ruins", city: "caos", title: "Arqueólogo do Caos", desc: "Supera as 3 fases das Ruínas Antigas.", tip: "Ruínas · enigma de 3 fases", reward: 900, when: (s) => st(s, "ruins") >= 1, check: (s) => min(st(s, "ruin_phase"), 3) },
  { id: "spc_porto_fish", city: "porto", title: "Rei da maré", desc: "Apanha 20 peixes no Porto.", tip: "Cais, praia e açude", reward: 700, when: (s) => st(s, "fish") >= 5, check: (s) => min(st(s, "fish"), 20) },
  { id: "spc_porto_docks", city: "porto", title: "Braço de ferro", desc: "Faz 6 turnos nas docas.", tip: "Docas · contentores", reward: 750, when: (s) => st(s, "job_docks") >= 2, check: (s) => min(st(s, "job_docks"), 6) },
  { id: "spc_serra_mine", city: "serra", title: "Veia de ouro", desc: "Extrai 20 minérios na Serra.", tip: "Mina do Vale / Mina do Cobre", reward: 800, when: (s) => st(s, "ore") >= 5, check: (s) => min(st(s, "ore"), 20) },
  { id: "spc_serra_farm", city: "serra", title: "Mãos de terra", desc: "Colhe 15 vezes nas quintas.", tip: "Fazenda Verdejante · Quinta dos Pomares", reward: 800, when: (s) => st(s, "crops") >= 4, check: (s) => min(st(s, "crops"), 15) },
  { id: "spc_neon_trades", city: "neon", title: "Touro de Neon", desc: "Faz 20 operações na bolsa.", tip: "Bolsa de Neon", reward: 900, when: (s) => st(s, "stockTrades") >= 5, check: (s) => min(st(s, "stockTrades"), 20) },
  { id: "spc_neon_tech", city: "neon", title: "Cérebro da metrópole", desc: "Faz 6 trabalhos de programação.", tip: "Laboratório Tech", reward: 900, when: (s) => st(s, "job_tech") >= 2, check: (s) => min(st(s, "job_tech"), 6) },
  // ── 9.6.1 — segundas especiais de cada cidade: só abrem a quem já provou o ramo
  //    e pedem números bem mais altos do que as primeiras.
  { id: "spc_caos_shop", city: "caos", title: "Comerciante de raiz", desc: "Faz 15 compras nas lojas do Caos.", tip: "Mercados, móveis, mochilas, telefones…", reward: 1200, when: (s) => st(s, "shop_buys") >= 5, check: (s) => min(st(s, "shop_buys"), 15) },
  { id: "spc_caos_contracts", city: "caos", title: "Empreiteiro do Caos", desc: "Conclui 12 contratos da Prefeitura.", tip: "Prefeitura · quadro de contratos", reward: 1400, when: (s) => st(s, "contracts") >= 4, check: (s) => min(st(s, "contracts"), 12) },
  { id: "spc_porto_deliveries", city: "porto", title: "Mensageiro do cais", desc: "Entrega 15 encomendas no Porto.", tip: "Encomendas pelo telefone · dentro do prazo", reward: 1300, when: (s) => st(s, "deliveries") >= 5, check: (s) => min(st(s, "deliveries"), 15) },
  { id: "spc_porto_lighthouse", city: "porto", title: "Guardião do farol", desc: "Sobe ao farol em 5 dias diferentes.", tip: "Farol da Ponta · uma subida por dia", reward: 1500, when: (s) => anyKey(s, "lh_"), check: (s) => min(countKeys(s, "lh_"), 5) },
  { id: "spc_serra_harvest", city: "serra", title: "Celeiro cheio", desc: "Colhe 30 vezes nas quintas da serra.", tip: "Fazenda Verdejante · Quinta dos Pomares", reward: 1500, when: (s) => st(s, "crops") >= 10, check: (s) => min(st(s, "crops"), 30) },
  { id: "spc_serra_ore", city: "serra", title: "Mestre da mina", desc: "Extrai 45 minérios na serra.", tip: "Mina do Vale · Mina do Cobre", reward: 1600, when: (s) => st(s, "ore") >= 12, check: (s) => min(st(s, "ore"), 45) },
  { id: "spc_neon_social", city: "neon", title: "Influencer de Neon", desc: "Fala com 40 habitantes da metrópole.", tip: "Conversas repetidas criam amizade", reward: 1600, when: (s) => st(s, "social") >= 15, check: (s) => min(st(s, "social"), 40) },
  { id: "spc_neon_trades2", city: "neon", title: "Lobo da bolsa", desc: "Faz 40 operações na bolsa de Neon.", tip: "Bolsa Neon · Torre Quantum", reward: 1800, when: (s) => st(s, "stockTrades") >= 12, check: (s) => min(st(s, "stockTrades"), 40) },
];

// ── leitura e escrita do progresso ────────────────────────────────────────────
export const questDone = (s: QuestSave): string[] => (Array.isArray(s.quests?.done) ? s.quests!.done! : []);
export const questGold = (s: QuestSave): CityId[] => (Array.isArray(s.quests?.gold) ? (s.quests!.gold as CityId[]) : []);
export const questSpecialsDone = (s: QuestSave): string[] => (Array.isArray(s.quests?.specials) ? s.quests!.specials! : []);

function box(s: QuestSave) {
  s.quests ??= {};
  s.quests.done ??= [];
  s.quests.gold ??= [];
  s.quests.specials ??= [];
  return s.quests as { done: string[]; gold: CityId[]; specials: string[] };
}

export const stepDone = (s: QuestSave, id: string) => questDone(s).includes(id);

/** Cidade do capítulo: a primeira cuja cadeia ainda não está toda feita. */
export function chapterCity(s: QuestSave): CityId | null {
  for (const c of QUEST_CITY_ORDER) if (CITY_CHAINS[c].some((x) => !stepDone(s, x.id))) return c;
  return WORLD_CHAIN.some((x) => !stepDone(s, x.id)) ? null : null;
}

/** Passo corrente da campanha (null quando tudo está feito). */
export function currentStep(s: QuestSave): { city: CityId | null; step: QuestStep | null; chapter: string } {
  for (const c of QUEST_CITY_ORDER) {
    const step = CITY_CHAINS[c].find((x) => !stepDone(s, x.id));
    if (step) return { city: c, step, chapter: c };
  }
  const w = WORLD_CHAIN.find((x) => !stepDone(s, x.id));
  return { city: null, step: w ?? null, chapter: "mundo" };
}

/** Progresso da cadeia de uma cidade (passos feitos / total). */
export function chainProgress(s: QuestSave, city: CityId) {
  const chain = CITY_CHAINS[city];
  const done = chain.filter((x) => stepDone(s, x.id)).length;
  return { done, total: chain.length, gold: questGold(s).includes(city) };
}

export const hasGold = (s: QuestSave, city: CityId) => questGold(s).includes(city);
export const allGold = (s: QuestSave) => QUEST_CITY_ORDER.every((c) => hasGold(s, c));

/**
 * Avança a campanha um passo de cada vez.
 * Devolve o passo concluído (se algum) e o título de ouro ganho nesse instante.
 */
export function questTick(s: QuestSave, ctx: QuestCtx): { step: QuestStep | null; city: CityId | null; gold: CityId | null; progress: [number, number] | null } {
  const { city, step } = currentStep(s);
  if (!step) return { step: null, city: null, gold: null, progress: null };
  const [a, b] = step.check(s, ctx);
  if (a < b) return { step: null, city, gold: null, progress: [a, b] };
  const b2 = box(s);
  b2.done.push(step.id);
  let gold: CityId | null = null;
  if (step.gold && city && !b2.gold.includes(city)) { b2.gold.push(city); gold = city; }
  return { step, city, gold, progress: [b, b] };
}

/** Missão especial de cidade que deve estar activa agora. */
export function currentSpecial(s: QuestSave, city: CityId, ctx: QuestCtx): QuestSpecial | null {
  const done = questSpecialsDone(s);
  return CITY_SPECIALS.find((x) => x.city === city && !done.includes(x.id) && x.when(s, ctx)) ?? null;
}

export function specialTick(s: QuestSave, sp: QuestSpecial, ctx: QuestCtx): boolean {
  const [a, b] = sp.check(s, ctx);
  if (a < b) return false;
  const b2 = box(s);
  if (!b2.specials.includes(sp.id)) b2.specials.push(sp.id);
  return true;
}

/** Bónus de fama por título — usado pelo jogo ao ganhar o ouro. */
export const goldFame = (city: CityId) => GOLD_XP[city];
