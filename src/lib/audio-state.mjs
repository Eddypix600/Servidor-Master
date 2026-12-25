/** Estado puro do motor: nunca deve produzir ganho quando o jogador não conduz. */
export function engineAudioTarget(driving, speed) {
  const active = driving === true;
  const normalizedSpeed = active ? Math.max(0, Math.min(1, Number(speed) || 0)) : 0;
  return {
    gain: active ? 0.05 + normalizedSpeed * 0.06 : 0,
    frequency: active ? 48 + normalizedSpeed * 70 : 48,
    timeConstant: active ? 0.14 : 0.035,
  };
}
