// 8.5 — Relatório de partida: números das equipas, notas individuais e MVP.
// Serve o novo painel de fim de jogo; não altera o resultado nem o motor.

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function activeTeamPlayers(m, team) {
  return (m.players ?? []).filter((p) => p.team === team && (p.stats?.played ?? 0) > 0 || (p.team === team && p.active));
}

export function teamStats85(m, team) {
  const list = (m.players ?? []).filter((p) => p.team === team);
  const sum = (key) => list.reduce((acc, p) => acc + num(p.stats?.[key]), 0);
  const setsTeam = m.sport === 'volleyball' ? (m.sets?.[team] ?? 0) : null;
  return {
    team,
    goals: m.sport === 'volleyball' ? setsTeam : num(m.scoreV?.[team] ?? m.score?.[team]),
    shots: sum('attempts'),
    scored: sum('success'),
    passes: sum('passes'),
    completedPasses: sum('completedPasses'),
    steals: sum('steals'),
    turnovers: sum('turnovers'),
    assists: sum('assists'),
    ownGoals: sum('ownGoals'),
    distance: Math.round(sum('distance')),
    minutes: Math.round(sum('played') / 60),
  };
}

export function possession85(m) {
  const a = teamStats85(m, 0).completedPasses || teamStats85(m, 0).passes * 0.6;
  const b = teamStats85(m, 1).completedPasses || teamStats85(m, 1).passes * 0.6;
  if (a + b <= 0) return [50, 50];
  const pa = Math.round((a / (a + b)) * 100);
  return [pa, 100 - pa];
}

export function playerRating85(m, p) {
  const s = p.stats ?? {};
  const played = num(s.played);
  if (played <= 0) return null;
  const minutes = played / 60;
  let r = 5.6;
  r += num(s.success) * 1.15;                       // golos / pontos
  r += num(s.completedPasses ?? s.passes) * 0.085;  // passes certos
  r += num(s.assists) * 0.35;
  r += num(s.steals) * 0.22;
  r -= num(s.turnovers) * 0.16;
  r -= num(s.ownGoals) * 1.6;
  r -= Math.max(0, num(s.attempts) - num(s.success)) * 0.05;
  if (minutes < 6) r -= 0.35;
  return Math.round(clamp(r, 3, 10) * 10) / 10;
}

export function ratings85(m, team = null) {
  return (m.players ?? [])
    .filter((p) => p.team !== undefined && (team === null || p.team === team))
    .map((p) => ({ id: p.id, name: p.name, team: p.team, role: p.positionRole, human: !!p.human, rating: playerRating85(m, p), stats: p.stats ?? {} }))
    .filter((r) => r.rating !== null)
    .sort((a, b) => b.rating - a.rating);
}

export function mvp85(m) {
  const all = ratings85(m);
  return all[0] ?? null;
}

export function result85(m) {
  if (m?.shootout?.score) {
    const [a, b] = m.shootout.score;
    return { outcome: a === b ? 'draw' : a > b ? 'win0' : 'win1', label: `${a}–${b} (desempate)` };
  }
  if (m?.winner === 0 || m?.winner === 1) {
    return { outcome: m.winner === 0 ? 'win0' : 'win1', label: 'Resultado final' };
  }
  if (m.sport === 'volleyball') {
    const [a, b] = m.sets ?? [0, 0];
    return { outcome: a === b ? 'draw' : a > b ? 'win0' : 'win1', label: 'Sets' };
  }
  const [a, b] = m.score ?? [0, 0];
  return { outcome: a === b ? 'draw' : a > b ? 'win0' : 'win1', label: 'Resultado final' };
}

export function matchReport85(m, { playerId = null } = {}) {
  if (!m) return null;
  const s0 = teamStats85(m, 0);
  const s1 = teamStats85(m, 1);
  const pos = possession85(m);
  const mine = playerId ? (m.players ?? []).find((p) => p.id === playerId) : null;
  const myTeam = mine?.team ?? 0;
  const ratings = ratings85(m);
  const mvp = ratings[0] ?? null;
  const bars = [
    { key: 'possession', label: 'Posse de bola (est.)', a: pos[0], b: pos[1], unit: '%' },
    { key: 'shots', label: m.sport === 'volleyball' ? 'Ataques' : 'Remates', a: s0.shots, b: s1.shots },
    { key: 'scored', label: m.sport === 'volleyball' ? 'Pontos' : 'Golos', a: s0.scored, b: s1.scored },
    { key: 'passes', label: 'Passes certos', a: s0.completedPasses, b: s1.completedPasses },
    { key: 'steals', label: 'Recuperações', a: s0.steals, b: s1.steals },
    { key: 'turnovers', label: 'Perdas de bola', a: s0.turnovers, b: s1.turnovers, invert: true },
    { key: 'distance', label: 'Distância (m)', a: s0.distance, b: s1.distance },
  ];
  return {
    sport: m.sport, mode: m.mode, official: !!m.official, duration: Math.round(num(m.time)),
    score: m.score ?? [0, 0], sets: m.sets ?? null, shootout: m.shootout?.score ?? null,
    result: result85(m), stats: { a: s0, b: s1 }, bars, ratings, mvp,
    mine: mine ? { id: mine.id, name: mine.name, team: myTeam, rating: playerRating85(m, mine), stats: mine.stats ?? {} } : null,
    timeline: (m.events ?? []).slice(0, 8).map((e) => e.text),
  };
}
