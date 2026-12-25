/** Wychat local (offline) — a rede social do jogo funciona mesmo sem servidor.
 *  Gera uma cidade que publica: moradores, negócios, transportes e a redação WySports.
 *  O feed é determinístico por jogador + fatia de tempo, guarda-se no navegador e
 *  ganha vida ao longo da sessão (likes e comentários de outros perfis).
 *  A mesma forma de dados serve o modo online, por isso a interface é uma só.
 */
export type WyComment = { id: string; author: string; name: string; text: string; at: number; likes: string[]; replyTo?: string | null };
export type WyLocalPost = {
  id: string; author: string; name: string; text: string; at: number;
  media?: null; sharedFrom?: string; originalAuthor?: string; originalName?: string;
  shares: string[]; likes: string[]; comments: WyComment[]; verified?: boolean; topic?: string;
};
export type WyPerson = { id: string; name: string; handle: string; bio: string; verified?: boolean; followersCount: number; followingCount: number; posts: number; topic?: string };
export type WyNotification = { id: string; kind: 'like' | 'comment' | 'follow' | 'share' | 'system'; from: string; fromName: string; text: string; at: number; read: boolean; postId?: string };
export type WySocialState = {
  version: number; me: { id: string; name: string; bio: string; following: string[]; followers: string[] };
  people: WyPerson[]; posts: WyLocalPost[]; notifications: WyNotification[]; saved: string[];
};
const KEY = 'wychat84';
const FIRST = ['Nelson', 'Ana', 'Bruno', 'Marta', 'Íris', 'Paulo', 'Cátia', 'Edmilson', 'Joana', 'Tché', 'Adão', 'Luzia', 'Kito', 'Sara', 'Domingos', 'Nádia', 'Kiala', 'Benedito'];
const LAST = ['Kiala', 'Chissapa', 'Teca', 'Lemos', 'Nzuzi', 'Bunga', 'Domingos', 'Mateus', 'Sacala', 'Neto', 'Cassule', 'Muxito', 'Cardoso', 'Kambanda'];
const TOPICS = ['trânsito', 'noite', 'comida', 'desporto', 'política', 'música', 'dinheiro', 'cidade', 'chuva', 'trabalho'];
const rand = (n: number) => Math.floor(Math.random() * n);
const pick = <T,>(a: T[]) => a[rand(a.length)];
const id = (p = 'w') => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const TEMPLATES: string[] = [
  'A marginal às 18h é um teste de paciência. Duas horas para 3 km #trânsito #caos',
  'Passei na Cantina do Caos e o prato do dia estava melhor que o restaurante da praça. #comida',
  'Alguém sabe se a loja WyTel da baixa ainda tem o Wy Vértice? Quero trocar o meu. #telemóvel',
  'Noite no Porto outra vez. Custou mas valeu cada kwanza virtual. #noite',
  'A WySports publicou o calendário e ninguém me avisou que jogávamos hoje. #desporto',
  'Chove há três dias. O meu guarda-chuva já pediu transferência. #chuva',
  'Odeio quando o telefone fica sem bateria no meio de uma entrega da WyEntrega. #trabalho',
  'Bancada do Mercado Central: peixe fresco, conversa e preço que sobe quando a fila cresce. #comida',
  'Quem manda fazer obras na estrada e desaparece devia pagar os meus travões. #trânsito',
  'Primeiro salário do mês novo. Já foi todo virtualmente. #dinheiro',
  'O Wychat devia ter um botão para esconder as notícias da prefeitura. #política',
  'Encontrei um bilhete no cacifo da estação com o nome de uma rua que não existe. Curioso. #cidade',
  'Alguém mais acha que a feira da Praça fica melhor à noite? #noite #cidade',
  'Café da esquina, 200 kwanzas virtuais, três horas de conversa. Bom negócio. #comida',
  'A rede caiu no meu bairro outra vez. Só volta quando eu desligo o telefone. #caos',
  'Já repararam que todas as filas da cidade têm a mesma pessoa à frente? #cidade',
  'A minha vizinha abriu uma loja de jogos na Arcada e agora festeja em casa até às 3. #noite',
  'Estafeta da WyEntrega entregou em 12 minutos e ainda me chamou “chefe”. 5 estrelas. #trabalho',
  'Km 4, 6 da manhã, fila para o táxi e o céu limpo. Este é o melhor momento de Caos. #cidade',
  'Comprei um telemóvel de teclas para desligar do mundo. Agora só jogo o Pulso nele. #telemóvel',
  'Reunião de condomínio cancelada por falta de quórum. A cidade está viva outra vez. #política'
];
const REPLIES = ['Exactamente isso.', 'Concordo contigo, mas o trânsito resolve-se com coragem.', 'Ri muito, obrigado.', 'Hoje está impossível mesmo.', 'Fala por ti, eu gosto.', 'Já testaste a nova versão do Wychat?', 'Isso não é o que a WySports disse.', 'Grande verdade.', 'Vou experimentar e digo algo.', 'Melhor post da semana.', 'Ninguém fala do preço?', 'Eh pá, obrigado pela dica.'];
const BIOS = ['Morador de Caos · 3 empregos e 1 bicicleta', 'Cozinheiro da baixa. Fome é política.', 'Motorista. Conheço cada buraco desta cidade.', 'Jornalista na WySports, a viver de resultados.', 'Estudante e cliente profissional do Mercado Central.', 'Vendedora na Arcada. Jogos e boa companhia.', 'Fã de silêncio, mas só na teoria.', 'Trabalho na WyTel. Sim, o sinal cai.', 'A fazer obras na estrada. Desculpa.', 'Prefeitura de Caos · comunicado oficial (às vezes).'];

