// 9.9.9m — DESPORTO COMO TRABALHO DE ATLETA (especificação de 60 respostas do criador):
// 7 divisões (7ª Bairro → 1ª Elite), liga de 14 equipas em ida e volta (26 jornadas),
// 1 jornada a cada 2 dias, pausa de 7 dias entre épocas, salário SEMANAL fixo +
// patrocínio por popularidade, prémios de partida por divisão, taças com FASE DE GRUPOS
// e MATA-MATA com calendário pré-definido (só da 4ª divisão para cima, prémio igual
// para todos os vencedores), Supertaça no arranque da época, playoff de promoção,
// subidas 3/descidas 3 (2 diretos + playoff; descem os 3 últimos), W.O. automático
// com multa escalada por divisão, -10 fama e 2 jornadas fora do plantel.

export const RIVAL_NAMES = [
  'Bairro Unido', 'Juventude FC', 'Estrelas do Caos', 'Porto Real', 'Serra Atlética',
  'Neon Rovers', 'Clube da Baixa', 'Real Mercado', 'Vila Nova', 'Os Independentes',
  'Atlético da Serra', 'União do Porto', 'Sporting do Neon', 'Estrela da Baixa',
  'Grêmio do Mercado', 'Os Rebelados', 'Ferroviários', 'Marítimo do Caos',
  'Os Herdeiros', 'Fronteiriços',
];

export const LEAGUE_TEAMS = 14;
export const LEAGUE_ROUNDS = (LEAGUE_TEAMS - 1) * 2; // 26 jornadas
export const DIVISIONS = 7;
export const RETIRE_AGE = 37;
export const DAYS_PER_ROUND = 2;
export const SEASON_BREAK_DAYS = 7; // pausa entre épocas (mercado de transferências)
export const CUP_MIN_DIV = 4; // taças só da 4ª divisão (Regional) para cima

/** Salário SEMANAL bruto por divisão (índice = divisão − 1). */
export const DIVISION_SALARY = [60000, 25000, 8000, 3000, 1000, 400, 150];
/** Prémio por vitória em partida oficial da liga, por divisão. Empate = 40% disto. */
export const WIN_PRIZES = [2000, 800, 300, 120, 50, 25, 15];
/** Multa por faltar a uma partida oficial (W.O.), por divisão. */
export const FINE_PER_DIV = [2000, 500, 500, 150, 150, 50, 50];
export const LEAGUE_CHAMPION_PRIZE = 30000; // bruto → split 40/60
export const LEAGUE_TOP4_PRIZE = 3000;
export const SUPER_PRIZE = 4000;
export const FRIENDLY_COST = 100; // organizar uma amigável custa $100

export const CUP_DEFS = {
  tacaBairro: { name: 'Taça do Bairro', emoji: '🏆', champion: 6000, finalist: 2500, semi: 900 },
  tacaRegional: { name: 'Taça Regional', emoji: '🥈', champion: 12000, finalist: 5000, semi: 1800 },
  copa: { name: 'Copa entre Cidades', emoji: '🌍', champion: 25000, finalist: 10000, semi: 3500 },
};

export function divisionName85(div) { return DIVISION_NAMES[Math.max(1, Math.min(DIVISIONS, Math.round(Number(div) || 1))) - 1]; }
const DIVISION_NAMES = ['1ª Elite', '2ª Internacional', '3ª Nacional', '4ª Regional', '5ª Distrital', '6ª Amador', '7ª Bairro'];

const clampDiv = (d) => Math.max(1, Math.min(DIVISIONS, Math.round(Number(d) || 1)));
const clampNum = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

function makeSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

/** 14 equipas: a tua + 13 rivais estáveis por cidade; online, rivais podem ser clubes de jogadores reais. */
export function leagueTeams85(city, myName, season = 1, playerClubs = null) {
  const offset = makeSeed(`${city ?? 'caos'}:rivals:${season}`) % RIVAL_NAMES.length;
  const rivals = [];
  for (let i = 0; i < LEAGUE_TEAMS - 1; i++) rivals.push(RIVAL_NAMES[(offset + i) % RIVAL_NAMES.length]);
  const real = (playerClubs ?? []).filter((n) => typeof n === 'string' && n && n !== myName).slice(0, 4);
  real.forEach((name, i) => { rivals[i] = name; });
  return [{ id: 'mine', name: myName, mine: true }, ...rivals.map((name, i) => ({ id: 'r' + (i + 1), name, real: i < real.length }))];
}

/** Calendário round-robin (método do círculo) — volta única; n par. */
function buildFixtures(teams) {
  const ids = teams.map((t) => t.id);
  const n = ids.length;
  const rounds = [];
  const arr = [...ids];
  for (let r = 0; r < n - 1; r++) {
    const pairs = [];
    for (let i = 0; i < n / 2; i++) {
      const home = arr[i];
      const away = arr[n - 1 - i];
      pairs.push(r % 2 ? { home: away, away: home } : { home, away });
    }
    rounds.push(pairs);
    arr.splice(1, 0, arr.pop());
  }
  return rounds;
}

