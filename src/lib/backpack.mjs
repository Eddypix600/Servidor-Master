// ── 8.8 · Mochilas e inventário de coisas transportáveis ────────────────────────────────────
// Uma única mochila por jogador, com capacidade em "espaços" (slots). Cada coisa ocupa 1 espaço
// (algumas 2). As mochilas variam em preço, capacidade e aspeto. Os bens de trabalho (peixe,
// minério, madeira...) continuam em `save.inv` e contam para a mesma capacidade.
//
// Este módulo é puro (sem React) para poder ser testado em Node.

export const BAG_SLOTS_MAX = 400;

/** Mochilas à venda. `look` descreve o desenho (cores) usado na loja e no inventário. */
export const BACKPACKS = [
  {
    id: 'pano', name: 'Saco de pano', icon: '🟫', price: 0, capacity: 40, tier: 0,
    desc: 'O saco de serapilheira com que chegas à cidade. Serve para o básico: uns lanches e pouco mais.',
    look: { body: '#a1834f', bodyDark: '#7d6438', strap: '#6b5836', buckle: '#c9bda1', accent: '#e0d3ae', shape: 'sack' },
  },
  {
    id: 'escolar', name: 'Mochila escolar', icon: '🎒', price: 450, capacity: 70, tier: 1,
    desc: 'Barata, leve e com dois bolsos. A escolha de quem ainda está a começar na cidade.',
    look: { body: '#2f6fb0', bodyDark: '#22507f', strap: '#1b3d61', buckle: '#d8e4f2', accent: '#7db2e0', shape: 'school' },
  },
  {
    id: 'urbana', name: 'Mochila urbana', icon: '🖤', price: 1600, capacity: 110, tier: 2,
    desc: 'Tecido escuro, fecho resistente e bolso para o telefone. Discreta e prática no dia a dia.',
    look: { body: '#2b2f36', bodyDark: '#1b1e23', strap: '#3d444d', buckle: '#9aa5b1', accent: '#5c6672', shape: 'urban' },
  },
  {
    id: 'trilho', name: 'Mochila de trilho', icon: '🟩', price: 3900, capacity: 160, tier: 3,
    desc: 'Cintas de carga, forro impermeável e muita capacidade. Feita para caminhar horas com comida e água.',
    look: { body: '#33604a', bodyDark: '#244634', strap: '#d97a3a', buckle: '#e8e2d2', accent: '#6fa37f', shape: 'trail' },
  },
  {
    id: 'tatica', name: 'Mochila tática', icon: '🪖', price: 8500, capacity: 240, tier: 4,
    desc: 'Muitos compartimentos etiquetados e costuras duplas. Aguenta uma expedição inteira sem abrir.',
    look: { body: '#565c3a', bodyDark: '#3d4229', strap: '#2c2f1e', buckle: '#b9b48d', accent: '#8d9367', shape: 'tactical' },
  },
  {
    id: 'luxo', name: 'Mala de couro de autor', icon: '👜', price: 18000, capacity: 300, tier: 5,
    desc: 'Peça de couro costurada à mão, forro em cetim e ferragens douradas. Carrega mais e faz virar cabeças.',
    look: { body: '#7a4a2c', bodyDark: '#57331d', strap: '#c69a4f', buckle: '#f0d27a', accent: '#d8b06a', shape: 'luxury' },
  },
];

export const DEFAULT_BACKPACK_ID = 'pano';
export const backpackById = (id) => BACKPACKS.find((b) => b.id === id) ?? BACKPACKS[0];
export const backpackUpgradesFrom = (id) => BACKPACKS.filter((b) => b.tier > backpackById(id).tier);

