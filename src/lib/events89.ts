/**
 * 8.9 — segunda vaga de eventos caóticos.
 *
 * Além das três lógicas antigas (cair coisas, apanhar coisas, sorte/azar), esta vaga
 * acrescenta lógicas novas que mexem com o mundo em vez de o encher de objectos:
 *  · `mood`      — muda o comportamento de TODOS os habitantes (fugir, dançar, fotografar,
 *                  dormir, fazer fila, imitar o jogador, entrar em pânico…);
 *  · `timeWarp`  — o relógio da cidade acelera ou arrasta-se;
 *  · `bonus`     — apanhar o conjunto TODO de uma coleta paga um jackpot;
 *  · `hours`     — o evento só pode acontecer dentro de um intervalo do dia do jogo,
 *                  para não haver fantasmas ao meio-dia nem neve numa tarde de sol.
 */
import type { ChaosEvent } from "./events";

/** Comportamentos que o laço dos habitantes sabe interpretar (CityGame). */
export type Mood89 = "run" | "dance" | "photo" | "sleep" | "queue" | "mimic" | "panic" | "sit";

// ─────────────────────────────────────────────────────────────────────────────
// 1. O QUE A CIDADE FAZ (comportamento dos habitantes) — 22 eventos
// ─────────────────────────────────────────────────────────────────────────────
const MOODS: ChaosEvent[] = [
  { id: "flashmob", name: "Flashmob", icon: "💃", desc: "A cidade inteira começou a dançar. Aproxima-te e junta-te: diversão em dobro.", npcLine: "Onde é que eu aprendi estes passos?", mood: "dance", fx: { fun: 0.45, income: 1.1 } },
  { id: "panic", name: "Pânico Coletivo", icon: "😱", desc: "Alguém gritou «corre!» e ninguém sabe porquê. Atravessa a multidão em pânico.", npcLine: "Não sei de nada, só sei que vou correr!", mood: "panic", fx: { fun: -0.3 } },
  { id: "photowalk", name: "Safari Fotográfico", icon: "📸", desc: "Todos os habitantes andam com a máquina na mão. Passa por três deles.", npcLine: "Sorri, estás no enquadramento!", mood: "photo", fx: { fun: 0.25 } },
  { id: "siesta", name: "Sesta Geral", icon: "😴", desc: "A cidade adormeceu de pé. Aproveita: os negócios ficam sem clientes mas tu descansas.", npcLine: "Só cinco minutos… zzz…", mood: "sleep", fx: { income: 0.7, energy: 0.2 } },
  { id: "bigqueue", name: "Fila Interminável", icon: "🧍", desc: "Formou-se uma fila e ninguém sabe para quê. Entra na fila e espera 10 segundos.", npcLine: "Estou aqui desde as nove da manhã.", mood: "queue", fx: { income: 1.15 } },
  { id: "mimic", name: "Efeito Espelho", icon: "🪞", desc: "Os habitantes copiam tudo o que fazes. Corre, para, salta — eles imitam.", npcLine: "Se ele corre, eu corro.", mood: "mimic", fx: { fun: 0.3 } },
  { id: "runners", name: "Maratona Improvisada", icon: "🏃", desc: "Toda a gente começou a correr sem inscrição. Apanha o ritmo — andas mais depressa.", npcLine: "Faltam quantos quilómetros?", mood: "run", fx: { speed: 1.25, energy: -0.25 } },
  { id: "streetparty", name: "Festa de Rua", icon: "🎊", desc: "Uma rua fechou e virou festa. Dança com eles e ganha diversão.", npcLine: "Trouxe o balde de gelo, mas é para as bebidas.", mood: "dance", fx: { fun: 0.5, income: 1.2 } },
  { id: "photofever", name: "Febre da Fotografia", icon: "🤳", desc: "A cidade quer selfies contigo. Deixa-te fotografar (passa por dois habitantes).", npcLine: "Uma selfie! Só uma!", mood: "photo", fx: { fun: 0.3, income: 1.1 } },
  { id: "nightshift", name: "Turno da Noite", icon: "🌚", desc: "A cidade acordou às escuras: trabalho paga mais, mas todos andam sonâmbulos.", npcLine: "Que horas são? Não interessa.", mood: "sleep", fx: { job: 1.4, energy: -0.2 }, hours: [20, 6] },
  { id: "conga", name: "Conga da Avenida", icon: "🥁", desc: "Uma conga atravessou a avenida. Segue a fila e ganha diversão.", npcLine: "Dá-me a mão, vamos os dois!", mood: "queue", fx: { fun: 0.4, speed: 0.9 } },
  { id: "drill", name: "Simulacro de Emergência", icon: "🚨", desc: "Simulacro geral: todos correm para o ponto de encontro. Não fiques no meio.", npcLine: "Isto é a sério ou é treino?", mood: "run", fx: { income: 0.8, fun: -0.15 } },
  { id: "yoga", name: "Yoga na Praça", icon: "🧘", desc: "A praça encheu-se de tapetes. Senta-te e respira: energia a subir.", npcLine: "Inspira… expira… inspira…", mood: "sit", fx: { energy: 0.35, health: 0.15 } },
  { id: "touristsmob", name: "Autocarro de Turistas", icon: "🚌", desc: "Chegou um autocarro cheio. Os habitantes fazem fila para tirar fotos ao monumento.", npcLine: "Isto é antigo? É bonito?", mood: "photo", fx: { income: 1.4, sell: 1.25 } },
  { id: "chorus", name: "Coro Improvisado", icon: "🎶", desc: "Todos cantam a mesma música, desafinados. A cidade está feliz.", npcLine: "Dó… mi… não, outra vez!", mood: "dance", fx: { fun: 0.4 } },
  { id: "cleaning", name: "Limpeza Geral", icon: "🧹", desc: "Todos limparam as ruas ao mesmo tempo. A cidade brilha: saúde a subir.", npcLine: "Isto não é meu, mas vou varrer.", mood: "queue", fx: { health: 0.2, income: 1.05 } },
  { id: "protest", name: "Manifestação Barulhenta", icon: "📢", desc: "Uma manifestação encheu a avenida: negócios abrandam, mas a diversão sobe.", npcLine: "O que é que nós queremos? Não sabemos!", mood: "panic", fx: { income: 0.75, fun: 0.3 } },
  { id: "sleepwalk", name: "Sonambulismo Coletivo", icon: "🌙", desc: "Meia cidade anda a dormir pelas ruas. Estranho — mas as tuas energias recuperam.", npcLine: "Eu não estou a dormir, estou a pensar de olhos fechados.", mood: "sleep", fx: { energy: 0.25, income: 0.85 }, hours: [22, 5] },
  { id: "paparazzi", name: "Paparazzi", icon: "📷", desc: "Alguém famoso passou e os habitantes perseguem-no com máquinas.", npcLine: "É ele! É ele! Acho eu!", mood: "run", fx: { fun: 0.3, sell: 1.15 } },
  { id: "buskerwar", name: "Guerra de Artistas de Rua", icon: "🎸", desc: "Dois artistas disputam a mesma esquina. A cidade divide-se em aplausos.", npcLine: "O outro é que desafina!", mood: "dance", fx: { fun: 0.35, income: 1.1 } },
  { id: "mirrorcity", name: "Cidade Espelhada", icon: "🔁", desc: "Tudo o que fazes ecoa nos outros. Move-te e observa.", npcLine: "Porque é que estou a fazer o mesmo que tu?", mood: "mimic" },
  { id: "grandprix", name: "Grande Prémio de Bairro", icon: "🏁", desc: "Corridas de rua não autorizadas: todos aceleram, carros incluídos.", npcLine: "Quem chega primeiro ao semáforo?", mood: "run", fx: { speed: 1.35, fun: 0.3, income: 1.1 } },
];

