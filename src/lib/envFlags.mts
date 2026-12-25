// Bandeiras de build (9.9.9i): o Vite injeta import.meta.env; no Node/tsx fica vazio.
// eslint-disable-next-line
const ENV = (typeof import.meta !== "undefined" && (import.meta as { env?: Record<string, string> }).env) ? (import.meta as unknown as { env: Record<string, string> }).env : {};
export const env: Record<string, string> = ENV;
