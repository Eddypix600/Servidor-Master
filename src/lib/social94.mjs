// 9.4 — amizade, contactos e encontros entre jogadores.
// Lógica pura: corre no cliente (React) e no servidor (autoridade), para os dois lados
// concordarem sempre sobre quem é amigo, o que é um contacto e quando um encontro acontece.

// ---------------------------------------------------------------- vitais do outro jogador
/** Um valor de saúde/fome/energia/diversão válido, ou null. */
export function clampVital(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.min(100, Math.round(n)));
}

/** Normaliza o bloco de vitais vindo da rede. Devolve null quando não há nada de útil. */
export function normaliseVitals(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const out = {};
  let any = false;
  for (const key of ['health', 'hunger', 'energy', 'fun']) {
    const v = clampVital(raw[key]);
    if (v !== null) { out[key] = v; any = true; }
  }
  return any ? out : null;
}

export const VITALS_ROWS = [
  { key: 'health', icon: '❤️', label: 'Vida' },
  { key: 'hunger', icon: '🍔', label: 'Fome' },
  { key: 'energy', icon: '⚡', label: 'Energia' },
  { key: 'fun', icon: '🎈', label: 'Diversão' }
];

/** Barra a mostrar no painel: valor, tom e texto. */
export function vitalsRows(raw) {
  const v = normaliseVitals(raw);
  return VITALS_ROWS.map((row) => {
    const value = v && typeof v[row.key] === 'number' ? v[row.key] : null;
    return { ...row, value, tone: value === null ? 'unknown' : vitalTone(value), text: value === null ? '—' : String(value) };
  });
}

export function vitalTone(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 'unknown';
  if (n <= 20) return 'bad';
  if (n <= 50) return 'meh';
  return 'good';
}

/** Linha única, no estilo do cartão dos habitantes: «❤️ 82 · 🍔 44 · …». */
export function vitalsLine(raw) {
  const v = normaliseVitals(raw);
  if (!v) return 'sem dados de estado';
  return VITALS_ROWS.filter((r) => typeof v[r.key] === 'number').map((r) => `${r.icon} ${v[r.key]}`).join(' · ');
}

// ---------------------------------------------------------------- amizade
/** 'friend' | 'in' (ele pediu) | 'out' (eu pedi) | 'none'. */
export function friendshipOf({ friend = false, requestIn = false, requestOut = false } = {}) {
  if (friend) return 'friend';
  if (requestIn) return 'in';
  if (requestOut) return 'out';
  return 'none';
}

const BADGES = {
  friend: { icon: '🤝', label: 'Amigos', hint: 'Já são amigos. A amizade remove-se nos Contactos.' },
  in: { icon: '📩', label: 'Pediu-te amizade', hint: 'Aceita para ficarem amigos.' },
  out: { icon: '⏳', label: 'Pedido enviado', hint: 'À espera que aceite o teu pedido.' },
  none: { icon: '➕', label: 'Ainda não são amigos', hint: 'Envia um pedido de amizade.' }
};

export function friendBadge(state) {
  return BADGES[state] ?? BADGES.none;
}

// ---------------------------------------------------------------- agenda de contactos
export function initialOf(name) {
  const s = String(name ?? '').trim();
  return s ? s[0].toUpperCase() : '?';
}

const ACCENTS = { á: 'a', à: 'a', ã: 'a', â: 'a', ä: 'a', é: 'e', è: 'e', ê: 'e', ë: 'e', í: 'i', ì: 'i', î: 'i', ï: 'i', ó: 'o', ò: 'o', õ: 'o', ô: 'o', ö: 'o', ú: 'u', ù: 'u', û: 'u', ü: 'u', ç: 'c', ñ: 'n' };

export function foldName(value) {
  return String(value ?? '').toLowerCase().replace(/[áàãâäéèêëíìîïóòõôöúùûüçñ]/g, (c) => ACCENTS[c] ?? c);
}

/** Letra da secção da lista («A»…«Z» ou «#»). */
export function groupLetter(name) {
  const first = foldName(name).trim()[0] ?? '';
  return /[a-z]/.test(first) ? first.toUpperCase() : '#';
}

/**
 * Junta amigos (servidor), contactos guardados (telefone) e quem está perto, sem repetir ninguém.
 * Amigos primeiro, depois online, depois por nome.
 */
