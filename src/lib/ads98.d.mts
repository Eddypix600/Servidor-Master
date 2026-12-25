export type AdZone = "praca" | "avenida" | "estacao" | "bairro" | "entrada";
export type LedScreen = { x: number; z: number; rot: number; road: string; along: number; zone: AdZone; kind: "torre" | "parede"; info?: boolean; id?: string };
export type Poster = { id?: string; x: number; z: number; rot: number; road: string; along: number; kind: "pequeno" | "medio" | "grande"; label: string; price: number; w: number; h: number };
export type AdsPlan = {
  city: string;
  leds: LedScreen[];
  info: string[];
  rentable: number;
  posters: Poster[];
  zones: { id: AdZone; label: string; count: number; got: number }[];
};

export const LED_PER_CITY: number;
export const INFO_PER_CITY: number;
export const LED_ZONES: { id: AdZone; label: string; count: number }[];
export const AD_PRICES98: { pequeno: number; medio: number; grande: number; led: number };
export const CITY_MULT98: Record<string, number>;
export const PACKAGES98: { id: string; label: string; mult: number; decayDays: number; repairs: number; desc: string }[];
export const SLOGANS98: Record<string, string>;
export const POSTER_CATALOGUE: { id: string; label: string; count: number; price: number; w: number; h: number }[];

export function planAds(city: { id: string; half?: number; places?: { x: number; z: number; w: number; d: number; id: string; kind?: string }[]; houses?: { x: number; z: number; w: number; d: number; id: string }[]; roads?: { dir: "h" | "v"; at: number; from: number; to: number; w: number }[]; water?: { x: number; z: number; w: number; d: number }[]; spawn?: { x: number; z: number }; stationId?: string }, lots: { id: string; x: number; z: number }[], opts?: { minLed?: number; minPoster?: number }): AdsPlan;
export function houseAdFor(place: { id: string; name: string; icon: string; kind?: string }, city: { id: string }): { kind: "casa"; icon: string; title: string; text: string; city: string; placeId: string };
export function infoCards98(city: { id: string; name: string }, ctx?: Record<string, unknown>): { kind: string; icon: string; title: string; text: string }[];
export function ticker98(city: { id: string; name: string }, ctx?: Record<string, unknown>): string;
export function campaignPrice98(o?: { kind?: string; city?: string; pkg?: string; demand?: number; quality?: number }): number;
export function freshness98(campaign: { pkg?: string; startDay?: number }, day: number, weather?: { rain?: number; snow?: number; wind?: number }): number;
export function fadeTint98(freshness: number): { lightness: number; desaturate: number };
export function rotation98(led: LedScreen, city: { id: string; name: string }, ctx?: Record<string, unknown>): unknown[];
export function canBuy98(campaigns: { screenId: string; startDay?: number; endDay?: number }[], screenId: string): boolean;
