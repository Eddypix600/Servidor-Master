// Tipos do acesso às lojas 9.6 (implementação em shop-access.mjs).
export type ShopPlaceLike = { kind?: string; x?: number; z?: number; w?: number; d?: number };
export const SHOP_REACH: number;
export const BAG_SHOP_KIND: string;
export function shopName(kind: string): string;
export function shopKindHere(opts?: { venue?: string | { kind?: string } | null; x?: number; z?: number; places?: ShopPlaceLike[]; reach?: number }): string | null;
export function canBuyBagModelHere(kind: string | null | undefined): boolean;
export function bagBuyCheck(opts?: { atKind?: string | null; venue?: string | null; itemId?: string; qty?: number }): { ok: boolean; reason?: string; need?: string; qty?: number; max?: number };
export function shopPrice(kind: string, itemId: string): number;
export function shopOpenHours(kind: string): { from: number; to: number };
export function shopOpenNow(kind: string, hour: number): boolean;
export function shopSellsItem(kind: string, itemId: string): boolean;
export function shopsWithItem(itemId: string): string[];
export function shopMaxBuy(kind: string): number;
