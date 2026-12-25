/**
 * Ligação ao anfitrião (servidor Node do Termux).
 * Por omissão o jogo fala com o mesmo endereço de onde foi aberto ("este dispositivo"/IP do anfitrião).
 * Também é possível guardar outros anfitriões (IP:porta) para ver os seus servidores públicos na mesma lista.
 */
let base = "";

export const getApiBase = () => base;
export const setApiBase = (value: string) => { base = value.replace(/\/+$/, ""); };
export const apiUrl = (path: string) => `${base}${path}`;

const HOSTS_KEY = "city_hosts";
const MINE_KEY = "city_my_servers";

/** Aceita "192.168.1.5:3100", "http://10.0.0.2:3100/" ou "meu.dominio.com" e devolve um endereço base limpo. */
export function normalizeHost(input: string): string {
  let v = input.trim().replace(/\s+/g, "");
  if (!v) return "";
  if (!/^https?:\/\//i.test(v)) v = `http://${v}`;
  try { const u = new URL(v); return `${u.protocol}//${u.host}`; } catch { return ""; }
}

export function loadHosts(): string[] {
  try { const raw = JSON.parse(localStorage.getItem(HOSTS_KEY) || "[]"); return Array.isArray(raw) ? raw.filter((h) => typeof h === "string").slice(0, 8) : []; } catch { return []; }
}
export function saveHosts(hosts: string[]) { try { localStorage.setItem(HOSTS_KEY, JSON.stringify(hosts.slice(0, 8))); } catch { /* ignore */ } }

export type ServerInfo = { id: string; name: string; type: "public" | "private"; max: number; players: number; owner: string; createdAt: number };
export type HostInfo = { host: string; label: string; ok: boolean; ping: number | null; hostName?: string; count?: number; maxServers?: number; servers: ServerInfo[]; mine: ServerInfo[] };

/** Servidores que este dispositivo criou ou onde já entrou (para voltar a eles mesmo sendo privados). */
export type MyServer = { id: string; host: string; name: string; type: "public" | "private"; ownerKey?: string };
export function loadMine(): MyServer[] {
  try { const raw = JSON.parse(localStorage.getItem(MINE_KEY) || "[]"); return Array.isArray(raw) ? raw.filter((m) => m && typeof m.id === "string").slice(0, 30) : []; } catch { return []; }
}
export function rememberServer(entry: MyServer) {
  const list = loadMine().filter((m) => !(m.id === entry.id && m.host === entry.host));
  const prev = loadMine().find((m) => m.id === entry.id && m.host === entry.host);
  list.unshift({ ...entry, ownerKey: entry.ownerKey ?? prev?.ownerKey });
  try { localStorage.setItem(MINE_KEY, JSON.stringify(list.slice(0, 30))); } catch { /* ignore */ }
}
export function forgetServer(id: string, host: string) {
  try { localStorage.setItem(MINE_KEY, JSON.stringify(loadMine().filter((m) => !(m.id === id && m.host === host)))); } catch { /* ignore */ }
}

async function timed(url: string, ms = 4000): Promise<{ ms: number; data: unknown } | null> {
  const ac = new AbortController(); const timer = setTimeout(() => ac.abort(), ms);
  try {
    const t0 = performance.now();
    const r = await fetch(url, { cache: "no-store", signal: ac.signal });
    if (!r.ok) return null;
    const data = await r.json();
    return { ms: performance.now() - t0, data };
  } catch { return null; } finally { clearTimeout(timer); }
}

/** Consulta um anfitrião: mede a latência (melhor de 2 pedidos mínimos) e lê a lista de servidores públicos. */
export async function queryHost(host: string, mineIds: string[] = []): Promise<HostInfo> {
  const label = host || "Este dispositivo";
  // 9.9.9j — hospedeiros que "acordam" (Render grátis adormece ~15 min sem uso):
  // se o toque rápido falhar, tenta outra vez com paciência (30 s) antes de marcar offline.
  const p1 = (await timed(`${host}/api/health?t=${Date.now()}`)) ?? (await timed(`${host}/api/health?t=${Date.now()}`, 30000));
  if (!p1) return { host, label, ok: false, ping: null, servers: [], mine: [] };
  const p2 = await timed(`${host}/api/health?t=${Date.now() + 1}`);
  const ping = Math.max(1, Math.round(Math.min(p1.ms, p2?.ms ?? p1.ms)));
  const q = mineIds.length ? `?ids=${encodeURIComponent(mineIds.join(","))}` : "";
  const list = (await timed(`${host}/api/servers${q}`)) ?? (await timed(`${host}/api/servers${q}`, 30000));
  const d = (list?.data ?? {}) as { host?: string; count?: number; maxServers?: number; servers?: ServerInfo[]; mine?: ServerInfo[] };
  return { host, label: d.host ? `${d.host}${host ? ` · ${host.replace(/^https?:\/\//, "")}` : ""}` : label, ok: Boolean(list), ping, hostName: d.host, count: d.count, maxServers: d.maxServers, servers: Array.isArray(d.servers) ? d.servers : [], mine: Array.isArray(d.mine) ? d.mine : [] };
}

export async function createServer(host: string, body: { type: "public" | "private"; name: string; ownerName: string; maxPlayers: number; economyDifficulty?: import("./economy-difficulty.mjs").EconomyDifficulty }): Promise<{ server: ServerInfo; ownerKey: string }> {
  const r = await fetch(`${host}/api/servers`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "create", ...body }) });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || "Não foi possível criar o servidor.");
  return d;
}
export async function deleteServer(host: string, id: string, ownerKey: string): Promise<void> {
  const r = await fetch(`${host}/api/servers`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "delete", id, ownerKey }) });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || "Não foi possível apagar o servidor.");
}
