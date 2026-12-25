// 9.9.2 — os tutoriais da cidade.
//
// Um catálogo único, escrito para quem nunca jogou: cada entrada diz ONDE fica, PORQUE é que
// importa e o que fazer, em passos pequenos que se avançam ou se fecham. A ordem em que
// aparecem depende da resposta ao painel de início («como queres começar?»), mas o índice
// mostra sempre tudo — nenhum lugar ou opção do jogo fica sem explicação.
//
// Este ficheiro é JS puro (com .d.mts ao lado) para poder ser provado em node, sem browser.

export const VERSAO_TUTORIAL992 = "9.9.2";

/** As famílias de tutoriais, pela ordem em que fazem sentido para um jogador novo. */
export const CATEGORIAS992 = [
  { id: "base", nome: "Primeiros passos", emoji: "🚩", nota: "Os primeiros minutos na cidade" },
  { id: "dinheiro", nome: "Ganhar a vida", emoji: "💰", nota: "Trabalho, tarefas e contas" },
  { id: "vida", nome: "Comer, dormir, viver", emoji: "🍽️", nota: "Fome, energia, casa e saúde" },
  { id: "social", nome: "Gente e fama", emoji: "🤝", nota: "Habitantes, rede social e eventos" },
  { id: "telefone", nome: "Telefone", emoji: "📱", nota: "As aplicações do WyOS" },
  { id: "cidade", nome: "Cidade e viagens", emoji: "🧭", nota: "Mapa, táxi, sítios e transportes" },
  { id: "negocios", nome: "Negócios e terrenos", emoji: "🏪", nota: "Comprar, abrir, gerir, anunciar" },
  { id: "extras", nome: "Extras e ajustes", emoji: "🎛️", nota: "Fotos, jogos, gráficos e detalhes" },
];

/**
 * As cinco formas de começar. A escolha no painel inicial só muda a ORDEM dos primeiros
 * tutoriais — não fecha nenhum: o resto continua a aparecer quando for relevante.
 */
export const TRILHAS992 = [
  {
    id: "dinheiro",
    nome: "Ganhar dinheiro",
    emoji: "💰",
    resumo: "Trabalho, tarefas e contas — o caminho mais directo para a primeira fortuna.",
    porque: "É a trilha de quem quer ver o saldo a subir já hoje: primeiro um turno, depois as tarefas dos habitantes e só então as compras.",
    ordens: ["medidores", "mover", "trabalho", "tarefas", "dinheiro-guardar", "interagir", "telefone"],
  },
  {
    id: "casa",
    nome: "Casa e vida calma",
    emoji: "🏠",
    resumo: "Comer, dormir, arranjar casa e não desmaiar na rua.",
    porque: "Para quem quer primeiro sentir a cidade: os medidores, a comida, o sono e a renda de uma casa.",
    ordens: ["medidores", "mover", "comer", "dormir", "alugar-casa", "interagir", "telefone"],
  },
  {
    id: "social",
    nome: "Conhecer gente",
    emoji: "🤝",
    resumo: "Falar com habitantes, rede social, eventos e fama.",
    porque: "Para quem gosta de gente: conversas, favores, o Wychat e os eventos que dão fama.",
    ordens: ["medidores", "mover", "habitantes", "wychat", "fama-eventos", "telefone"],
  },
  {
    id: "explorar",
    nome: "Explorar a cidade",
    emoji: "🧭",
    resumo: "Mapa, táxi, sítios, fotos e tudo o que há para ver.",
    porque: "Para quem quer andar por todo o lado: o mapa, o táxi, os sítios e a câmara sempre à mão.",
    ordens: ["medidores", "mover", "mapa", "taxi", "interagir", "fotos", "telefone"],
  },
  {
    id: "negocio",
    nome: "Abrir um negócio",
    emoji: "🏪",
    resumo: "Terreno, loja, equipa e publicidade — o império a partir do zero.",
    porque: "Para quem já pensa em patrão: primeiro capital, depois terreno, loja, equipa e anúncios.",
    ordens: ["medidores", "mover", "trabalho", "dinheiro-guardar", "terrenos", "negocio", "telefone"],
  },
];

/**
 * O catálogo. Campos:
 *  - id, titulo, categoria, relevancia (1-5)
 *  - onde:      onde fica essa opção (texto para o índice)
 *  - porque:    porque é que isto importa a quem nunca jogou
 *  - passos:    1-3 frases curtas, cada uma um «Avançar»
 *  - alvo:      selector do elemento a iluminar (opcional; se não existir, só aparece o cartão)
 *  - quando:    quando é que este tutorial deve aparecer sozinho
 *      {tipo:"inicio"}                       sempre (fila de abertura)
 *      {tipo:"telefone"}                     telefone aberto
 *      {tipo:"app", app:"taxi"|apps:[...]}   uma (ou várias) aplicações do telefone abertas
 *      {tipo:"interior"}                     dentro de qualquer sítio
 *      {tipo:"interior-palavra", palavras:[...]}   dentro de um sítio que mostra estas palavras
 *      {tipo:"perto"}                        painel de acções «por perto»
 *      {tipo:"seletor", seletor:"[...]"}     quando este elemento existe no ecrã
 *      {tipo:"estado", regra:"sem-casa"|"fome"|"energia"|"dinheiro-baixo"|"primeiro-dia"}
 */
