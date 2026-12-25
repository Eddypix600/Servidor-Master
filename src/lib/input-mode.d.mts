export type InputMode = 'desktop' | 'touch';
export type InputPreference = 'auto' | 'desktop' | 'touch';
export const INPUT_MODES: string[];
export const INPUT_STORAGE_KEY: string;
export interface DeviceEnv { ua?: string; platform?: string; mobile?: boolean; touchPoints?: number; fine?: boolean; coarse?: boolean; hover?: boolean; }
export function deviceFacts(env?: DeviceEnv): { ua: string; platform: string; touchPoints: number; explicitMobile: boolean; ipad: boolean; fine: boolean; coarse: boolean; hover: boolean };
export function detectInputMode(env?: DeviceEnv): InputMode;
export function readInputMode(storage?: Storage | null): InputPreference;
export function writeInputMode(storage: Storage | null | undefined, value: string): InputPreference;
export function resolveInputMode(env?: DeviceEnv, storage?: Storage | null): InputMode;
export function currentEnvironment(win?: Window | null): DeviceEnv;
export function applyInputMode(mode: string, doc?: Document | null): InputMode;
export function syncInputMode(win?: Window | null, doc?: Document | null): InputMode;
export function describeInputMode(env?: DeviceEnv): string;
