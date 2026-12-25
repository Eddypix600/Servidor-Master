// 9.8.1 — WyAds: anúncios criados por jogadores.
//
// Regras (ver docs/release-9.8/PLANO-9.8-anuncios.md §5):
//  • quem anuncia: jogador com negócio próprio aberto e saldo acima do limiar;
//  • uma campanha por ecrã, exclusiva: o primeiro a pagar leva;
//  • preço dinâmico: formato × cidade × pacote × procura (tudo vem de ads98.mjs);
//  • sem limite de campanhas — a carteira é o limite;
//  • texto moderado: lista negra, maiúsculas a gritar e contactos externos;
//  • fotos de jogador passam por revisão humana (WyCheck, licença paga);
//  • 10 denúncias tiram o cartaz do ar; reincidência suspende 7 → 14 → 28 dias.
//
// Módulo puro (sem DOM, sem React): o mesmo código corre no jogo e nos testes.

import { AD_PRICES98, PACKAGES98, campaignPrice98, freshness98, planAds } from "./ads98.mjs";

export { AD_PRICES98, PACKAGES98 };

export const WYADS981 = "9.8.1";

/** Saldo mínimo para anunciar (decidido a 10 dez: negócio aberto + $50.000). */
export const MIN_SALDO981 = 50000;
/** Durações permitidas, em dias de jogo. */
export const DIAS981 = [1, 3, 7];
/** Uma campanha por ecrã; a mesma pessoa pode ter quantas quiser. */
export const DENUNCIAS_LIMITE981 = 10;
export const SUSPENSOES981 = [7, 14, 28];
/** WyCheck: licença de revisor paga e taxa por cada foto aprovada/recusada. */
export const WYCHECK981 = { preco: 4500, dias: 30, taxa: 40 };

/** Catálogo do editor: 8 cores, 24 ícones, 24 emojis e 4 filtros de cidade. */
export const CORES981 = [
  { id: "noite", nome: "Noite", fundo: "#0b1220", texto: "#e2e8f0" },
  { id: "coral", nome: "Coral", fundo: "#7f1d1d", texto: "#fee2e2" },
  { id: "ambar", nome: "Âmbar", fundo: "#78350f", texto: "#fef3c7" },
  { id: "verde", nome: "Verde", fundo: "#14532d", texto: "#dcfce7" },
  { id: "oceano", nome: "Oceano", fundo: "#0c4a6e", texto: "#e0f2fe" },
  { id: "violeta", nome: "Violeta", fundo: "#4c1d95", texto: "#ede9fe" },
  { id: "rosa", nome: "Rosa", fundo: "#831843", texto: "#fce7f3" },
  { id: "papel", nome: "Papel", fundo: "#e7e5e4", texto: "#1c1917" },
];

export const ICONES981 = [
  "🍕", "☕", "🍔", "🥐", "🍜", "🍦", "🛒", "👕",
  "🔧", "💈", "🚗", "⛽", "💊", "📚", "🎧", "🎮",
  "🏋️", "🧼", "🌿", "🐾", "🏠", "💼", "📣", "⭐",
];

export const EMOJIS981 = [
  "🔥", "✨", "💥", "🎉", "😍", "🤩", "👀", "👍",
  "💸", "🤑", "🎁", "🥳", "⚡", "🌟", "❤️", "🚀",
  "🕒", "📍", "✅", "🆕", "🎯", "📢", "🧡", "💯",
];

export const FILTROS981 = [
  { id: "caos", nome: "Quente da cidade", cidade: "caos", sat: 1.15, brilho: 1.05, matiz: -8 },
  { id: "porto", nome: "Sal e azul", cidade: "porto", sat: 0.95, brilho: 1.08, matiz: 12 },
  { id: "serra", nome: "Verde serra", cidade: "serra", sat: 1.05, brilho: 1.02, matiz: 26 },
  { id: "neon", nome: "Neon", cidade: "neon", sat: 1.35, brilho: 0.95, matiz: -22 },
];

export const MOTIVOS981 = [
  { id: "enganoso", nome: "Enganoso ou mentira" },
  { id: "ofensivo", nome: "Ofensivo" },
  { id: "proibido", nome: "Produto proibido" },
  { id: "spam", nome: "Spam ou repetido" },
  { id: "outro", nome: "Outro motivo" },
];