// ─────────────────────────────────────────────────────────────────────────────
// 2. O RELÓGIO DA CIDADE — 8 eventos
// ─────────────────────────────────────────────────────────────────────────────
const TIMES: ChaosEvent[] = [
  { id: "timegap", name: "Salto no Tempo", icon: "⏩", desc: "O tempo acelerou de repente: o relógio da cidade corre três vezes mais depressa.", npcLine: "Já é noite? Mas eu almocei agora!", timeWarp: 3 },
  { id: "slowmo", name: "Câmara Lenta", icon: "🐌", desc: "A cidade ficou em slow motion. Tudo demora mais, incluindo o dia.", npcLine: "Estou a andar… devagar… devagar…", timeWarp: 0.35, fx: { speed: 1.2 } },
  { id: "losthour", name: "A Hora Perdida", icon: "🕳️", desc: "Uma hora desapareceu do calendário da cidade. Ninguém sabe explicar.", npcLine: "A minha reunião era às três e agora são quatro!", timeWarp: 5 },
  { id: "eternalnoon", name: "Meio-Dia Eterno", icon: "🌞", desc: "O sol parou no céu. O dia não avança enquanto isto durar.", npcLine: "Já olhei para o relógio dez vezes, não mexe.", timeWarp: 0.02, hours: [10, 15] },
  { id: "midnightsun", name: "Sol da Meia-Noite", icon: "🌅", desc: "À noite, o céu decidiu que era dia. As lojas ficam confusas mas abertas.", npcLine: "Não consigo dormir com tanta luz.", timeWarp: 1.6, hours: [21, 4], dark: 0 },
  { id: "tuesday", name: "Outra Vez Terça", icon: "📅", desc: "A cidade está convencida de que hoje é terça-feira outra vez.", npcLine: "Já pagaste o café de terça? Eu já.", timeWarp: 0.6, fx: { income: 0.9 } },
  { id: "rushhour", name: "Hora de Ponta Sem Fim", icon: "🚦", desc: "A hora de ponta durou o dia inteiro: trânsito lento e trabalhos a pagar mais.", npcLine: "Saí de casa às sete e ainda estou na mesma rua.", timeWarp: 1.3, fx: { job: 1.25, speed: 0.85 }, hours: [7, 10] },
  { id: "weekend", name: "Fim de Semana Antecipado", icon: "🎈", desc: "A cidade decidiu que hoje é sábado. Negócios rendem mais, trabalhos pagam menos.", npcLine: "Hoje não trabalho, ponto final.", timeWarp: 1.2, fx: { income: 1.25, job: 0.75, fun: 0.25 } },
];

