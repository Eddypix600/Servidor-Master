export type RoadSeg = { dir: "h" | "v"; at: number; from: number; to: number; w: number };
export const WORLD_HALF: number;
export const CITY_ROADS: Record<"caos" | "porto" | "serra" | "neon", RoadSeg[]>;
export const CITY_TRAFFIC: Record<"caos" | "porto" | "serra" | "neon", number>;
