// 9.8 — inventário publicitário de uma cidade.
//
// Regras (ver docs/release-9.8/PLANO-9.8-anuncios.md §4):
//  • 20 ecrãs LED por cidade, encostados ao passeio e virados para o movimento;
//  • nunca dentro de edifícios, água ou lotes; nunca a tapar portas;
//  • ≥ 40 m entre ecrãs (nenhum sítio com dois no mesmo enquadramento);
//  • distribuição por zonas: praça 4 · avenida 6 · estação 4 · bairros 4 · entrada 2;
//  • cartazes: pequenos (10–14) · médios (6–8) · grandes (2–3), ≥ 18 m entre si e ≥ 12 m de um ecrã.
//
// Este módulo é puro: recebe a cidade e os lotes, devolve posições.

export const LED_PER_CITY = 20;
/** Ecrãs de serviço: dão tempo, «NPC do dia» e novidades — nunca se alugam (decisão de 10 dez). */
export const INFO_PER_CITY = 3;

export const LED_ZONES = [
  { id: "praca", label: "Praça central", count: 4 },
  { id: "avenida", label: "Avenida principal", count: 6 },
  { id: "estacao", label: "Estações e paragens", count: 4 },
  { id: "bairro", label: "Bairros", count: 4 },
  { id: "entrada", label: "Entrada da cidade", count: 2 },
];