export const TUTORIAIS992 = [
  // ── primeiros passos ────────────────────────────────────────────────────────────
  {
    id: "medidores",
    titulo: "Os teus quatro medidores",
    categoria: "base",
    relevancia: 5,
    onde: "Barra do topo do ecrã",
    alvo: '[data-game-hud="shared"]',
    porque: "São a tua vida na cidade. Se a fome ou a energia chegarem a zero, perdes vida e podes desmaiar na rua.",
    passos: [
      "No cimo do ecrã tens quatro barras: vida, fome, energia e diversão. Elas descem sozinhas com o tempo e com o que fazes.",
      "Fome baixa resolve-se a comer; energia a dormir; diversão com lazer, jogos ou conversas. A vida só se recupera com cuidado (ou no hospital, se desmaiar).",
      "Toca na barra para a recolher e ver mais do mundo. Ela volta a abrir quando quiseres.",
    ],
    quando: { tipo: "inicio" },
  },
  {
    id: "mover",
    titulo: "Andar, correr e olhar",
    categoria: "base",
    relevancia: 5,
    onde: "Todo o mundo 3D",
    porque: "Sem te moveres não chegas a lado nenhum — e a câmara é o que te deixa ver as portas e os letreiros.",
    passos: [
      "No telemóvel usa o joystick no canto inferior esquerdo e arrasta no ecrã para rodar a câmara.",
      "No computador: W A S D (ou setas) para andar, Shift para correr, e o rato para olhar.",
      "E é a acção principal, Q a secundária. Perto de uma pessoa ou porta aparece um painel com o que podes fazer.",
    ],
    quando: { tipo: "inicio" },
  },
  {
    id: "interagir",
    titulo: "O painel «por perto»",
    categoria: "base",
    relevancia: 5,
    onde: "Canto inferior, quando te aproximas de algo",
    alvo: "[data-nearby-panel]",
    porque: "É por aqui que entras nas lojas, falas com as pessoas, trabalhas e apanhas tarefas. Sem este painel não se faz nada.",
    passos: [
      "Aproxima-te de uma pessoa, de uma porta ou de um balcão e o painel aparece com botões.",
      "Cada botão diz o que faz e quanto custa ou quanto paga. Se não houver nada por perto, o painel desaparece.",
      "Se um botão estiver desactivado, falta-te dinheiro, licença, ou já estás a fazer outra coisa.",
    ],
    quando: { tipo: "perto" },
  },
  {
    id: "telefone",
    titulo: "O telefone é o centro de tudo",
    categoria: "base",
    relevancia: 5,
    onde: "Botão 📱 no canto inferior direito",
    alvo: '[data-phone-button="true"]',
    porque: "Mapa, táxi, dinheiro digital, encomendas, contactos, jogos e as definições do jogo vivem todos aqui dentro.",
    passos: [
      "Toca no botão 📱 para abrir o telefone. Dentro dele, as aplicações estão num ecrã inicial com ícones.",
      "Começa por três: Mapa (📍) para te orientares, WyPress para o dinheiro digital e Definições (⚙️) para os gráficos e o som.",
      "O telefone tem bateria: se chegar a 0% desliga-se. Carregas em casa ou numa loja WyTel.",
    ],
    quando: { tipo: "telefone" },
  },
  {
    id: "campanha",
    titulo: "A campanha dá-te um rumo",
    categoria: "base",
    relevancia: 4,
    onde: "Painel do HUD (ex.: «1/32 · Primeiro passo»)",
    porque: "Há uma campanha de dezenas de missões que serve de guia. Se te perderes, volta a ela — diz sempre qual é o próximo passo.",
    passos: [
      "No painel do HUD vês a missão actual e o progresso (por exemplo 1/32).",
      "As missões encadeiam-se: concluir uma abre a seguinte e quase sempre paga dinheiro ou fama.",
      "Podes ignorar a campanha e viver à tua maneira — ela fica à espera, não desaparece.",
    ],
    quando: { tipo: "inicio" },
  },
  {
    id: "guardar-sair",
    titulo: "O jogo guarda-se sozinho",
    categoria: "base",
    relevancia: 3,
    onde: "Botão «Sair» no canto superior direito",
    alvo: '[data-game-hud="shared"]',
    porque: "Ninguém quer perder uma tarde de jogo por fechar o separador. O progresso vai para o aparelho automaticamente.",
    passos: [
      "Tudo o que ganhas fica guardado no teu aparelho: dinheiro, casa, carro, fotos e tarefas.",
      "Mesmo assim, usa «Sair» quando acabares: além de guardar, mostra o resumo da sessão.",
      "Se jogares online, o servidor também guarda a tua parte — podes voltar noutro aparelho com o mesmo código.",
    ],
    quando: { tipo: "estado", regra: "primeiro-dia" },
  },
  {
    id: "avisos-minimapa",
    titulo: "Avisos e minimapa",
    categoria: "base",
    relevancia: 2,
    onde: "Debaixo do painel do HUD e canto superior esquerdo",
    porque: "Os avisos dizem o que acabou de acontecer (pagaram-te, desmaiaste, a tarefa fechou). O minimapa mostra onde estás.",
    passos: [
      "Os avisos aparecem por baixo das barras e desaparecem sozinhos; o × fecha um aviso à frente.",
      "O minimapa mostra a cidade, os teus pontos e o caminho. Podes ampliá-lo e recolhê-lo.",
      "Se um aviso importante passar depressa, o mesmo assunto fica no telefone, na app Central.",
    ],
    quando: { tipo: "inicio" },
  },

  // ── dinheiro ────────────────────────────────────────────────────────────────────
  {
    id: "trabalho",
    titulo: "Trabalhar por turnos",
    categoria: "dinheiro",
    relevancia: 5,
    onde: "Fábrica, mina, pesca e outros postos de trabalho",
    porque: "É a forma mais segura de fazer os primeiros dólares: pagam no fim do turno e a perícia sobe, o que aumenta o ordenado.",
    passos: [
      "Procura o posto de trabalho (fábrica, mina, pesca) e aproxima-te. No painel aparece «Trabalhar» com o valor que recebes.",
      "Cada turno gasta energia. Trabalhar sem energia rende menos e pode não contar — come e dorme antes.",
      "Quanto mais turnos fizeres, maior a perícia e maior o pagamento por turno.",
    ],
    quando: { tipo: "perto" },
  },
  {
    id: "tarefas",
    titulo: "Tarefas dos habitantes",
    categoria: "dinheiro",
    relevancia: 5,
    onde: "Falas com um habitante e ele pede-te um favor",
    porque: "São dinheiro rápido e variado: levar algo a um sítio, entregar uma encomenda. O prémio aparece antes de aceitares.",
    passos: [
      "Fala com um habitante (E ou «Conversar»). Muitas vezes ele dá-te uma tarefa apontada a um sítio da cidade.",
      "Vai ao sítio indicado e conclui no painel com «Concluir tarefa». O prémio entra na conta na hora.",
      "Concluir uma tarefa não te mete dentro da loja — podes continuar a andar. O que ficou feito aparece nos avisos.",
    ],
    quando: { tipo: "perto" },
  },
  {
    id: "dinheiro-guardar",
    titulo: "WyPress: o dinheiro digital",
    categoria: "dinheiro",
    relevancia: 4,
    onde: "Telefone → WyPress",
    alvo: '[data-phone-app="wypress"]',
    porque: "Guardar o dinheiro num sítio seguro rende juros, dá-te cartão e descontos, e evita andar com tudo no bolso.",
    passos: [
      "Abre o WyPress no telefone: tens conta com código (WP-…), cartão, histórico e transferências.",
      "Depositar é gratuito quando é feito no banco; levantar fora do banco paga taxa. Deixa o dinheiro a render.",
      "Também há empréstimo — só o pedes se tiveres como pagar, porque a dívida aparece no teu saldo.",
    ],
    quando: { tipo: "app", app: "wypress" },
  },
  {
    id: "entregas",
    titulo: "Encomendas (WyEntrega)",
    categoria: "dinheiro",
    relevancia: 3,
    onde: "Telefone → WyEntrega",
    alvo: '[data-phone-app="orders80"]',
    porque: "Podes mandar entregar comida e coisas a casa em vez de andares tu, e podes trabalhar como estafeta.",
    passos: [
      "A app mostra catálogo, cotação do envio e escolha de cacifo. Confirmas e pagas.",
      "Depois vês o estafeta a caminho e o progresso em directo — não precisas de esperar parado.",
      "No fim podes avaliar o estafeta. As encomendas que mandas também te podem valer tarefas.",
    ],
    quando: { tipo: "app", app: "orders80" },
  },
  {
    id: "lojas-comprar",
    titulo: "Comprar nas lojas",
    categoria: "dinheiro",
    relevancia: 3,
    onde: "Dentro das lojas da cidade",
    alvo: "[data-interior-slot]",
    porque: "É onde compras comida, roupa, acessórios e material. Cada loja tem o seu balcão e os seus preços.",
    passos: [
      "Entra numa loja (botão «Entrar»). Lá dentro aproxima-te do balcão e escolhe o produto.",
      "Confirma o preço antes de comprar — o dinheiro sai na hora e o item fica na mochila ou vestido.",
      "Se não chega o dinheiro, o botão fica bloqueado e diz quanto falta.",
    ],
    quando: { tipo: "interior-palavra", palavras: ["comprar", "loja", "balcão", "mercado", "boutique"] },
  },
  {
    id: "carros",
    titulo: "Carros e condução",
    categoria: "dinheiro",
    relevancia: 3,
    onde: "Stand de carros da cidade",
    porque: "Um carro poupa tempo a atravessar a cidade e é um marco de progresso — mas custa dinheiro e precisa de sítio para estacionar.",
    passos: [
      "No stand vês modelos, preços e características. Só compras se o saldo chegar.",
      "Depois de comprado, o carro é teu: entras, conduzes e voltas a sair onde quiseres.",
      "Conduzir é diferente de andar: usa os mesmos comandos, mas com mais inércia. Bate com cuidado.",
    ],
    quando: { tipo: "interior-palavra", palavras: ["stand", "carro", "concessionária", "veículo"] },
  },
  {
    id: "viagens",
    titulo: "Viagens entre cidades",
    categoria: "dinheiro",
    relevancia: 2,
    onde: "Bilheteira / estação de viagens",
    porque: "Há mais cidades além desta, cada uma com preços, clima e gente diferente. Viajar abre oportunidades novas.",
    passos: [
      "Na bilheteira escolhes o destino e pagas o bilhete.",
      "A viagem leva-te para a outra cidade com o teu dinheiro, casa e pertences.",
      "Voltar é outra viagem: planeia o dinheiro do regresso.",
    ],
    quando: { tipo: "interior-palavra", palavras: ["bilhete", "viagem", "destino", "estação"] },
  },

  // ── vida ────────────────────────────────────────────────────────────────────────
  {
    id: "comer",
    titulo: "Comer antes de a fome apertar",
    categoria: "vida",
    relevancia: 5,
    onde: "Restaurantes, lojas de comida e WyEntrega",
    porque: "A fome a zero tira-te vida. Comer é a coisa mais barata que podes fazer para não desmaiar.",
    passos: [
      "Compra comida numa loja, come num restaurante ou manda vir pela WyEntrega.",
      "Cada comida recupera uma quantidade diferente de fome — vê o efeito antes de pagar.",
      "Não deixes a barra vermelha: quando começa a piscar, é o aviso de que estás a perder vida.",
    ],
    quando: { tipo: "estado", regra: "fome" },
  },
  {
    id: "dormir",
    titulo: "Dormir para recuperar energia",
    categoria: "vida",
    relevancia: 5,
    onde: "Casa própria, hotel ou estalagem",
    porque: "Energia a zero pára tudo: sem ela não trabalhas nem corres. Dormir é a forma mais rápida de voltar ao máximo.",
    passos: [
      "Em casa, aproxima-te da cama e escolhe «Dormir»: é grátis e recupera energia (dormir bem recupera mais).",
      "Sem casa, há hotel e estalagem que cobram por noite — mais caro, mas resolve.",
      "Ao acordar o dia avança; a cidade continua a viver enquanto dormes.",
    ],
    quando: { tipo: "estado", regra: "energia" },
  },
  {
    id: "hospital",
    titulo: "Desmaiar e o hospital",
    categoria: "vida",
    relevancia: 4,
    onde: "Hospital da cidade",
    alvo: "[data-interior-slot]",
    porque: "Se a vida chegar a zero desmaias e acordas no hospital. Não morres, mas perdes tempo e dinheiro — e é evitável.",
    passos: [
      "Fome, sede de sono e acidentes tiram vida. O hospital devolve-te a vida e cobra o atendimento.",
      "Na farmácia do hospital compras o que precisas para recuperar mais depressa.",
      "Se vires a vida a descer, come e dorme já — sai mais barato do que desmaiar.",
    ],
    quando: { tipo: "interior-palavra", palavras: ["hospital", "farmácia", "consulta"] },
  },
  {
    id: "alugar-casa",
    titulo: "Arranjar casa",
    categoria: "vida",
    relevancia: 4,
    onde: "Telefone → Loja no mapa, ou cartazes de arrendamento",
    porque: "Com casa tens cama para dormir, sítio para carregar o telefone e um endereço teu. É o primeiro grande passo de estabilidade.",
    passos: [
      "Vê casas disponíveis no mapa ou nos cartazes. Cada uma tem renda e condições.",
      "Alugar exige dinheiro adiantado; comprar é mais caro mas a renda desaparece.",
      "Se não pagares a renda a tempo podes perder a casa — o aviso aparece no telefone.",
    ],
    quando: { tipo: "estado", regra: "sem-casa" },
  },
  {
    id: "mobilia",
    titulo: "Mobilar e decorar",
    categoria: "vida",
    relevancia: 3,
    onde: "Loja de mobília e editor de casa",
    porque: "Mobília boa (cama, sofá, duche) recupera melhor os medidores e dá-te um sítio para receber amigos.",
    passos: [
      "Compra móveis e coloca-os no editor de casa: arrastas para a posição e rodas como quiseres.",
      "Uma cama melhor enche a energia mais depressa; um sofá melhora a diversão.",
      "Podes convidar outros jogadores a entrar em tua casa quando jogas online.",
    ],
    quando: { tipo: "interior-palavra", palavras: ["mobília", "móvel", "decorar", "casa"] },
  },

  // ── social ──────────────────────────────────────────────────────────────────────
  {
    id: "habitantes",
    titulo: "Falar com os habitantes",
    categoria: "social",
    relevancia: 4,
    onde: "Qualquer pessoa na rua",
    alvo: "[data-nearby-panel]",
    porque: "Os habitantes dão tarefas, dão conselhos e lembram-se de ti: quanto melhor a relação, melhores as oportunidades.",
    passos: [
      "Aproxima-te de uma pessoa e escolhe «Conversar» (ou E). Ela apresenta-se e diz o que faz.",
      "As opções mostram o efeito: conversa normal, conselho, ou tarefa. Repetir a mesma pessoa cansa-a.",
      "Trata bem quem te trata bem — a cidade comenta o que fazes.",
    ],
    quando: { tipo: "perto" },
  },
  {
    id: "wychat",
    titulo: "Wychat, a rede social da cidade",
    categoria: "social",
    relevancia: 3,
    onde: "Telefone → Wychat",
    alvo: '[data-phone-app="wychat"]',
    porque: "É onde a cidade fala: publicar dá-te fama e os outros jogadores vêem o que escreves.",
    passos: [
      "Abre o Wychat e lê o que os habitantes publicaram hoje.",
      "Publica uma mensagem: ganhas visibilidade (e às vezes fama).",
      "Online, o que escreves aparece também aos outros jogadores do servidor.",
    ],
    quando: { tipo: "app", app: "wychat" },
  },
  {
    id: "contactos-chamadas",
    titulo: "Contactos, chamadas e SMS",
    categoria: "social",
    relevancia: 2,
    onde: "Telefone → Contactos · Chamadas · SMS",
    alvo: "[data-contacts94]",
    porque: "Guardar alguém nos contactos é o que te deixa voltar a falar com essa pessoa — ou ligar-lhe a sério.",
    passos: [
      "Em Contactos procuras por nome e abres a ficha de quem conheceste.",
      "Podes ligar ou mandar SMS. Online, as chamadas entre jogadores têm áudio.",
      "Chamadas e mensagens gastam bateria e, online, precisam de rede.",
    ],
    quando: { tipo: "app", apps: ["contacts", "dial", "sms"] },
  },
  {
    id: "fama-eventos",
    titulo: "Eventos da cidade e fama",
    categoria: "social",
    relevancia: 3,
    onde: "Avisos do HUD e telefone",
    porque: "A cidade organiza eventos (festas, feiras, concertos). Ir e participar dá fama, e a fama abre portas e preços.",
    passos: [
      "Os eventos aparecem nos avisos e no telefone com hora e local.",
      "Chegar a horas e participar rende mais do que aparecer no fim.",
      "A fama acumulada desbloqueia conteúdos (por exemplo convites).",
    ],
    quando: { tipo: "seletor", seletor: '[data-social-hud="true"]' },
  },
  {
    id: "multijogador",
    titulo: "Jogar com outras pessoas",
    categoria: "social",
    relevancia: 3,
    onde: "Menu principal → Multijogador",
    porque: "No mesmo servidor vês outros jogadores a andar pela cidade, a falar e a fazer negócio contigo.",
    passos: [
      "No menu escolhes um servidor público ou crias o teu; para entrar num de um amigo precisas do código.",
      "Dentro do jogo, os outros jogadores aparecem como personagens reais, com nome.",
      "O progresso online fica no servidor: podes voltar noutro aparelho com o mesmo código.",
    ],
    quando: { tipo: "inicio" },
  },
  {
    id: "fotos",
    titulo: "Fotografar e a galeria",
    categoria: "social",
    relevancia: 4,
    onde: "Telefone → Câmara · Galeria",
    alvo: "[data-camera-ignore]",
    porque: "As fotos ficam guardadas na galeria para reveres e partilhares os momentos da cidade.",
    passos: [
      "Abre a câmara no telefone e aponta ao que queres. A moldura mostra o que vai sair.",
      "Todas as fotos vão para a galeria, onde podes ver, partilhar e apagar.",
    ],
    quando: { tipo: "seletor", seletor: "[data-galeria98]" },
  },
  {
    id: "desporto",
    titulo: "Desporto e provas",
    categoria: "social",
    relevancia: 3,
    onde: "Clube / ginásio da cidade",
    alvo: "[data-sports-interior]",
    porque: "Treinar dá atributos, competir dá prémios e troféus, e é das formas mais divertidas de subir na cidade.",
    passos: [
      "No clube escolhes treino livre ou uma prova. Cada modalidade tem regras próprias.",
      "Treinar melhora o teu desempenho; competir dá dinheiro e fama se ganhares.",
      "Depois da prova há um relatório com o resultado e o que ganhaste.",
    ],
    quando: { tipo: "seletor", seletor: "[data-sports-interior]" },
  },

  // ── telefone ────────────────────────────────────────────────────────────────────
  {
    id: "mapa",
    titulo: "O mapa e a rota",
    categoria: "telefone",
    relevancia: 4,
    onde: "Telefone → Loja no mapa (📍)",
    alvo: '[data-phone-app="map"]',
    porque: "Sem mapa andas às voltas. Ele mostra os sítios, os preços e leva-te até lá.",
    passos: [
      "No mapa vês a cidade com os pontos importantes: lojas, hospital, banco, trabalho e casa.",
      "Escolhe um destino e traça a rota — o caminho aparece no minimapa.",
      "«Loja no mapa» também serve para comprar coisas do telefone sem sair do sítio onde estás.",
    ],
    quando: { tipo: "app", app: "map" },
  },
  {
    id: "taxi",
    titulo: "WyTáxi",
    categoria: "telefone",
    relevancia: 4,
    onde: "Telefone → WyTáxi (🚕)",
    alvo: '[data-phone-app="taxi"]',
    porque: "É a forma mais rápida de atravessar a cidade quando não tens carro — e paga-se pela distância.",
    passos: [
      "Abre o WyTáxi, escolhe o destino no mapa e confirma. A tarifa aparece antes de chamares.",
      "O carro vem ter contigo (vês o progresso) e leva-te ao destino sem andares tu.",
      "Em cima da hora, o táxi pode demorar: se puderes, anda a pé para curtas distâncias.",
    ],
    quando: { tipo: "app", app: "taxi" },
  },
  {
    id: "loja-telefone",
    titulo: "WyTel: o teu telefone",
    categoria: "telefone",
    relevancia: 3,
    onde: "Telefone → WyTel (📶)",
    alvo: "[data-phone-shop]",
    porque: "O modelo do telefone decide quantas aplicações cabem e que funções tens. Um telefone fraco também tem menos bateria.",
    passos: [
      "No WyTel compras modelos e operador de rede. Modelos melhores têm mais espaço e apps.",
      "A rede decide a cobertura: sem rede não há chamadas nem downloads.",
      "Podes ligar o modo avião para poupar bateria quando não precisares de rede.",
    ],
    quando: { tipo: "app", app: "store" },
  },
  {
    id: "appstore",
    titulo: "WyApps: instalar aplicações",
    categoria: "telefone",
    relevancia: 2,
    onde: "Telefone → WyApps",
    alvo: '[data-phone-app="appstore"]',
    porque: "Algumas aplicações (WyEntrega, Pulso, Pares) não vêm instaladas: só aparecem depois de as instalares aqui.",
    passos: [
      "No WyApps vês o que está instalado, o espaço usado e o que podes instalar.",
      "Instalar gasta espaço e, por vezes, dados. A Central avisa quando terminar.",
      "Se o telefone encher, remove uma aplicação que não uses.",
    ],
    quando: { tipo: "app", app: "appstore" },
  },
  {
    id: "bateria",
    titulo: "Bateria e carregamento",
    categoria: "telefone",
    relevancia: 2,
    onde: "Barra do telefone / app Ligação",
    alvo: '[data-phone-app="network80"]',
    porque: "Um telefone a 0% desliga-se e ficas sem mapa, sem táxi e sem dinheiro digital.",
    passos: [
      "A bateria desce com o uso e com o tempo. Vê-se na barra do telefone.",
      "Carregas em casa ou numa loja WyTel; a app Ligação mostra a rede e o modo avião.",
      "Com o telefone desligado a bateria volta devagar — carregar é sempre mais rápido.",
    ],
    quando: { tipo: "app", app: "network80" },
  },
  {
    id: "notas-calculadora",
    titulo: "Notas, Calculadora e Temas",
    categoria: "telefone",
    relevancia: 1,
    onde: "Telefone → Notas · Calculadora · Temas",
    alvo: '[data-phone-app="notes"]',
    porque: "São os extras do telemóvel: apontar o que queres fazer, fazer contas e mudar o aspecto do telefone.",
    passos: [
      "As Notas guardam texto teu para não te esqueceres de um destino ou de um preço.",
      "A Calculadora faz contas rápidas (por exemplo quanto falta para um carro).",
      "Os Temas mudam cores e papéis de parede do telefone.",
    ],
    quando: { tipo: "app", apps: ["notes", "calculator", "themes"] },
  },
  {
    id: "definicoes",
    titulo: "Definições: gráficos, som e acessibilidade",
    categoria: "telefone",
    relevancia: 3,
    onde: "Telefone → Definições (⚙️)",
    alvo: '[data-phone-app="settings"]',
    porque: "Se o jogo estiver lento no teu aparelho, é aqui que baixas os gráficos — e onde ajustas o som e a privacidade.",
    passos: [
      "Em Definições → Gráficos escolhes qualidade automática ou manual (resolução, distância, sombras).",
      "Qualidade mais baixa = mais fluidez e menos bateria. O jogo continua igual.",
      "Também aqui tens som e a opção de tamanho do HUD, para ajustares a barra do topo.",
    ],
    quando: { tipo: "app", app: "settings" },
  },
  {
    id: "wyads-app",
    titulo: "WyAds: anunciar o teu negócio",
    categoria: "negocios",
    relevancia: 2,
    onde: "Telefone → WyAds (📣)",
    alvo: "[data-wyads981]",
    porque: "Com um negócio aberto, um anúncio bem feito traz clientes. Escolhes ícone, cor, emojis e o texto do cartaz.",
    passos: [
      "No WyAds crias a campanha do teu negócio: ícone, cor de fundo, emojis e mensagem.",
      "A pré-visualização mostra exactamente o cartaz que os habitantes vão ver.",
      "A campanha custa dinheiro e dura um tempo: vê os resultados antes de repetir.",
    ],
    quando: { tipo: "seletor", seletor: "[data-wyads981]" },
  },

  // ── cidade ──────────────────────────────────────────────────────────────────────
  {
    id: "restaurantes",
    titulo: "Restaurantes: sentar e comer",
    categoria: "cidade",
    relevancia: 3,
    onde: "Restaurantes da cidade",
    porque: "Comer sentado num restaurante enche mais a fome do que um lanche de rua — e dá diversão.",
    passos: [
      "Entra, aproxima-te de uma mesa e escolhe «Sentar». A ementa abre com preços.",
      "Escolhe o prato e confirma: o dinheiro sai e a comida chega à mesa.",
      "Come para recuperar fome. Mesas ocupadas ficam indisponíveis — há sempre outra.",
    ],
    quando: { tipo: "interior-palavra", palavras: ["ementa", "restaurante", "mesa", "prato"] },
  },
  {
    id: "municipio",
    titulo: "Município e documentos",
    categoria: "cidade",
    relevancia: 2,
    onde: "Edifício do município",
    porque: "Licenças e documentos tratam-se aqui. Sem licença não abres certos negócios.",
    passos: [
      "No município pedes documentos e licenças no balcão certo.",
      "Cada pedido tem custo e prazo; o estado aparece no telefone.",
      "Guarda o comprovativo: é o que prova que podes operar.",
    ],
    quando: { tipo: "interior-palavra", palavras: ["município", "municipal", "licença", "documento"] },
  },
  {
    id: "mansoes",
    titulo: "Mansões e visitas",
    categoria: "cidade",
    relevancia: 2,
    onde: "Portões das mansões",
    alvo: "[data-mansion-id]",
    porque: "As mansões são o objectivo de muito dinheiro: comprar, visitar e mostrar. Ver primeiro ajuda a escolher.",
    passos: [
      "Chega ao portão e vê a ficha: preço, quartos e serviços.",
      "Podes visitar antes de comprar (algumas cobram entrada).",
      "Comprar uma mansão exige muito dinheiro — é um objectivo de longo prazo.",
    ],
    quando: { tipo: "seletor", seletor: "[data-mansion-id]" },
  },
  {
    id: "arcade",
    titulo: "Arcada e jogos",
    categoria: "cidade",
    relevancia: 2,
    onde: "Arcada / sala de jogos",
    porque: "Os jogos da arcada enchem a diversão e às vezes dão prémios — é descanso, não trabalho.",
    passos: [
      "Entra na arcada e escolhe uma máquina; algumas cobram entrada.",
      "Cada jogo tem regras próprias. Ganhar dá prémio; perder não tira dinheiro.",
      "A diversão sobe sempre, ganhes ou não.",
    ],
    quando: { tipo: "interior-palavra", palavras: ["arcada", "jogo", "máquina", "bilhar"] },
  },
  {
    id: "mochila",
    titulo: "Mochila e o que levas",
    categoria: "cidade",
    relevancia: 3,
    onde: "Telefone ou painel do jogador",
    porque: "Tens espaço limitado. Se a mochila estiver cheia, não apanhas nem compras mais nada.",
    passos: [
      "A mochila mostra o que levas e quanto espaço já usaste.",
      "Mochilas maiores compram-se nas lojas; algumas roupas e acessórios também dão espaço.",
      "Podes vender ou usar o que tens para libertar lugar.",
    ],
    quando: { tipo: "seletor", seletor: "[data-bag-cap]" },
  },
  {
    id: "guarda-roupa",
    titulo: "Roupa e acessórios",
    categoria: "cidade",
    relevancia: 3,
    onde: "Loja de roupa / guarda-roupa",
    porque: "A roupa muda como os habitantes te tratam e o que podes vestir; acessórios dão pequenos bónus.",
    passos: [
      "Na loja experimentas e compras peças: camisa, calças, sapatos e cabelo.",
      "No guarda-roupa trocas de roupa a qualquer momento, sem gastar dinheiro.",
      "Alguns acessórios (relógio, mala) dão bónus; lê a descrição antes de comprar.",
    ],
    quando: { tipo: "interior-palavra", palavras: ["roupa", "vestir", "guarda-roupa", "acessório"] },
  },
  {
    id: "clima",
    titulo: "Tempo, noite e guarda-chuva",
    categoria: "cidade",
    relevancia: 2,
    onde: "Avisos e lojas de conveniência",
    porque: "Chove e faz-se noite: a cidade muda e há coisas que só acontecem a certas horas.",
    passos: [
      "O relógio do HUD mostra o dia e a hora. À noite há mais alguns habitantes e menos movimento.",
      "Se chover, compra um guarda-chuva para não andares encharcado.",
      "Eventos e horários de loja dependem da hora — planeia o dia.",
    ],
    quando: { tipo: "inicio" },
  },

  // ── negócios ────────────────────────────────────────────────────────────────────
  {
    id: "terrenos",
    titulo: "Comprar terrenos",
    categoria: "negocios",
    relevancia: 3,
    onde: "Telefone → Lotes, ou placas na cidade",
    alvo: "[data-lot-on-sale]",
    porque: "Um terreno é o princípio de um negócio (ou de uma casa). Comprado o lote, podes construir e mobilar.",
    passos: [
      "Vê os lotes à venda no telefone ou nas placas da cidade. Cada um tem preço e zona.",
      "Compra o lote e abre o editor: defines paredes, portas e mobília.",
      "Só depois de construído podes abrir ao público e começar a facturar.",
    ],
    quando: { tipo: "estado", regra: "dinheiro-alto" },
  },
  {
    id: "negocio",
    titulo: "Abrir e gerir um negócio",
    categoria: "negocios",
    relevancia: 3,
    onde: "Dentro do teu negócio, painel de gestão",
    alvo: "[data-mupi98]",
    porque: "Um negócio trabalha para ti: os habitantes compram, tu recebes, e podes contratar equipa para vender mais.",
    passos: [
      "Com o lote construído, abre a loja e define o que vendes e a que preço.",
      "A gestão mostra vendas, stock e empregados. Contratar custa dinheiro, mas multiplica as vendas.",
      "Um anúncio no WyAds traz clientes; sem clientes o stock não sai.",
    ],
    quando: { tipo: "seletor", seletor: "[data-mupi98]" },
  },

  // ── extras ──────────────────────────────────────────────────────────────────────
  {
    id: "jogos-telefone",
    titulo: "Pulso e Pares (jogos do telefone)",
    categoria: "extras",
    relevancia: 1,
    onde: "Telefone → Pulso · Pares",
    alvo: '[data-phone-app="pulse80"]',
    porque: "São jogos pequenos para passar o tempo enquanto esperas por alguém ou por uma entrega.",
    passos: [
      "Instala-os no WyApps e abre-os no telefone.",
      "Cada um guarda o teu recorde; não dão dinheiro, dão diversão.",
      "Fechar o telefone a meio de uma partida termina o jogo.",
    ],
    quando: { tipo: "app", apps: ["pulse80", "memory80"] },
  },
  {
    id: "central",
    titulo: "Central: os teus avisos",
    categoria: "extras",
    relevancia: 2,
    onde: "Telefone → Central",
    alvo: '[data-phone-app="inbox80"]',
    porque: "Pagamentos, instalações e entregas ficam registados aqui — é o teu histórico do que aconteceu.",
    passos: [
      "A Central junta os avisos que passaram depressa no ecrã.",
      "Se perdeste um aviso importante (pagaram-te, chegou a encomenda), é aqui que o encontras.",
      "Os avisos antigos vão saindo, mas os recentes ficam todos.",
    ],
    quando: { tipo: "app", app: "inbox80" },
  },
  {
    id: "reiniciar-tutoriais",
    titulo: "Rever ou desligar os tutoriais",
    categoria: "extras",
    relevancia: 2,
    onde: "Botão «?» dos tutoriais",
    porque: "Se fechaste um tutorial sem ler, ou se queres ver outro, é aqui que voltas atrás.",
    passos: [
      "O botão «?» abre a lista completa de tutoriais, por categoria, com tudo o que já viste marcado.",
      "«Ver» repete um tutorial; «Recomeçar» apaga o histórico e volta ao início.",
      "Se já não precisares, podes desligar os avisos automáticos — a lista continua disponível.",
    ],
    quando: { tipo: "seletor", seletor: "[data-tut-botao992]" },
  },
];

