export type WeatherExposureState = { rainSeconds: number; snowSeconds: number };
export function createWeatherExposure(): WeatherExposureState;
export function stepWeatherExposure(state: WeatherExposureState, input?: { dt?: number; rain?: number; snow?: number; walking?: boolean; indoors?: boolean; driving?: boolean; underUmbrella?: boolean }): { rain: number; snow: number; rainSeconds: number; snowSeconds: number };