function hashSeed(str: string) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function makePerson(i: number, city: string): WyPerson {
  const first = FIRST[i % FIRST.length], last = LAST[(i * 3 + 1) % LAST.length];
  const name = `${first} ${last}`;
  return { id: 'np' + i, name, handle: '@' + (first + last).toLowerCase().replace(/[^a-z]/g, ''), bio: BIOS[i % BIOS.length], verified: i % 9 === 0, followersCount: 40 + ((i * 137) % 3200), followingCount: 20 + ((i * 53) % 700), posts: 3 + ((i * 7) % 240), topic: TOPICS[(i + hashSeed(city)) % TOPICS.length] };
}
function makePost(person: WyPerson, now: number, hoursAgo: number): WyLocalPost {
  const text = TEMPLATES[(hashSeed(person.id + hoursAgo) + hoursAgo) % TEMPLATES.length];
  const likes = Array.from({ length: 3 + ((hoursAgo * 7 + hashSeed(person.id)) % 340) }, (_, k) => 'np' + ((k * 13 + hoursAgo) % 24));
  const comments: WyComment[] = Array.from({ length: (hoursAgo + hashSeed(person.id)) % 4 }, () => {
    const who = makePerson(rand(12) + 3, 'caos');
    return { id: id('c'), author: who.id, name: who.name, text: pick(REPLIES), at: now - hoursAgo * 3600_000 + rand(3000_000), likes: [], replyTo: null };
  });
  return { id: id('p'), author: person.id, name: person.name, text, at: now - hoursAgo * 3600_000, shares: [], likes, comments, verified: person.verified, topic: person.topic };
}