const PALAVRAS_PROIBIDAS981 = [
  "puta", "merda", "caralho", "foder", "foda", "cona", "pila", "cabrao",
  "droga", "drogas", "cocaina", "heroina", "arma", "armas", "matar", "morte",
  "aposta", "apostas", "casino", "roleta", "xxx", "porno", "sexo", "nudes",
  "dinheiro facil", "ganha ja", "clique aqui",
];

const semAcentos = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function estadoVazio981() {
  return {
    v: 1,
    campanhas: [],
    denuncias: {},      // campanhaId → [{ por, motivo, dia }]
    suspensoes: {},     // jogadorId → { nivel, ateDia }
    revisor: null,      // { desde, ate, ganho, aprovadas, recusadas }
    fila: [],           // campanhaIds à espera de revisão de foto
    votos: { dia: 0, nome: null },
    votosPorNome: {},
    recebido: 0,
    gasto: 0,
  };
}

/** Arruma o que veio do save (saves antigos, números estranhos, listas enormes). */
export function limpar981(bruto) {
  const base = estadoVazio981();
  if (!bruto || typeof bruto !== "object") return base;
  const out = { ...base, ...bruto };
  out.campanhas = Array.isArray(bruto.campanhas) ? bruto.campanhas.slice(-80).map((c) => ({
    id: String(c.id ?? ""),
    ecra: String(c.ecra ?? ""),
    cidade: String(c.cidade ?? "caos"),
    tipo: c.tipo === "poster" ? "poster" : "led",
    zona: String(c.zona ?? ""),
    titulo: String(c.titulo ?? "").slice(0, 40),
    slogan: String(c.slogan ?? "").slice(0, 80),
    icone: String(c.icone ?? "📣"),
    cor: CORES981.some((k) => k.id === c.cor) ? c.cor : CORES981[0].id,
    emoji: String(c.emoji ?? ""),
    foto: typeof c.foto === "string" && c.foto.startsWith("data:image") ? c.foto.slice(0, 400000) : null,
    filtro: FILTROS981.some((f) => f.id === c.filtro) ? c.filtro : null,
    recorte: Math.max(0, Math.min(1, Number(c.recorte ?? 0.5))),
    pacote: PACKAGES98.some((p) => p.id === c.pacote) ? c.pacote : "simples",
    dias: Math.max(1, Math.min(7, Number(c.dias) || 1)),
    inicio: Math.max(1, Number(c.inicio) || 1),
    fim: Math.max(1, Number(c.fim) || 1),
    preco: Math.max(0, Math.round(Number(c.preco) || 0)),
    estado: ["analise", "fotos", "no-ar", "terminado", "retirado", "recusado"].includes(c.estado) ? c.estado : "analise",
    dono: String(c.dono ?? ""),
    donoNome: String(c.donoNome ?? ""),
    negocio: String(c.negocio ?? ""),
    impressoes: Math.max(0, Math.round(Number(c.impressoes) || 0)),
    visitas: Math.max(0, Math.round(Number(c.visitas) || 0)),
    reparacoes: Math.max(0, Math.round(Number(c.reparacoes) || 0)),
    recibo: c.recibo && typeof c.recibo === "object" ? { hash: String(c.recibo.hash ?? ""), valor: Number(c.recibo.valor) || 0, dia: Number(c.recibo.dia) || 1 } : null,
  })) : [];
  out.denuncias = bruto.denuncias && typeof bruto.denuncias === "object" ? bruto.denuncias : {};
  out.suspensoes = bruto.suspensoes && typeof bruto.suspensoes === "object" ? bruto.suspensoes : {};
  out.revisor = bruto.revisor && typeof bruto.revisor === "object" ? bruto.revisor : null;
  out.fila = Array.isArray(bruto.fila) ? bruto.fila.slice(-40).map(String) : [];
  out.recebido = Math.max(0, Math.round(Number(bruto.recebido) || 0));
  out.gasto = Math.max(0, Math.round(Number(bruto.gasto) || 0));
  return out;
}

