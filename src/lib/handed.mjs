// 8.8.2 · De que lado ficam os controlos táteis.
// 'right' (predefinição) = mão direita nas ações: joystick à esquerda, botões à direita.
// 'left'  = para canhotos: joystick à direita, botões à esquerda.
// Tal como o modo de entrada, isto é um atributo no <html> — o CSS decide, sem breakpoints.
export const HANDED_MODES = ['right', 'left'];
export const HANDED_STORAGE_KEY = 'city_handed';
export const HANDED_EVENT = 'city-handed';

/** Preferência guardada ('right' se não houver nada de válido). */
export function readHanded(storage = null) {
  try {
    const raw = storage?.getItem?.(HANDED_STORAGE_KEY);
    return HANDED_MODES.includes(raw) ? raw : 'right';
  } catch { return 'right'; }
}

export function writeHanded(storage, value) {
  const next = HANDED_MODES.includes(value) ? value : 'right';
  try { storage?.setItem?.(HANDED_STORAGE_KEY, next); } catch { /* modo privado: fica só na sessão */ }
  return next;
}

/** Escreve data-handed="left" no <html> (só o canhoto precisa de atributo). */
export function applyHanded(value, doc = typeof document === 'undefined' ? null : document) {
  if (!doc?.documentElement) return value === 'left' ? 'left' : 'right';
  const next = value === 'left' ? 'left' : 'right';
  doc.documentElement.dataset.handed = next;
  return next;
}

export function syncHanded(win = typeof window === 'undefined' ? null : window, doc = typeof document === 'undefined' ? null : document) {
  const value = readHanded(win?.localStorage ?? null);
  applyHanded(value, doc);
  return value;
}

/** Posição real dos controlos, para o texto das definições. */
export function describeHanded(value) {
  return value === 'left' ? 'canhoto · joystick à direita, botões à esquerda' : 'destro · joystick à esquerda, botões à direita';
}
