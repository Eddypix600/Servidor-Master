// ═══════════════════════════════════════════════════════════════════════════
// KeyServ Urbanix — SERVIÇO DE CHAVES GOLD do Eddypix600_ (9.9.9i)
//
// É um serviço SEPARADO e PRIVADO: só tu o executes (Termux, VPS, PC…).
// É aqui que nasce cada passe GOLD individual, ligado a UMA pessoa e a UM
// aparelho. O jogo valida nesse serviço — quem roubar a build comercial
// não encontra códigos nem hashes; sem o teu serviço não há GOLD.
//
// ARRANQUE:      node keyserv/server.mjs   (porta 8787 — muda em config)
// PAINEL ADMIN:  abre http://localhost:8787 no browser → senha de admin
//                (a senha fica em keyserv/config.json, criada no 1º arranque)
//
// O jogo fala com este serviço em:
//   GET /validar?codigo=GOLD-X-Y&dispositivo=ID&nome=Eddypix600_
//   GET /checar?token=...        (revalidação offline-friendly)
// ═══════════════════════════════════════════════════════════════════════════
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const CFG_FICHEIRO = path.join(DIR, "config.json");
const PASSES_FICHEIRO = path.join(DIR, "passes.json");

// ── config: senha de admin + segredo HMAC (criados no 1º arranque) ──
if (!fs.existsSync(CFG_FICHEIRO)) {
  const segredo = crypto.randomBytes(24).toString("base64url");
  const senha = `EDDY-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
  fs.writeFileSync(CFG_FICHEIRO, JSON.stringify({ porta: 8787, senhaAdmin: senha, segredoToken: segredo, diasValidadeToken: 7, servPrincipal: "", chaveSync: "" }, null, 2));
  console.log("🔧 Primeira configuração criada em keyserv/config.json");
  console.log(`🔐 SENHA DE ADMIN: ${senha}  ← guarda!`);
}
const CFG = JSON.parse(fs.readFileSync(CFG_FICHEIRO, "utf8"));
// A chave de sincronização e o segredo universal são gerados AQUI, no teu aparelho.
// Os servidores principais recebem-nos por PAREAMENTO (código 👑 dos logs) —
// nunca precisas de tocar em variáveis de ambiente.
let mudouCfg = false;
if (!CFG.chaveSync) { CFG.chaveSync = "EDDY-" + crypto.randomBytes(18).toString("base64url"); mudouCfg = true; }
if (!CFG.segredoUniversal) { CFG.segredoUniversal = crypto.randomBytes(24).toString("base64url"); mudouCfg = true; }
if (mudouCfg) fs.writeFileSync(CFG_FICHEIRO, JSON.stringify(CFG, null, 2));

// ── base de dados simples de passes ──
const lerPasses = () => { try { return JSON.parse(fs.readFileSync(PASSES_FICHEIRO, "utf8")); } catch { return []; } };
const guardarPasses = (l) => fs.writeFileSync(PASSES_FICHEIRO, JSON.stringify(l, null, 2));

// Hash DETERMINÍSTICO igual ao do servidor principal (server.mjs): o Render só
// conhece este hash — o código verdadeiro nunca sai deste Termux.
const GOLD_SAL = "URBANIX-GOLD-v1";
const goldHash = (code) => {
  const t = `${GOLD_SAL}:${String(code).trim().toUpperCase()}`;
  let h1 = 5381, h2 = 52711;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); h1 = (((h1 << 5) + h1) ^ c) >>> 0; h2 = ((h2 * 33) ^ c) >>> 0; }
  return `${h1.toString(36)}${h2.toString(36)}`;
};

// 🔄 9.9.9o: empurra a lista de passes (hashes) para todos os servidores principais já.
// Revogar/desbloquear chamam isto na hora — antes, a revogação só lá chegava com sincronização manual.
async function empurrarPasses(lista) {
  const servs = String(CFG.servPrincipal ?? "").split(/[\n,]+/).map((s) => s.trim().replace(/\/+$/, "")).filter((s) => /^https?:\/\/.+/.test(s)).slice(0, 8);
  const chave = String(CFG.chaveSync ?? "").trim();
  if (!servs.length || !chave) return 0;
  const passes = lista.map((x) => ({ h: goldHash(x.codigo), p: x.para, d: x.dispositivo ?? null, n: x.nome ?? null, at: x.ativadoEm ?? null, rev: x.revogado ?? null, dono: x.dono === true }));
  let bons = 0;
  await Promise.all(servs.map(async (serv) => {
    try { const r = await fetch(`${serv}/api/gold/sincronizar`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chave, acao: "enviar", passes }), signal: AbortSignal.timeout(10000) }); const o = await r.json().catch(() => ({})); if (o.ok) bons++; } catch { /* servidor em baixo: fica para a próxima sincronização */ }
  }));
  return bons;
}

const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sem 0/O/1/I/L
const pedaco = (r) => Array.from({ length: 4 }, () => ALFABETO[Math.floor(r() * ALFABETO.length)]).join("");
const novoCodigo = (r) => `GOLD-${pedaco(r)}-${pedaco(r)}`;

// ── tokens HMAC: {código, dispositivo, exp} — só o serviço os sabe assinar ──
const assina = (obj) => {
  const corpo = Buffer.from(JSON.stringify(obj)).toString("base64url");
  const mac = crypto.createHmac("sha256", CFG.segredoToken).update(corpo).digest("base64url");
  return `${corpo}.${mac}`;
};
// 9.9.9j — crachá que os SERVIDORES verificam: HMAC com o segredoUniversal (o mesmo
// instalado no pareamento) e payload {c: HASH do código, d: aparelho, exp}.
const assinaUniversal = (obj) => {
  const corpo = Buffer.from(JSON.stringify(obj)).toString("base64url");
  const mac = crypto.createHmac("sha256", CFG.segredoUniversal).update(corpo).digest("base64url");
  return `${corpo}.${mac}`;
};
const confere = (token) => {
  if (typeof token !== "string" || !token.includes(".")) return null;
  const [corpo, mac] = token.split(".");
  // 9.9.9o BUG FIX: os tokens do jogo são assinados com o segredo UNIVERSAL — o /checar
  // verificava só com o segredoToken e recusava tudo. Aceita os dois segredos.
  const macOk = (secret) => { try { const certo = crypto.createHmac("sha256", secret).update(corpo).digest("base64url"); return certo.length === mac.length && crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(certo)); } catch { return false; } };
  if (!macOk(CFG.segredoUniversal) && !macOk(CFG.segredoToken)) return null;
  try { const o = JSON.parse(Buffer.from(corpo, "base64url").toString()); return o.exp > Date.now() ? o : null; } catch { return null; }
};

const json = (res, code, obj) => { res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*" }); res.end(JSON.stringify(obj)); };
const lerCorpo = (req) => new Promise((r) => { let b = ""; req.on("data", (c) => { b += c; if (b.length > 1e5) req.destroy(); }); req.on("end", () => { try { r(JSON.parse(b || "{}")); } catch { r({}); } }); });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://${req.headers.host}`);
  const p = url.pathname;

  // páginas simples no browser
  if (req.method === "GET" && p === "/") {
    const html = fs.readFileSync(path.join(DIR, "admin.html"), "utf8");
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); res.end(html); return;
  }

  // ── VALIDAÇÃO PELO JOGO (pública, mas inútil sem um passe válido) ──
  // 9.9.9j: o jogo chama /api/gold/validar (antes só existia /validar → dava
  // "Senha de admin errada"). As duas rotas agora fazem o mesmo.
  if ((p === "/validar" || p === "/api/gold/validar") && req.method === "GET") {
    const codigo = (url.searchParams.get("codigo") ?? "").trim().toUpperCase();
    const dispositivo = (url.searchParams.get("dispositivo") ?? "").trim().slice(0, 64);
    const nome = (url.searchParams.get("nome") ?? "").trim().slice(0, 24);
    if (!/^GOLD-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(codigo)) return json(res, 200, { ok: false, erro: "Formato de código inválido." });
    if (!dispositivo) return json(res, 200, { ok: false, erro: "Falta o identificador do aparelho." });
    const lista = lerPasses();
    const passe = lista.find((x) => x.codigo === codigo);
    if (!passe) return json(res, 200, { ok: false, erro: "Passe desconhecido. Confirma com o criador do jogo." });
    if (passe.revogado) return json(res, 200, { ok: false, erro: "Este passe foi revogado." });
    // validação ÚNICA: o passe fica preso ao primeiro aparelho que o ativar
    if (!passe.dispositivo) { passe.dispositivo = dispositivo; passe.nome = nome; passe.ativadoEm = new Date().toISOString().slice(0, 16); guardarPasses(lista); }
    else if (passe.dispositivo !== dispositivo) return json(res, 200, { ok: false, erro: "Este passe já está ligado a outro aparelho. Pede ao criador do jogo para o desbloquear." });
    const exp = Date.now() + (Number(CFG.diasValidadeToken) || 7) * 864e5;
    return json(res, 200, { ok: true, para: passe.nome || passe.para, dono: passe.dono === true, exp, token: assinaUniversal({ c: goldHash(codigo), d: dispositivo, exp, dono: passe.dono === true, n: (passe.nome || passe.para || "").slice(0, 24) }) });
  }

  if ((p === "/checar" || p === "/api/gold/checar") && req.method === "GET") {
    const o = confere(url.searchParams.get("token") ?? "");
    if (!o) return json(res, 200, { ok: false, erro: "Token inválido ou expirado." });
    // 9.9.9o: no token universal, o.c é o HASH do código (não o código) — procura dos dois modos
    const passe = lerPasses().find((x) => x.codigo === o.c || goldHash(x.codigo) === o.c);
    if (!passe || passe.revogado) return json(res, 200, { ok: false, erro: "Passe revogado." });
    if (passe.dispositivo !== o.d) return json(res, 200, { ok: false, erro: "Aparelho diferente." });
    return json(res, 200, { ok: true, para: passe.para, dono: passe.dono === true, exp: o.exp });
  }

  if (p === "/ping") return json(res, 200, { ok: true, servico: "KeyServ Urbanix", dono: "Eddypix600_" });

  // ── ADMIN (com senha) ──
  const corpo = req.method === "POST" ? await lerCorpo(req) : {};
  if (corpo.pass !== CFG.senhaAdmin) return json(res, 403, { ok: false, erro: "Senha de admin errada." });

  if (p === "/admin/gerar") {
    const nome = String(corpo.nome ?? "").trim().slice(0, 40) || "sem nome";
    const qtd = Math.max(1, Math.min(20, Number(corpo.qtd) || 1));
    const dispositivos = Math.max(1, Math.min(5, Number(corpo.dispositivos) || 1));
    const lista = lerPasses(); const usados = new Set(lista.map((x) => x.codigo)); const novos = [];
    for (let i = 0; i < qtd; i++) {
      let c = novoCodigo(Math.random); while (usados.has(c)) c = novoCodigo(Math.random);
      const passe = { codigo: c, para: nome, criadoEm: new Date().toISOString().slice(0, 16), dispositivos, dispositivo: null, nome: null, ...(corpo.dono === true ? { dono: true } : {}) };
      lista.push(passe); novos.push(passe);
    }
    guardarPasses(lista);
    return json(res, 200, { ok: true, novos: novos.map((x) => ({ codigo: x.codigo, para: x.para, dono: x.dono === true })) });
  }

  if (p === "/admin/lista") return json(res, 200, { ok: true, passes: lerPasses() });

  if (p === "/admin/revogar") {
    const lista = lerPasses(); const passe = lista.find((x) => x.codigo === String(corpo.codigo ?? "").trim().toUpperCase());
    if (!passe) return json(res, 404, { ok: false, erro: "Código não existe." });
    passe.revogado = new Date().toISOString().slice(0, 16); guardarPasses(lista);
    const sincronizados = await empurrarPasses(lista);
    console.log(`🚫 Passe revogado: ${passe.codigo} (propagado para ${sincronizados} servidor(es) principais)`);
    return json(res, 200, { ok: true, sincronizados });
  }

  if (p === "/admin/desbloquear") { // liga o passe a um novo aparelho
    const lista = lerPasses(); const passe = lista.find((x) => x.codigo === String(corpo.codigo ?? "").trim().toUpperCase());
    if (!passe) return json(res, 404, { ok: false, erro: "Código não existe." });
    passe.dispositivo = null; passe.nome = null; passe.ativadoEm = null; guardarPasses(lista);
    const sincronizados = await empurrarPasses(lista);
    return json(res, 200, { ok: true, sincronizados });
  }

  if (p === "/admin/config") {
    // Vários servidores principais: um endereço por linha (Render, VPS, Termux de amigo…)
    const linhas = String(corpo.servPrincipal ?? "").split(/[\n,]+/).map((s) => s.trim().replace(/\/+$/, "")).filter((s) => /^https?:\/\/.+/.test(s)).slice(0, 8);
    if (linhas.length) CFG.servPrincipal = linhas.join("\n");
    CFG.chaveSync = String(corpo.chaveSync ?? CFG.chaveSync ?? "").trim();
    fs.writeFileSync(CFG_FICHEIRO, JSON.stringify(CFG, null, 2));
    return json(res, 200, { ok: true });
  }
  if (p === "/admin/lerconfig") return json(res, 200, { ok: true, servPrincipal: CFG.servPrincipal ?? "", chaveSync: CFG.chaveSync ?? "" });

  // Sincroniza com o servidor principal (Render): o Render só recebe HASHES.
  // Pareia UM servidor principal com o código 👑 dos logs dele — instala a chave
  // de sincronização e o segredo universal. Depois disto, zero configuração lá.
  if (p === "/admin/parear") {
    const serv = String(corpo.serv ?? "").trim().replace(/\/+$/, "");
    const codigo = String(corpo.codigo ?? "").trim().toUpperCase();
    if (!/^https?:\/\/.+/.test(serv)) return json(res, 400, { ok: false, erro: "Endereço do servidor inválido." });
    if (!/^[A-Z2-9]{6}$/.test(codigo)) return json(res, 400, { ok: false, erro: "O código 👑 tem 6 caracteres (ex.: K7M2XQ)." });
    try {
      const r = await fetch(`${serv}/api/gold/parear`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ codigo, chaveSync: CFG.chaveSync, segredoToken: CFG.segredoUniversal }), signal: AbortSignal.timeout(15000) });
      const o = await r.json();
      if (!o.ok) return json(res, 200, { ok: false, erro: o.error ?? "O servidor recusou o pareamento." });
      return json(res, 200, { ok: true, pareadoEm: o.pareadoEm });
    } catch { return json(res, 200, { ok: false, erro: "Sem resposta do servidor — confirma o endereço/internet." }); }
  }

  if (p === "/admin/sincronizar") {
    // Todos os servidores principais de uma vez (um por linha)
    const servs = String(corpo.servPrincipal ?? CFG.servPrincipal ?? "").split(/[\n,]+/).map((s) => s.trim().replace(/\/+$/, "")).filter((s) => /^https?:\/\/.+/.test(s)).slice(0, 8);
    const chave = String(corpo.chaveSync ?? CFG.chaveSync ?? "").trim() || CFG.chaveSync;
    if (!servs.length) return json(res, 400, { ok: false, erro: "Endereço do servidor principal inválido." });
    if (!chave) return json(res, 400, { ok: false, erro: "Falta a chave de sincronização (GOLD_SYNC_KEY nos servidores)." });
    const acao = corpo.acao === "puxar" ? "puxar" : "enviar";
    const lista = lerPasses();
    const passes = lista.map((x) => ({ h: goldHash(x.codigo), p: x.para, d: x.dispositivo ?? null, n: x.nome ?? null, at: x.ativadoEm ?? null, rev: x.revogado ?? null, dono: x.dono === true }));
    const resultados = [];
    for (const serv of servs) {
      try {
        const r = await fetch(`${serv}/api/gold/sincronizar`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(acao === "puxar" ? { chave, acao } : { chave, acao, passes }), signal: AbortSignal.timeout(15000) });
        const o = await r.json();
        if (!o.ok) { resultados.push({ serv, ok: false, erro: o.error ?? "recusou" }); continue; }
        if (acao === "puxar") {
          let lig = 0, rev = 0;
          for (const rem of o.passes ?? []) {
            const local = lista.find((x) => goldHash(x.codigo) === rem.h); if (!local) continue;
            if (rem.d && !local.dispositivo) { local.dispositivo = rem.d; local.nome = rem.n; local.ativadoEm = rem.at; lig++; }
            if (rem.rev && !local.revogado) { local.revogado = rem.rev; rev++; }
          }
          resultados.push({ serv, ok: true, lig, rev });
        } else resultados.push({ serv, ok: true, total: o.total });
      } catch { resultados.push({ serv, ok: false, erro: "sem resposta (endereço/internet?)" }); }
    }
    if (acao === "puxar") guardarPasses(lista);
    const bons = resultados.filter((x) => x.ok).length;
    return json(res, 200, { ok: bons > 0, acao, resultados, falhas: resultados.length - bons });
  }

  // 🌐 REDE URBANIX: consulta TODOS os servidores, junta o mapa e distribui a todos.
  if (p === "/admin/rede-atualizar") {
    const servs = String(corpo.servPrincipal ?? CFG.servPrincipal ?? "").split(/[\n,]+/).map((s) => s.trim().replace(/\/+$/, "")).filter((s) => /^https?:\/\/.+/.test(s)).slice(0, 8);
    if (!servs.length) return json(res, 400, { ok: false, erro: "Sem endereços para consultar (guarda-os na secção sincronizar)." });
    let rede = { nos: [], atualizadoEm: null };
    try { rede = JSON.parse(fs.readFileSync(path.join(DIR, "rede.json"), "utf8")); } catch { /* primeira vez */ }
    const mapa = new Map((rede.nos ?? []).map((x) => [x.url, x]));
    const vivos = [];
    for (const serv of servs) {
      try {
        const o = await fetch(`${serv}/api/rede`, { signal: AbortSignal.timeout(9000) }).then((r) => r.json());
        if (o?.eu) { mapa.set(serv, { url: serv, nome: o.eu.nome || (o.eu.hostname ? `${o.eu.hostname}:${o.eu.porta}` : serv), jogadores: o.eu.jogadores ?? 0, servidores: o.eu.servidores ?? 0, versao: o.eu.versao ?? null, pareado: o.eu.pareado === true, visto: Date.now() }); vivos.push(serv); }
        for (const k of o?.rede ?? []) if (k?.url && !mapa.has(k.url)) mapa.set(k.url, { ...k, indireto: true });
      } catch { /* sem resposta: mantém o que se sabe */ }
    }
    const nos = [...mapa.values()].slice(0, 40);
    fs.writeFileSync(path.join(DIR, "rede.json"), JSON.stringify({ nos, atualizadoEm: Date.now() }, null, 2));
    let distribuido = 0;
    for (const serv of vivos) {
      try {
        const r = await fetch(`${serv}/api/rede/sincronizar`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chave: CFG.chaveSync, nos }), signal: AbortSignal.timeout(9000) }).then((r) => r.json());
        if (r.ok) distribuido++;
      } catch { /* segue */ }
    }
    return json(res, 200, { ok: true, vivos: vivos.length, consultados: servs.length, nos: nos.length, distribuido });
  }
  if (p === "/admin/rede") { try { return json(res, 200, { ok: true, ...JSON.parse(fs.readFileSync(path.join(DIR, "rede.json"), "utf8")) }); } catch { return json(res, 200, { ok: true, nos: [], atualizadoEm: null }); } }

  json(res, 404, { ok: false, erro: "Rota desconhecida." });
});

server.listen(Number(process.env.PORT) || CFG.porta, () => console.log(`👑 KeyServ Urbanix à escuta na porta ${Number(process.env.PORT) || CFG.porta} — painel: http://localhost:${Number(process.env.PORT) || CFG.porta}`));
