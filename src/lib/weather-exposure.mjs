const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export function createWeatherExposure() { return { rainSeconds: 0, snowSeconds: 0 }; }
function damage(seconds, grace, fullAt, maxRate) {
  if (seconds <= grace) return 0;
  const ramp = clamp((seconds - grace) / (fullAt - grace), 0, 1);
  return maxRate * ramp;
}
/** Gradual game-second exposure; shelter, vehicles, rest and dry spells dissipate it. */
export function stepWeatherExposure(state, { dt, rain = 0, snow = 0, walking = false, indoors = false, driving = false, underUmbrella = false } = {}) {
  const step = clamp(Number(dt) || 0, 0, 0.25);
  const walkingOutside = walking && !indoors && !driving;
  const rainExposure = walkingOutside && rain > 0.3 && !underUmbrella;
  const snowExposure = walkingOutside && snow > 0.5;
  state.rainSeconds = rainExposure ? state.rainSeconds + step * clamp(rain, 0.5, 1) : Math.max(0, state.rainSeconds - step * 1.25);
  state.snowSeconds = snowExposure ? state.snowSeconds + step * clamp(snow, 0.5, 1) : Math.max(0, state.snowSeconds - step * 1.1);
  return { rain: damage(state.rainSeconds, 20, 120, 0.035), snow: damage(state.snowSeconds, 15, 120, 0.045), rainSeconds: state.rainSeconds, snowSeconds: state.snowSeconds };
}