// ─────────────────────────────────────────────────────────────────────────────
// 3. COLETA COM JACKPOT (lógica nova: apanhar o conjunto todo) — 18 eventos
// ─────────────────────────────────────────────────────────────────────────────
const SETS: ChaosEvent[] = [
  { id: "postcards", name: "Postais da Cidade", icon: "🏞️", desc: "Postais a voar. Apanha todos e ganha o jackpot do correio: $900.", npcLine: "Alguém perdeu a coleção de postais!", collect: { emoji: "🏞️", value: 25, count: 12, move: "float", bonus: 900, bonusMsg: "🏞️ Coleção de postais completa! Jackpot +$900" } },
  { id: "batteries", name: "Pilhas Perdidas", icon: "🔋", desc: "Pilhas por todo o lado: $18 cada, e energia se apanhares todas.", npcLine: "Quem é que deixa pilhas no chão?", collect: { emoji: "🔋", value: 18, count: 16, move: "wander", energy: 5, bonus: 400, bonusMsg: "🔋 Todas as pilhas! +$400 e energia cheia" } },
  { id: "umbrellas", name: "Guarda-Chuvas ao Vento", icon: "☂️", desc: "O vento levou os guarda-chuvas da cidade. $22 cada, jackpot $500.", npcLine: "O meu guarda-chuva foi para norte!", collect: { emoji: "☂️", value: 22, count: 14, move: "run", bonus: 500, bonusMsg: "☂️ Recolheste todos os guarda-chuvas! +$500" } },
  { id: "papers", name: "Jornais Antigos", icon: "📰", desc: "Edições antigas a voar: $14 cada. Completa a coleção para $350.", npcLine: "Isto é de que ano? Não sei ler isto.", collect: { emoji: "📰", value: 14, count: 18, move: "float", bonus: 350, bonusMsg: "📰 Arquivo completo! +$350" } },
  { id: "tools", name: "Ferramentas do Estaleiro", icon: "🔧", desc: "Caiu um caixote de ferramentas. $26 cada, $600 se apanhares todas.", npcLine: "Cuidado, isso é do estaleiro!", collect: { emoji: "🔧", value: 26, count: 12, move: "wander", bonus: 600, bonusMsg: "🔧 Estaleiro recompensado! +$600" } },
  { id: "records", name: "Discos de Vinil", icon: "💿", desc: "Uma loja fechou e os discos voaram. $30 cada, $700 a coleção toda.", npcLine: "Este é dos bons, guarda-o!", collect: { emoji: "💿", value: 30, count: 12, move: "float", fun: 4, bonus: 700, bonusMsg: "💿 Discografia completa! +$700" } },
  { id: "receipts", name: "Recibos do Caos", icon: "🧾", desc: "Recibos a voar por toda a cidade: $12 cada, $300 se os apanhares todos.", npcLine: "Não paguem isso, é a minha fatura!", collect: { emoji: "🧾", value: 12, count: 20, move: "wander", bonus: 300, bonusMsg: "🧾 Contabilidade fechada! +$300" } },
  { id: "shoes", name: "Sapatos Desencontrados", icon: "👟", desc: "Alguém deixou sapatos por toda a cidade. $20 cada, $450 o par completo.", npcLine: "Só encontro o esquerdo, sempre o esquerdo.", collect: { emoji: "👟", value: 20, count: 16, move: "run", bonus: 450, bonusMsg: "👟 Todos os sapatos! +$450" } },
  { id: "buckets", name: "Baldes do Porto", icon: "🪣", desc: "Baldes rolaram do porto para a cidade. $16 cada, $380 o conjunto.", npcLine: "Estes baldes são do cais, devolve-os.", collect: { emoji: "🪣", value: 16, count: 18, move: "wander", bonus: 380, bonusMsg: "🪣 Baldes reunidos! +$380" } },
  { id: "paints", name: "Latas de Tinta", icon: "🎨", desc: "Um camião virou e a tinta espalhou-se. $24 cada, $550 se apanhares todas.", npcLine: "Não pises isso, seca em cima de ti!", collect: { emoji: "🎨", value: 24, count: 14, move: "float", fun: 6, bonus: 550, bonusMsg: "🎨 Paleta completa! +$550" } },
  { id: "phones", name: "Telemóveis Perdidos", icon: "📱", desc: "Uma loja deixou cair stock. $44 cada, $800 se devolveres todos.", npcLine: "Toca, toca, atende tu!", collect: { emoji: "📱", value: 44, count: 10, move: "wander", bonus: 800, bonusMsg: "📱 Devolveste todos! +$800" } },
  { id: "fishcrate", name: "Peixe Fresco no Chão", icon: "🐟", desc: "Um caixote de peixe abriu-se na avenida. $18 cada, fome saciada, $420 no fim.", npcLine: "Ainda está fresco, come!", collect: { emoji: "🐟", value: 18, count: 16, move: "wander", hunger: 12, bonus: 420, bonusMsg: "🐟 Peixaria completa! +$420" } },
  { id: "cables", name: "Cabos Elétricos", icon: "🔌", desc: "Cabos caíram do poste. $21 cada, $480 se recolheres todos.", npcLine: "Não toques nisso com as mãos molhadas!", collect: { emoji: "🔌", value: 21, count: 15, move: "float", bonus: 480, bonusMsg: "🔌 Rede reparada! +$480" } },
  { id: "books", name: "Biblioteca ao Vento", icon: "📚", desc: "As janelas da biblioteca abriram. $28 cada, $640 com a coleção toda.", npcLine: "Este livro é ótimo, devolve-o depois.", collect: { emoji: "📚", value: 28, count: 13, move: "run", fun: 5, bonus: 640, bonusMsg: "📚 Biblioteca reunida! +$640" } },
  { id: "coinsbag", name: "Sacos de Moedas", icon: "💰", desc: "Um cofre rebentou no meio da rua. $35 cada, $1000 se apanhares todos.", npcLine: "Isto não é meu… mas está no chão.", collect: { emoji: "💰", value: 35, count: 12, move: "wander", bonus: 1000, bonusMsg: "💰 Cofre completo! +$1000" } },
  { id: "flowers", name: "Pétalas da Florista", icon: "💐", desc: "A florista deixou cair tudo. $15 cada, mais diversão, $400 no fim.", npcLine: "Faz um pedido quando apanhares a última.", collect: { emoji: "💐", value: 15, count: 18, move: "float", fun: 7, bonus: 400, bonusMsg: "💐 Ramo completo! +$400" } },
  { id: "balloonslift", name: "Balões de Hélio", icon: "🎈", desc: "Os balões subiram depressa demais. Apanha os 10 e ganha $520.", npcLine: "Cuidado, um deles levou uma criança!", collect: { emoji: "🎈", value: 24, count: 10, move: "float", fun: 8, bonus: 520, bonusMsg: "🎈 Todos os balões! +$520" } },
  { id: "seeds", name: "Sementes da Feira", icon: "🌱", desc: "Sementes a voar da feira. $17 cada, $360 se apanhares todas.", npcLine: "Isto dá comida se plantares, sabias?", collect: { emoji: "🌱", value: 17, count: 17, move: "wander", bonus: 360, bonusMsg: "🌱 Sementeira completa! +$360" } },
];