/** Cria a rede local: perfis da cidade + feed inicial coerente com a hora do jogo. */
export function seedSocial(playerId: string, playerName: string, city = 'caos', now = Date.now()): WySocialState {
  const me = { id: playerId, name: playerName, bio: 'A minha vida na Urbanix.', following: ['np0', 'np1', 'np2', 'np3'], followers: ['np4', 'np5'] };
  const people = Array.from({ length: 18 }, (_, i) => makePerson(i, city));
  const posts = Array.from({ length: 16 }, (_, i) => makePost(people[(i * 5) % people.length], now, i * 2 + 1)).sort((a, b) => b.at - a.at);
  return {
    version: 84, me, people, posts,
    notifications: [
      { id: id('n'), kind: 'system', from: 'wychat', fromName: 'Wychat', text: 'Bem-vindo. O teu feed local está ativo mesmo sem servidor.', at: now, read: false },
      { id: id('n'), kind: 'follow', from: people[4].id, fromName: people[4].name, text: 'começou a seguir-te.', at: now - 900_000, read: false },
      { id: id('n'), kind: 'like', from: people[2].id, fromName: people[2].name, text: 'gostou da tua apresentação.', at: now - 1_800_000, read: true }
    ],
    saved: []
  };
}
export function loadSocial(playerId: string, playerName: string, city = 'caos', now = Date.now()): WySocialState {
  try {
    const raw = localStorage.getItem(KEY + ':' + playerId);
    if (raw) { const s = JSON.parse(raw) as WySocialState; if (s?.version === 84 && Array.isArray(s.posts)) return s; }
  } catch { /* sem armazenamento: usa memória da sessão */ }
  return seedSocial(playerId, playerName, city, now);
}
export function saveSocial(playerId: string, s: WySocialState) {
  try { localStorage.setItem(KEY + ':' + playerId, JSON.stringify(s)); } catch { /* modo privado */ }
}
export function trends(s: WySocialState): { tag: string; count: number }[] {
  const map = new Map<string, number>();
  for (const p of s.posts) for (const m of p.text.matchAll(/#([\p{L}\d_]+)/gu)) map.set(m[1].toLowerCase(), (map.get(m[1].toLowerCase()) ?? 0) + 1);
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([tag, count]) => ({ tag, count }));
}
export function suggestions(s: WySocialState): WyPerson[] {
  return s.people.filter(p => !s.me.following.includes(p.id)).sort((a, b) => b.followersCount - a.followersCount).slice(0, 6);
}
function notify(s: WySocialState, n: Omit<WyNotification, 'id' | 'at' | 'read'>) {
  s.notifications.unshift({ ...n, id: id('n'), at: Date.now(), read: false });
  s.notifications = s.notifications.slice(0, 60);
}
/** Uma ação do utilizador na rede local. Puro: devolve o mesmo estado mutado. */
export function localAction(s: WySocialState, playerId: string, type: string, body: Record<string, unknown> = {}): WySocialState {
  const now = Date.now();
  const post = s.posts.find(p => p.id === body.id);
  if (type === 'like' && post) { post.likes = post.likes.includes(playerId) ? post.likes.filter(x => x !== playerId) : [...post.likes, playerId]; }
  else if (type === 'likeComment' && post) { const c = post.comments.find(x => x.id === body.comment); if (c) c.likes = c.likes.includes(playerId) ? c.likes.filter(x => x !== playerId) : [...c.likes, playerId]; }
  else if (type === 'comment' && post) {
    const text = String(body.text ?? '').trim().slice(0, 240); if (!text) throw Error('Comentário vazio.');
    const parent = String(body.replyTo ?? '');
    post.comments.push({ id: id('c'), author: playerId, name: s.me.name, text, at: now, likes: [], replyTo: parent || null });
    if (post.author.startsWith('np')) notify(s, { kind: 'comment', from: post.author, fromName: post.name, text: 'respondeu ao teu comentário.', postId: post.id });
    // a cidade reage ao comentário do jogador
    if (post.author.startsWith('np') && Math.random() < .55) {
      const who = s.people[rand(s.people.length)];
      post.comments.push({ id: id('c'), author: who.id, name: who.name, text: pick(REPLIES), at: now + 900, likes: [], replyTo: null });
    }
  }
  else if (type === 'share' && post) {
    if (post.shares.includes(playerId)) throw Error('Já partilhaste esta publicação.');
    post.shares = [...post.shares, playerId];
    s.posts.unshift({ id: id('p'), author: playerId, name: s.me.name, text: post.text, at: now, shares: [], likes: [], comments: [], sharedFrom: post.id, originalAuthor: post.author, originalName: post.name });
  }
  else if (type === 'save' && post) { s.saved = s.saved.includes(post.id) ? s.saved.filter(x => x !== post.id) : [...s.saved, post.id]; }
  else if (type === 'delete' && post) {
    if (post.author !== playerId) throw Error('Só podes apagar as tuas publicações.');
    s.posts = s.posts.filter(p => p.id !== post.id && p.sharedFrom !== post.id);
  }
  else if (type === 'post') {
    const text = String(body.text ?? '').trim().slice(0, 800);
    if (!text) throw Error('Escreve algo antes de publicar.');
    s.posts.unshift({ id: id('p'), author: playerId, name: s.me.name, text, at: now, shares: [], likes: [], comments: [] });
    // reação da cidade: alguns likes e um comentário ao fim de instantes
    const fans = s.me.followers.slice(0, 6);
    s.posts[0].likes = fans;
    if (Math.random() < .5) { const who = s.people[rand(s.people.length)]; s.posts[0].comments.push({ id: id('c'), author: who.id, name: who.name, text: pick(REPLIES), at: now + 500, likes: [], replyTo: null }); }
    notify(s, { kind: 'system', from: 'wychat', fromName: 'Wychat', text: 'Publicação no ar para os moradores de Caos.', postId: s.posts[0].id });
  }
  else if (type === 'follow') {
    const target = String(body.to ?? ''); if (!target || target === playerId) throw Error('Perfil inválido.');
    s.me.following = s.me.following.includes(target) ? s.me.following.filter(x => x !== target) : [...s.me.following, target];
    if (!s.me.following.includes(target)) s.me.followers = s.me.followers.filter(x => x !== target);
  }
  else if (type === 'profile') { s.me.bio = String(body.bio ?? '').slice(0, 180); }
  else if (type === 'feed') { s.posts = [...s.posts, makePost(s.people[rand(s.people.length)], Date.now(), 0)].sort((a, b) => b.at - a.at).slice(0, 80); }
  else if (type === 'readNotifications') { for (const n of s.notifications) n.read = true; }
  return s;
}
/** Feed vivo: ao longo dos minutos a cidade continua a publicar e a reagir. */
export function tickSocial(s: WySocialState, now = Date.now()): boolean {
  let touched = false;
  const last = s.posts[0]?.at ?? 0;
  if (s.posts.length < 40 && now - last > 150_000) {
    s.posts.unshift(makePost(s.people[rand(s.people.length)], now, 0));
    touched = true;
  }
  for (const p of s.posts.slice(0, 12)) {
    if (!p.likes.includes(s.me.id)) continue;
    if (Math.random() < .12 && p.likes.length < 900) { p.likes.push('np' + rand(18)); touched = true; }
  }
  return touched;
}
export function personOf(s: WySocialState, pid: string): WyPerson | null { return s.people.find(p => p.id === pid) ?? (pid === s.me.id ? { id: s.me.id, name: s.me.name, handle: '@' + s.me.name.toLowerCase().replace(/\s+/g, ''), bio: s.me.bio, followersCount: s.me.followers.length, followingCount: s.me.following.length, posts: s.posts.filter(p => p.author === s.me.id).length } : null); }
export function timeAgo(at: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 60) return 'agora';
  if (s < 3600) return Math.floor(s / 60) + ' min';
  if (s < 86400) return Math.floor(s / 3600) + ' h';
  if (s < 604800) return Math.floor(s / 86400) + ' d';
  return new Date(at).toLocaleDateString('pt');
}