/** Quem pode anunciar: negócio próprio aberto + saldo. Devolve sempre o motivo, sem letras pequenas. */
export function podeAnunciar981({ money = 0, negocio = null } = {}) {
  if (!negocio?.nome) return { ok: false, motivo: `Precisas de um negócio próprio aberto para anunciar. Abre um na cidade (WyAds só serve quem tem o que vender).` };
  const falta = MIN_SALDO981 - (Number(money) || 0);
  if (falta > 0) return { ok: false, motivo: `Faltam $${falta.toLocaleString("pt-PT")} de saldo. O mínimo para uma campanha é $${MIN_SALDO981.toLocaleString("pt-PT")} (tens $${Math.max(0, Math.round(Number(money) || 0)).toLocaleString("pt-PT")}).` };
  return { ok: true, motivo: "" };
}

/** Um jogador suspenso por denúncias não compra campanhas enquanto a suspensão durar. */
export function suspensao981(state, dono, dia) {
  const s = state?.suspensoes?.[dono];
  if (!s) return { activa: false, ateDia: 0, nivel: 0 };
  return { activa: Number(s.ateDia) >= Number(dia), ateDia: Number(s.ateDia) || 0, nivel: Number(s.nivel) || 0 };
}

/** Preço de uma campanha: preço/dia do ads98 × dias, arredondado a $50. */
export function precoCampanha981({ tipo = "led", cidade = "caos", pacote = "simples", dias = 1, procura = 0, qualidade = 0 } = {}) {
  const chave = tipo === "poster" ? "medio" : "led";
  const dia = campaignPrice98({ kind: chave, city: cidade, pkg: pacote, demand: procura, quality: qualidade });
  const n = Math.max(1, Math.min(7, Number(dias) || 1));
  // Pacote «troca semanal»: 2 cartazes por 7 dias sai mais barato do que dois períodos soltos.
  const bruto = dia * n * (pacote === "troca" && n >= 7 ? 0.92 : 1);
  return Math.max(50, Math.round(bruto / 50) * 50);
}

/** Textos: limites por formato e o que a moderação recusa. */
export function validarTexto981({ titulo = "", slogan = "" } = {}) {
  const t = String(titulo).trim(), s = String(slogan).trim();
  const problemas = [];
  if (t.length < 3) problemas.push("O título precisa de pelo menos 3 letras.");
  if (t.length > 40) problemas.push("O título passa dos 40 caracteres.");
  if (s.length < 3) problemas.push("O slogan precisa de pelo menos 3 letras.");
  if (s.length > 80) problemas.push("O slogan passa dos 80 caracteres.");
  const texto = `${t} ${s}`;
  const minus = semAcentos(texto);
  for (const p of PALAVRAS_PROIBIDAS981) if (minus.includes(p)) problemas.push(`Palavra que não passa na moderação: «${p}».`);
  // contactos externos: links, emails e números de telefone
  if (/(https?:|www\.|\.com|\.net|\.pt\b|@[a-z0-9-]+\.[a-z]{2,})/.test(minus)) problemas.push("Sem links nem emails nos cartazes.");
  if (/(\+?\d[\s.-]?\d{3}[\s.-]?\d{3}[\s.-]?\d{2,})/.test(texto)) problemas.push("Sem números de telefone: o contacto faz-se no jogo.");
  // gritar: mais de 60 % de maiúsculas num texto com pelo menos 8 letras
  const letras = texto.replace(/[^A-Za-zÀ-ÿ]/g, "");
  const maiusculas = texto.replace(/[^A-ZÀ-Þ]/g, "").length;
  if (letras.length >= 8 && maiusculas / letras.length > 0.6) problemas.push("Demasiadas maiúsculas: escreve como na vida real.");
  return { ok: problemas.length === 0, problemas };
}

/** Moderação completa (texto + foto). A foto só passa com revisão humana quando existe. */
export function moderar981(campanha) {
  const texto = validarTexto981({ titulo: campanha?.titulo, slogan: campanha?.slogan });
  const problemas = [...texto.problemas];
  if (campanha?.foto && !campanha?.fotoAprovada) problemas.push("A fotografia tem de ser aprovada por um revisor WyCheck.");
  return { ok: problemas.length === 0, problemas, precisaRevisor: Boolean(campanha?.foto) };
}

/** Um ecrã/cartaz só tem uma campanha de cada vez (o primeiro a pagar leva). */
export function ecraLivre981(campanhas, ecraId, dia) {
  return !(campanhas ?? []).some((c) => c.ecra === ecraId && ["analise", "fotos", "no-ar"].includes(c.estado) && (c.fim ?? 1) >= (dia ?? 1));
}