/** Coisas que se podem levar na mochila. `fx` só usa atributos que já existem no jogo. */
export const CARRIED = [
  // comida
  { id: 'sandes', name: 'Sandes de fiambre', icon: '🥪', kind: 'comida', slot: 1, price: 12, fx: { hunger: 25 }, desc: 'Mata a fome a meio do dia.' },
  { id: 'baguete', name: 'Baguete quente', icon: '🥖', kind: 'comida', slot: 1, price: 18, fx: { hunger: 35 }, desc: 'Enche a barriga a sério.' },
  { id: 'fruta', name: 'Fruta da estação', icon: '🍎', kind: 'comida', slot: 1, price: 6, fx: { hunger: 10, health: 2 }, desc: 'Leve e faz bem à saúde.' },
  { id: 'bolachas', name: 'Bolachas', icon: '🍪', kind: 'comida', slot: 1, price: 5, fx: { hunger: 8, fun: 3 }, desc: 'Um doce para o caminho.' },
  { id: 'chocolate', name: 'Tablete de chocolate', icon: '🍫', kind: 'comida', slot: 1, price: 7, fx: { hunger: 6, fun: 5, energy: 4 }, desc: 'Açúcar rápido para a estrada.' },
  { id: 'marmita', name: 'Marmita take-away', icon: '🍱', kind: 'comida', slot: 2, price: 30, fx: { hunger: 55, fun: 4 }, desc: 'Refeição completa numa caixa. Ocupa 2 espaços.' },
  // bebida
  { id: 'agua', name: 'Garrafa de água', icon: '💧', kind: 'bebida', slot: 1, price: 4, fx: { energy: 6 }, desc: 'O essencial de qualquer mochila.' },
  { id: 'sumo', name: 'Sumo de fruta', icon: '🧃', kind: 'bebida', slot: 1, price: 8, fx: { energy: 10, fun: 3 }, desc: 'Fresco e com açúcar.' },
  { id: 'cafe', name: 'Café para levar', icon: '☕', kind: 'bebida', slot: 1, price: 6, fx: { energy: 14 }, desc: 'Um empurrão contra o cansaço.' },
  { id: 'energetico', name: 'Bebida energética', icon: '🥤', kind: 'bebida', slot: 1, price: 14, fx: { energy: 22, fun: 4 }, desc: 'Sobe a energia depressa.' },
  { id: 'cha', name: 'Chá de ervas', icon: '🍵', kind: 'bebida', slot: 1, price: 5, fx: { energy: 8, health: 3 }, desc: 'Acalma e ajuda a recuperar.' },
  // medicamento
  { id: 'analgesico', name: 'Analgésicos', icon: '💊', kind: 'medicamento', slot: 1, price: 15, fx: { health: 18 }, desc: 'Tira a dor e a saúde sobe.' },
  { id: 'curativo', name: 'Curativo', icon: '🩹', kind: 'medicamento', slot: 1, price: 10, fx: { health: 12 }, desc: 'Para arranhões e cortes.' },
  { id: 'xarope', name: 'Xarope', icon: '🍯', kind: 'medicamento', slot: 1, price: 22, fx: { health: 25 }, desc: 'Para a tosse e para o corpo caído.' },
  { id: 'kit_socorros', name: 'Kit de primeiros socorros', icon: '🧰', kind: 'medicamento', slot: 2, price: 60, fx: { health: 45 }, desc: 'O que salva um dia mau. Ocupa 2 espaços.' },
  // outras coisas transportáveis
  { id: 'pilhas', name: 'Pilhas sobresselentes', icon: '🔋', kind: 'utilidade', slot: 1, price: 9, fx: { energy: 5 }, desc: 'Para rádios e lanternas.' },
  { id: 'livro', name: 'Livro de bolso', icon: '📖', kind: 'utilidade', slot: 2, price: 16, fx: { fun: 12 }, desc: 'Distrai-te em qualquer fila. Ocupa 2 espaços.' },
  { id: 'baralho', name: 'Baralho de cartas', icon: '🃏', kind: 'utilidade', slot: 1, price: 8, fx: { fun: 8 }, desc: 'Jogos rápidos com quem estiver à espera.' },
  { id: 'toalhitas', name: 'Toalhitas', icon: '🧻', kind: 'utilidade', slot: 1, price: 4, fx: { fun: 4, health: 2 }, desc: 'Uma limpeza rápida faz bem ao ânimo.' },
];

export const CARRIED_KINDS = [
  { id: 'comida', name: 'Comida', icon: '🍔' },
  { id: 'bebida', name: 'Bebida', icon: '🥤' },
  { id: 'medicamento', name: 'Medicamento', icon: '💊' },
  { id: 'utilidade', name: 'Outras coisas', icon: '🧰' },
];

export const carriedById = (id) => CARRIED.find((i) => i.id === id);

/** Prefixo das coisas que vêm de catálogos de lojas (produtos do mercado de jogadores). */
export const CUSTOM_PREFIX = 'p_';

