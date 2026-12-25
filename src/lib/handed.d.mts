export type Handed = 'right' | 'left';
export const HANDED_MODES: string[];
export const HANDED_STORAGE_KEY: string;
export const HANDED_EVENT: string;
export function readHanded(storage?: Storage | null): Handed;
export function writeHanded(storage: Storage | null | undefined, value: string): Handed;
export function applyHanded(value: string, doc?: Document | null): Handed;
export function syncHanded(win?: Window | null, doc?: Document | null): Handed;
export function describeHanded(value: string): string;
