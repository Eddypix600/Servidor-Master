// 8.5 — Táticas e pesquisa.
// Cada modalidade tem sistemas próprios, com o que dão e o que custam.
// O mister estuda-os com pontos de pesquisa ganhos em treinos e partidas;
// a tática ativa muda o comportamento da equipa dentro do motor de jogo.

const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));

/**
 * effects:
 *  press      · quanto a equipa sobe a pressão e aperta a marcação
 *  tempo      · velocidade de decisão dos colegas
 *  discipline · menos erros e menos posições perdidas
 *  quality    · qualidade técnica média dos colegas na partida
 *  stamina    · desgaste extra (negativo = poupa)
 */
export const TACTICS85 = {
  football: [
    {
      id: 'futsal-2-2-press', name: '2-2 Pressão alta', shape: '2-2',
      idea: 'Duas linhas curtas que sobem juntas e fecham a saída do adversário.',
      good: 'Recuperações rápidas no meio-campo ofensivo e mais remates em zona central.',
      risk: 'Se a primeira linha é batida, fica muito espaço nas costas.',
      effects: { press: 1, tempo: 0.5, stamina: -0.4 }, cost: 2,
    },
    {
      id: 'futsal-3-1-block', name: '3-1 Bloco médio', shape: '3-1',
      idea: 'Três atletas atrás da linha da bola e um pivô a segurar a saída.',
      good: 'Equipa compacta, poucos golos sofridos e jogo apoiado no pivô.',
      risk: 'Menos gente na área: precisa de paciência para finalizar.',
      effects: { press: -0.5, discipline: 1, quality: 0.2, stamina: 0.4 }, cost: 2,
    },
    {
      id: 'futsal-4-0', name: '4-0 Rotação contínua', shape: '4-0',
      idea: 'Quatro atletas na linha, trocas constantes de posição sem referência fixa.',
      good: 'Circulação muito rápida e superioridade em zonas laterais.',
      risk: 'Exige muito fôlego e comunicação; perdas de bola deixam a baliza exposta.',
      effects: { tempo: 1, press: 0.3, stamina: -0.8 }, cost: 3,
    },
    {
      id: 'futsal-1-2-1', name: '1-2-1 Diamante', shape: '1-2-1',
      idea: 'Fixador, dois alas abertos e pivô a procurar as costas da defesa.',
      good: 'Muitas linhas de passe e ataques em losango.',
      risk: 'Alas cansados; o meio pode ficar aberto ao contra-ataque.',
      effects: { press: 0.4, tempo: 0.6, quality: 0.3, stamina: -0.5 }, cost: 3,
    },
  ],
  volleyball: [
    {
      id: 'volley-5-1', name: 'Sistema 5-1', shape: '5-1',
      idea: 'Um distribuidor para todas as rotações: ritmo igual do início ao fim.',
      good: 'Consistência no ataque e combinações com o central.',
      risk: 'Se o distribuidor cai de rendimento, a equipa perde o fio.',
      effects: { discipline: 1, tempo: 0.5, quality: 0.3 }, cost: 2,
    },
    {
      id: 'volley-6-2', name: 'Sistema 6-2', shape: '6-2',
      idea: 'Dois distribuidores em oposição: sempre alguém fresco na rede.',
      good: 'Ataque repartido e mais gente a receber.',
      risk: 'Menos especialização: menos variação de combinações.',
      effects: { press: 0.3, quality: 0.5, stamina: 0.5 }, cost: 2,
    },
    {
      id: 'volley-serve-target', name: 'Serviço dirigido', shape: 'Zona 1/5',
      idea: 'Serviço forte para o recebedor mais frágil, condicionando a primeira linha.',
      good: 'Bloqueios com mais tempo e ataques previsíveis do adversário.',
      risk: 'Mais erros de serviço quando o alvo aguenta bem.',
      effects: { press: 1, tempo: 0.4, discipline: -0.4 }, cost: 3,
    },
    {
      id: 'volley-block-read', name: 'Bloco de leitura', shape: 'Duplo fechado',
      idea: 'Ler o braço do atacante antes de saltar e fechar a diagonal.',
      good: 'Defesa com mais tempo e contra-ataque organizado.',
      risk: 'Exige comunicação: falhas do bloco abrem a linha paralela.',
      effects: { discipline: 1, quality: 0.4, press: -0.2 }, cost: 3,
    },
  ],
  handball: [
    {
      id: 'hand-3-2-1', name: '3-2-1 Defesa agressiva', shape: '3-2-1',
      idea: 'Linha adiantada a fechar os laterais e a forçar o passe forçado.',
      good: 'Recuperações para contra-ataque rápido.',
      risk: 'Faltas e exclusões quando chega tarde.',
      effects: { press: 1, tempo: 0.6, discipline: -0.3 }, cost: 2,
    },
    {
      id: 'hand-6-0', name: '6-0 Fechado', shape: '6-0',
      idea: 'Muro à frente da área, a obrigar ao remate de longe.',
      good: 'Poucos golos sofridos e guarda-redes protegido.',
      risk: 'Pouco contra-ataque: precisa de paciência no ataque.',
      effects: { discipline: 1.2, press: -0.6, stamina: 0.5, quality: 0.2 }, cost: 2,
    },
    {
      id: 'hand-fast-break', name: 'Contra-ataque em 6 segundos', shape: '5-1 rápido',
      idea: 'Sair em velocidade assim que a bola é recuperada.',
      good: 'Golos fáceis contra defesas desequilibradas.',
      risk: 'Se não sai, o ataque posicional fica sem gente.',
      effects: { tempo: 1, press: 0.4, stamina: -0.6 }, cost: 3,
    },
    {
      id: 'hand-7v6', name: 'Sétimo jogador de campo', shape: '7 contra 6',
      idea: 'Guardar o gr como atacante em superioridade numérica.',
      good: 'Superioridade clara e remates em zona central.',
      risk: 'Baliza vazia: uma perda de bola é golo.',
      effects: { tempo: 0.5, press: 0.8, quality: 0.4, discipline: -0.5 }, cost: 3,
    },
  ],
  basketball5: [
    {
      id: 'basket-pick-roll', name: 'Pick and roll', shape: '1-4 aberto',
      idea: 'Bloqueio do poste e continuidade para o cesto.',
      good: 'Cria duas vantagens seguidas: penetração e passe em apoio.',
      risk: 'Precisa de tempo e de leitura do distribuidor.',
      effects: { tempo: 0.5, quality: 0.5, discipline: 0.3 }, cost: 2,
    },
    {
      id: 'basket-motion', name: 'Ataque em movimento', shape: 'Movimento contínuo',
      idea: 'Cortes e trocas de posição até encontrar espaço.',
      good: 'Bola a circular e defesas cansadas.',
      risk: 'Erros de passe quando o ritmo é alto.',
      effects: { tempo: 1, press: 0.2, stamina: -0.6 }, cost: 3,
    },
    {
      id: 'basket-zone-press', name: 'Zona press 1-2-2', shape: '1-2-2',
      idea: 'Pressão após a linha lateral para roubar e correr.',
      good: 'Perdas do adversário e pontos fáceis em contra-ataque.',
      risk: 'Se o passe longo é encontrado, é bandeja aberta.',
      effects: { press: 1.1, tempo: 0.6, stamina: -0.7 }, cost: 3,
    },
    {
      id: 'basket-post', name: 'Jogo interior', shape: 'Entradas no poste',
      idea: 'Alimentar o poste e jogar de dentro para fora.',
      good: 'Faltas provocadas, segundas oportunidades e triplos abertos.',
      risk: 'Depende do poste e do passe de entrada.',
      effects: { quality: 0.6, discipline: 0.4, press: -0.2 }, cost: 2,
    },
  ],
  basketball: [
    {
      id: 'three-pick', name: 'Pick and roll 2x2', shape: '2 em 2',
      idea: 'Uma única ação com leitura imediata entre dois atletas.',
      good: 'Ataque simples e rápido, ideal para 12 segundos.',
      risk: 'O terceiro defensor pode fechar a linha.',
      effects: { tempo: 0.6, quality: 0.4 }, cost: 2,
    },
    {
      id: 'three-space', name: 'Espaço e cortes', shape: 'Abrir o arco',
      idea: 'Todos fora do arco até o corte aparecer.',
      good: 'Cestos de dois pontos fáceis e triplos limpos.',
      risk: 'Poucos ressaltos ofensivos.',
      effects: { tempo: 0.3, discipline: 0.6, quality: 0.3 }, cost: 2,
    },
    {
      id: 'three-switch', name: 'Troca de marcação', shape: 'Tudo trocado',
      idea: 'Trocar em todos os bloqueios e negar o primeiro passo.',
      good: 'Reduz ataques limpos e cansa menos.',
      risk: 'Cria desajustes de altura que o adversário pode explorar.',
      effects: { press: 0.7, discipline: 0.5, stamina: 0.6 }, cost: 3,
    },
    {
      id: 'three-fast', name: 'Ritmo de 8 segundos', shape: 'Sair a correr',
      idea: 'Atacar antes da defesa estar montada.',
      good: 'Cestos rápidos e vitórias contra defesas lentas.',
      risk: 'Muitas perdas de bola sob pressão.',
      effects: { tempo: 1.2, press: 0.3, discipline: -0.4, stamina: -0.7 }, cost: 3,
    },
  ],
};