/** Ida e volta: (14−1)×2 = 26 jornadas. */
function buildDoubleFixtures(teams) {
  const first = buildFixtures(teams);
  const mirror = first.map((pairs) => pairs.map((p) => ({ home: p.away, away: p.home })));
  return [...first, ...mirror].flatMap((pairs, round) => pairs.map((p) => ({ ...p, round, score: null, played: false })));
}

export function emptyLeague85({ sport, city, myName, day = 1, season = 1, division = 1, playerClubs = null } = {}) {
  const teams = leagueTeams85(city, myName || 'Teu clube', season, playerClubs);
  return {
    sport, city, season, division: clampDiv(division),
    seed: makeSeed(`${sport}:${city}:${season}:${division}`),
    teams: teams.map((t) => ({ ...t, played: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, form: [] })),
    fixtures: buildDoubleFixtures(teams),
    scorers: [],
    round: 0,
    rounds: LEAGUE_ROUNDS,
    nextDay: Number(day) + DAYS_PER_ROUND,
    day0: Number(day),
    finished: false,
    champion: null,
    playoff: null,
    nextSeasonDay: null,
    history: [],
  };
}

/** Escala de carreira antiga — mantida para a taxa de transferência. */
export function careerTier85(c = {}) {
  const season = Math.max(1, c.season ?? 1);
  const div = clampDiv(c.division);
  const divFactor = 1 + (7 - div) * 0.18;
  const pop = Math.max(0, c.popularity ?? 0);
  return (1 + (season - 1) * 0.15) * divFactor * (1 + pop / 100);
}

/** Prémios 9.9.9m: valores FIXOS. Prémios de partida escalam só com a DIVISÃO (q24). */
export function prizeFor85(c, kind) {
  const div = clampDiv(c.division);
  const table = {
    leagueChampion: LEAGUE_CHAMPION_PRIZE, leagueTop4: LEAGUE_TOP4_PRIZE,
    supercup: SUPER_PRIZE,
    cup_tacaBairro_champion: CUP_DEFS.tacaBairro.champion, cup_tacaBairro_finalist: CUP_DEFS.tacaBairro.finalist, cup_tacaBairro_semi: CUP_DEFS.tacaBairro.semi,
    cup_tacaRegional_champion: CUP_DEFS.tacaRegional.champion, cup_tacaRegional_finalist: CUP_DEFS.tacaRegional.finalist, cup_tacaRegional_semi: CUP_DEFS.tacaRegional.semi,
    cup_copa_champion: CUP_DEFS.copa.champion, cup_copa_finalist: CUP_DEFS.copa.finalist, cup_copa_semi: CUP_DEFS.copa.semi,
    pvpWin: 150,
  };
  if (table[kind] != null) return table[kind];
  if (kind === 'win') return WIN_PRIZES[div - 1];
  if (kind === 'draw') return Math.max(5, Math.round(WIN_PRIZES[div - 1] * 0.4));
  return 0;
}

/** Split 40% jogador / 60% clube. */
export function splitIncome85(c, total) {
  const amount = Math.max(0, Math.round(total));
  const player = Math.round(amount * 0.4);
  const club = amount - player;
  c.pendingPayout = (c.pendingPayout ?? 0) + player;
  c.clubFunds = (c.clubFunds ?? 0) + club;
  return amount;
}

/** Salário semanal bruto da divisão atual do atleta. */
export function salaryWeekly85(c = {}) { return DIVISION_SALARY[clampDiv(c.division) - 1]; }
/** Patrocínio semanal: exige fama (15+); topo ≈ $50k/sem com fama 100 (q23). */
export function sponsorWeekly85(c = {}) {
  const pop = Math.max(0, c.popularity ?? 0);
  if (pop < 15) return 0;
  return Math.min(Math.round(salaryWeekly85(c) * 0.9 * pop / 100), 50000);
}

/**
 * 9.9.9m — FOLHA SALARIAL: pago a cada contacto do atleta com o servidor.
 * Salário semanal fixo + patrocínio, por semanas decorridas (q7/q18/q23).
 * Acumula no pendingPayout (o fluxo existente entrega na carteira).
 */
export function weeklyPayroll85(c, day) {
  if (!c || !c.club) return 0;
  const d = Math.max(1, Number(day) || 1);
  const last = Number(c.lastPayDay ?? d); // 1.º contacto paga só a semana corrente
  const weeks = Math.floor((d - last) / 7);
  if (weeks <= 0) { c.lastPayDay = d; return 0; }
  const total = weeks * (salaryWeekly85(c) + sponsorWeekly85(c));
  c.lastPayDay = last + weeks * 7;
  c.pendingPayout = (c.pendingPayout ?? 0) + total;
  c.feedback = `Salário: ${weeks} semana(s) · ${DIVISION_SALARY[clampDiv(c.division) - 1].toLocaleString('pt')}/sem${sponsorWeekly85(c) ? ' + patrocínio' : ''} — ${(total).toLocaleString('pt')} creditados.`;
  return total;
}