export function campanhaNoEcra981(campanhas, ecraId, dia) {
  return (campanhas ?? []).find((c) => c.ecra === ecraId && ["analise", "fotos", "no-ar"].includes(c.estado) && (c.fim ?? 1) >= (dia ?? 1)) ?? null;
}

/** Estado real de uma campanha à luz do dia actual. */
export function estadoCampanha981(c, dia) {
  if (!c) return "terminado";
  if (c.estado === "retirado" || c.estado === "recusado") return c.estado;
  if (c.estado === "fotos") return "fotos";
  if ((c.fim ?? 1) < (dia ?? 1)) return "terminado";
  if (c.estado === "analise") return "analise";
  return "no-ar";
}

/** As que já estão a passar na rua (é isto que o mundo 3D desenha). */
export function campanhasNoAr981(state, cidade, dia) {
  return (state?.campanhas ?? []).filter((c) => c.cidade === cidade && estadoCampanha981(c, dia) === "no-ar");
}

export function estatisticas981(c, dia, tempo = {}) {
  const estado = estadoCampanha981(c, dia);
  const frescura = c ? freshness98({ pkg: c.pacote, startDay: c.inicio }, dia, tempo) : 0;
  const diasRestantes = Math.max(0, (c?.fim ?? 0) - (dia ?? 1) + 1);
  const impressoes = c?.impressoes ?? 0;
  const visitas = c?.visitas ?? 0;
  return {
    estado,
    frescura,
    diasRestantes,
    impressoes,
    visitas,
    ctr: impressoes > 0 ? visitas / impressoes : 0,
    aDesbotar: estado === "no-ar" && frescura < 0.35,
  };
}

/** Comprovativo no mesmo estilo do banco: hash curto e estável. */
export function hashRecibo981(partes) {
  const s = String(partes);
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < s.length; i++) {
    h1 = Math.imul(h1 ^ s.charCodeAt(i), 0x01000193) >>> 0;
    h2 = Math.imul(h2 + s.charCodeAt(i) + i, 0x85ebca6b) >>> 0;
  }
  return (h1.toString(36) + h2.toString(36)).slice(0, 12).toUpperCase();
}

/**
 * Compra de uma campanha. Não mexe no dinheiro do jogo (isso é do CityGame, que chama a WyPress);
 * devolve o estado novo, a campanha criada e o valor a cobrar.
 */