/** Estado inicial do tutorial (fica no aparelho, numa chave própria). */
export function novoEstado992(trilha = null, agora = Date.now()) {
  return { v: 1, versao: VERSAO_TUTORIAL992, trilha: trilha ?? null, vistos: [], passos: {}, desligado: false, criadoEm: agora, atualizadoEm: agora };
}

/** Normaliza o que veio do armazenamento: nunca rebenta com lixo ou versões antigas. */
export function lerEstado992(bruto, agora = Date.now()) {
  const base = novoEstado992(null, agora);
  if (!bruto || typeof bruto !== "object") return base;
  const trilha = TRILHAS992.some((t) => t.id === bruto.trilha) ? bruto.trilha : null;
  const vistos = Array.isArray(bruto.vistos) ? [...new Set(bruto.vistos.filter((id) => typeof id === "string" && TUTORIAIS992.some((t) => t.id === id)))] : [];
  const passos = {};
  if (bruto.passos && typeof bruto.passos === "object") {
    for (const [id, n] of Object.entries(bruto.passos)) {
      if (TUTORIAIS992.some((t) => t.id === id) && Number.isFinite(Number(n))) passos[id] = Math.max(0, Math.trunc(Number(n)));
    }
  }
  return {
    v: 1,
    versao: VERSAO_TUTORIAL992,
    trilha,
    vistos,
    passos,
    desligado: bruto.desligado === true,
    criadoEm: Number(bruto.criadoEm) || agora,
    atualizadoEm: Number(bruto.atualizadoEm) || agora,
  };
}