/**
 * 9.9.9m — FALTAS: se o dia passou da jornada sem a jogar → W.O. (q4/q49/q50/q51/q52):
 * derrota 0–3, multa escalada, −10 fama, 2 jornadas fora do plantel.
 * Também trata rondas de taça perdidas por ausência. Devolve multas totais e mensagens.
 */
export function missedGames85(c, sport, { day, city, myName } = {}) {
  const out = { fines: 0, count: 0, messages: [] };
  if (!c || !c.club || !day) return out;
  const l = c.league;
  if (l && l.sport === sport && !l.finished) {
    let guard = 0;
    while (!l.finished && Number(day) > l.nextDay && guard++ < 4) {
      const div = clampDiv(l.division ?? c.division);
      const fine = FINE_PER_DIV[div - 1];
      const opp = nextFixture85(l)?.opponent ?? 'o rival';
      out.fines += fine; out.count++;
      out.messages.push(`W.O. na jornada ${l.round + 1} contra ${opp}: derrota 0–3, multa de $${fine.toLocaleString('pt')}, −10 fama e 2 jornadas fora do plantel. A partida tinha de ser jogada no dia ${l.nextDay}.`);
      c.popularity = Math.max(0, Math.min(100, (c.popularity ?? 0) - 10));
      c.suspendedRounds = 2;
      recordLeague85(l, { score: [0, 3], day: l.nextDay, forfeit: true });
      if (l.finished && l.playoff?.pending && !l.playoff.done) { l.playoff.done = true; l.playoff.won = false; l.playoff.missed = true; }
    }
  }
  const cups = c.cups ?? {};
  for (const kind of Object.keys(CUP_DEFS)) {
    const cup = cups[kind];
    if (!cup || cup.finished) continue;
    const f = cupNextFixture85(cup);
    if (f && Number(day) > f.day + 1) {
      const res = cupRecord85(cup, { score: [0, 3], forfeit: true });
      out.messages.push(`${CUP_DEFS[kind].name}: ronda perdida por W.O. (0–3) — não chegaste ao dia ${f.day}.`);
      if (res.finished) c.trophies = c.trophies ?? [];
      out.count++;
    }
  }
  return out;
}

/**
 * Avanço de época: playoff resolvido, promoção/descida (3↑/3↓), prémios de posição,
 * cerimónia (q57), salão de troféus permanente (q58), Supertaça (q37/q38) e nova época.
 */