export function comprar981(state, pedido, ctx = {}) {
  const base = limpar981(state);
  const dia = Math.max(1, Number(ctx.dia) || 1);
  const dono = String(ctx.dono ?? "");
  const nome = String(ctx.donoNome ?? "");
  const negocio = ctx.negocio ?? null;
  const saldo = Number(ctx.saldo) || 0;

  const pode = podeAnunciar981({ money: saldo, negocio });
  if (!pode.ok) return { ok: false, erro: pode.motivo };
  const susp = suspensao981(base, dono, dia);
  if (susp.activa) return { ok: false, erro: `Estás suspenso de anunciar até ao dia ${susp.ateDia} (denúncias confirmadas).` };

  const ecra = String(pedido?.ecra ?? "");
  if (!ecra) return { ok: false, erro: "Escolhe primeiro o ecrã ou cartaz." };
  if (!ecraLivre981(base.campanhas, ecra, dia)) return { ok: false, erro: "Esse lugar já está ocupado. O primeiro a pagar leva — escolhe outro." };

  const texto = validarTexto981({ titulo: pedido?.titulo, slogan: pedido?.slogan });
  if (!texto.ok) return { ok: false, erro: texto.problemas[0], problemas: texto.problemas };

  const tipo = pedido?.tipo === "poster" ? "poster" : "led";
  const pacote = PACKAGES98.some((p) => p.id === pedido?.pacote) ? pedido.pacote : "simples";
  const dias = DIAS981.includes(Number(pedido?.dias)) ? Number(pedido.dias) : 1;
  const preco = precoCampanha981({ tipo, cidade: pedido?.cidade ?? "caos", pacote, dias, procura: Number(pedido?.procura) || 0, qualidade: Number(pedido?.qualidade) || 0 });
  if (saldo < preco) return { ok: false, erro: `A campanha custa $${preco.toLocaleString("pt-PT")} e tens $${Math.round(saldo).toLocaleString("pt-PT")}.`, preco };

  const id = `wy${dia}-${hashRecibo981(`${dono}|${ecra}|${preco}|${base.campanhas.length}|${pedido?.titulo}`).slice(0, 6)}`;
  const campanha = {
    id,
    ecra,
    cidade: String(pedido?.cidade ?? "caos"),
    tipo,
    zona: String(pedido?.zona ?? ""),
    titulo: String(pedido.titulo).trim().slice(0, 40),
    slogan: String(pedido.slogan).trim().slice(0, 80),
    icone: ICONES981.includes(pedido?.icone) ? pedido.icone : "📣",
    cor: CORES981.some((k) => k.id === pedido?.cor) ? pedido.cor : CORES981[0].id,
    emoji: EMOJIS981.includes(pedido?.emoji) ? pedido.emoji : "",
    foto: typeof pedido?.foto === "string" && pedido.foto.startsWith("data:image") ? pedido.foto.slice(0, 400000) : null,
    filtro: FILTROS981.some((f) => f.id === pedido?.filtro) ? pedido.filtro : null,
    recorte: Math.max(0, Math.min(1, Number(pedido?.recorte ?? 0.5))),
    fotoAprovada: !pedido?.foto,
    pacote,
    dias,
    inicio: dia,
    fim: dia + dias - 1,
    preco,
    estado: pedido?.foto ? "fotos" : "no-ar",
    dono,
    donoNome: nome,
    negocio: String(negocio?.nome ?? ""),
    impressoes: 0,
    visitas: 0,
    reparacoes: 0,
    recibo: { hash: hashRecibo981(`${id}|${dono}|${preco}|${dia}`), valor: preco, dia },
  };

  const campanhas = [...base.campanhas, campanha].slice(-80);
  const fila = pedido?.foto ? [...base.fila, id].slice(-40) : base.fila;
  return {
    ok: true,
    estado: { ...base, campanhas, fila, gasto: base.gasto + preco },
    campanha,
    preco,
    recibo: campanha.recibo,
    emRevisao: Boolean(pedido?.foto),
  };
}

/** Contagem de impressões: uma por cada vez que o cartaz fica à vista do jogador. */
export function registarImpressao981(state, campanhaId, n = 1) {
  const base = limpar981(state);
  const campanhas = base.campanhas.map((c) => (c.id === campanhaId ? { ...c, impressoes: c.impressoes + Math.max(1, Math.min(50, Math.round(n))) } : c));
  return { ...base, campanhas };
}

/** Visita gerada pelo «Ver no mapa» do Mupi. */
export function registarVisita981(state, campanhaId) {
  const base = limpar981(state);
  const campanhas = base.campanhas.map((c) => (c.id === campanhaId ? { ...c, visitas: c.visitas + 1 } : c));
  return { ...base, campanhas };
}

/**
 * Denúncia. Aos 10 a campanha sai do ar; o dono leva uma suspensão que cresce
 * 7 → 14 → 28 dias a cada campanha retirada.
 */
export function denunciar981(state, campanhaId, motivo, ctx = {}) {
  const base = limpar981(state);
  const dia = Math.max(1, Number(ctx.dia) || 1);
  const por = String(ctx.por ?? "");
  const campanha = base.campanhas.find((c) => c.id === campanhaId);
  if (!campanha) return { ok: false, erro: "Campanha não encontrada." };
  if (campanha.dono === por) return { ok: false, erro: "Não podes denunciar o teu próprio cartaz." };
  const lista = base.denuncias[campanhaId] ?? [];
  if (lista.some((d) => d.por === por)) return { ok: false, erro: "Já denunciaste este cartaz." };
  const denuncias = { ...base.denuncias, [campanhaId]: [...lista, { por, motivo: String(motivo ?? "outro"), dia }] };
  const total = denuncias[campanhaId].length;
  let campanhas = base.campanhas, suspensoes = base.suspensoes, suspensao = null;
  if (total >= DENUNCIAS_LIMITE981) {
    campanhas = campanhas.map((c) => (c.id === campanhaId ? { ...c, estado: "retirado" } : c));
    const anterior = suspensoes[campanha.dono] ?? { nivel: 0, ateDia: dia };
    const nivel = Math.min(SUSPENSOES981.length, (Number(anterior.nivel) || 0) + 1);
    const dias = SUSPENSOES981[nivel - 1];
    suspensoes = { ...suspensoes, [campanha.dono]: { nivel, ateDia: dia + dias } };
    suspensao = { nivel, dias, ateDia: dia + dias };
  }
  return { ok: true, estado: { ...base, campanhas, denuncias, suspensoes }, total, retirado: total >= DENUNCIAS_LIMITE981, suspensao };
}