// ─────────────────────────────────────────────────────────────────────────────
// 4. PERIGOS COM OUTRAS REGRAS — 18 eventos
// ─────────────────────────────────────────────────────────────────────────────
const RISKS: ChaosEvent[] = [
  { id: "sinkholes", name: "Crateras na Estrada", icon: "🕳️", desc: "O asfalto está a abrir. Não fiques parado em cima das sombras.", npcLine: "O chão está a engolir o passeio!", hazard: { emoji: "🕳️", damage: 12, every: 1200, radius: 3.2, msg: "🕳️ Caíste numa cratera!" } },
  { id: "pollen", name: "Nuvem de Pólen", icon: "🌼", desc: "Pólen denso no ar: cansas-te mais depressa enquanto dura.", npcLine: "Atchim! Isto está por todo o lado.", hazard: { emoji: "🌼", damage: 2, every: 900, radius: 4, msg: "🌼 Atchim! Pólen nos olhos." }, fx: { energy: -0.25 } },
  { id: "heatwave", name: "Onda de Calor", icon: "🥵", desc: "Calor extremo: a fome sobe depressa e o asfalto queima.", npcLine: "Não se pode estar na rua a esta hora.", hazard: { emoji: "🥵", damage: 5, every: 1600, radius: 3, msg: "🥵 Insolação!" }, fx: { hunger: -0.4, energy: -0.2 }, hours: [11, 17] },
  { id: "coldwave", name: "Vaga de Frio", icon: "🥶", desc: "Frio a sério: a energia cai e as mãos tremem.", npcLine: "Isto não é frio, é castigo.", hazard: { emoji: "🥶", damage: 4, every: 1500, radius: 3, msg: "🥶 Gelado até aos ossos!" }, fx: { energy: -0.3 }, weather: "snow" },
  { id: "smell", name: "Cheiro Insuportável", icon: "🦨", desc: "Algo apodreceu no esgoto. Ninguém aguenta ficar muito tempo.", npcLine: "De onde vem isto?!", hazard: { emoji: "🦨", damage: 3, every: 800, radius: 4.5, msg: "🦨 Que cheiro horrível!" }, fx: { fun: -0.25 } },
  { id: "wasps", name: "Enxame de Vespas", icon: "🐝", desc: "Um enxame saiu do parque. Foge — a diversão cai a pique.", npcLine: "Não faças movimentos bruscos!", hazard: { emoji: "🐝", damage: 6, every: 700, radius: 2.4, msg: "🐝 Picada de vespa!" }, fx: { fun: -0.3 } },
  { id: "trafficchaos", name: "Trânsito em Fúria", icon: "🚗", desc: "Os carros perderam a paciência. Atravessa com cuidado.", npcLine: "Buzina outra vez, vá!", hazard: { emoji: "🚗", damage: 10, every: 1100, radius: 3.4, msg: "🚗 Um carro raspou-te!" }, fx: { speed: 0.9 } },
  { id: "glassrain", name: "Chuva de Vidro", icon: "🪟", desc: "Janelas a estilhaçar por toda a cidade. Dói de verdade.", npcLine: "Não olhes para cima!", hazard: { emoji: "🪟", damage: 14, every: 1300, radius: 2.8, msg: "🪟 Estilhaços!" } },
  { id: "static", name: "Eletricidade Estática", icon: "⚡", desc: "O ar está carregado: pequenos choques por todo o lado.", npcLine: "Está tudo a dar choque hoje!", hazard: { emoji: "⚡", damage: 7, every: 900, radius: 2.6, msg: "⚡ Choque estático!" }, dark: 0.15 },
  { id: "slippery", name: "Chão Escorregadio", icon: "🧴", desc: "Alguém derramou sabão na avenida. Os habitantes deslizam.", npcLine: "Ai! Outra vez!", hazard: { emoji: "🧴", damage: 5, every: 800, radius: 4, msg: "🧴 Escorregaste e caíste!" }, fx: { speed: 0.85, fun: 0.2 } },
  { id: "beeswarm", name: "Abelhas em Fuga", icon: "🐝", desc: "As colmeias abriram. Toda a gente a correr, tu incluído.", npcLine: "Quem é que abriu as colmeias?!", hazard: { emoji: "🐝", damage: 8, every: 750, radius: 2.6, msg: "🐝 Uma abelha entrou-te na camisola!" }, mood: "panic" },
  { id: "thunderstrike", name: "Descargas Elétricas", icon: "🌩️", desc: "Raios a cair em cadeia. Abriga-te nos edifícios.", npcLine: "Isto está a ficar pessoal!", hazard: { emoji: "🌩️", damage: 18, every: 1400, radius: 3.2, msg: "🌩️ Descarga direta!" }, weather: "storm", dark: 0.3 },
  { id: "seismic", name: "Tremor de Terra", icon: "🏚️", desc: "A terra tremeu: objectos caem e a cidade treme contigo.", npcLine: "Sentiste isso? A cidade abanou!", hazard: { emoji: "🏚️", damage: 13, every: 1500, radius: 3.6, msg: "🏚️ Um tijolo caiu-te em cima!" }, fx: { income: 0.9 } },
  { id: "flood", name: "Maré Alta", icon: "🌊", desc: "A água subiu pelas ruas. Onde há poças, há perigo.", npcLine: "A minha rua virou rio!", hazard: { emoji: "🌊", damage: 9, every: 1000, radius: 3.8, msg: "🌊 Uma onda levou-te as pernas!" }, weather: "rain", fx: { speed: 0.85 } },
  { id: "metaldust", name: "Poeira Metálica", icon: "🌫️", desc: "Uma fábrica libertou poeira. Cansa e irrita os olhos.", npcLine: "Não consigo ver nada com isto.", hazard: { emoji: "🌫️", damage: 4, every: 1000, radius: 4.2, msg: "🌫️ Poeira nos olhos!" }, weather: "fog", fx: { energy: -0.2 } },
  { id: "hornets", name: "Vespas Asiáticas", icon: "🦟", desc: "As vespas grandes chegaram. Corre, não é vergonha nenhuma.", npcLine: "Aquilo voa? Aquilo voa!", hazard: { emoji: "🦟", damage: 11, every: 900, radius: 3, msg: "🦟 Picada forte!" }, mood: "run" },
  { id: "icicle", name: "Estalactites de Gelo", icon: "🧊", desc: "O gelo nos telhados começou a cair. Cuidado ao passar junto aos prédios.", npcLine: "Não andes colado às paredes!", hazard: { emoji: "🧊", damage: 15, every: 1250, radius: 2.6, msg: "🧊 Um pedaço de gelo na cabeça!" }, weather: "snow" },
  { id: "angrybirds", name: "Aves Furiosas", icon: "🐦", desc: "As gaivotas decidiram defender o território. Ataca quem passa.", npcLine: "Olha o que ela me fez ao casaco!", hazard: { emoji: "🐦", damage: 4, every: 650, radius: 2.2, msg: "🐦 Uma gaivota atacou-te!" }, fx: { fun: -0.15 } },
];