/** Converte um produto de loja numa coisa que cabe na mochila (id estável com prefixo). */
export function carriedFromProduct(product) {
  if (!product || !product.fx || typeof product.fx !== 'object') return null;
  const fx = {};
  for (const k of ['hunger', 'energy', 'health', 'fun']) {
    const v = Number(product.fx[k]);
    if (Number.isFinite(v) && v !== 0) fx[k] = Math.max(-100, Math.min(100, Math.round(v)));
  }
  if (!Object.keys(fx).length) return null;
  const kind = fx.health && !fx.hunger && !fx.energy ? 'medicamento' : fx.energy && !fx.hunger ? 'bebida' : 'comida';
  const id = String(product.id ?? '').startsWith(CUSTOM_PREFIX) ? String(product.id) : CUSTOM_PREFIX + String(product.id ?? '');
  if (!product.name || !id) return null;
  return {
    id, name: String(product.name).slice(0, 60), icon: String(product.icon ?? '🥡').slice(0, 8),
    kind, slot: 1, price: Math.max(1, Math.round(Number(product.retail ?? product.price) || 1)), fx,
    desc: 'Comprado numa loja do mundo.', custom: true,
  };
}

/** Especificação de uma entrada da mochila (catálogo fixo ou produto de loja). */
export const bagSpecOf = (entry) => {
  if (!entry || typeof entry !== 'object') return undefined;
  const known = carriedById(entry.id);
  if (known) return known;
  if (!entry.name || !entry.fx) return undefined;
  return {
    id: entry.id, name: entry.name, icon: entry.icon ?? '🥡', kind: entry.kind ?? 'comida',
    slot: Math.max(1, Math.min(2, Math.floor(Number(entry.slot) || 1))), price: Number(entry.price) || 0,
    fx: entry.fx, desc: entry.desc ?? '', custom: true,
  };
};
export const carriedOfKind = (kind) => CARRIED.filter((i) => i.kind === kind);
export const kindName = (kind) => CARRIED_KINDS.find((k) => k.id === kind)?.name ?? 'Coisa';
export const kindIcon = (kind) => CARRIED_KINDS.find((k) => k.id === kind)?.icon ?? '🧰';
export const fxTextOf = (fx) => {
  if (!fx) return '';
  const parts = [];
  if (fx.hunger) parts.push(`🍔${fx.hunger > 0 ? '+' : ''}${fx.hunger}`);
  if (fx.energy) parts.push(`⚡${fx.energy > 0 ? '+' : ''}${fx.energy}`);
  if (fx.health) parts.push(`❤️${fx.health > 0 ? '+' : ''}${fx.health}`);
  if (fx.fun) parts.push(`🎈${fx.fun > 0 ? '+' : ''}${fx.fun}`);
  return parts.join(' ');
};

/** Mochila nova. */
export const freshBag = () => ({ model: DEFAULT_BACKPACK_ID, items: [], owned: [DEFAULT_BACKPACK_ID] });

/** Corrige qualquer mochila (saves antigos, dados estragados, valores fora dos limites). */
export function sanitizeBag(raw) {
  const base = freshBag();
  if (!raw || typeof raw !== 'object') return base;
  const owned = Array.isArray(raw.owned) ? raw.owned.filter((id) => BACKPACKS.some((b) => b.id === id)) : [];
  const model = BACKPACKS.some((b) => b.id === raw.model) ? raw.model : DEFAULT_BACKPACK_ID;
  const list = Array.isArray(raw.items) ? raw.items : [];
  const merged = [];
  for (const it of list) {
    if (!it || typeof it !== 'object') continue;
    const spec = bagSpecOf(it);
    if (!spec) continue;
    const qty = Math.max(0, Math.min(99, Math.floor(Number(it.qty) || 0)));
    if (qty <= 0) continue;
    const cur = merged.find((x) => x.id === spec.id);
    if (cur) { cur.qty = Math.min(99, cur.qty + qty); continue; }
    merged.push(spec.custom
      ? { id: spec.id, qty, name: spec.name, icon: spec.icon, kind: spec.kind, slot: spec.slot, price: spec.price, fx: spec.fx, desc: spec.desc }
      : { id: spec.id, qty });
  }
  return { model, items: merged, owned: Array.from(new Set([...base.owned, ...owned, model])) };
}

/** Saves da 8.7 (ou anteriores) tinham só `gear.pack` 0..2: converte-se no modelo equivalente. */
export function migrateBagFromGear(gearPackLevel = 0) {
  const level = Math.max(0, Math.min(2, Math.floor(Number(gearPackLevel) || 0)));
  const model = level >= 2 ? 'trilho' : level === 1 ? 'escolar' : DEFAULT_BACKPACK_ID;
  return { ...freshBag(), model, owned: BACKPACKS.filter((b) => b.tier <= backpackById(model).tier).map((b) => b.id) };
}

export const bagModel = (bag) => backpackById(sanitizeBag(bag).model);
export const bagCapacity = (bag) => bagModel(bag).capacity;