/** Guarda a trilha escolhida no painel de entrada e põe a fila dessa trilha à frente. */
export function comecar992(estado, trilha, agora = Date.now()) {
  const e = lerEstado992(estado, agora);
  return { ...e, trilha: TRILHAS992.some((t) => t.id === trilha) ? trilha : null, atualizadoEm: agora };
}

export function tutorial992(id) {
  return TUTORIA992_POR_ID.get(id) ?? null;
}
const TUTORIA992_POR_ID = new Map(TUTORIAIS992.map((t) => [t.id, t]));

/** Marca um tutorial como visto (e guarda em que passo ficou, para o histórico). */
export function marcarVisto992(estado, id, agora = Date.now()) {
  const e = lerEstado992(estado, agora);
  if (!TUTORIA992_POR_ID.has(id)) return e;
  const vistos = e.vistos.includes(id) ? e.vistos : [...e.vistos, id];
  const tutorial = TUTORIA992_POR_ID.get(id);
  return { ...e, vistos, passos: { ...e.passos, [id]: Math.max(0, (tutorial.passos?.length ?? 1) - 1) }, atualizadoEm: agora };
}

/** Guarda o passo em que o jogador vai (fechar a meio não conta como visto). */
export function guardarPasso992(estado, id, passo, agora = Date.now()) {
  const e = lerEstado992(estado, agora);
  if (!TUTORIA992_POR_ID.has(id)) return e;
  return { ...e, passos: { ...e.passos, [id]: Math.max(0, Math.trunc(passo)) }, atualizadoEm: agora };
}