// ─────────────────────────────────────────────────────────────────────────────
// 5. ECONOMIA, SOCIEDADE E POLÍTICA — 26 eventos
// ─────────────────────────────────────────────────────────────────────────────
const MODS: ChaosEvent[] = [
  { id: "marketcrash", name: "Crash da Bolsa", icon: "💥", desc: "Pânico nos mercados: ações em queda livre e negócios nervosos.", npcLine: "Vende tudo! Vende tudo!", fx: { stock: 0.7, income: 0.85, fun: -0.2 } },
  { id: "bubble", name: "Bolha Especulativa", icon: "🫧", desc: "Tudo vale mais do que devia. Aproveita enquanto dura.", npcLine: "Eu vendo a minha casa por milhões!", fx: { stock: 1.25, sell: 1.35 } },
  { id: "audit", name: "Inspeção Fiscal", icon: "🧾", desc: "A cidade está a ser auditada: negócios rendem menos e ninguém quer recibos.", npcLine: "Não digas que trabalhaste hoje.", fx: { income: 0.7, job: 0.8 } },
  { id: "lottery", name: "Lotaria da Cidade", icon: "🎟️", desc: "Sorteio popular: a sorte está no ar e os gastos sobem.", npcLine: "Comprei dez boletins. Dez!", fx: { sell: 1.2, income: 1.15, fun: 0.2 } },
  { id: "blackmarket", name: "Mercado Paralelo", icon: "🕶️", desc: "Mercadoria sem recibo a circular: vendas pagam muito mais.", npcLine: "Não perguntes de onde vem.", fx: { sell: 1.7, stock: 1.1 } },
  { id: "taxhike", name: "Subida de Impostos", icon: "🏛️", desc: "O município subiu os impostos: negócios rendem menos durante este período.", npcLine: "Outra taxa? Isto não é normal.", fx: { income: 0.65, job: 0.9 } },
  { id: "subsidy", name: "Subsídio Municipal", icon: "🤝", desc: "A câmara distribuiu apoios: comida mais barata e salários melhores.", npcLine: "Recebi um apoio, finalmente!", fx: { food: 0.65, job: 1.3 } },
  { id: "jobfair", name: "Feira de Emprego", icon: "🧑‍💼", desc: "Há emprego para todos: trabalhos pagam muito mais hoje.", npcLine: "Trouxe dez currículos e esperança.", fx: { job: 1.6 } },
  { id: "overstaff", name: "Excesso de Pessoal", icon: "🧑‍🏭", desc: "Toda a gente quer trabalhar: os salários caem.", npcLine: "Contrataram-me para não fazer nada.", fx: { job: 0.7 } },
  { id: "inflation", name: "Inflação Galopante", icon: "📈", desc: "Os preços subiram: comida caríssima, mas os negócios rendem mais.", npcLine: "Este pão custa o quê?!", fx: { food: 1.5, income: 1.35 } },
  { id: "deflation", name: "Deflação Misteriosa", icon: "📉", desc: "Os preços caíram de repente. Bom para ti, mau para os negócios.", npcLine: "Está tudo a metade do preço, é hoje!", fx: { food: 0.5, sell: 0.8, income: 0.85 } },
  { id: "tipday", name: "Dia das Gorduras", icon: "💵", desc: "Os clientes estão generosos: vendas e salários pagam mais.", npcLine: "Fica com o troco, fizeste bem.", fx: { sell: 1.4, job: 1.15 } },
  { id: "fame", name: "Viral na Cidade", icon: "📲", desc: "Um vídeo da cidade correu o país: turistas e vendas a subir.", npcLine: "Apareci no vídeo! Do lado esquerdo!", fx: { income: 1.5, sell: 1.3, fun: 0.2 } },
  { id: "scandal", name: "Escândalo Público", icon: "🗞️", desc: "Um escândalo paralisou os negócios. Toda a gente fala, ninguém compra.", npcLine: "É tudo mentira. Ou não.", fx: { income: 0.75, fun: -0.15 } },
  { id: "election", name: "Eleições na Cidade", icon: "🗳️", desc: "Comícios por todo o lado: comida grátis e promessas a mais.", npcLine: "Prometeu tudo, como sempre.", fx: { food: 0.7, fun: 0.25, income: 0.95 } },
  { id: "curfew", name: "Recolher Obrigatório", icon: "🚫", desc: "Toque de recolher: negócios fecham mais cedo e a cidade fica tensa.", npcLine: "Tenho de ir para casa, já é tarde.", fx: { income: 0.6, fun: -0.3 }, dark: 0.35, hours: [22, 5] },
  { id: "freebus", name: "Transportes Grátis", icon: "🚌", desc: "A cidade ofereceu transportes públicos: andar cansa menos.", npcLine: "De graça? Vou de autocarro até ao fim da linha.", fx: { energy: 0.2, speed: 1.1 } },
  { id: "taxistrike", name: "Greve dos Táxis", icon: "🚕", desc: "Os táxis pararam: as ruas estão livres e tudo é mais rápido.", npcLine: "A pé não é assim tão mau.", fx: { speed: 1.15, income: 0.9 } },
  { id: "foodtruck", name: "Invasão de Food Trucks", icon: "🚚", desc: "Comida de rua por todo o lado: fome e preços em baixa.", npcLine: "Aquele camião tem tacos!", fx: { food: 0.55, fun: 0.2 } },
  { id: "charity", name: "Campanha de Solidariedade", icon: "❤️", desc: "Os habitantes juntaram-se para ajudar: saúde e diversão a subir.", npcLine: "Doei metade do meu salário, admito.", fx: { health: 0.35, fun: 0.3 } },
  { id: "gossip", name: "Fofoca Geral", icon: "💬", desc: "Todos falam de todos. A diversão sobe, os negócios descem.", npcLine: "É verdade? Contei a mais uma pessoa.", fx: { fun: 0.3, income: 0.85 } },
  { id: "fashionweek", name: "Semana da Moda", icon: "👗", desc: "A cidade quer parecer bem: vendas em alta e tudo mais caro.", npcLine: "Isto está na moda? Então visto.", fx: { sell: 1.4, food: 1.15, fun: 0.2 } },
  { id: "techboom", name: "Ave de Startup", icon: "🚀", desc: "Nasceu uma tecnológica: salários altos e ações a subir.", npcLine: "Vou passar a chamar-me fundador.", fx: { job: 1.45, stock: 1.15 } },
  { id: "downturn", name: "Recessão Técnica", icon: "🏚️", desc: "Dois trimestres a descer: trabalhos e negócios pagam menos.", npcLine: "Corta na energia, corta em tudo.", fx: { job: 0.75, income: 0.8, stock: 0.8 } },
  { id: "olympiad", name: "Jogos do Bairro", icon: "🏅", desc: "A cidade organizou jogos: velocidade, diversão e vendas para cima.", npcLine: "Inscrevi-me em quatro modalidades.", fx: { speed: 1.2, fun: 0.35, sell: 1.15 } },
  { id: "freehealth", name: "Rastreio Gratuito", icon: "🩺", desc: "O hospital fez rastreios gratuitos: a saúde de todos sobe.", npcLine: "Fizeram-me análises e um elogio.", fx: { health: 0.5 } },
];