const POSTER_KINDS = [
  { id: "pequeno", label: "Mupi de passeio", count: 12, price: 200, w: 1.2, h: 1.8 },
  { id: "medio", label: "Cartaz de parede", count: 7, price: 600, w: 3, h: 2 },
  { id: "grande", label: "Empena de prédio", count: 2, price: 1800, w: 8, h: 5 },
];

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** Baralho determinístico (mulberry32): a cidade fica igual em todos os arranques. */
function shuffle(list, seed) {
  const out = list.slice();
  let s = seed >>> 0;
  const rnd = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
const inRect = (p, r, pad = 0) => Math.abs(p.x - r.x) < r.w / 2 + pad && Math.abs(p.z - r.z) < r.d / 2 + pad;

function rectsOf(city, lots) {
  const out = [];
  // v9.9.9c — pads maiores: nada encostado a portas de comércio (places) nem a
  // fachadas de casas; lotes mantêm o 1.6 de sempre (o teste exige ≥ 0.9).
  for (const p of city.places || []) out.push({ x: p.x, z: p.z, w: p.w, d: p.d, id: p.id, pad: 3 });
  for (const h of city.houses || []) out.push({ x: h.x, z: h.z, w: h.w, d: h.d, id: h.id, pad: 2.4 });
  for (const l of lots || []) out.push({ x: l.x, z: l.z, w: 5, d: 5, id: l.id, pad: 1.6 });
  return out;
}

/** Cruzamentos das ruas (h × v) — as placas ficam fora dos cruzamentos. */
function crossingsOf(city) {
  const out = [];
  const hs = (city.roads || []).filter((r) => r.dir === "h");
  const vs = (city.roads || []).filter((r) => r.dir === "v");
  for (const h of hs) for (const v of vs) {
    if (v.at >= h.from && v.at <= h.to && h.at >= v.from && h.at <= v.to) out.push({ x: v.at, z: h.at });
  }
  return out;
}

/** Candidatos ao longo dos passeios, virados para a estrada. */
function candidates(city, lots) {
  const half = city.half ?? 200;
  const blocked = rectsOf(city, lots);
  const water = city.water || [];
  const crossings = crossingsOf(city);
  const spawn = city.spawn || { x: 0, z: 0 };
  const out = [];
  for (const r of city.roads || []) {
    const len = r.to - r.from;
    const steps = Math.max(1, Math.floor(len / 7));
    for (let i = 0; i <= steps; i++) {
      const along = r.from + (len * i) / steps;
      for (const side of [-1, 1]) {
        const off = r.w / 2 + 2.3; // passeio
        const x = r.dir === "h" ? along : r.at + side * off;
        const z = r.dir === "h" ? r.at + side * off : along;
        if (Math.abs(x) > half - 3 || Math.abs(z) > half - 3) continue;
        if (blocked.some((b) => inRect({ x, z }, b, b.pad ?? 1.6))) continue;
        if (water.some((w) => inRect({ x, z }, w, 2))) continue;
        // v9.9.9c — fora dos cruzamentos (≥ 6.5 m) e fora da zona de spawn (≥ 13 m):
        // era aqui que as placas apareciam «em lugares que não deviam».
        if (crossings.some((c) => Math.hypot(c.x - x, c.z - z) < 6.5)) continue;
        if (Math.hypot(spawn.x - x, spawn.z - z) < 13) continue;
        out.push({
          x: Math.round(x * 10) / 10,
          z: Math.round(z * 10) / 10,
          // 0 = virado para +z. Quem está a norte da estrada olha para sul e vice-versa.
          rot: r.dir === "h" ? (side < 0 ? 0 : Math.PI) : side < 0 ? Math.PI / 2 : -Math.PI / 2,
          road: `${r.dir}${r.at}`,
          along,
        });
      }
    }
  }
  return out;
}

function zoneOf(city, c) {
  const parks = (city.places || []).filter((p) => ["park", "beach", "pier"].includes(p.kind));
  if (parks.some((p) => dist(c, p) < 34)) return "praca";
  const station = (city.places || []).find((p) => p.id === city.stationId);
  if (station && dist(c, station) < 58) return "estacao";
  if (c.road === mainRoad(city)) return "avenida";
  const spawn = city.spawn || { x: 0, z: 0 };
  const half = city.half ?? 200;
  // a entrada é o que sobra junto ao nascimento ou ao bordo do mapa
  if (dist(c, spawn) < 70 || Math.abs(c.x) > half - 46 || Math.abs(c.z) > half - 46) return "entrada";
  return "bairro";
}

function mainRoad(city) {
  const roads = city.roads || [];
  let best = roads[0];
  let bestScore = -1;
  for (const r of roads) {
    const s = (r.to - r.from) * r.w;
    if (s > bestScore) { bestScore = s; best = r; }
  }
  return best ? `${best.dir}${best.at}` : null;
}

/**
 * Distribui os 20 ecrãs pelas zonas, com espaçamento mínimo.
 * Cada zona tenta o seu número; o que sobra é redistribuído, para nunca ficar abaixo de 20.
 */
export function planAds(city, lots, opts = {}) {
  const minLed = opts.minLed ?? 40;
  const minPoster = opts.minPoster ?? 18;
  const cands = candidates(city, lots);
  const blocked = rectsOf(city, lots);
  // folga do cartaz pela metade da largura: uma «empena» de 8 m não pode ficar
  // encostada a uma fachada que já tem porta/loja.
  const clearFor = (c, halfW) => blocked.every((b) => !inRect(c, b, (b.pad ?? 1.6) + halfW));
  const used = [];
  const leds = [];

  const take = (zone, n, gap) => {
    let got = 0;
    const pool = cands
      .filter((c) => zoneOf(city, c) === zone)
      .filter((c) => used.every((u) => dist(u, c) >= gap))
      .sort((a, b) => b.along - a.along || a.x - b.x);
    for (const c of pool) {
      if (got >= n) break;
      if (used.some((u) => dist(u, c) < gap)) continue;
      used.push(c);
      leds.push({ ...c, zone, kind: zone === "praca" ? "torre" : "parede" });
      got++;
    }
    return got;
  };

  for (const z of LED_ZONES) take(z.id, z.count, minLed);

  // o que faltar: qualquer zona, mesma distância mínima (e depois 30 m, se preciso)
  let faltam = LED_PER_CITY - leds.length;
  if (faltam > 0) {
    const pool = cands
      .filter((c) => used.every((u) => dist(u, c) >= minLed))
      .sort((a, b) => b.along - a.along);
    for (const c of pool) {
      if (faltam <= 0) break;
      if (used.some((u) => dist(u, c) < minLed)) continue;
      used.push(c);
      leds.push({ ...c, zone: zoneOf(city, c), kind: "parede" });
      faltam--;
    }
  }
  if (faltam > 0) {
    const pool = cands.filter((c) => used.every((u) => dist(u, c) >= 30));
    for (const c of pool) {
      if (faltam <= 0) break;
      if (used.some((u) => dist(u, c) < 30)) continue;
      used.push(c);
      leds.push({ ...c, zone: zoneOf(city, c), kind: "parede" });
      faltam--;
    }
  }

  // cartazes: nunca a menos de 12 m de um ecrã, e espalhados pela cidade (baralhado com semente fixa,
  // para a distribuição ser a mesma em cada arranque e não se amontoar num canto).
  const livres = cands.filter((c) => leds.every((l) => dist(l, c) >= 12));
  const misturados = shuffle(livres, 982);
  const posters = [];
  const isFree = (c, gap) => posters.every((p) => dist(p, c) >= gap);
  for (const k of POSTER_KINDS) {
    let got = 0;
    for (const c of misturados) {
      if (got >= k.count) break;
      if (!isFree(c, minPoster)) continue;
      if (!clearFor(c, k.w / 2)) continue;
      posters.push({ ...c, kind: k.id, label: k.label, price: k.price, w: k.w, h: k.h });
      got++;
      if (posters.length > 400) break;
    }
  }

  // ids estáveis: a mesma cidade dá sempre os mesmos ecrãs (`led0`..`led19`) e cartazes (`pos0`..)
  leds.forEach((l, i) => { l.id = l.id ?? `led${i}`; });
  posters.forEach((p, i) => { p.id = p.id ?? `pos${i}`; });

  // 3 ecrãs passam a ser de informação: um na praça, dois nas estações/paragens.
  // Se uma zona não tiver, cai para a praça/avenida mais próxima do centro.
  const info = [];
  const roubar = (zona) => {
    const i = leds.findIndex((l) => !l.info && l.zone === zona);
    if (i >= 0) { leds[i].info = true; info.push(leds[i]); return true; }
    return false;
  };
  roubar("praca");
  if (!roubar("estacao")) roubar("avenida");
  if (!roubar("estacao")) roubar("praca") || roubar("avenida") || roubar("bairro");

  return {
    city: city.id,
    leds: leds.slice(0, LED_PER_CITY),
    info: info.map((l) => l.id ?? `${l.x},${l.z}`),
    rentable: leds.filter((l) => !l.info).length,
    posters,
    zones: LED_ZONES.map((z) => ({ ...z, got: leds.filter((l) => l.zone === z.id).length })),
  };
}

export const POSTER_CATALOGUE = POSTER_KINDS;

// ─────────────────────────────────────────────────────────────────────────────
// 9.8 — conteúdo, preços e desgaste
// ─────────────────────────────────────────────────────────────────────────────

/** Preços base por dia, em dinheiro do jogo (subidos a 10 dez — «publicidade é luxo»). */
export const AD_PRICES98 = { pequeno: 500, medio: 1400, grande: 4200, led: 9000 };

/** O mesmo cartaz vale mais onde há mais gente. */
export const CITY_MULT98 = { caos: 1, porto: 1.1, serra: 0.9, neon: 1.25 };

/** Pacotes de manutenção: quanto tempo o cartaz aguenta e quem paga a reparação. */
export const PACKAGES98 = [
  { id: "simples", label: "Simples", mult: 1, decayDays: 7, repairs: 0, desc: "Desbota em ~7 dias; reparação paga à parte." },
  { id: "protegido", label: "Protegido", mult: 1.3, decayDays: 30, repairs: 1, desc: "Aguenta ~30 dias; uma reparação incluída." },
  { id: "troca", label: "Troca semanal", mult: 1.6, decayDays: 7, repairs: 9, desc: "Campanha nova a cada 7 dias, sempre fresca." },
];

/** Slogan da casa por tipo de sítio — o cartaz ao lado anuncia o negócio que está ali. */
export const SLOGANS98 = {
  market: "Preços que não assustam", restaurant: "Come bem, paga pouco", bank: "O teu dinheiro, seguro",
  hotel: "Dorme como um rei", gas: "Enche e segue", garage: "Aqui arranja-se tudo", factory: "Feito na cidade",
  office: "Trabalho a sério", school: "Aprende alguma coisa", cinema: "Hoje há sessão", club: "Até de manhã",
  gym: "Suor com desconto", gymnasium: "Suor com desconto", casino: "A sorte mora aqui", shop: "Leva dois, paga um",
  tech: "O futuro é hoje", hospital: "Cuidamos de ti", inn: "Cama quente, preço justo", townhall: "A cidade informa",
  dealer: "Troca o teu carro", stock: "Investe com juízo", arcade: "Uma moeda, uma vida", sawmill: "Madeira de lei",
  homestore: "Tudo para a casa", observatory: "Olha para cima", library: "Silêncio, por favor", police: "Estamos aqui",
  park: "A cidade respira", beach: "O mar é de todos", pier: "Vem ver o pôr do sol", lake: "Peixe fresco",
};

/** Escolhe o anúncio da casa para um sítio (determinístico, para não mudar a cada frame). */
export function houseAdFor(place, city) {
  const slogan = SLOGANS98[place.kind] ?? "A cidade recomenda";
  return { kind: "casa", icon: place.icon, title: place.name, text: slogan, city: city.id, placeId: place.id };
}

/** Cartões de informação da cidade — o que passa nos 3 ecrãs de serviço. */
export function infoCards98(city, ctx = {}) {
  const day = ctx.day ?? 1;
  const weather = ctx.weather ?? { icon: "☀️", name: "Sol" };
  const npc = ctx.npcOfDay ?? { name: "Dona Olga", icon: "👩", votes: 0 };
  const news = ctx.news ?? "A cidade está calma.";
  return [
    { kind: "tempo", icon: weather.icon ?? "☀️", title: `Tempo · ${weather.name ?? "Sol"}`, text: `${weather.icon ?? "☀️"} ${ctx.temp ?? 24}° · dia ${day}` },
    { kind: "npc", icon: npc.icon ?? "👤", title: "NPC do dia", text: `${npc.name ?? "—"} · ${npc.votes ?? 0} votos` },
    { kind: "novidade", icon: "📰", title: "Novidade", text: news },
  ];
}

/** Ticker discreto por baixo dos ecrãs. */
export function ticker98(city, ctx = {}) {
  const w = ctx.weather ?? { icon: "☀️", name: "Sol" };
  return `${city.name} · ${w.icon} ${w.name} · Dia ${ctx.day ?? 1} · ${ctx.clock ?? "08:00"} · NPC do dia: ${ctx.npcOfDay?.name ?? "a votos"}`;
}

/** Preço de uma campanha: base × cidade × pacote × procura + bónus de qualidade (máx. 15 %). */
export function campaignPrice98({ kind = "pequeno", city = "caos", pkg = "simples", demand = 0, quality = 0 } = {}) {
  const base = AD_PRICES98[kind] ?? AD_PRICES98.pequeno;
  const pack = PACKAGES98.find((p) => p.id === pkg) ?? PACKAGES98[0];
  const cityMult = CITY_MULT98[city] ?? 1;
  const demandMult = 1 + Math.max(0, Math.min(0.6, demand)); // até +60 %
  const pack100 = Math.min(1, Math.max(0, quality)) * 0.15; // desconto até 15 %
  const raw = base * cityMult * pack.mult * demandMult * (1 - pack100);
  return Math.max(Math.round(base * 0.6), Math.round(raw / 50) * 50);
}

/** Frescura de uma campanha: 1 = nova, 0 = ilegível. O tempo de vida depende do pacote. */
export function freshness98(campaign, day, weather = { rain: 0, snow: 0, wind: 0 }) {
  const pack = PACKAGES98.find((p) => p.id === campaign.pkg) ?? PACKAGES98[0];
  const age = Math.max(0, (day ?? 1) - (campaign.startDay ?? 1));
  const rough = (weather.rain ?? 0) * 0.7 + (weather.snow ?? 0) * 1 + (weather.wind ?? 0) * 0.4;
  const life = Math.max(1, pack.decayDays - rough * 0.5);
  return Math.max(0, Math.min(1, 1 - age / life));
}

/** Cor do cartaz conforme a frescura: novo → baço. Usada pelo desenho 3D. */
export function fadeTint98(freshness) {
  const f = Math.max(0, Math.min(1, freshness));
  const cinza = 0.62 + 0.38 * f; // quanto mais velho, mais apagado
  return { lightness: cinza, desaturate: 1 - f };
}

/** Que cartazes passam num dado ecrã: campanha paga → casa → informação. */
export function rotation98(led, city, ctx = {}) {
  const campanhas = (ctx.campaigns ?? []).filter((c) => c.screenId === led.id && (c.endDay ?? 99) >= (ctx.day ?? 1));
  const casa = (ctx.houseAds ?? []).slice(0, 2);
  const info = infoCards98(city, ctx);
  if (campanhas.length) return [...campanhas.slice(0, 2), ...info.slice(0, 1)];
  if (led.info) return info;
  return [...casa, info[0]].filter(Boolean).slice(0, 3);
}

/** Quantos cartazes podes ter em simultâneo: sem limite (a carteira decide), mas nunca dois no mesmo ecrã. */
export function canBuy98(campaigns, screenId) {
  return !campaigns.some((c) => c.screenId === screenId && (c.endDay ?? 99) >= (c.startDay ?? 1));
}