export function esquecer992(estado, id, agora = Date.now()) {
  const e = lerEstado992(estado, agora);
  const passos = { ...e.passos };
  delete passos[id];
  return { ...e, vistos: e.vistos.filter((x) => x !== id), passos, atualizadoEm: agora };
}

export function reiniciar992(estado, agora = Date.now()) {
  const e = lerEstado992(estado, agora);
  return { ...novoEstado992(e.trilha, agora), atualizadoEm: agora };
}

export function desligar992(estado, valor = true, agora = Date.now()) {
  const e = lerEstado992(estado, agora);
  return { ...e, desligado: valor === true, atualizadoEm: agora };
}

/** Progresso para mostrar no índice («12 de 45 tutoriais»). */
export function progresso992(estado) {
  const e = lerEstado992(estado);
  const total = TUTORIAIS992.length;
  const vistos = e.vistos.length;
  const percentagem = total ? Math.round((vistos / total) * 100) : 0;
  const relevantes = TUTORIAIS992.filter((t) => t.relevancia >= 4);
  const relevantesVistos = relevantes.filter((t) => e.vistos.includes(t.id)).length;
  return { vistos, total, percentagem, relevantes: relevantes.length, relevantesVistos };
}

/** Todos os tutoriais com o estado de cada um, pela ordem em que aparecem a um jogador novo. */
export function lista992(estado) {
  const e = lerEstado992(estado);
  const ordem = ordemDaTrilha992(e.trilha);
  return [...TUTORIAIS992]
    .map((t) => ({ ...t, visto: e.vistos.includes(t.id), passo: e.passos[t.id] ?? 0, ordem: ordem.get(t.id) ?? 999 }))
    .sort((a, b) => (a.ordem - b.ordem) || (b.relevancia - a.relevancia) || a.titulo.localeCompare(b.titulo, "pt"));
}

