// 9.8 — galeria de fotografias do jogo.
// Regras (10 dez): fotos tiradas com a câmara do jogo, máximo 50, guardadas no save como data URL
// comprimida. Uma foto pode ser usada num anúncio; se for de outro jogador, leva crédito ao autor.

export const GALLERY_MAX98 = 50;
/** Lado maior da fotografia guardada (px). A câmara do jogo capta 640; guardamos 512 para o save não estourar. */
export const GALLERY_SIDE98 = 512;

export function newPhoto98(patch) {
  const at = patch.at ?? Date.now();
  return {
    id: `f${at.toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`,
    dataUrl: patch.dataUrl ?? "",
    w: patch.w ?? GALLERY_SIDE98,
    h: patch.h ?? GALLERY_SIDE98,
    at,
    city: patch.city ?? "caos",
    by: patch.by ?? "",
    byName: patch.byName ?? "",
    caption: (patch.caption ?? "").slice(0, 80),
    free: patch.free === true, // livre para anúncios (com crédito)
  };
}

/** A mais recente fica à frente. Nunca passa de 50; a mais antiga sai sozinha. */
export function addPhoto98(list, photo) {
  const arr = Array.isArray(list) ? list.filter((p) => p && p.dataUrl) : [];
  const next = [photo, ...arr.filter((p) => p.id !== photo.id)];
  return next.slice(0, GALLERY_MAX98);
}

export function removePhoto98(list, id) {
  return (Array.isArray(list) ? list : []).filter((p) => p.id !== id);
}

export function canAddPhoto98(list) {
  return (Array.isArray(list) ? list.length : 0) < GALLERY_MAX98;
}

/** Peso aproximado da galeria (bytes) — para avisar quando o save está a ficar grande. */
export function galleryBytes98(list) {
  return (Array.isArray(list) ? list : []).reduce((n, p) => n + Math.round((p.dataUrl?.length ?? 0) * 0.75), 0);
}

export const galleryMb98 = (list) => Math.round((galleryBytes98(list) / 1048576) * 10) / 10;

/** Uma foto só pode ser usada num anúncio de outro jogador se estiver marcada como livre. */
export function canUsePhoto98(photo, playerId) {
  if (!photo) return false;
  if (photo.by === playerId) return true;
  return photo.free === true;
}

/** Crédito a mostrar no cartaz: só quando a foto não é de quem anuncia. */
export function photoCredit98(photo, playerId) {
  if (!photo || photo.by === playerId) return "";
  return `foto de ${photo.byName || photo.by || "alguém"}`;
}
