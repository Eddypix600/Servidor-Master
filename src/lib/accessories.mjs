// 9.2.0 — Acessórios: lista única partilhada pelo jogo (geometria), pelo guarda-roupa e pelo servidor.
// Cada acessório ocupa UMA zona (slot); usar vários ao mesmo tempo é possível desde que sejam de zonas
// diferentes. É o guarda-roupa (loja do jogo) que decide o que está vestido — o editor de personagem não
// dá acessórios: só o corpo, o penteado e a roupa.
export const ACCESSORY_SLOTS = ["eyes", "ears", "neck", "head", "face", "waist", "torso", "hands", "wrist"];

export const ACCESSORIES = [
  "Nenhum",              // 0
  "Óculos de sol",       // 1
  "Óculos",              // 2
  "Relógio",             // 3
  "Brincos",             // 4
  "Argolas",             // 5
  "Corrente",            // 6
  "Medalha",             // 7
  "Cachecol",            // 8
  "Auscultadores",       // 9
  "Coroa",               // 10
  "Bandana",             // 11
  "Monóculo",            // 12
  "Aviadores",           // 13
  "Piercing",            // 14
  "Laço",                // 15
  "Cinto de ferramentas",// 16
  "Bolsa a tiracolo",    // 17
  "Anel",                // 18
  "Luvas",               // 19
  "Máscara",             // 20
];

/** zona de cada acessório (índice = estilo; 0 = nenhum) */
export const ACC_SLOT = [
  "none",
  "eyes", "eyes", "wrist", "ears", "ears", "neck", "neck", "neck", "head", "head",
  "head", "eyes", "eyes", "face", "neck", "waist", "torso", "hands", "hands", "face",
];

export const ACC_COUNT = ACCESSORIES.length;
export const accSlotOf = (style) => ACC_SLOT[style] ?? "misc";
export const isAccessory = (n) => Number.isInteger(n) && n > 0 && n < ACC_COUNT;
