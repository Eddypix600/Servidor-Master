// 9.9.9i — estado GOLD deste aparelho (localStorage) e ligação ao KeyServ.
//
// O código individual é validado no SERVIÇO PRIVADO do criador (KeyServ Urbanix).
// O serviço devolve um token assinado (HMAC) com prazo — é isso que marca o
// aparelho como GOLD. O token é único por aparelho: partilhar o código não dá
// GOLD a outro aparelho; revogar no serviço mata o acesso na próxima validação.
const KEY_CODE = "city_gold_code";
const KEY_TOKEN = "city_gold_token";   // token assinado do KeyServ
const KEY_SERV = "city_gold_serv";     // endereço do serviço do criador
const KEY_DISP = "city_gold_device";   // identificador único deste aparelho

export const goldServUrl = (): string => { try { return localStorage.getItem(KEY_SERV) ?? ""; } catch { return ""; } };
export const setGoldServUrl = (u: string) => { try { localStorage.setItem(KEY_SERV, u.trim().replace(/\/+$/, "")); } catch { /* ignore */ } };

export const goldDeviceId = (): string => {
  try { let d = localStorage.getItem(KEY_DISP); if (!d) { d = "dv-" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); localStorage.setItem(KEY_DISP, d); } return d; } catch { return "dv-desconhecido"; }
};
export const goldActive = (): string | null => { try { const c = localStorage.getItem(KEY_CODE); return c ? c.trim().toUpperCase() : null; } catch { return null; } };
export const goldToken = (): { token: string; exp: number; dono?: boolean } | null => {
  try { const t = localStorage.getItem(KEY_TOKEN); if (!t) return null; const o = JSON.parse(t); return typeof o.token === "string" && typeof o.exp === "number" ? o : null; } catch { return null; }
};
const guardar = (codigo: string, token: string, exp: number, dono: boolean) => { try { localStorage.setItem(KEY_CODE, codigo); localStorage.setItem(KEY_TOKEN, JSON.stringify({ token, exp, dono })); } catch { /* ignore */ } };
export const clearGoldCode = () => { try { localStorage.removeItem(KEY_CODE); localStorage.removeItem(KEY_TOKEN); } catch { /* ignore */ } };

/** Token ainda válido? (permite jogar offline dentro do prazo) */
export const goldTokenOk = (): boolean => { const t = goldToken(); return !!t && t.exp > Date.now(); };

/** Endereço GOLD sugerido: o servidor principal onde o jogador costuma jogar online. */
export const goldServSugerido = (): string => {
  try {
    const hosts = JSON.parse(localStorage.getItem("city_hosts") ?? "[]");
    const meus = JSON.parse(localStorage.getItem("city_my_servers") ?? "[]");
    const meu = Array.isArray(meus) && meus[0]?.host ? String(meus[0].host) : "";
    return meu || (Array.isArray(hosts) && typeof hosts[0] === "string" ? hosts[0] : "");
  } catch { return ""; }
};

/** Endereço do serviço limpo — aceita "localhost:8787", "127.0.0.1:8787" ou "https://app.onrender.com". */
const limparServ = (v: string): string => {
  let s = v.trim().replace(/\s+/g, "");
  if (!s) return "";
  if (!/^https?:\/\//i.test(s)) s = `http://${s}`; // 9.9.9j: aceita sem http:// (bug antigo recusava "localhost:8787")
  try { const u = new URL(s); return `${u.protocol}//${u.host}`; } catch { return ""; }
};

/** Valida um código no serviço do criador (KeyServ) — que devolve o crachá assinado. */
export async function goldValidarNoServico(urlServ: string, codigo: string, nome: string): Promise<{ ok: true; para: string; dono: boolean } | { ok: false; erro: string }> {
  const url = limparServ(urlServ);
  if (!url) return { ok: false, erro: "Endereço do serviço inválido — ex.: localhost:8787 ou https://urbanix.onrender.com." };
  try {
    const r = await fetch(`${url}/api/gold/validar?codigo=${encodeURIComponent(codigo)}&dispositivo=${encodeURIComponent(goldDeviceId())}&nome=${encodeURIComponent(nome)}`, { signal: AbortSignal.timeout(9000) });
    const o = await r.json() as { ok: boolean; erro?: string; para?: string; token?: string; exp?: number; dono?: boolean };
    if (!o.ok || !o.token || !o.exp) return { ok: false, erro: o.erro ?? "O serviço recusou o passe." };
    guardar(codigo, o.token, o.exp, o.dono === true);
    return { ok: true, para: o.para ?? "GOLD", dono: o.dono === true };
  } catch { return { ok: false, erro: `Não consegui falar com o serviço GOLD (${url}). Confirma que o KeyServ está a correr (node keyserv/server.mjs) e que o código saiu DELE.` }; }
}

/** Revalidação silenciosa: se o token expirou, tenta renovar contra o serviço. */
export async function goldRenovarSeNecessario(nome: string): Promise<boolean> {
  const c = goldActive(); if (!c) return false;
  if (goldTokenOk()) return true;
  const serv = goldServUrl(); if (!serv) return false;
  const r = await goldValidarNoServico(serv, c, nome);
  return r.ok;
}

/** 👑 Revalidação a sério (9.9.9o): pergunta ao serviço se o passe continua válido.
 *  "revogado" → o chamador deve apagar o GOLD já (mesmo a meio de um jogo, com internet).
 *  "sem-rede" → não dá para confirmar; mantém o GOLD dentro do prazo do token (offline-friendly). */
export type GoldCheck = "ok" | "revogado" | "sem-rede";
export async function goldChecarNoServico(nome: string): Promise<GoldCheck> {
  const c = goldActive(); const tk = goldToken(); const serv = goldServUrl();
  if (!c || !tk || !serv) return "sem-rede";
  const url = limparServ(serv); if (!url) return "sem-rede";
  const morto = (erro: string) => /revogado|aparelho diferente|outro aparelho/i.test(erro);
  for (const path of ["/api/gold/checar", "/checar"]) {
    try {
      const r = await fetch(`${url}${path}?token=${encodeURIComponent(tk.token)}`, { signal: AbortSignal.timeout(9000) });
      if (r.status === 404) continue;
      const o = await r.json().catch(() => null) as { ok?: boolean; erro?: string } | null;
      if (o?.ok) return "ok";
      if (o?.erro && morto(o.erro)) return "revogado";
      break; // outra resposta (token expirado etc.) → renovar abaixo
    } catch { return "sem-rede"; }
  }
  const v = await goldValidarNoServico(url, c, nome);
  if (v.ok) return "ok";
  if (morto(v.erro)) return "revogado";
  return "sem-rede";
}

export const saveGoldCode = (codigo: string) => { try { localStorage.setItem(KEY_CODE, codigo.trim().toUpperCase()); } catch { /* ignore */ } };