/** Espaços ocupados: coisas na mochila + bens de trabalho (`save.inv`), que partilham a capacidade. */
export function bagUsed(bag, extraUnits = 0) {
  const used = sanitizeBag(bag).items.reduce((t, it) => t + (bagSpecOf(it)?.slot ?? 1) * it.qty, 0);
  return used + Math.max(0, Math.floor(Number(extraUnits) || 0));
}
export const bagFree = (bag, extraUnits = 0) => Math.max(0, bagCapacity(bag) - bagUsed(bag, extraUnits));
export const bagCount = (bag, itemId) => sanitizeBag(bag).items.find((i) => i.id === itemId)?.qty ?? 0;

/**
 * Tenta guardar `qty` de uma coisa. Devolve a mochila nova, quantas couberam e se ficou cheia.
 * Nunca rebenta limites: quem chama paga só o que coube.
 */
export function bagAdd(bag, itemId, qty = 1, extraUnits = 0, customSpec = null) {
  const spec = customSpec ?? carriedById(itemId);
  const clean = sanitizeBag(bag);
  if (!spec || qty <= 0) return { bag: clean, added: 0, full: false };
  const room = bagFree(clean, extraUnits);
  const per = Math.max(1, spec.slot);
  const maxUnits = Math.min(99, room / per);
  const added = Math.max(0, Math.min(Math.floor(qty), Math.floor(maxUnits)));
  if (added <= 0) return { bag: clean, added: 0, full: true };
  const items = [...clean.items];
  const cur = items.find((i) => i.id === spec.id);
  if (cur) cur.qty = Math.min(99, cur.qty + added);
  else items.push(spec.custom
    ? { id: spec.id, qty: added, name: spec.name, icon: spec.icon, kind: spec.kind, slot: spec.slot, price: spec.price, fx: spec.fx, desc: spec.desc }
    : { id: spec.id, qty: added });
  return { bag: { ...clean, items }, added, full: added < qty };
}

/** Retira `qty` unidades; devolve a mochila e quantas saíram. */
export function bagRemove(bag, itemId, qty = 1) {
  const clean = sanitizeBag(bag);
  const cur = clean.items.find((i) => i.id === itemId);
  if (!cur) return { bag: clean, removed: 0 };
  const removed = Math.max(0, Math.min(cur.qty, Math.floor(qty)));
  const items = clean.items.map((i) => (i.id === itemId ? { ...i, qty: i.qty - removed } : i)).filter((i) => i.qty > 0);
  return { bag: { ...clean, items }, removed };
}

/** Muda a mochila ativa (só se for de um modelo que o jogador possui). */
export function bagEquip(bag, modelId) {
  const clean = sanitizeBag(bag);
  if (!clean.owned.includes(modelId)) return { bag: clean, ok: false, reason: 'Essa mochila ainda não é tua.' };
  return { bag: { ...clean, model: modelId }, ok: true, reason: '' };
}

/** Compra uma mochila: cobra o preço, guarda a posse e ativa-a. */
export function bagBuyModel(bag, modelId, money) {
  const clean = sanitizeBag(bag);
  const model = BACKPACKS.find((b) => b.id === modelId);
  if (!model) return { bag: clean, ok: false, cost: 0, reason: 'Mochila desconhecida.' };
  if (clean.owned.includes(modelId)) return { bag: { ...clean, model: modelId }, ok: true, cost: 0, reason: 'Já tinhas esta mochila: ficou equipada.' };
  if (money < model.price) return { bag: clean, ok: false, cost: 0, reason: 'Dinheiro insuficiente.' };
  return { bag: { ...clean, model: modelId, owned: [...clean.owned, modelId] }, ok: true, cost: model.price, reason: '' };
}

/**
 * 9.6 — cada loja vende só o que é dela (e só ali se compra).
 * `markup` é a margem sobre o preço base, `max` é o limite de unidades por compra,
 * `open` são as horas em que o balcão serve (o edifício também tem horário próprio).
 */
