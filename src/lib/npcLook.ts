// Aparência dos NPCs: o mesmo corpo/roupas do jogador (PRESETS das imagens de referência), escolhidos pela profissão
// e variados de forma determinística pelo id (cada habitante tem sempre a mesma cara, na rua e dentro dos edifícios).
import { hash01 } from "./economy";
import { npcGenderFeminine } from "./npc";
import { HAIR_STYLES, PRESETS, variantOf } from "./skin";
import type { Look } from "./skin";

// índices de PRESETS: 0 capuz · 1 boné vermelho · 2 casual · 3 rosa · 4 polo/seguro · 5 moletom azul · 6 polícia · 7 atendente
//                     8 mecânico · 9 entregador · 10 vovó/cardigã · 11 estudante · 12 médica · 13 executivo · 14 chef
const BY_PROFESSION: Record<string, number[]> = {
 'Funcionário municipal':[13],
  Estudante: [11], Comerciante: [7, 4, 1], Operário: [8], Médica: [12], Motorista: [9, 4], Professor: [10, 13, 2], Reformado: [10, 4],
  Programador: [0, 5, 2], Polícia: [6], Pescador: [5, 1], Mineiro: [8], Agricultor: [8], Lenhador: [1, 2], Hoteleira: [13, 10],
  Chef: [14], Banqueiro: [13], Barista: [7], Atleta: [2, 3], Marinheiro: [5, 2], Segurança: [4],
};
const cache = new Map<string, Look>();
const pickH = <T,>(a: readonly T[], seed: string) => a[Math.floor(hash01(seed) * a.length) % a.length];

export function npcLook(n: { id: string; name: string; profession: string; stage: string }): Look {
  const key = `${n.id}|${n.profession}|${n.stage}`; const hit = cache.get(key); if (hit) return hit;
  const fem = npcGenderFeminine({ name: n.name });
  const young = n.stage === "Criança" || n.stage === "Adolescente"; const old = n.stage === "Idoso";
  let presetIdx = pickH(BY_PROFESSION[n.profession] ?? [2, 0, 5], n.id + "preset");
  if (young) presetIdx = n.profession === "Estudante" && hash01(n.id + "sch") < 0.7 ? 11 : pickH([2, 0, 1, 5, 11], n.id + "kid");
  if (old) presetIdx = fem ? 10 : pickH([4, 10, 2], n.id + "old");
  const seed = Math.floor(hash01(n.id + "look") * 1e9);
  let look: Look = { ...PRESETS[presetIdx].look };
  // género do habitante: troca o género do preset mantendo a roupa
  if (look.gender !== (fem ? "f" : "m")) {
    look = { ...look, gender: fem ? "f" : "m", hair: Math.floor(hash01(n.id + "hs") * HAIR_STYLES[fem ? "f" : "m"].length) };
    if (!fem) { if (look.accessory === 4) look.accessory = 0; if (look.legs === 3) look.legs = 0; }
  }
  look = variantOf(look, seed);
  if (fem && look.outfit === 10 && look.legs !== 1) look.legs = 3;
  if (!fem && look.legs === 3) look.legs = 0;
  if (!fem && look.accessory === 4) look.accessory = 0;
  // adereços que identificam a profissão
  switch (n.profession) {
    case "Mineiro": look.headwear = 5; look.hat = "#f2c230"; break;
    case "Agricultor": look.headwear = 7; look.hat = "#d9b45a"; break;
    case "Pescador": look.headwear = 3; look.hat = pickH(["#1e2f6b", "#b45309", "#166534"], n.id + "hat"); break;
    case "Marinheiro": look.headwear = 3; look.hat = "#1e2f6b"; break;
    case "Lenhador": look.headwear = 1; look.hat = "#7c2d12"; break;
    case "Segurança": look.accessory = 1; break;
    case "Polícia": look.headwear = 4; look.hat = "#14245a"; break;
    case "Chef": look.headwear = 6; look.hat = "#fafafa"; break;
  }
  if (old) { look.hairColor = pickH(["#9ca3af", "#cbd5e1", "#b8b8c4"], n.id + "gray"); if (hash01(n.id + "gl") < 0.55) look.accessory = 2; look.build = hash01(n.id + "ob") < 0.5 ? 1 : 2; }
  cache.set(key, look); return look;
}
