import { EVENTS_89 } from "./events89";
export type WeatherKey = "clear" | "cloudy" | "rain" | "storm" | "fog" | "snow";
export type EventFx = { income?: number; speed?: number; hunger?: number; energy?: number; fun?: number; health?: number; stock?: number; sell?: number; job?: number; food?: number; park?: number };
export type CollectDef = { emoji: string; value: number; count: number; move: "float" | "wander" | "run"; hunger?: number; energy?: number; fun?: number; health?: number; /** 8.9: prémio por apanhar o conjunto TODO. */ bonus?: number; bonusMsg?: string };
export type HazardDef = { emoji: string; damage: number; every: number; radius: number; msg: string };
export type ChaosEvent = {
  id: string; name: string; icon: string; desc: string; npcLine: string;
  fx?: EventFx; collect?: CollectDef; hazard?: HazardDef; weather?: WeatherKey; dark?: number;
  /** 8.9 — lógicas novas */
  mood?: "run" | "dance" | "photo" | "sleep" | "queue" | "mimic" | "panic" | "sit";
  timeWarp?: number;
  hours?: [number, number];
};

const col = (id: string, name: string, icon: string, desc: string, npcLine: string, collect: CollectDef, fx?: EventFx, extra: Partial<ChaosEvent> = {}): ChaosEvent => ({ id, name, icon, desc, npcLine, collect, fx, ...extra });
const haz = (id: string, name: string, icon: string, desc: string, npcLine: string, hazard: HazardDef, fx?: EventFx, extra: Partial<ChaosEvent> = {}): ChaosEvent => ({ id, name, icon, desc, npcLine, hazard, fx, ...extra });
const mod = (id: string, name: string, icon: string, desc: string, npcLine: string, fx: EventFx, extra: Partial<ChaosEvent> = {}): ChaosEvent => ({ id, name, icon, desc, npcLine, fx, ...extra });