export function advanceSeason85(c, sport, { city, myName, day = 1, playerClubs = null } = {}) {
  const old = c.league;
  const table = old ? tableOf(old) : [];
  const myPos = table.find((t) => t.id === 'mine')?.pos ?? 7;
  const div = clampDiv(old?.division ?? c.division);
  const champion = old?.champion ?? (myPos === 1 ? 'Teu clube' : null);

  // Supertaça antiga que nunca se jogou: fecha com resultado simulado.
  if (c.supercup && !c.supercup.finished) {
    const sim = rng(makeSeed(`supercup:${c.season}:${city}`))() > 0.5;
    c.supercup.finished = true;
    c.supercup.result = sim ? 'V' : 'D';
    c.feedback = `Supertaça ${c.supercup.role === 'liga' ? 'da liga' : 'da taça'} (${c.supercup.season}) fechou sem a jogares: ${sim ? 'vitória registada, sem prémio.' : 'derrota registada.'}`;
  }

  // Arquivo da época
  c.seasons = c.seasons ?? [];
  c.seasons.push({
    season: old?.season ?? c.season ?? 1, division: div, position: myPos,
    champion: myPos === 1, points: table.find((t) => t.id === 'mine')?.pts ?? 0,
  });
  c.seasons = c.seasons.slice(-40);

  // Playoff pendente e nunca jogado = eliminado
  const po = old?.playoff;
  if (po?.pending && !po.done) { po.done = true; po.won = false; po.missed = true; }

  // Promoção (2 diretos + playoff) / descida (3 últimos)
  const promoted = myPos <= 2 || (po?.done && po.won);
  const relegated = myPos >= LEAGUE_TEAMS - 2; // 12º–14º
  let nextDiv = div;
  if (promoted && div > 1) nextDiv = div - 1;
  else if (relegated && div < DIVISIONS) nextDiv = div + 1;

  // Dinheiro: prémios de posição (split 40/60) — o salário semanal é coberto pela folha
  if (myPos === 1) splitIncome85(c, prizeFor85(c, 'leagueChampion'));
  else if (myPos <= 4) splitIncome85(c, prizeFor85(c, 'leagueTop4'));

  // Salão de troféus PERMANENTE (q58)
  c.trophies = c.trophies ?? [];
  if (myPos === 1) { c.trophy = (c.trophy ?? 0) + 1; c.trophies.push({ season: old?.season ?? c.season ?? 1, kind: 'liga', division: div, label: `🏆 Campeão da ${divisionName85(div)} (${old?.season ?? c.season}ª época)` }); }
  if (promoted && div > 1) c.trophies.push({ season: old?.season ?? c.season ?? 1, kind: 'subida', division: div, label: `⬆️ Subida da ${divisionName85(div)} para a ${divisionName85(nextDiv)}` });
  // Melhor marcador da época
  const topScorer = old?.scorers?.[0];
  if (topScorer?.team === 'mine' && topScorer.goals > 0) c.trophies.push({ season: old?.season ?? c.season ?? 1, kind: 'marca', division: div, label: `⚽ Melhor marcador da ${divisionName85(div)} (${topScorer.goals} golos)` });

  // Popularidade: títulos e top-4 sobem; descida de divisão desce
  c.popularity = Math.max(0, Math.min(100, (c.popularity ?? 0) + (myPos === 1 ? 6 : myPos <= 4 ? 3 : 0) + (promoted && div > 1 ? 3 : 0) - (relegated && div < DIVISIONS ? 4 : 0)));

  // Cerimónia de fim de época (q57) — a UI mostra e limpa
  c.ceremony = {
    season: old?.season ?? c.season ?? 1, division: div, divisionName: divisionName85(div),
    pos: myPos, points: table.find((t) => t.id === 'mine')?.pts ?? 0,
    promoted: promoted && div > 1, relegated: relegated && div < DIVISIONS, nextDiv, nextDivisionName: divisionName85(nextDiv),
    championMine: myPos === 1, championName: champion ?? '—',
    prize: myPos === 1 ? LEAGUE_CHAMPION_PRIZE : myPos <= 4 ? LEAGUE_TOP4_PRIZE : 0,
    playoff: po?.pending ? (po.won ? 'ganho' : po.missed ? 'perdido por W.O.' : 'perdido') : null,
  };

  // Idade e reforma (veteranos: carreira eterna)
  c.age = (c.age ?? 19) + 1;
  c.season = (c.season ?? 1) + 1;
  if (c.age >= RETIRE_AGE && !c.veterans) {
    c.veterans = true;
    c.feedback = `Reforma aos ${c.age} anos — continuas a jogar na liga de veteranos. Carreira eterna, sem fim às temporadas.`;
    c.history = [{ at: Date.now(), text: c.feedback }, ...(c.history ?? [])].slice(0, 24);
  }

  // Supertaça: campeão da liga ou de qualquer taça disputa no arranque da nova época
  const wonCup = ['tacaBairro', 'tacaRegional', 'copa'].some((k) => c.cups?.[k]?.championMine && (c.cups[k].season ?? old?.season) === (old?.season ?? c.season));
  if (myPos === 1 || wonCup) {
    const oppPool = RIVAL_NAMES;
    const opponent = oppPool[makeSeed(`supercup-opp:${city}:${c.season}`) % oppPool.length];
    c.supercup = {
      day: Number(day ?? old?.nextSeasonDay ?? 1), role: myPos === 1 ? 'liga' : 'taça',
      opponent, season: c.season, finished: false, result: null,
    };
    c.feedback = `🏁 Supertaça no arranque da época: jogas no dia ${c.supercup.day} contra o ${opponent}. Prémio: $${SUPER_PRIZE.toLocaleString('pt')} ao vencedor.`;
  }

  // Nova época (pausa de 7 dias entre épocas = janela de transferências)
  c.transfers = 0;
  c.suspendedRounds = 0;
  c.division = nextDiv;
  c.league = emptyLeague85({ sport, city, myName, day: Math.max(Number(day) || 1, (old?.nextSeasonDay ?? day)), season: c.season, division: nextDiv, playerClubs });
  return c.league;
}

/**
 * Garante a liga da carreira; avança a época quando a pausa de 7 dias passou.
 */
export function ensureLeague85(c, sport, { city, myName, day = 1, playerClubs = null } = {}) {
  if (!c) return null;
  const valid = (l) => l && l.sport === sport && Array.isArray(l.fixtures) && l.fixtures.length > 0 && Array.isArray(l.teams) && l.teams.length >= 2;
  if (!valid(c.league)) {
    c.league = emptyLeague85({ sport, city, myName, day, season: c.season ?? 1, division: c.division ?? 7, playerClubs });
    return c.league;
  }
  if (c.league.finished) {
    const gate = c.league.nextSeasonDay ?? (c.league.day0 ?? 1) + (c.league.rounds ?? LEAGUE_ROUNDS) * DAYS_PER_ROUND + SEASON_BREAK_DAYS;
    if (Number(day) >= gate) advanceSeason85(c, sport, { city, myName, day, playerClubs });
  }
  return c.league;
}

export function teamOf(league, id) {
  return league.teams.find((t) => t.id === id) ?? null;
}

