/** Acessório visível em precipitação, exceto quando o personagem está num veículo. */
export function shouldShowUmbrella(weather, inVehicle = false) {
  if (inVehicle) return false;
  return Number(weather?.rain ?? 0) > 0.3 || Number(weather?.snow ?? 0) > 0.5;
}