export const SPORT_TACTIC_ORDER = ['football', 'volleyball', 'handball', 'basketball5', 'basketball'];

export function tacticsOf(sport) {
  return TACTICS85[sport] ?? [];
}

export function tacticById(sport, id) {
  return tacticsOf(sport).find((t) => t.id === id) ?? null;
}

export function emptyResearch() {
  return { points: 0, earned: 0, learned: [], active: null, matches: 0 };
}

export function ensureResearch(c) {
  if (!c) return emptyResearch();
  const base = emptyResearch();
  const raw = c.tactics && typeof c.tactics === 'object' ? c.tactics : {};
  c.tactics = {
    ...base, ...raw,
    learned: Array.isArray(raw.learned) ? [...raw.learned] : [],
    active: raw.active ?? null,
  };
  return c.tactics;
}

/** Pontos ganhos: treino avaliado, partida jogada, vitória. */
export function researchGain({ quality = 0, played = false, won = false, official = false } = {}) {
  let gain = 0;
  if (quality >= 70) gain += 2;
  else if (quality >= 45) gain += 1;
  if (played) gain += 1;
  if (won) gain += official ? 3 : 2;
  return gain;
}

export function grantResearch(c, amount) {
  const r = ensureResearch(c);
  const n = Math.max(0, Math.round(Number(amount) || 0));
  r.points = clamp(r.points + n, 0, 999);
  r.earned = clamp((r.earned ?? 0) + n, 0, 9999);
  return r;
}