const CORE_EVENTS: ChaosEvent[] = [
  // ---- originais ----
  { id: "coins", name: "Chuva de Moedas", icon: "🪙", desc: "Moedas caíram do céu! Corra e pegue!", npcLine: "Há moedas a cair do céu! Corre, não fiques aí parado!" },
  { id: "chickens", name: "Invasão de Galinhas", icon: "🐔", desc: "Galinhas fugiram! Cada uma capturada vale $25.", npcLine: "As galinhas fugiram outra vez... e valem dinheiro!" },
  { id: "meteors", name: "Chuva de Meteoros", icon: "☄️", desc: "Fuja das sombras vermelhas! Negócios rendem x2 (seguro).", npcLine: "Cuidado com as sombras vermelhas no chão!", fx: { income: 2 } },
  { id: "crash", name: "Crise Econômica", icon: "📉", desc: "Os negócios rendem metade durante este período.", npcLine: "A crise económica está a apertar os negócios de toda a gente.", fx: { income: 0.5, stock: 0.9 } },
  { id: "boom", name: "Boom Econômico", icon: "📈", desc: "Negócios rendem o triplo!", npcLine: "Os negócios nunca estiveram tão bons. É a hora de investir!", fx: { income: 3, stock: 1.08 } },
  { id: "party", name: "Festa na Cidade", icon: "🎉", desc: "Parque grátis dá diversão em dobro e todos ganham bônus de humor!", npcLine: "Festa na cidade! Vai ao parque, vais gostar.", fx: { park: 2, fun: 0.55 } },

  // ---- coleta (19) ----
  col("gems", "Chuva de Diamantes", "💎", "Diamantes caíram do céu! Cada um vale $60.", "Diamantes a cair do céu! Isto nunca acontece!", { emoji: "💎", value: 60, count: 14, move: "float" }),
  col("pizza", "Pizzas Voadoras", "🍕", "Pizzas por todo o lado! Cada fatia mata a fome e rende $15.", "Há pizza de graça a voar pela cidade!", { emoji: "🍕", value: 15, count: 22, move: "float", hunger: 20 }),
  col("balloons", "Festival dos Balões", "🎈", "Apanha balões: diversão e $10 por balão.", "Balões por todo o lado, que lindo!", { emoji: "🎈", value: 10, count: 26, move: "wander", fun: 8 }),
  col("ducks", "Patos Fugitivos", "🦆", "Patos à solta! Cada pato capturado vale $30.", "Os patos fugiram do lago. Quem apanhar fica com o prémio.", { emoji: "🦆", value: 30, count: 20, move: "wander" }),
  col("cats", "Gatos Perdidos", "🐱", "Devolve gatos perdidos: $35 cada e um pouco de alegria.", "Perdi o meu gato... ouvi dizer que pagam recompensa.", { emoji: "🐱", value: 35, count: 16, move: "wander", fun: 4 }),
  col("gifts", "Presentes do Céu", "🎁", "Caixas de presente a cair! Cada uma vale $45.", "Caíram presentes do céu, juro!", { emoji: "🎁", value: 45, count: 16, move: "float" }),
  col("stars", "Estrelas Cadentes", "⭐", "Apanha estrelas: $50 cada.", "Faz um pedido, há estrelas ao alcance da mão!", { emoji: "⭐", value: 50, count: 14, move: "float" }, undefined, { dark: 0.45 }),
  col("coffee", "Café Grátis", "☕", "Cafés por toda a cidade: energia e $5 cada.", "Estão a oferecer café por todo o lado!", { emoji: "☕", value: 5, count: 24, move: "float", energy: 15 }),
  col("apples", "Chuva de Maçãs", "🍎", "Maçãs nutritivas: fome, saúde e $8 cada.", "Estão a chover maçãs. Aproveita, faz bem à saúde.", { emoji: "🍎", value: 8, count: 28, move: "float", hunger: 15, health: 2 }),
  col("bills", "Notas ao Vento", "💵", "Notas de $40 a voar! Corre atrás delas.", "Há notas a voar com o vento, corre!", { emoji: "💵", value: 40, count: 18, move: "run" }),
  col("treasure", "Caça ao Tesouro", "🏴‍☠️", "Poucos baús escondidos, $120 cada.", "Dizem que há um tesouro escondido pela cidade.", { emoji: "🏴‍☠️", value: 120, count: 7, move: "float" }),
  col("fireflies", "Pirilampos Mágicos", "✨", "Pirilampos recuperam energia e alegria. $12 cada.", "Os pirilampos estão lindos esta noite.", { emoji: "✨", value: 12, count: 30, move: "wander", energy: 10, fun: 6 }, undefined, { dark: 0.4 }),
  col("bunnies", "Coelhos da Páscoa", "🐇", "Coelhos a fugir! $28 cada.", "Coelhos por todo o lado! Parece a Páscoa.", { emoji: "🐇", value: 28, count: 20, move: "run", fun: 3 }),
  col("dogs", "Cães Foragidos", "🐕", "Cães à solta! $32 por cada um devolvido.", "Os cães escaparam do canil, corre!", { emoji: "🐕", value: 32, count: 16, move: "run" }),
  col("cows", "Vacas Abduzidas", "🐄", "Vacas a flutuar! $55 cada.", "Vi vacas a flutuar... não me chamem louco.", { emoji: "🐄", value: 55, count: 12, move: "float" }),
  col("mushrooms", "Cogumelos Mágicos", "🍄", "Cogumelos dão diversão mas cansam um pouco. $22 cada.", "Não comas os cogumelos, a sério.", { emoji: "🍄", value: 22, count: 22, move: "float", fun: 10, health: -1 }),
  col("medals", "Torneio de Medalhas", "🏅", "Apanha medalhas: $38 cada.", "Há um torneio e espalharam medalhas pela cidade.", { emoji: "🏅", value: 38, count: 18, move: "float" }),
  col("keys", "Chaves Douradas", "🗝️", "Poucas chaves, muito valor: $70 cada.", "Quem juntar as chaves douradas ganha um bom prémio.", { emoji: "🗝️", value: 70, count: 10, move: "float" }),
  col("candy", "Chuva de Doces", "🍬", "Doces caem do céu: $6 cada, fome e diversão.", "Estão a chover doces! As crianças estão em êxtase.", { emoji: "🍬", value: 6, count: 32, move: "float", hunger: 8, fun: 6 }),

  // ---- perigos (13) ----
  haz("pianos", "Chuva de Pianos", "🎹", "Cuidado com as sombras: pianos a cair! -18 saúde por impacto.", "Pianos a cair do céu! Que concerto perigoso.", { emoji: "🎹", damage: 18, every: 1500, radius: 2.8, msg: "🎹 Um piano caiu em cima de ti!" }),
  haz("hail", "Granizo Gigante", "🧊", "Pedras de gelo enormes! -9 saúde por impacto.", "Granizo do tamanho de laranjas! Abriguem-se!", { emoji: "🧊", damage: 9, every: 600, radius: 2.2, msg: "🧊 Granizo na cabeça!" }, undefined, { weather: "storm" }),
  haz("fireballs", "Bolas de Fogo", "🔥", "Fogo do céu! -22 saúde por impacto.", "Bolas de fogo? Isto está a ficar mau.", { emoji: "🔥", damage: 22, every: 1700, radius: 3, msg: "🔥 Queimadura!" }),
  haz("melons", "Chuva de Melões", "🍉", "Melões a cair! Pouco dano, muita confusão.", "Está a chover melão. Pelo menos é fruta fresca.", { emoji: "🍉", damage: 6, every: 800, radius: 2.4, msg: "🍉 Levaste com um melão!" }),
  haz("eggs", "Tempestade de Ovos", "🥚", "Ovos podres! Estragam a diversão.", "Alguém está a atirar ovos de um avião.", { emoji: "🥚", damage: 2, every: 500, radius: 2, msg: "🥚 Ovada!" }, { fun: -0.4 }),
  haz("toasters", "Torradeiras Voadoras", "🍞", "Torradeiras a cair do céu! -8 saúde.", "Torradeiras voadoras... só podia ser hoje.", { emoji: "🍞", damage: 8, every: 1000, radius: 2.4, msg: "🍞 Torradeira na cabeça!" }),
  haz("bombs", "Bombardeamento", "💣", "Bombas de brincadeira! -25 saúde por impacto.", "Bombas?! Fujam das sombras vermelhas!", { emoji: "💣", damage: 25, every: 2000, radius: 3.2, msg: "💣 BOOM!" }),
  haz("anvils", "Bigornas Cadentes", "⚒️", "Bigornas a cair! -20 saúde por impacto.", "Bigornas! Como nos desenhos animados.", { emoji: "⚒️", damage: 20, every: 1600, radius: 2.4, msg: "⚒️ Uma bigorna acertou-te!" }),
  haz("snowfight", "Guerra de Bolas de Neve", "⛄", "Bolas de neve para todo o lado! Diversão e poucos danos.", "Guerra de bolas de neve! Quem aguenta?", { emoji: "⛄", damage: 4, every: 700, radius: 2.2, msg: "⛄ Bola de neve na cara!" }, { fun: 0.35 }, { weather: "snow" }),
  haz("frogs", "Chuva de Sapos", "🐸", "Sapos a cair! Não doem muito mas irritam.", "Estão a chover sapos. Já vi de tudo.", { emoji: "🐸", damage: 2, every: 450, radius: 1.8, msg: "🐸 Croac! Um sapo caiu em cima de ti." }, { fun: -0.2 }, { weather: "rain" }),
  haz("avalanche", "Avalanche de Rochas", "🪨", "Rochas pesadas! -14 saúde.", "Rochas a rolar! Corram!", { emoji: "🪨", damage: 14, every: 1100, radius: 2.6, msg: "🪨 Rocha no ombro!" }),
  haz("bolts", "Tempestade de Raios", "⚡", "Raios caem no chão! -16 saúde por descarga.", "Os raios estão a cair mesmo perto!", { emoji: "⚡", damage: 16, every: 1300, radius: 3, msg: "⚡ Choque elétrico!" }, undefined, { weather: "storm", dark: 0.25 }),
  haz("ghosts", "Assombração", "👻", "Fantasmas assustam: perdes diversão e um pouco de saúde.", "Está tudo assombrado esta noite...", { emoji: "👻", damage: 5, every: 1400, radius: 2.4, msg: "👻 Buu! Que susto." }, { fun: -0.3 }, { dark: 0.5, weather: "fog" }),

  // ---- modificadores e clima (18) ----
  mod("goldrush", "Corrida ao Ouro", "🏆", "Vende bens por +50% do preço!", "Os mercados estão a pagar muito bem pelos bens.", { sell: 1.5 }),
  mod("blackfriday", "Black Friday", "🛍️", "Comida 40% mais barata e negócios +30%.", "Black Friday! Tudo em promoção.", { food: 0.6, income: 1.3 }),
  mod("strike", "Greve Geral", "🪧", "Negócios rendem 40% menos e trabalhos pagam menos.", "Há greve geral, ninguém quer trabalhar.", { income: 0.6, job: 0.7 }),
  mod("tourists", "Invasão de Turistas", "🧳", "Negócios +60% e venda de bens +20%.", "Está cheio de turistas! Bom para os negócios.", { income: 1.6, sell: 1.2 }),
  mod("bull", "Mercado em Alta", "🐂", "As ações sobem por toda a bolsa.", "A bolsa não pára de subir.", { stock: 1.1 }),
  mod("bear", "Mercado em Baixa", "🐻", "As ações caem. Boa altura para comprar?", "A bolsa está a cair, que aflição.", { stock: 0.85 }),
  mod("overtime", "Horas Extra", "🏭", "Empregos pagam +50%, mas cansas mais.", "Estão a pagar horas extra, mas é cansativo.", { job: 1.5, energy: -0.3 }),
  mod("foodfest", "Festival Gastronómico", "🍔", "Comida 40% mais barata e a fome desce mais devagar.", "Festival gastronómico! Vamos comer!", { food: 0.6, hunger: 0.2 }),
  mod("spa", "Dia de Spa", "💆", "Recuperas saúde e energia aos poucos.", "Hoje é dia de spa gratuito.", { health: 0.5, energy: 0.3 }),
  mod("marathon", "Maratona da Cidade", "🏃", "Corres 40% mais rápido, mas cansas.", "Há uma maratona e a cidade está em movimento.", { speed: 1.4, fun: 0.2, energy: -0.3 }),
  mod("sugar", "Pico de Açúcar", "🍭", "Velocidade +50%, mas a fome sobe depressa.", "Toda a gente está acelerada com tanto açúcar.", { speed: 1.5, hunger: -0.4 }),
  mod("blackout", "Apagão Total", "🌑", "Escuridão total: negócios -30% e diversão a cair.", "Faltou a luz na cidade toda!", { income: 0.7, fun: -0.2 }, { dark: 0.85 }),
  mod("eclipse", "Eclipse Solar", "🌘", "O sol desapareceu por momentos. Ambiente místico.", "O eclipse é uma coisa linda de se ver.", { fun: 0.15 }, { dark: 0.7 }),
  mod("fogmyst", "Nevoeiro Misterioso", "🌫️", "Nevoeiro espesso cobre a cidade.", "Não se vê nada com este nevoeiro.", { speed: 0.9 }, { weather: "fog" }),
  mod("snowday", "Nevão Surpresa", "❄️", "Neve em todo o lado: mais devagar mas muito mais divertido.", "Neve a cair, que surpresa!", { speed: 0.8, fun: 0.3 }, { weather: "snow" }),
  mod("rainbow", "Arco-Íris", "🌈", "Alegria e saúde a subir devagar.", "Há um arco-íris enorme no céu!", { fun: 0.4, health: 0.2 }, { weather: "clear" }),
  mod("carnival", "Carnaval", "🎭", "Diversão a subir, velocidade +15%, negócios +30%.", "É Carnaval! Música e festa em todo o lado.", { fun: 0.5, speed: 1.15, income: 1.3 }),
  mod("vip", "Visita VIP", "🕴️", "Uma celebridade na cidade: negócios x2,2.", "Dizem que há uma celebridade na cidade!", { income: 2.2 }),
];
export const EVENTS: ChaosEvent[] = [...CORE_EVENTS, ...EVENTS_89];
export const EVENT_BY_ID: Record<string, ChaosEvent> = Object.fromEntries(EVENTS.map((e) => [e.id, e]));
export const EVENT_CYCLE = 120; // seconds
export const EVENT_ACTIVE = 45;
/** Dentro de que horas do dia (0–24) é que o evento faz sentido. */
export const inEventWindow = (hour: number, w?: [number, number]) => {
  if (!w) return true; const [a, b] = w; const h = ((hour % 24) + 24) % 24;
  return a <= b ? h >= a && h < b : h >= a || h < b;
};
export function currentEvent(nowMs: number, hour?: number) {
  const cycle = Math.floor(nowMs / 1000 / EVENT_CYCLE);
  const into = nowMs / 1000 - cycle * EVENT_CYCLE;
  const active = into < EVENT_ACTIVE;
  let h = (cycle * 2654435761) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = (h ^ (h >>> 13)) >>> 0;
  let ev = EVENTS[h % EVENTS.length];
  // 8.9: um evento nocturno não acontece ao meio-dia. Se o sorteado não serve para
  // esta hora, avança-se na lista (de forma determinística) até encontrar um que sirva.
  if (hour !== undefined) {
    for (let tries = 1; tries <= 96; tries++) {
      if (inEventWindow(hour, ev.hours)) break;
      ev = EVENTS[(h + tries * 37) % EVENTS.length];
    }
  }
  return { ev, active, cycle, left: active ? EVENT_ACTIVE - into : EVENT_CYCLE - into, seed: cycle * 9973 + 17 };
}
export const eventFx = (evId: string | null | undefined): EventFx => (evId ? EVENT_BY_ID[evId]?.fx ?? {} : {});
export const incomeMult = (evId: string | null) => eventFx(evId).income ?? 1;
export const eventStockShock = (evId: string | null | undefined) => eventFx(evId).stock ?? 1;