/** WyCheck — licença de revisor (30 dias). */
export function comprarLicenca981(state, { saldo = 0, dia = 1, dono = "" } = {}) {
  const base = limpar981(state);
  if (base.revisor && base.revisor.ate >= dia) return { ok: false, erro: `Já tens licença até ao dia ${base.revisor.ate}.` };
  if (saldo < WYCHECK981.preco) return { ok: false, erro: `A licença custa $${WYCHECK981.preco} e tens $${Math.round(saldo)}.` };
  const revisor = { desde: dia, ate: dia + WYCHECK981.dias - 1, ganho: base.revisor?.ganho ?? 0, aprovadas: base.revisor?.aprovadas ?? 0, recusadas: base.revisor?.recusadas ?? 0, dono };
  return { ok: true, estado: { ...base, revisor }, preco: WYCHECK981.preco, revisor };
}

export function licencaActiva981(state, dia) {
  const r = state?.revisor;
  return Boolean(r && Number(r.ate) >= Number(dia));
}

/** Fila de fotos à espera de revisão (só campanhas na fila e ainda abertas). */
export function fila981(state) {
  const base = limpar981(state);
  return base.fila
    .map((id) => base.campanhas.find((c) => c.id === id))
    .filter((c) => Boolean(c))
    .filter((c) => c.estado === "fotos");
}

/** Revisão de uma foto: aprovar mete o cartaz no ar; recusar devolve o dinheiro. */
export function revisar981(state, { campanhaId, aprovado, dia = 1 } = {}) {
  const base = limpar981(state);
  if (!licencaActiva981(base, dia)) return { ok: false, erro: "Precisas de uma licença WyCheck activa." };
  const campanha = base.campanhas.find((c) => c.id === campanhaId);
  if (!campanha) return { ok: false, erro: "Campanha não encontrada." };
  if (campanha.estado !== "fotos") return { ok: false, erro: "Essa campanha já não está à espera de revisão." };
  const campanhas = base.campanhas.map((c) => (c.id === campanhaId
    ? { ...c, estado: aprovado ? "no-ar" : "recusado", fotoAprovada: Boolean(aprovado), inicio: aprovado ? dia : c.inicio }
    : c));
  const revisor = {
    ...base.revisor,
    ganho: (base.revisor?.ganho ?? 0) + WYCHECK981.taxa,
    aprovadas: (base.revisor?.aprovadas ?? 0) + (aprovado ? 1 : 0),
    recusadas: (base.revisor?.recusadas ?? 0) + (aprovado ? 0 : 1),
  };
  return {
    ok: true,
    estado: { ...base, campanhas, fila: base.fila.filter((id) => id !== campanhaId), revisor },
    taxa: WYCHECK981.taxa,
    devolucao: aprovado ? 0 : campanha.preco,
    campanha: campanhas.find((c) => c.id === campanhaId),
  };
}

/** Reparação (pacote Protegido, uma vez) ou troca semanal: o cartaz volta a ficar novo. */
export function reparar981(state, campanhaId, dia = 1) {
  const base = limpar981(state);
  const campanha = base.campanhas.find((c) => c.id === campanhaId);
  if (!campanha) return { ok: false, erro: "Campanha não encontrada." };
  if (campanha.pacote !== "protegido") return { ok: false, erro: "Só o pacote Protegido inclui uma reparação." };
  if (campanha.reparacoes >= 1) return { ok: false, erro: "Já usaste a reparação incluída neste pacote." };
  const campanhas = base.campanhas.map((c) => (c.id === campanhaId ? { ...c, inicio: dia, reparacoes: c.reparacoes + 1, estado: c.estado === "terminado" ? "no-ar" : c.estado, fim: Math.max(c.fim, dia + c.dias - 1) } : c));
  return { ok: true, estado: { ...base, campanhas }, campanha: campanhas.find((c) => c.id === campanhaId) };
}