// ─────────────────────────────────────────────────────────────────────────────
// 6. CÉU, CLIMA E SOBRENATURAL — 20 eventos
// ─────────────────────────────────────────────────────────────────────────────
const SKIES: ChaosEvent[] = [
  { id: "bloodmoon", name: "Lua de Sangue", icon: "🌕", desc: "A lua ficou vermelha. A cidade não dorme e ninguém trabalha bem.", npcLine: "Olha o tamanho daquela lua!", fx: { job: 0.8, fun: 0.25 }, dark: 0.6, hours: [20, 5] },
  { id: "aurora", name: "Aurora Boreal", icon: "🌌", desc: "O céu encheu-se de cor: todos param para olhar.", npcLine: "Isto não acontece aqui, é impossível.", fx: { fun: 0.45, job: 0.85 }, hours: [21, 4], dark: 0.25 },
  { id: "northernheat", name: "Noite Tépida", icon: "🌙", desc: "A noite está estranhamente quente: as esplanadas enchem-se.", npcLine: "Não consigo dormir com este calor.", fx: { income: 1.2, fun: 0.25 }, hours: [21, 5] },
  { id: "rainbowdouble", name: "Arco-Íris Duplo", icon: "🌈", desc: "Dois arco-íris ao mesmo tempo. Dizem que dá sorte.", npcLine: "São dois! Conta-os!", fx: { fun: 0.4, health: 0.2, sell: 1.1 }, weather: "clear" },
  { id: "sandstorm", name: "Tempestade de Areia", icon: "🏜️", desc: "Veio areia do nada: ninguém vê a dois metros e andar cansa.", npcLine: "Tenho areia até aos dentes.", fx: { speed: 0.75, energy: -0.25 }, weather: "fog", dark: 0.2 },
  { id: "meteorite", name: "Meteorito Pequeno", icon: "☄️", desc: "Um meteorito caiu fora da cidade. Todos querem ver: venda de bens em alta.", npcLine: "Vou vender pedaços na internet.", fx: { sell: 1.5, fun: 0.25 } },
  { id: "ufo", name: "Avistamento UFO", icon: "🛸", desc: "Luzes estranhas no céu. Ninguém trabalha, todos filmam.", npcLine: "Está ali! Não, está ali!", fx: { job: 0.7, fun: 0.35 }, dark: 0.4, hours: [22, 4] },
  { id: "fogwave", name: "Nevoeiro Que Desce", icon: "🌫️", desc: "O nevoeiro entrou do mar e engoliu a cidade.", npcLine: "Onde está o semáforo? Onde estou eu?", fx: { speed: 0.8 }, weather: "fog" },
  { id: "thaw", name: "Degelo Repentino", icon: "💧", desc: "Tudo o que estava gelado derreteu de uma vez.", npcLine: "A rua virou uma piscina, cuidado.", fx: { speed: 0.9, energy: -0.15 }, weather: "rain" },
  { id: "heavensrent", name: "Céu Rasgado", icon: "🌩️", desc: "O céu abriu-se: raios, granizo e confusão geral.", npcLine: "Não saiam de casa!", fx: { income: 0.85, fun: -0.2 }, weather: "storm", dark: 0.4 },
  { id: "poltergeist", name: "Poltergeist", icon: "🪑", desc: "Objectos a mover-se sozinhos. A cidade está assustada.", npcLine: "A cadeira andou. Eu vi.", fx: { fun: -0.3, speed: 0.9 }, dark: 0.35, hours: [21, 5] },
  { id: "dejavu", name: "Déjà-vu Coletivo", icon: "🔮", desc: "Todos juram que já viveram este dia. Ninguém trabalha a sério.", npcLine: "Isto já aconteceu. Já disse isto antes.", fx: { job: 0.85, fun: 0.2 } },
  { id: "gravity", name: "Anomalia Gravitacional", icon: "🪐", desc: "Tudo pesa menos: salta mais alto e anda mais leve.", npcLine: "Sinto-me mais leve. Ou é impressão?", fx: { speed: 1.3, energy: 0.15 } },
  { id: "magnetic", name: "Tempestade Magnética", icon: "🧲", desc: "Telemóveis, rádios e semáforos em loucura.", npcLine: "O meu telemóvel reiniciou sozinho.", fx: { income: 0.85, fun: -0.1, sell: 1.1 }, dark: 0.2 },
  { id: "solarstorm", name: "Tempestade Solar", icon: "☀️", desc: "Uma onda de radiação aqueceu a cidade toda: tudo mais rápido.", npcLine: "O céu está laranja, olha!", fx: { speed: 1.15, job: 1.2 }, hours: [9, 17] },
  { id: "eclipse2", name: "Eclipse Duplo", icon: "🌑", desc: "O sol desapareceu outra vez, agora com anel de fogo.", npcLine: "Não olhes para o sol, olha para a sombra.", fx: { fun: 0.3, job: 0.85 }, dark: 0.8 },
  { id: "starfall", name: "Chuva de Estrelas", icon: "🌠", desc: "O céu está a cair estrelas. Pede um desejo e vende os pedaços.", npcLine: "Já pedi três desejos, faltam quatro.", fx: { fun: 0.4, sell: 1.2 }, hours: [21, 5], dark: 0.3 },
  { id: "seamist", name: "Névoa Salgada", icon: "🌊", desc: "A maresia entrou na cidade: metal a enferrujar, paciência a acabar.", npcLine: "A minha bicicleta ficou verde.", fx: { income: 0.9, health: -0.1 }, weather: "fog" },
  { id: "hailwind", name: "Vendaval de Granizo", icon: "🌬️", desc: "Vento e granizo de lado: andar é um desafio.", npcLine: "Estou a andar para trás!", fx: { speed: 0.7, energy: -0.25 }, weather: "storm" },
  { id: "clearsky", name: "Céu Limpo Absoluto", icon: "💙", desc: "O dia mais bonito do ano: todos saem à rua e gastam.", npcLine: "Hoje apetece viver, não achas?", fx: { fun: 0.5, sell: 1.15, income: 1.15 }, weather: "clear" },
];

export const EVENTS_89: ChaosEvent[] = [...MOODS, ...TIMES, ...SETS, ...RISKS, ...MODS, ...SKIES];