export function canLearn(c, sport, id) {
  const r = ensureResearch(c);
  const tactic = tacticById(sport, id);
  if (!tactic) return { ok: false, reason: 'Tática desconhecida.' };
  if (r.learned.includes(id)) return { ok: false, reason: 'Já estudada.' };
  if (r.points < tactic.cost) return { ok: false, reason: `Faltam ${tactic.cost - r.points} pontos de pesquisa.` };
  return { ok: true, tactic };
}

export function learnTactic(c, sport, id) {
  const check = canLearn(c, sport, id);
  if (!check.ok) throw Error(check.reason);
  const r = ensureResearch(c);
  r.points -= check.tactic.cost;
  r.learned.push(id);
  if (!r.active) r.active = id;
  return r;
}

export function setActiveTactic(c, sport, id) {
  const r = ensureResearch(c);
  // 8.5 · a tática ativa é guardada por modalidade: mudar de desporto não apaga a escolha.
  r.activeBySport = r.activeBySport && typeof r.activeBySport === 'object' ? r.activeBySport : {};
  if (id === null || id === '') { delete r.activeBySport[sport]; r.active = null; return r; }
  if (!r.learned.includes(id)) throw Error('Estuda a tática antes de a usar.');
  if (!tacticById(sport, id)) throw Error('Tática não pertence a esta modalidade.');
  r.activeBySport[sport] = id;
  r.active = id;
  return r;
}

export function activeTactic(c, sport) {
  const r = ensureResearch(c);
  const id = (r.activeBySport && r.activeBySport[sport]) || r.active || null;
  return id ? tacticById(sport, id) : null;
}

export function effectsOf(c, sport) {
  const t = activeTactic(c, sport);
  return t?.effects ?? {};
}

/** Sugestão do mister consoante o resultado e o nível do adversário. */
export function suggestTactic(sport, { gap = 0, level = 2 } = {}) {
  const list = tacticsOf(sport);
  if (!list.length) return null;
  const byId = (id) => list.find((t) => t.id === id) ?? list[0];
  if (gap <= -2) return { tactic: byId({ football: 'futsal-3-1-block', volleyball: 'volley-block-read', handball: 'hand-6-0', basketball5: 'basket-post', basketball: 'three-switch' }[sport]), why: 'Estamos a perder por muito: fechar espaços primeiro.' };
  if (gap >= 2) return { tactic: byId({ football: 'futsal-2-2-press', volleyball: 'volley-serve-target', handball: 'hand-fast-break', basketball5: 'basket-motion', basketball: 'three-fast' }[sport]), why: 'Vantagem no marcador: acelerar e matar o jogo.' };
  if (level >= 4) return { tactic: byId({ football: 'futsal-1-2-1', volleyball: 'volley-5-1', handball: 'hand-7v6', basketball5: 'basket-pick-roll', basketball: 'three-pick' }[sport]), why: 'Adversário forte: criar vantagens com ações simples.' };
  return { tactic: list[0], why: 'Começar organizado e ajustar ao intervalo.' };
}