/** Retirar do ar (o dono). Não devolve dinheiro — decisão do Apêndice A. */
export function retirar981(state, campanhaId) {
  const base = limpar981(state);
  const campanhas = base.campanhas.map((c) => (c.id === campanhaId ? { ...c, estado: "retirado" } : c));
  return { ...base, campanhas };
}

/** NPC do dia: 1 voto por jogador, por dia. */
export const CANDIDATOS981 = [
  { nome: "Dona Olga", icone: "👩‍🍳" },
  { nome: "Zé do Café", icone: "☕" },
  { nome: "Marta da Praça", icone: "🌸" },
  { nome: "Tónio do Porto", icone: "⚓" },
  { nome: "Inês da Serra", icone: "🌲" },
];

export function votar981(state, nome, dia) {
  const base = limpar981(state);
  if (base.votos?.dia === dia) return { ok: false, erro: "Já votaste hoje. Amanhã há mais." };
  if (!CANDIDATOS981.some((c) => c.nome === nome)) return { ok: false, erro: "Candidato desconhecido." };
  const votosPorNome = { ...base.votosPorNome, [nome]: (base.votosPorNome?.[nome] ?? 0) + 1 };
  return { ok: true, estado: { ...base, votos: { dia, nome }, votosPorNome } };
}

export function npcDoDia981(state) {
  const votos = state?.votosPorNome ?? {};
  let melhor = CANDIDATOS981[0], n = 0;
  for (const c of CANDIDATOS981) if ((votos[c.nome] ?? 0) > n) { melhor = c; n = votos[c.nome]; }
  return { name: melhor.nome, icon: melhor.icone, votes: n };
}

/** Catálogo de ecrãs e cartazes de uma cidade, com o que está livre e o preço para o pacote escolhido. */
export function catalogo981(cidade, lotes, state, ctx = {}) {
  const dia = Math.max(1, Number(ctx.dia) || 1);
  const plano = planAds(cidade, lotes ?? []);
  const procura = Number(ctx.procura) || 0;
  const out = [];
  for (const l of plano.leds) {
    if (l.info) continue;
    const campanha = campanhaNoEcra981(state?.campanhas, l.id, dia);
    out.push({
      id: l.id, tipo: "led", zona: l.zone, x: l.x, z: l.z,
      livre: !campanha, campanhaId: campanha?.id ?? null,
      preco: precoCampanha981({ tipo: "led", cidade: cidade.id, pacote: ctx.pacote ?? "simples", dias: ctx.dias ?? 1, procura }),
      base: AD_PRICES98.led,
    });
  }
  for (const p of plano.posters) {
    const campanha = campanhaNoEcra981(state?.campanhas, p.id, dia);
    out.push({
      id: p.id, tipo: "poster", zona: `cartaz ${p.kind}`, x: p.x, z: p.z,
      livre: !campanha, campanhaId: campanha?.id ?? null,
      preco: precoCampanha981({ tipo: "poster", cidade: cidade.id, pacote: ctx.pacote ?? "simples", dias: ctx.dias ?? 1, procura }),
      base: AD_PRICES98.medio,
    });
  }
  return out;
}

/** Cartão de publicidade para o mundo 3D e para o Mupi. */
export function cartao981(campanha) {
  const cor = CORES981.find((c) => c.id === campanha?.cor) ?? CORES981[0];
  return {
    kind: "jogador",
    icon: campanha?.icone ?? "📣",
    title: campanha?.titulo ?? "Anúncio",
    text: campanha?.slogan ?? "",
    emoji: campanha?.emoji ?? "",
    cor: cor.id,
    fundo: cor.fundo,
    texto: cor.texto,
    foto: campanha?.foto ?? null,
    filtro: campanha?.filtro ?? null,
    recorte: Number(campanha?.recorte ?? 0.5),
    dono: campanha?.dono ?? "",
    donoNome: campanha?.donoNome ?? "",
    negocio: campanha?.negocio ?? "",
    campanhaId: campanha?.id ?? "",
  };
}
