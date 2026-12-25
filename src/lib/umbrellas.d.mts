// Tipos dos guarda-chuvas 8.9.4 (implementação em umbrellas.mjs).
export type UmbrellaShape = "dome" | "compact" | "pagoda" | "square" | "bubble" | "golf";
export type Umbrella = {
  id: string; name: string; icon: string; price: number; shape: UmbrellaShape;
  radius: number; height: number; colors: number[]; stick: number; glow?: number; desc: string;
};
export type UmbrellaState = { owned: string[]; equipped: string };

export const UMBRELLA_SHAPES: UmbrellaShape[];
export const UMBRELLAS: Umbrella[];
export const STARTER_UMBRELLA: string;
export const UMBRELLA_VISUAL_SCALE: number;
export function umbrellaById(id: string | null | undefined): Umbrella;
export function sizeOf(u: Umbrella): { label: string; meters: string };
export function coverOf(u: Umbrella): string;
export function shapeName(shape: string): string;
export function newUmbrellaState(): UmbrellaState;
export function sanitizeUmbrellaState(input: unknown): UmbrellaState;
export function buyUmbrella(state: UmbrellaState, id: string, money: number): { ok: true; state: UmbrellaState; price: number } | { ok: false; error: string };
export function equipUmbrella(state: UmbrellaState, id: string): UmbrellaState | null;
export function npcUmbrellaId(seed: string): string;
