// 9.9.9d — carreira do atleta: início com clube+divisão escolhidos, transferências
// pagas (máx. 2/época, taxa escala com popularidade e carreira) e inscrição na
// Copa entre cidades. q119–q130, q134–q136.

import { prizeFor85, spaceDay85, careerTier85, DIVISIONS, LEAGUE_TEAMS, divisionName85, salaryWeekly85, sponsorWeekly85 } from './sports-league85.mjs';

export const TRANSFERS_PER_SEASON = 1;

/** Início da carreira: o atleta escolhe clube e divisão (q121). */
export function startCareer85(c, { club = null, division = 7, city = 'caos', name = '' } = {}) {
  if (!c) return { ok: false, why: 'Sem carreira.' };
  if (c.club) return { ok: false, why: 'Já tens carreira com clube. Usa as transferências para mudar.' };
  const div = Math.max(1, Math.min(DIVISIONS, Number(division) || 1));
  c.club = club || city;
  c.division = div;
  c.season = c.season ?? 1;
  c.age = c.age ?? 19;
  c.popularity = Math.max(c.popularity ?? 15, 15);
  c.feedback = `Contratado pelo ${name || c.club} para a ${divisionName85(div)}. Caminho: 7 divisões até à 1ª Elite — salário semanal, prémios por vitória e taças à espera. A carreira não tem fim de temporadas.`;
  c.history = [{ at: Date.now(), text: c.feedback }, ...(c.history ?? [])].slice(0, 24);
  return { ok: true, division: div };
}

/**
 * Taxa de transferência (q124): paga o JOGADOR ao clube vendedor.
 * Escala com a popularidade e com o nível da carreira (q124/q125).
 */
export function transferFee85(c = {}) {
  const div = Math.max(1, Math.min(DIVISIONS, Number(c.division) || 1));
  const base = [2600, 1800, 1400, 1000, 700, 450, 300][div - 1];
  const pop = Math.max(0, c.popularity ?? 0);
  return Math.round(base * (1 + pop / 100) * 0.5);
}

/** Executa a transferência. Devolve a taxa; lança erro se não puder trocar. */
export function doTransfer85(c, { club = null, division = null, city = 'caos', day = 1, fee = null } = {}) {
  if (!c || !c.club) throw Error('Ainda não tens carreira para transferir.');
  const used = c.transfers ?? 0;
  if (used >= TRANSFERS_PER_SEASON) throw Error(`Já fizeste ${used} transferências esta época (máximo ${TRANSFERS_PER_SEASON}).`);
  const cost = fee ?? transferFee85(c);
  const target = club || city;
  if (target === c.club && (division == null || Number(division) === c.division)) throw Error('Já pertences a este clube e divisão.');
  c.club = target;
  if (division != null) c.division = Math.max(1, Math.min(DIVISIONS, Number(division) || c.division));
  c.transfers = used + 1;
  c.popularity = Math.max(0, (c.popularity ?? 0) - 1); // mudar de casa custa imagem
  c.feedback = `Transferido para o ${target} (${divisionName85(c.division)}). Taxa paga: $${cost.toLocaleString('pt')}. ${TRANSFERS_PER_SEASON - c.transfers === 0 ? 'Janela fechada até à próxima época.' : 'Ainda podes transferir esta época.'}`;
  c.history = [{ at: Date.now(), text: c.feedback }, ...(c.history ?? [])].slice(0, 24);
  return { fee: cost, remaining: TRANSFERS_PER_SEASON - c.transfers };
}

/** Inscrição na Copa entre cidades (q134: copa = entre cidades). */
export function enrollCopa85(c, { city = 'caos', day = 1 } = {}) {
  if (!c || !c.club) throw Error('Precisas de clube antes de entrar na Copa.');
  if (c.copa && !c.copa.finished) throw Error('Já estás inscrito na Copa.');
  const all = ['caos', 'porto', 'serra', 'neon'].filter((x) => x !== city);
  c.copa = {
    day, round: 0, rounds: 2, finished: false, champion: false, eliminated: false,
    rivals: all, results: [], nextDay: spaceDay85(c, day + 6),
  };
  c.feedback = 'Inscrito na Copa entre cidades: semifinal e final — dias marcados no calendário.';
  c.history = [{ at: Date.now(), text: c.feedback }, ...(c.history ?? [])].slice(0, 24);
  return c.copa;
}

/** Salário semanal + patrocínio projetados (painel mostra /semana — q7). */
export function projectedSalary85(c) {
  return salaryWeekly85(c) + sponsorWeekly85(c);
}

export { LEAGUE_TEAMS, DIVISIONS };