function ordemDaTrilha992(trilha) {
  const mapa = new Map();
  const t = TRILHAS992.find((x) => x.id === trilha);
  if (t) t.ordens.forEach((id, i) => mapa.set(id, i));
  return mapa;
}

/**
 * A fila a mostrar agora: só os tutoriais cujo gatilho está satisfeito, por ordem de
 * relevância (a trilha escolhida manda nos primeiros). `ativos` são os ids cujo contexto
 * está aberto neste momento — quem chama faz a leitura do ecrã.
 */
export function fila992(estado, ativos = [], { limite = 6, incluirDesligado = false } = {}) {
  const e = lerEstado992(estado);
  if (e.desligado && !incluirDesligado) return [];
  const ordem = ordemDaTrilha992(e.trilha);
  const activo = new Set(ativos);
  return lista992(e)
    .filter((t) => !t.visto && activo.has(t.id))
    .map((t) => ({
      ...t,
      pesoTrilha: ordem.has(t.id) ? ordem.get(t.id) : 500,
      // O que está aberto no ecrã manda: se o jogador abriu o telefone, o cartão do telefone
      // passa à frente dos passos genéricos que faltavam. Só o cartão dos medidores tem
      // prioridade absoluta, porque é o primeiro minuto do jogo.
      // medidores (-1) e a aplicação concreta que está aberta (-0.5) passam à frente do cartão
      // genérico do telefone (0); os passos de abertura (1) ficam para quando não há contexto.
      urgencia: t.id === "medidores" ? -1 : t.quando.tipo === "app" ? -0.5 : t.quando.tipo !== "inicio" ? 0 : 1,
    }))
    .sort((a, b) => (a.urgencia - b.urgencia) || (a.pesoTrilha - b.pesoTrilha) || (b.relevancia - a.relevancia) || a.titulo.localeCompare(b.titulo, "pt"))
    .slice(0, limite);
}