export const CARRY_SHOPS = {
  backpacks: { title: 'Mochilas & Bagagens', icon: '🎒', markup: 1.1, max: 4, open: [9, 20],
    items: ['agua', 'bolachas', 'toalhitas'],
    desc: 'Aqui vendem-se mochilas. De comer só há o que sobrou na prateleira da caixa.' },
  market: { title: 'Mercado do bairro', icon: '🛒', markup: 0.9, max: 9, open: [7, 21],
    items: ['fruta', 'baguete', 'agua', 'sumo', 'bolachas', 'chocolate'],
    desc: 'Mercearia e produtos frescos. Não há comida feita nem medicamentos.' },
  gas: { title: 'Loja de conveniência', icon: '⛽', markup: 1.35, max: 4, open: [0, 24],
    items: ['sandes', 'chocolate', 'bolachas', 'agua', 'energetico', 'cafe', 'pilhas', 'analgesico'],
    desc: 'Aberta a toda a hora: caro, rápido e só o essencial.' },
  restaurant: { title: 'Balcão take-away', icon: '🍽️', markup: 1.1, max: 3, open: [11, 23],
    items: ['marmita', 'sandes', 'baguete', 'agua', 'sumo', 'cha'],
    desc: 'O único sítio com comida feita e marmitas para levar.' },
  hospital: { title: 'Farmácia', icon: '💊', markup: 1.2, max: 3, open: [8, 22],
    items: ['analgesico', 'curativo', 'xarope', 'kit_socorros', 'agua'],
    desc: 'Só medicamentos. Nada de comida nem de bebidas com açúcar.' },
  hotel: { title: 'Minibar', icon: '🛏️', markup: 1.6, max: 3, open: [0, 24],
    items: ['agua', 'chocolate', 'bolachas', 'sumo'],
    desc: 'Minibar de hotel: bebidas e snacks a preço de hotel.' },
  inn: { title: 'Copa da estalagem', icon: '🛏️', markup: 1.1, max: 4, open: [7, 23],
    items: ['sandes', 'cha', 'fruta', 'agua'],
    desc: 'Pequeno-almoço e lanches simples, servidos na copa.' },
  sportsclub: { title: 'Bar do clube', icon: '🏟️', markup: 1.1, max: 4, open: [8, 23],
    items: ['agua', 'energetico', 'fruta', 'kit_socorros'],
    desc: 'Bebidas e gelo para as lesões. Comida a sério fica para o restaurante.' },
  stadium: { title: 'Bar do estádio', icon: '🏟️', markup: 1.2, max: 4, open: [10, 24],
    items: ['agua', 'energetico', 'bolachas', 'curativo'],
    desc: 'O que se vende nos intervalos: bebida, bolachas e um curativo.' },
  club: { title: 'Bar da discoteca', icon: '🪩', markup: 1.4, max: 3, open: [21, 6],
    items: ['agua', 'energetico', 'sumo', 'fruta'],
    desc: 'Só bebidas e fruta da noite. Não há refeições.' },
  cinema: { title: 'Bar do cinema', icon: '🎬', markup: 1.3, max: 4, open: [13, 24],
    items: ['chocolate', 'bolachas', 'agua', 'sumo'],
    desc: 'Doçaria e bebidas para a sessão.' },
  station: { title: 'Quiosque da estação', icon: '🚉', markup: 1.2, max: 5, open: [5, 23],
    items: ['sandes', 'agua', 'cafe', 'livro', 'baralho'],
    desc: 'Para a viagem: comida rápida, café, um livro e um baralho.' },
  school: { title: 'Bufete da escola', icon: '🏫', markup: 0.9, max: 5, open: [7, 16],
    items: ['sandes', 'fruta', 'agua', 'sumo', 'livro'],
    desc: 'Bufete escolar: barato e só para os alunos e funcionários.' },
};

/** Catálogo de uma loja com preços finais (arredondados), limite por compra e a coisa completa. */
export function carryCatalog(kind) {
  const shop = CARRY_SHOPS[kind];
  if (!shop) return { title: 'Loja', icon: '🧺', items: [], max: 0, desc: '', open: [0, 24] };
  const items = [];
  for (const id of shop.items) {
    const it = carriedById(id);
    if (!it) continue;
    items.push({ ...it, price: Math.max(1, Math.round(it.price * shop.markup)) });
  }
  return { title: shop.title, icon: shop.icon, items, max: shop.max ?? 9, desc: shop.desc ?? '', open: shop.open ?? [0, 24] };
}

/** Esta loja vende este artigo? (9.6 — regra dura: cada loja só vende o que é dela) */
export const shopSellsItem = (kind, itemId) => Boolean(CARRY_SHOPS[kind]?.items?.includes(String(itemId)));

/** Em que lojas é que este artigo existe (para o jogo poder dizer onde o comprar). */
export const shopsWithItem = (itemId) => Object.keys(CARRY_SHOPS).filter((k) => shopSellsItem(k, itemId));

/** Quantas unidades desta loja pode levar de uma vez. */
export const shopMaxBuy = (kind) => Math.max(0, Math.min(9, Math.floor(Number(CARRY_SHOPS[kind]?.max) || 9)));

/** Tipos de sítio que vendem coisas para a mochila (usado nos testes e na interface). */
export const CARRY_SHOP_KINDS = Object.keys(CARRY_SHOPS);
