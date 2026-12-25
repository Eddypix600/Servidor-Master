// 8.7 · Que controlos mostrar: depende do dispositivo, nunca do zoom nem da largura da janela.
// Um PC continua a ser PC mesmo com a janela estreita (ou com zoom a 200%);
// um telemóvel a pedir "site para computador" passa a ser tratado como PC.
export const INPUT_MODES = ['auto', 'desktop', 'touch'];
export const INPUT_STORAGE_KEY = 'city_input_mode';

// Só marcadores de telemóvel: "Mobile" desaparece quando o Chrome recebe o pedido "site para computador",
// e o "Android" sozinho pode ser um tablet ou esse mesmo modo computador.
const MOBILE_UA = /Mobi|iPhone|iPod|Windows Phone|IEMobile|Opera Mini|webOS|BlackBerry/i;

/** Factos do dispositivo, isolados para poderem ser testados fora do browser. */
export function deviceFacts(env = {}) {
  const ua = String(env.ua ?? '');
  const platform = String(env.platform ?? '');
  const touchPoints = Number(env.touchPoints ?? 0) || 0;
  const explicitMobile = typeof env.mobile === 'boolean' ? env.mobile : MOBILE_UA.test(ua);
  const ipad = /iPad/i.test(ua) || ((/Macintosh|Mac OS X/i.test(ua) || platform === 'MacIntel') && touchPoints > 1);
  return {
    ua, platform, touchPoints, explicitMobile, ipad,
    fine: Boolean(env.fine), coarse: Boolean(env.coarse), hover: Boolean(env.hover),
  };
}

/**
 * 'desktop' quando há rato/hover (mesmo com ecrã tátil) ou quando é um telemóvel
 * a pedir o site para computador; 'touch' quando o toque é o controlo principal.
 */
export function detectInputMode(env = {}) {
  const f = deviceFacts(env);
  // 1) Rato e hover: PC a sério (portáteis com ecrã tátil incluídos).
  if (f.fine && f.hover && !f.coarse) return 'desktop';
  // 2) Telemóvel/tablet em "modo computador": o UA deixa de dizer Mobile.
  if ((f.touchPoints > 0 || f.coarse) && !f.explicitMobile && !f.ipad) return 'desktop';
  // 3) Sem rato, com toque: telemóvel ou tablet.
  if (f.coarse || f.touchPoints > 0) return 'touch';
  return 'desktop';
}

/** Preferência guardada: 'auto' | 'desktop' | 'touch'. */
export function readInputMode(storage = null) {
  try {
    const raw = storage?.getItem?.(INPUT_STORAGE_KEY);
    return INPUT_MODES.includes(raw) ? raw : 'auto';
  } catch { return 'auto'; }
}

export function writeInputMode(storage, value) {
  const next = INPUT_MODES.includes(value) ? value : 'auto';
  try { storage?.setItem?.(INPUT_STORAGE_KEY, next); } catch { /* modo privado: fica só nesta sessão */ }
  return next;
}

/** Modo efetivo: a preferência manual ganha sempre à deteção automática. */
export function resolveInputMode(env = {}, storage = null) {
  const pref = readInputMode(storage);
  return pref === 'auto' ? detectInputMode(env) : pref;
}

/** Lê o dispositivo atual no browser. */
export function currentEnvironment(win = typeof window === 'undefined' ? null : window) {
  if (!win) return {};
  const nav = win.navigator ?? {};
  const mq = (q) => { try { return Boolean(win.matchMedia?.(q)?.matches); } catch { return false; } };
  return {
    ua: nav.userAgent ?? '',
    platform: nav.platform ?? '',
    mobile: typeof nav.userAgentData?.mobile === 'boolean' ? nav.userAgentData.mobile : undefined,
    touchPoints: nav.maxTouchPoints ?? 0,
    fine: mq('(pointer: fine)'), coarse: mq('(pointer: coarse)'), hover: mq('(hover: hover)'),
  };
}

/** Aplica o modo ao <html> para o CSS poder decidir sem breakpoints. */
export function applyInputMode(mode, doc = typeof document === 'undefined' ? null : document) {
  if (!doc?.documentElement) return mode;
  const next = mode === 'touch' ? 'touch' : 'desktop';
  doc.documentElement.dataset.input = next;
  return next;
}

/** Atalho: resolve e aplica de uma vez. */
export function syncInputMode(win = typeof window === 'undefined' ? null : window, doc = typeof document === 'undefined' ? null : document) {
  const mode = resolveInputMode(currentEnvironment(win), win?.localStorage ?? null);
  applyInputMode(mode, doc);
  return mode;
}

/** Texto curto para o painel de definições. */
export function describeInputMode(env = {}) {
  const f = deviceFacts(env);
  if (f.fine && f.hover && !f.coarse) return 'Rato e teclado detetados · controlos de PC';
  if ((f.touchPoints > 0 || f.coarse) && !f.explicitMobile && !f.ipad) return 'Toque com pedido de site para computador · controlos de PC';
  if (f.coarse || f.touchPoints > 0) return 'Ecrã tátil sem rato · controlos de toque';
  return 'Sem rato nem toque · controlos de PC';
}