export function tableOf(league) {
  const rows = [...league.teams].map((t) => ({ ...t })).sort(
    (a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || a.name.localeCompare(b.name),
  );
  return rows.map((t, i) => ({ ...t, pos: i + 1, gd: t.gf - t.ga }));
}

export function myRow(league) {
  return tableOf(league).find((t) => t.id === 'mine') ?? null;
}

export function currentRoundFixtures(league, round = league.round) {
  return league.fixtures.filter((f) => f.round === round);
}

export function nextFixture85(league) {
  if (!league || league.finished) return null;
  const mine = league.fixtures.find((f) => f.round === league.round && (f.home === 'mine' || f.away === 'mine'));
  if (!mine) return null;
  const rival = teamOf(league, mine.home === 'mine' ? mine.away : mine.home);
  return { round: mine.round, opponent: rival?.name ?? 'Rival', home: mine.home === 'mine', fixture: mine, day: league.nextDay ?? null };
}

function applyResult(league, homeId, awayId, hs, as) {
  const home = teamOf(league, homeId);
  const away = teamOf(league, awayId);
  if (!home || !away) return;
  home.played += 1; away.played += 1;
  home.gf += hs; home.ga += as; away.gf += as; away.ga += hs;
  if (hs > as) { home.w += 1; away.l += 1; home.pts += 3; home.form.push('V'); away.form.push('D'); }
  else if (hs < as) { away.w += 1; home.l += 1; away.pts += 3; home.form.push('V'); home.form.push('D'); }
  else { home.d += 1; away.d += 1; home.pts += 1; away.pts += 1; home.form.push('E'); away.form.push('E'); }
  home.form = home.form.slice(-5); away.form = away.form.slice(-5);
}

function addScorers(league, teamId, goals, random) {
  const team = teamOf(league, teamId);
  if (!team || goals <= 0) return;
  const names = ['Léo', 'Mila', 'Dário', 'Rosa', 'Rui', 'Lia', 'Tom', 'Bia', 'Ivo', 'Eva'];
  for (let g = 0; g < goals; g++) {
    const name = team.mine ? 'Tu' : names[Math.floor(random() * names.length)];
    const found = league.scorers.find((s) => s.team === teamId && s.player === name);
    if (found) found.goals += 1;
    else league.scorers.push({ team: teamId, teamName: team.name, player: name, goals: 1 });
  }
  league.scorers.sort((a, b) => b.goals - a.goals);
  league.scorers = league.scorers.slice(0, 24);
}

/**
 * Regista a jornada do atleta e simula as restantes partidas da ronda (14 equipas: 7 jogos).
 * forfeit: W.O. — resultado 0–3 sem marcadores.
 */
export function recordLeague85(league, { score = [0, 0], day = 1, forfeit = false } = {}) {
  if (!league || league.finished) return { playedNow: false, league };
  const round = league.round;
  const mine = league.fixtures.find((f) => f.round === round && (f.home === 'mine' || f.away === 'mine'));
  if (!mine || mine.played) return { playedNow: false, league };
  const [myGoals, oppGoals] = forfeit ? [0, 3] : score.map(clampNum);
  const homeGoals = mine.home === 'mine' ? myGoals : oppGoals;
  const awayGoals = mine.home === 'mine' ? oppGoals : myGoals;
  mine.score = [homeGoals, awayGoals];
  mine.played = true;
  applyResult(league, mine.home, mine.away, homeGoals, awayGoals);
  if (!forfeit) {
    addScorers(league, mine.home, homeGoals, rng(league.seed + round * 31));
    addScorers(league, mine.away, awayGoals, rng(league.seed + round * 37));
  }

  const random = rng(league.seed + round * 97 + 13);
  for (const f of league.fixtures.filter((x) => x.round === round && x !== mine && !x.played)) {
    const strength = (id) => 0.55 + (id === 'mine' ? 0.4 : (Number(id.slice(1)) || 1) / 16);
    const a = strength(f.home), b = strength(f.away);
    const hs = Math.max(0, Math.round(random() * 4 + a * 2 - 0.4));
    const as = Math.max(0, Math.round(random() * 4 + b * 2 - 0.4));
    f.score = [hs, as];
    f.played = true;
    applyResult(league, f.home, f.away, hs, as);
    addScorers(league, f.home, hs, random);
    addScorers(league, f.away, as, random);
  }

  const before = myRow(league)?.pos ?? 1;
  league.round += 1;
  league.nextDay = day + DAYS_PER_ROUND;
  league.history.push({ round: round + 1, day, score: [myGoals, oppGoals], forfeit: !!forfeit, opponent: teamOf(league, mine.home === 'mine' ? mine.away : mine.home)?.name ?? 'Rival' });
  league.history = league.history.slice(-40); // 26 jornadas de época inteira cabem (9.9.9m)
  const after = myRow(league)?.pos ?? 1;
  if (league.round >= (league.rounds ?? LEAGUE_ROUNDS)) {
    league.finished = true;
    league.champion = tableOf(league)[0]?.name ?? null;
    league.endDay = day;
    league.nextSeasonDay = day + SEASON_BREAK_DAYS;
    const pos = myRow(league)?.pos ?? 7;
    const div = clampDiv(league.division);
    if (div > 1 && pos <= 2) league.promoted = true;
    else if (div > 1 && pos <= 4) league.playoff = { pending: true, done: false, won: false, day: day + 1, pos };
    if (div < DIVISIONS && pos >= LEAGUE_TEAMS - 2) league.relegated = true;
  }
  return {
    playedNow: true, round: round + 1, position: after, previous: before,
    moved: before - after, table: tableOf(league), finished: league.finished, champion: league.champion,
    nextDay: league.nextDay, forfeit: !!forfeit,
  };
}

/** Regista o resultado do PLAYOFF de promoção (partida oficial, competition='playoff'). */
export function recordPlayoff85(league, { won = false, score = [0, 0] } = {}) {
  if (!league?.playoff) return null;
  league.playoff.done = true;
  league.playoff.won = !!won;
  league.playoff.score = [...score];
  return league.playoff;
}

// ─────────────────────────────────────────────────────────────────────────────
// TAÇAS 9.9.9m — fase de GRUPOS (2 grupos de 4, 3 jornadas) + MATA-MATA
// (semifinais + final), calendário PRÉ-DEFINIDO a partir da inscrição (q39/q42),
// só da 4ª divisão para cima (q40), prémio IGUAL para todos os vencedores (q41).
// ─────────────────────────────────────────────────────────────────────────────

export const CUP_ROUNDS = ['g1', 'g2', 'g3', 'semi', 'final'];
const CUP_DAY_OFFSETS = { g1: 2, g2: 6, g3: 10, semi: 14, final: 18 };

function shuffle(arr, random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Pares de uma jornada de grupo com 4 equipas (círculo). */
function groupPairs(ids, r) {
  const [a, b, c, d] = ids;
  const rounds = [
    [[a, d], [b, c]],
    [[a, c], [d, b]],
    [[a, b], [c, d]],
  ];
  return rounds[r % 3];
}

export function ensureCup85(c, kind, { day = 1, city = 'caos' } = {}) {
  if (!c || !c.club) throw Error('Precisas de clube antes de te inscrever numa taça.');
  if (!CUP_DEFS[kind]) throw Error('Taça desconhecida.');
  if (clampDiv(c.division) > CUP_MIN_DIV) throw Error(`${CUP_DEFS[kind].name}: só da ${DIVISION_NAMES[CUP_MIN_DIV - 1]} para cima. Estás na ${divisionName85(c.division)}.`);
  c.cups = c.cups ?? {};
  const existing = c.cups[kind];
  if (existing && !existing.finished) throw Error(`Já estás inscrito na ${CUP_DEFS[kind].name}.`);
  const base = c.club ?? city;
  const random = rng(makeSeed(`cup:${kind}:${city}:${c.season ?? 1}`));
  const pool = shuffle(['mine', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7'], random);
  const names = { mine: base };
  for (let i = 1; i <= 7; i++) names['c' + i] = RIVAL_NAMES[(makeSeed(`cuprival:${kind}:${c.season ?? 1}`) + i * 7) % RIVAL_NAMES.length];
  const mk = (id) => ({ id, name: names[id], mine: id === 'mine', played: 0, w: 0, d: 0, l: 0, pts: 0, gf: 0, ga: 0 });
  const gA = pool.slice(0, 4).map(mk);
  const gB = pool.slice(4, 8).map(mk);
  const fixtures = CUP_ROUNDS.map((round) => ({ round, day: Number(day) + CUP_DAY_OFFSETS[round], pairs: [], played: false }));
  for (let r = 0; r < 3; r++) {
    const f = fixtures[r];
    f.pairs = groupPairs(gA.map((t) => t.id), r).concat(groupPairs(gB.map((t) => t.id), r)).map(([home, away]) => ({ home, away, score: null, played: false }));
  }
  const cup = {
    kind, season: c.season ?? 1, day0: Number(day), seed: makeSeed(`cup:${kind}:${city}:${c.season ?? 1}`),
    groups: [{ id: 'A', teams: gA }, { id: 'B', teams: gB }],
    fixtures, stage: 0, finished: false, eliminated: false, champion: false, championMine: false,
    results: [], nextDay: Number(day) + CUP_DAY_OFFSETS.g1,
  };
  c.cups[kind] = cup;
  c.feedback = `Inscrito na ${CUP_DEFS[kind].name}: fase de grupos (2 grupos de 4) e mata-mata. Calendário fixo: ${fixtures.map((f) => `${f.round} no dia ${f.day}`).join(' · ')}.`;
  c.history = [{ at: Date.now(), text: c.feedback }, ...(c.history ?? [])].slice(0, 24);
  return cup;
}

function cupGroupOf(cup, id) {
  return cup.groups.find((g) => g.teams.some((t) => t.id === id)) ?? null;
}
function cupTeam(cup, id) {
  return cupGroupOf(cup, id)?.teams.find((t) => t.id === id) ?? null;
}
function cupApply(cup, homeId, awayId, hs, as) {
  const h = cupTeam(cup, homeId), a = cupTeam(cup, awayId);
  if (!h || !a) return;
  h.played++; a.played++; h.gf += hs; h.ga += as; a.gf += as; a.ga += hs;
  if (hs > as) { h.w++; a.l++; h.pts += 3; } else if (hs < as) { a.w++; h.l++; a.pts += 3; } else { h.d++; a.d++; h.pts++; a.pts++; }
}

/** Próximo jogo do atleta numa taça (par com 'mine' da ronda atual). */
export function cupNextFixture85(cup) {
  if (!cup || cup.finished) return null;
  const f = cup.fixtures[cup.stage];
  if (!f) return null;
  const minePair = f.pairs.find((p) => p.home === 'mine' || p.away === 'mine');
  const opp = minePair ? cupTeam(cup, minePair.home === 'mine' ? minePair.away : minePair.home)?.name : null;
  return { round: f.round, day: f.day, pair: minePair ?? null, opponent: opp, isBye: !minePair, played: f.played };
}

/**
 * Regista o jogo do atleta na ronda atual da taça e simula os restantes.
 * Devolve {won, round, finished, eliminated, championMine, prizeKind, nextDay, message}.
 */
export function cupRecord85(cup, { score = [0, 0], forfeit = false } = {}) {
  if (!cup || cup.finished) return { finished: true };
  const f = cup.fixtures[cup.stage];
  if (!f) return { finished: true };
  const [myGoals, oppGoals] = forfeit ? [0, 3] : score.map(clampNum);
  const random = rng(cup.seed + cup.stage * 977 + 5);
  const strength = (id) => (id === 'mine' ? 0.75 : 0.55 + (Number(id.slice(1)) || 1) / 9);
  let myPair = null;
  for (const p of f.pairs) {
    if (p.played) continue;
    let hs, as;
    if (p.home === 'mine' || p.away === 'mine') {
      myPair = p;
      hs = p.home === 'mine' ? myGoals : oppGoals;
      as = p.home === 'mine' ? oppGoals : myGoals;
    } else {
      const a = strength(p.home), b = strength(p.away);
      hs = Math.max(0, Math.round(random() * 3 + a * 2 - 0.5));
      as = Math.max(0, Math.round(random() * 3 + b * 2 - 0.5));
    }
    p.score = [hs, as];
    p.played = true;
    if (f.round.startsWith('g')) cupApply(cup, p.home, p.away, hs, as);
    if (p === myPair) {
      const oppName = cupTeam(cup, p.home === 'mine' ? p.away : p.home)?.name ?? 'Rival';
      const won = myGoals > oppGoals, draw = myGoals === oppGoals;
      cup.results.push({ round: f.round, opponent: oppName, score: [myGoals, oppGoals], result: forfeit ? 'W.O.' : won ? 'V' : draw ? 'E' : 'D' });
    }
  }
  f.played = true;
  cup.stage += 1;
  const next = cup.fixtures[cup.stage];
  cup.nextDay = next?.day ?? null;
  const out = { round: f.round, won: myGoals > oppGoals, draw: myGoals === oppGoals, forfeit: !!forfeit, finished: false, eliminated: false, championMine: false, prizeKind: null, nextDay: cup.nextDay };
  // Desempates de grupo por diferença de marcador, depois pontos, depois golos
  const rank = (g) => [...g.teams].sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || x.id.localeCompare(y.id));
  if (f.round === 'g3') {
    const [a1, a2] = rank(cup.groups[0]);
    const [b1, b2] = rank(cup.groups[1]);
    const myGroup = cupGroupOf(cup, 'mine');
    const myRank = myGroup ? rank(myGroup).findIndex((t) => t.id === 'mine') : 9;
    cup.stage = 3; // semi
    const sf = cup.fixtures[3];
    sf.pairs = [{ home: a1.id, away: b2.id, score: null, played: false }, { home: b1.id, away: a2.id, score: null, played: false }];
    cup.nextDay = sf.day;
    out.nextDay = sf.day;
    if (myRank > 1) {
      cup.finished = true; cup.eliminated = true;
      out.finished = true; out.eliminated = true;
      out.message = `Eliminado na fase de grupos da ${CUP_DEFS[cup.kind].name} (${myRank}º do grupo ${myGroup?.id ?? '?'}).`;
    }
  } else if (f.round === 'semi') {
    const winners = f.pairs.map((p) => {
      if (!p.score) return p.home;
      const [h, a] = p.score;
      if (h > a) return p.home;
      if (a > h) return p.away;
      return random() > 0.5 ? p.home : p.away; // decisão por sorteio determinístico
    });
    const mineWon = f.pairs.some((p) => (p.home === 'mine' || p.away === 'mine') && winners.includes('mine'));
    cup.stage = 4; // final
    const ff = cup.fixtures[4];
    const [other] = winners.filter((id) => id !== 'mine');
    const opponentFinal = mineWon ? (other ?? winners[0]) : winners[0];
    const pair = mineWon ? { home: 'mine', away: opponentFinal, score: null, played: false } : { home: winners[0], away: winners[1] ?? opponentFinal, score: null, played: false };
    ff.pairs = [pair];
    cup.nextDay = ff.day;
    out.nextDay = ff.day;
    if (!mineWon) {
      cup.finished = true; cup.eliminated = true;
      out.finished = true; out.eliminated = true; out.prizeKind = 'semi';
      out.message = `Eliminado nas semifinais da ${CUP_DEFS[cup.kind].name} — prémio de semifinalista garantido.`;
    } else {
      out.message = `FINAL da ${CUP_DEFS[cup.kind].name} no dia ${ff.day} contra ${cupTeam(cup, opponentFinal)?.name ?? 'Rival'}!`;
    }
  } else if (f.round === 'final') {
    const p = f.pairs[0];
    const [h, a] = p?.score ?? [0, 0];
    let championId;
    if (h === a) championId = random() > 0.5 ? p.home : p.away; // final empatada: desempate determinístico
    else championId = h > a ? p.home : p.away;
    cup.finished = true;
    cup.champion = cupTeam(cup, championId)?.name ?? '—';
    if (championId === 'mine') {
      cup.championMine = true;
      out.championMine = true;
      out.prizeKind = 'champion';
      out.message = `🏆 CAMPEÃO da ${CUP_DEFS[cup.kind].name}!`;
    } else {
      out.prizeKind = 'finalist';
      out.message = `Vice-campeão da ${CUP_DEFS[cup.kind].name} — o título ficou com ${cup.champion}.`;
    }
  }
  return out;
}

/** Calendário agregado (liga + playoff + taças + supertaça) para o painel e o telemóvel. */
export function calendarFor85(c, sport) {
  const l = c?.league;
  const out = [];
  if (l && !l.finished) {
    const next = nextFixture85(l);
    if (next) out.push({ kind: 'league', day: l.nextDay ?? (l.day0 ?? 1) + l.round * DAYS_PER_ROUND, label: `${divisionName85(l.division)} · Jornada ${l.round + 1} · ${next.opponent} (${next.home ? 'casa' : 'fora'})`, competition: 'league' });
  } else if (l?.finished && l.playoff?.pending && !l.playoff.done) {
    out.push({ kind: 'playoff', day: l.playoff.day, label: `Playoff de promoção (${divisionName85(l.division)}) — ganha e sobes!`, competition: 'playoff' });
  } else if (l?.finished) {
    out.push({ kind: 'league', day: l.nextSeasonDay ?? (l.day0 ?? 1) + (l.rounds ?? LEAGUE_ROUNDS) * DAYS_PER_ROUND + SEASON_BREAK_DAYS, label: 'Época fechada — nova época após a pausa de 7 dias', competition: 'league' });
  }
  const cups = c?.cups ?? {};
  for (const kind of Object.keys(CUP_DEFS)) {
    const cup = cups[kind];
    if (!cup || cup.finished) continue;
    const f = cupNextFixture85(cup);
    if (f && !f.played) {
      const label = f.isBye
        ? `${CUP_DEFS[kind].name} · ${f.round}: ${f.round === 'semi' ? 'não te classificaste' : 'jornada sem o teu jogo'}`
        : `${CUP_DEFS[kind].name} · ${f.round.toUpperCase()} · ${f.opponent ?? '—'}`;
      out.push({ kind: 'cup', day: f.day, label, competition: kind });
    }
  }
  if (c?.supercup && !c.supercup.finished) out.push({ kind: 'supercup', day: c.supercup.day, label: `🏁 Supertaça · ${c.supercup.opponent} (prémio $${SUPER_PRIZE.toLocaleString('pt')})`, competition: 'supercup' });
  return out.sort((a, b) => a.day - b.day);
}

export function topScorers85(league, count = 6) {
  return [...(league?.scorers ?? [])].slice(0, count);
}

export function formString(row) {
  return (row?.form ?? []).join(' ');
}

export function standingsSummary85(league) {
  if (!league) return null;
  const row = myRow(league);
  const next = nextFixture85(league);
  return {
    round: league.round,
    rounds: league.rounds ?? LEAGUE_ROUNDS,
    position: row?.pos ?? LEAGUE_TEAMS,
    teams: league.teams.length,
    points: row?.pts ?? 0,
    form: row?.form ?? [],
    finished: league.finished,
    champion: league.champion,
    division: league.division ?? 7,
    divisionName: divisionName85(league.division ?? 7),
    next,
  };
}

/** Dia livre para uma competição: nunca empilha com a liga. */
export function spaceDay85(c, prefer) {
  const busy = new Set((c?.league && !c.league.finished ? [c.league.nextDay] : []).concat(
    Object.values(c?.cups ?? {}).filter((x) => x && !x.finished).map((x) => x.nextDay ?? 0).filter(Boolean),
    c?.supercup && !c.supercup.finished ? [c.supercup.day] : [],
  ));
  let day = Math.max(1, Math.round(prefer));
  while (busy.has(day)) day += 1;
  return day;
}