export function mergeSocial({ friends = [], contacts = [], requestsIn = [], requestsOut = [], players = [] } = {}) {
  const byId = new Map();
  const upsert = (id, patch) => {
    const key = String(id ?? '');
    if (!key) return;
    const before = byId.get(key) ?? { id: key, name: '', friend: false, saved: false, online: false, city: '', requestIn: false, requestOut: false, vitals: null, nearby: false, at: 0 };
    const next = { ...before, ...patch };
    next.name = String(next.name || before.name || key.slice(0, 8));
    byId.set(key, next);
  };
  for (const p of players) upsert(p?.id, { name: p?.name, online: true, nearby: true, city: p?.city ?? '', vitals: normaliseVitals(p?.vitals) });
  for (const f of friends) upsert(f?.id, { name: f?.name, friend: true, online: Boolean(f?.online), city: f?.city ?? '', vitals: normaliseVitals(f?.vitals) });
  for (const c of contacts) upsert(c?.id, { name: c?.name, saved: true, at: Number(c?.at) || 0 });
  for (const r of requestsIn) upsert(r?.fromId, { name: r?.name, requestIn: true, at: Number(r?.at) || 0 });
  for (const r of requestsOut) upsert(r?.toId, { name: r?.name, requestOut: true, at: Number(r?.at) || 0 });
  const list = [...byId.values()];
  for (const person of list) person.state = friendshipOf(person);
  return list.sort((a, b) => (Number(b.friend) - Number(a.friend)) || (Number(b.online) - Number(a.online)) || a.name.localeCompare(b.name, 'pt'));
}

/** Pesquisa por nome (ignora acentos e maiúsculas). */
export function searchSocial(list, query) {
  const q = foldName(query).trim();
  if (!q) return list;
  return list.filter((p) => foldName(p.name).includes(q));
}

/** Remove um contacto guardado (a amizade é tratada pelo servidor). */
export function dropContact(contacts, id) {
  return (contacts ?? []).filter((c) => String(c?.id) !== String(id));
}

export function requestCount(list) {
  return (list ?? []).filter((r) => r && (r.fromId || r.id)).length;
}

/** Subtítulo da linha da lista. */
export function contactSubtitle(person) {
  if (!person) return '';
  const parts = [];
  parts.push(person.friend ? '🤝 Amigo' : person.saved ? '📇 Guardado' : '👤 Jogador');
  if (person.online) parts.push('online');
  else if (person.friend) parts.push('offline');
  if (person.city) parts.push(cityNameShort(person.city));
  // quem já é amigo nunca mostra estado de pedido pendente
  if (!person.friend && person.requestIn) parts.push('pediu amizade');
  if (!person.friend && person.requestOut) parts.push('pedido enviado');
  return parts.join(' · ');
}

const CITY_SHORT = { caos: 'Caos', porto: 'Porto', serra: 'Serra', neon: 'Neon', mundo: 'Mundo' };
export function cityNameShort(id) {
  return CITY_SHORT[String(id ?? '')] ?? String(id ?? '');
}

// ---------------------------------------------------------------- encontros
/** Sítios que fazem sentido para um encontro, por ordem de preferência. */
export const MEETUP_PLACE_KINDS = ['market', 'park', 'restaurant', 'cinema', 'hotel', 'inn', 'club', 'beach', 'lighthouse', 'station', 'school', 'hospital'];

/** Lista de sítios da cidade pronta para o formulário (um por tipo, até 12). */
export function meetupPlaces(places) {
  const list = Array.isArray(places) ? places.filter((p) => p && p.id && p.name) : [];
  const seen = new Set();
  const out = [];
  for (const kind of MEETUP_PLACE_KINDS) {
    const hit = list.find((p) => p.kind === kind && !seen.has(p.id));
    if (hit) { seen.add(hit.id); out.push(hit); }
  }
  for (const p of list) { if (out.length >= 12) break; if (!seen.has(p.id)) { seen.add(p.id); out.push(p); } }
  return out.slice(0, 12);
}

export function meetupPlaceName(places, placeId) {
  const hit = (places ?? []).find((p) => String(p.id) === String(placeId));
  return hit?.name ?? String(placeId ?? 'um sítio');
}

export const MEETUP_RADIUS = 9;

/** Os dois jogadores estão no mesmo sítio (mesma cidade e perto do ponto)? */
export function meetupMet(entry, a, b) {
  if (!entry || !a || !b) return false;
  const city = String(entry.city ?? 'caos');
  if (String(a.city ?? 'caos') !== city || String(b.city ?? 'caos') !== city) return false;
  const near = (p) => Math.hypot(Number(p.x) - Number(entry.x), Number(p.z) - Number(entry.z)) <= MEETUP_RADIUS;
  return near(a) && near(b);
}

export function meetupReward() {
  return { money: 15, fame: 3 };
}

export function meetupStatusText(m) {
  if (!m) return '';
  if (m.status === 'done') return '✅ Encontro cumprido';
  return `📅 Encontro com ${m.withName || 'um amigo'} · ${m.placeName || 'um sítio'}${m.city ? ` (${cityNameShort(m.city)})` : ''}`;
}

/** Quantos encontros ainda por cumprir. */
export function pendingMeetups(list) {
  return (list ?? []).filter((m) => m && m.status !== 'done');
}