/** O índice agrupado por categoria — é o «tudo o que merece tutorial» à vista do jogador. */
export function indice992(estado) {
  const lista = lista992(estado);
  const grupos = CATEGORIAS992.map((c) => ({
    ...c,
    itens: lista.filter((t) => t.categoria === c.id),
  })).filter((g) => g.itens.length);
  return { grupos, progresso: progresso992(estado), trilha: lerEstado992(estado).trilha };
}

/** Texto do passo actual de um tutorial (nunca devolve undefined). */
export function passoDe992(id, n = 0) {
  const t = TUTORIA992_POR_ID.get(id);
  if (!t) return "";
  const lista = t.passos ?? [];
  if (!lista.length) return "";
  return lista[Math.min(Math.max(0, Math.trunc(n) || 0), lista.length - 1)];
}

/** Resumo do catálogo — usado nas provas e no README. */
export function cobertura992() {
  const porCategoria = {};
  for (const c of CATEGORIAS992) porCategoria[c.id] = TUTORIAIS992.filter((t) => t.categoria === c.id).length;
  const porGatilho = {};
  for (const t of TUTORIAIS992) {
    const chave = t.quando.tipo;
    porGatilho[chave] = (porGatilho[chave] ?? 0) + 1;
  }
  const apps = [...new Set(TUTORIAIS992.flatMap((t) => [t.quando.app, ...(t.quando.apps ?? [])]).filter(Boolean))].sort();
  return {
    total: TUTORIAIS992.length,
    porCategoria,
    porGatilho,
    apps,
    passos: TUTORIAIS992.reduce((s, t) => s + (t.passos?.length ?? 0), 0),
    relevantes: TUTORIAIS992.filter((t) => t.relevancia >= 4).length,
    trilhas: TRILHAS992.length,
  };
}
