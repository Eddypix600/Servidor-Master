import{pollKey832,encodePoll832}from'./src/lib/poll832.mjs';
import{NET831,createWire831,packWire831,compactTraffic831,acceptsMove831}from'./src/lib/sync831.mjs';
import{normaliseVitals,meetupMet,meetupReward}from'./src/lib/social94.mjs';
import{mansionRequest83,mansionFlush83,mansionHasPass83}from'./mansion-server83.mjs';
import{businessStaff77,staffAssignments77,migrateStaff77}from'./business-staff77.mjs';
import PUBLIC_INTERIORS77 from'./src/lib/public-interiors77.json'with{type:'json'};
import{businessLayoutRequest,businessLocation,businessLayoutEconomyDelta}from'./business-layout77.mjs';
import PERSONAL_HOMES from'./src/lib/personal-homes77.json' with{type:'json'};
import{createPublicInteriorService}from'./public-interior-server.mjs';
import {HOME_EXTRAS,sanitizePlan,sanitizeSpatialPlacement} from './src/lib/home-design.mjs';
import {createRestaurantService} from './restaurant-server.mjs';
import {createTaxiTrip,boardTaxi,stepTaxiTrip,exitTaxi,cancelTaxi} from './src/lib/taxi-service.mjs';
import {trafficCenter,trafficHeading} from './src/lib/traffic-rules.mjs';
import {wardrobeRequest,wardrobeFlush} from './wardrobe-server.mjs';
import http from "node:http";
import {handlePhoneMedia} from './phone-media.mjs';
import { publishSports82,telecomRequest,phoneMediaReferenced,phoneMediaAllowed } from "./telecom-server.mjs";
import { createSportsService } from "./sports-server.mjs";
const WORLD_SEATS=JSON.parse(readFileSync(new URL('./src/lib/world-seats.json',import.meta.url),'utf8'));
const publicInteriorService=createPublicInteriorService({resolveLocation:(world,id)=>{const base=PUBLIC_INTERIORS77[id];if(!base?.lotId)return base;const own=state.lots.find(l=>l.world===world&&l.lotId===base.lotId);try{return businessLocation(base.lotId,own?.layout77??{});}catch{return base;}}});
const publicInteriorTimer=setInterval(()=>publicInteriorService.tick(.1),100);publicInteriorTimer.unref?.();
const restaurantService=createRestaurantService({interiors:publicInteriorService});
const restaurantTimer=setInterval(()=>restaurantService.tick(.1),100);restaurantTimer.unref?.();
const sportsService=createSportsService({getClock:world=>({day:1+(state.worldDays?.[world]??0),minute:worldMinute(world)}),publish:publishSports82});
const sportsTimer=setInterval(()=>sportsService.tick(.05),50);sportsTimer.unref?.();
import { promises as fs, readFileSync, createReadStream, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID, createHash, createHmac, timingSafeEqual } from "node:crypto";
import { hostname as osHostname } from "node:os";
import { bagAdd, bagFree, carriedFromProduct } from "./src/lib/backpack.mjs";
import { createOnlineEconomy, normalizeOnlineEconomy, onlineEconomySnapshot, applyOnlineTransaction, applyOnlineBankTx, reconcileOnlineEconomy, ONLINE_MAX_CASH, ONLINE_STARTING_CASH } from "./src/lib/online-economy.mjs";
import os from "node:os";
import zlib from "node:zlib";
import { createTrafficState, stepTraffic, snapshotTraffic, playerTrafficHit } from "./traffic.mjs";
import { websocketAccept, encodeWebSocketFrame, consumeWebSocketFrames, closeWebSocket } from "./realtime.mjs";
import { worldEnvironment } from "./environment.mjs";
import { startPermit, advancePermit, canBuyPlot } from "./bureaucracy-server.mjs";
import { visitCheck, INVITE_TTL_MS } from "./src/lib/housing-rules.mjs";
import { landPrice } from "./src/lib/land95.mjs"; // 9.5 — economia dos terrenos
import { marketList, marketUnlist, marketPurchase } from "./src/lib/lot-market95.mjs";
import { defaultEconomyDifficulty, sanitizeEconomyDifficulty, purchaseCost, earnedMoney } from "./src/lib/economy-difficulty.mjs";
import { corsAllowOrigin } from "./src/lib/cors-policy.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.CITY_DATA_DIR?path.resolve(process.env.CITY_DATA_DIR):path.join(ROOT, "data");
const DATA_FILE = path.join(DATA_DIR, "world.json"); // formato antigo (migrado automaticamente)
const SERVERS_DIR = path.join(DATA_DIR, "servers");
const MAX_SERVERS = Math.max(1, Math.min(200, Number(process.env.MAX_SERVERS || 12)));
const HOST_NAME = String(process.env.HOST_NAME || os.hostname() || "Anfitrião").replace(/[<>]/g, "").slice(0, 24);
const ID_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;
const ONLINE_MS = 15_000;
const AUTH_TIMEOUT_MS = 6_000;
const NPC_RADIUS10 = 900; // raio (x10) em que cada jogador recebe NPCs: 90 unidades
const DIST_DIR = path.join(ROOT, "dist");
const PORT = Math.max(1, Math.min(65535, Number(process.env.PORT || 3100)));
const HOST = process.env.HOST || "0.0.0.0";
const API_ONLY = process.argv.includes("--api-only");
const ONLINE_STARTING_CASH_CONFIG = Number.isSafeInteger(Number(process.env.CITY_ONLINE_STARTING_CASH)) ? Math.max(0, Math.min(ONLINE_MAX_CASH, Math.floor(Number(process.env.CITY_ONLINE_STARTING_CASH)))) : ONLINE_STARTING_CASH; // q72 (500)
const COLORS = ["#f43f5e", "#3b82f6", "#22c55e", "#eab308", "#a855f7", "#06b6d4", "#f97316", "#ec4899"];
const LOTS = JSON.parse(readFileSync(path.join(ROOT, "src", "lib", "lots.json"), "utf8")).map((l) => ({ id: l.id, city: l.city, name: l.name, x: l.x, z: l.z, price: l.kind === "plot" ? Math.max(10000, landPrice(l)) : l.price, income: l.income, kind: l.kind ?? null }));
const PLOT_BUILDS = JSON.parse(readFileSync(path.join(ROOT, "src", "lib", "plot-builds.json"), "utf8"));
const PLOT_MAX_LEVEL = 5;
// Revisão da lista de lotes: o cliente só recebe a lista completa quando mudou (poupa largura de banda e CPU).
let lotsRev = Date.now() % 1_000_000_000;
const PRODUCT_DATA = JSON.parse(readFileSync(path.join(ROOT, "src", "lib", "products.json"), "utf8"));
const CATALOG = PRODUCT_DATA.lots;
const EXCLUSIVE_HOME_IDS = PRODUCT_DATA.homeItems.map((i) => i.id);
const MAX_UNITS = 999;
const MAX_BUY = 20;
const catalogOf = (lotId) => CATALOG[lotId] ?? [];
const productOf = (lotId, productId) => catalogOf(lotId).find((p) => p.id === productId);
const priceBounds = (p) => ({ min: Math.max(1, Math.ceil(p.wholesale * 0.3)), max: Math.max(20, p.retail * 2, p.wholesale * 2) }); // 9.9.9j: teto retail*2
function goodsOf(entry) {
  if (!entry.goods || typeof entry.goods !== "object") entry.goods = {};
  return entry.goods;
}
function publicGoods(entry) {
  const out = {};
  for (const [id, g] of Object.entries(goodsOf(entry))) if (g && Number.isFinite(g.q) && Number.isFinite(g.p)) out[id] = { q: Math.max(0, Math.floor(g.q)), p: Math.max(1, Math.floor(g.p)) };
  return out;
}
const HEX = /^#[0-9a-fA-F]{6}$/;
function sanitizeLook(raw) {
  if (!raw || typeof raw !== "object") return null;
  const int = (v, max, d) => (Number.isInteger(v) && v >= 0 && v < max ? v : d);
  const hex = (v, d) => (typeof v === "string" && HEX.test(v) ? v : d);
  const gender = raw.gender === "f" ? "f" : "m";
  return {
    gender,
    shoulderWidth:int(raw.shoulderWidth,5,2),shoulderHeight:int(raw.shoulderHeight,5,2),bottomQuality:int(raw.bottomQuality,3,0),shoeQuality:int(raw.shoeQuality,3,0),hatQuality:int(raw.hatQuality,3,0),accessoryQuality:int(raw.accessoryQuality,3,0),height:int(raw.height,3,1),quality:int(raw.quality,3,0),
    shoeStyle:int(raw.shoeStyle,4,0),
    skin: int(raw.skin, 8, 6),
    hair: int(raw.hair, 6, gender === "f" ? 1 : 0),
    hairColor: hex(raw.hairColor, "#1b1b1b"),
    top: hex(raw.top, "#3b82f6"),
    accent: hex(raw.accent, "#f8fafc"),
    bottom: hex(raw.bottom, "#1e293b"),
    shoes: hex(raw.shoes, "#111827"),
    accessory: int(raw.accessory, 21, 0),
    accs: Array.isArray(raw.accs) ? raw.accs.filter((v) => Number.isInteger(v) && v > 0 && v < 21).slice(0, 6) : [],
    accQ: Array.isArray(raw.accQ) ? raw.accQ.slice(0, 21).map((v) => (v === 1 || v === 2 ? v : 0)) : [],
    outfit: int(raw.outfit, 23, 2),
    build: int(raw.build, 3, 1),
    legs: int(raw.legs, 4, gender === "f" ? 1 : 0),
    headwear: int(raw.headwear, 8, 0),
    hat: hex(raw.hat, "#111827"),
    armGap: int(raw.armGap, 5, 2),
    legGap: int(raw.legGap, 5, 2),
  };
}
const HOME_ITEMS = new Set(["plant", "lamp", "rug", "chair", "painting", "table", "bookshelf", "bed", "wardrobe", "sofa", "fridge", "shower", "tv", "computer", "console", ...EXCLUSIVE_HOME_IDS,...HOME_EXTRAS.map(i=>i.id)]);
const HOME_STYLES = new Set(["basic", "cozy", "modern", "neon"]);
const HOME_CAPACITY = [30, 36, 42, 48];

let state = { players: [], lots: [], chat: [], nextChatId: 1, worldDays: {}, worldClock: {} };
const servers = new Map(); // id -> { id, name, type, ownerName, ownerKey, maxPlayers, createdAt }
const ambs = new Map(); // "MUNDO|cidade" -> estado partilhado apenas dos NPCs
const trafficStates = new Map(); // "MUNDO|cidade" -> simulação de trânsito autoritativa no servidor
const dirtyWorlds = new Set();
const lastWritten = new Map();
let persistChain = Promise.resolve();

const serverDir = (id) => path.join(SERVERS_DIR, id);
const secretHash = (value) => createHash("sha256").update(String(value)).digest("hex");
function secretMatches(value, expectedHash) {
  if (typeof value !== "string" || !/^[a-f0-9]{64}$/.test(String(expectedHash ?? ""))) return false;
  const actual = Buffer.from(secretHash(value), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return timingSafeEqual(actual, expected);
}
function migratePlayerAuth(player) {
  if (!player || typeof player !== "object") return false;
  let migrated = false;
  if (typeof player.sessionTokenHash !== "string" && typeof player.sessionToken === "string" && player.sessionToken) {
    player.sessionTokenHash = secretHash(player.sessionToken); migrated = true;
  }
  if (Object.hasOwn(player, "sessionToken")) { delete player.sessionToken; migrated = true; }
  return migrated;
}
function playerTokenMatches(player, token) {
  if (!player?.sessionTokenHash && typeof player?.sessionToken === "string" && player.sessionToken) {
    player.sessionTokenHash = secretHash(player.sessionToken); delete player.sessionToken;
  }
  return secretMatches(token, player?.sessionTokenHash);
}
function cleanText(value, max) { return String(value ?? "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, max); }
function clampInt(value, min, max, fallback) { const n = Math.floor(Number(value)); return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback; }
async function readJson(file) {
  try { return JSON.parse(await fs.readFile(file, "utf8")); }
  catch (error) { if (error?.code !== "ENOENT") console.error("Ficheiro ilegível (ignorado):", file, error.message); return null; }
}
async function writeAtomic(file, text) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temporary = `${file}.tmp`;
  await fs.writeFile(temporary, text, "utf8");
  await fs.rename(temporary, file);
}

// ═══════ GOLD (9.9.9i) — passes individuais do criador Eddypix600_ ═══════
// O servidor principal (Render) guarda SÓ HASHES dos passes, nunca os códigos.
// A lista é sincronizada a partir do KeyServ privado do criador (Termux) usando
// a chave secreta GOLD_SYNC_KEY (variável de ambiente do Render).
const GOLD_FILE = path.join(ROOT, "gold-passes.json");
const GOLD_SAL = "URBANIX-GOLD-v1";
const GOLD_RARAS = new Set(["tubo", "circuito", "aura", "pulso", "prisma", "letreiro", "matrix", "tabefe", "coroa"]);
function goldHash(code) {
  const t = `${GOLD_SAL}:${String(code).trim().toUpperCase()}`;
  let h1 = 5381, h2 = 52711;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); h1 = (((h1 << 5) + h1) ^ c) >>> 0; h2 = ((h2 * 33) ^ c) >>> 0; }
  return `${h1.toString(36)}${h2.toString(36)}`;
}
let GOLD = null;
async function goldEstado() {
  if (GOLD) return GOLD;
  GOLD = (await readJson(GOLD_FILE)) || { passes: [], segredo: null, chaveSync: null, pareamento: null, pareadoEm: null };
  // Segredo dos tokens: se o criador definir GOLD_TOKEN_SECRET (IGUAL em todos os
  // servidores principais), um token assinado num servidor vale em TODOS — ativas
  // numa máquina, jogas GOLD em qualquer outra. Sem env, segredo local a este servidor.
  if (!GOLD.segredo) {
    GOLD.segredo = String(process.env.GOLD_TOKEN_SECRET || "").trim() || `${randomUUID()}${randomUUID()}`;
    await writeAtomic(GOLD_FILE, JSON.stringify(GOLD, null, 2));
  } else if (process.env.GOLD_TOKEN_SECRET && GOLD.segredo !== String(process.env.GOLD_TOKEN_SECRET).trim()) {
    GOLD.segredo = String(process.env.GOLD_TOKEN_SECRET).trim();
    await writeAtomic(GOLD_FILE, JSON.stringify(GOLD, null, 2));
  }
  return GOLD;
}
const goldAssina = (obj) => {
  const corpo = Buffer.from(JSON.stringify(obj)).toString("base64url");
  const mac = createHmac("sha256", GOLD.segredo).update(corpo).digest("base64url");
  return `${corpo}.${mac}`;
};
function goldConfere(token) {
  if (typeof token !== "string" || !token.includes(".")) return null;
  const [corpo, mac] = token.split(".");
  const certo = createHmac("sha256", GOLD.segredo).update(corpo).digest("base64url");
  try { if (!timingSafeEqual(Buffer.from(mac), Buffer.from(certo))) return null; } catch { return null; }
  try { const o = JSON.parse(Buffer.from(corpo, "base64url").toString()); return o.exp > Date.now() ? o : null; } catch { return null; }
}
async function goldValidarUrl(url) {
  const codigo = cleanText(url.searchParams.get("codigo") ?? "", 24).toUpperCase();
  const dispositivo = cleanText(url.searchParams.get("dispositivo") ?? "", 64);
  const nome = cleanText(url.searchParams.get("nome") ?? "", 24);
  if (!/^GOLD-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(codigo)) return { ok: false, erro: "Formato de código inválido." };
  if (!dispositivo) return { ok: false, erro: "Falta o identificador do aparelho." };
  const g = await goldEstado();
  const h = goldHash(codigo);
  const passe = g.passes.find((x) => x.h === h);
  if (!passe) return { ok: false, erro: "Passe desconhecido. Confirma com o criador do jogo." };
  if (passe.rev) return { ok: false, erro: "Este passe foi revogado." };
  if (!passe.d) { passe.d = dispositivo; passe.n = nome; passe.at = new Date().toISOString().slice(0, 16); await writeAtomic(GOLD_FILE, JSON.stringify(g, null, 2)); }
  else if (passe.d !== dispositivo) return { ok: false, erro: "Este passe já está ligado a outro aparelho. Pede ao criador do jogo para o desbloquear." };
  const exp = Date.now() + 7 * 864e5;
  return { ok: true, para: passe.n || passe.p || "GOLD", dono: passe.dono === true, exp, token: goldAssina({ c: h, d: dispositivo, exp }) };
}
/** Se o passe nunca ativou NESTE servidor, adota o aparelho que o token traz
 *  (o token só pode ter sido assinado com o segredo do criador — é de confiança). */
async function goldAdotaSeLivre(passe, d, n) {
  if (passe && !passe.d && d) { passe.d = d; if (n && !passe.n) passe.n = n; await writeAtomic(GOLD_FILE, JSON.stringify(GOLD, null, 2)); }
}
async function goldChecarUrl(url) {
  const g = await goldEstado();
  const o = goldConfere(url.searchParams.get("token") ?? "");
  if (!o) return { ok: false, erro: "Token inválido ou expirado." };
  const passe = g.passes.find((x) => x.h === o.c);
  if (!passe || passe.rev) return { ok: false, erro: "Passe revogado." };
  await goldAdotaSeLivre(passe, o.d, passe.n);
  if (passe.d !== o.d) return { ok: false, erro: "Aparelho diferente." };
  return { ok: true, para: passe.n || passe.p || "GOLD", exp: o.exp };
}
/** Verifica o token GOLD trazido no join; devolve o passe válido ou null. */
async function goldValidaJoin(body) {
  const g = await goldEstado();
  const o = goldConfere(String(body.goldToken ?? ""));
  if (!o) return null;
  const dispositivo = cleanText(String(body.goldDevice ?? ""), 64);
  if (!dispositivo || o.d !== dispositivo) return null;
  let passe = g.passes.find((x) => x.h === o.c);
  if (passe && passe.rev) return null;
  // 9.9.9j ADOÇÃO UNIVERSAL: se este servidor ainda não conhece o passe mas o
  // crachá foi assinado pelo segredo universal (só o KeyServ do criador o tem),
  // o servidor passa a conhecê-lo sozinho — GOLD/DONO funciona em qualquer
  // servidor pareado sem ter de "Enviar passes" para cada um.
  if (!passe && (GOLD.pareadoEm || process.env.GOLD_SYNC_KEY)) {
    passe = { h: o.c, p: cleanText(String(o.n ?? ""), 24) || "GOLD", d: dispositivo, n: cleanText(String(body.name ?? o.n ?? ""), 24) || "GOLD", at: new Date().toISOString().slice(0, 16), rev: null, dono: o.dono === true };
    g.passes.push(passe);
    await writeAtomic(GOLD_FILE, JSON.stringify(g, null, 2));
    console.log(`👑 Passe GOLD adotado da rede: ${passe.p}${passe.dono ? " (👑 DONO)" : ""} (aparelho ${dispositivo})`);
  }
  if (!passe) return null;
  await goldAdotaSeLivre(passe, dispositivo);
  return passe.d === dispositivo ? passe : null;
}
/** Look com GOLD preservado — só chamada quando goldValidaJoin passou.
 *  dono: só passa se o passe foi criado pelo criador PARA ELE (dono === true). */
function sanitizeLookGold(raw, passe) {
  const base = sanitizeLook(raw);
  if (!base || !raw) return base;
  const hex = (v, d) => (typeof v === "string" && HEX.test(v) ? v : d);
  if (raw.gold) base.gold = true;
  if (raw.dono === true && passe?.dono === true) base.dono = true;
  if (typeof raw.rare === "string" && GOLD_RARAS.has(raw.rare)) base.rare = raw.rare;
  if (raw.rare) base.rareCor = hex(raw.rareCor, "#facc15");
  return base;
}
// ═══════ fim GOLD ═══════

// ═══════ REDE URBANIX — servidores que se conhecem entre si (9.9.9j) ═══════
// O KeyServ do criador consulta todos os servidores (GET /api/rede), junta o
// mapa e distribui-o a todos (POST /api/rede/sincronizar). Assim cada servidor
// fica a conhecer todos os outros — quem corre num servidor vê a rede inteira.
const REDE_FILE = path.join(ROOT, "rede-cache.json");
let REDE = null;
async function redeEstado() {
  if (REDE) return REDE;
  REDE = (await readJson(REDE_FILE)) || { conhecidos: [], atualizadoEm: null };
  return REDE;
}
function redeEu() {
  const worlds = [...servers.keys()];
  const jogadores = worlds.reduce((acc, w) => acc + onlineCount(w), 0);
  return { hostname: HOST === "0.0.0.0" ? osHostname() : HOST, porta: PORT, nome: SERVER_CFG?.nome || null, jogadores, servidores: worlds.length, versao: "9.9.9j", pareado: !!(GOLD?.pareadoEm || process.env.GOLD_SYNC_KEY) };
}
// ═══════ fim REDE ═══════

// ═══════ CONFIGURAÇÃO LOCAL do servidor (9.9.9j) ═══════
// Quem monta o servidor na própria máquina ajusta tudo em /admin-local ANTES
// de pôr online. Sem config, o arranque cria um PIN (aparece nos logs) e
// pedidos feitos DA PRÓPRIA máquina (localhost) não precisam de PIN.
const SERVER_CFG_FILE = path.join(ROOT, "server-config.json");
let SERVER_CFG = null;
async function serverCfg() {
  if (SERVER_CFG) return SERVER_CFG;
  SERVER_CFG = (await readJson(SERVER_CFG_FILE)) || {};
  if (!SERVER_CFG.pin) {
    SERVER_CFG.pin = Array.from({ length: 6 }, () => "23456789ABCDEFGHJKMNPQRSTUVWXYZ"[Math.floor(Math.random() * 31)]).join("");
    await writeAtomic(SERVER_CFG_FILE, JSON.stringify(SERVER_CFG, null, 2));
    console.log(`🔧 Configuração local: http://localhost:${PORT}/admin-local — PIN: ${SERVER_CFG.pin}`);
  }
  return SERVER_CFG;
}
const exigirRedeAtivo = (cfg) => process.env.REDE_EXIGIDA === "1" || cfg?.exigirRede === true;

const ADMIN_LOCAL_HTML = `<!DOCTYPE html><html lang="pt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Configuração · Urbanix</title><style>
:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;background:linear-gradient(180deg,#0b1c2d,#050c16);color:#e2e8f0;min-height:100vh}
main{max-width:560px;margin:0 auto;padding:24px 16px 48px}h1{font-size:18px;letter-spacing:.1em;margin:0 0 4px}
.card{background:#0d1a2bcc;border:1px solid #ffffff1a;border-radius:16px;padding:16px;margin:14px 0}
label{display:block;font-size:10px;font-weight:700;text-transform:uppercase;color:#cbd5e1;margin:10px 0 4px}
input,select{width:100%;background:#00000066;border:1px solid #ffffff2a;border-radius:10px;padding:10px 12px;color:#fff;font-size:14px}
button{border:0;border-radius:10px;padding:10px 16px;font-weight:800;cursor:pointer;background:#facc15;color:#111;width:100%;margin-top:12px}
.mini{background:#334155;color:#e2e8f0;font-size:12px;padding:6px 10px;width:auto}
.k{font-family:ui-monospace,monospace;background:#00000055;border:1px dashed #facc1566;border-radius:10px;padding:10px;color:#fde68a;font-size:16px;text-align:center;letter-spacing:.3em}
.msg{margin-top:10px;font-size:12px;font-weight:700;min-height:16px}.ok{color:#86efac}.err{color:#fca5a5}
small{color:#94a3b8}</style></head><body><main>
<h1>⚙️ URBANIX · SERVIDOR</h1><small>Ajustes locais antes de pôr online. Mudanças de porta exigem reiniciar.</small>
<div class="card"><h3>👑 GOLD</h3><div id="estado">…</div>
<div class="k" id="cod" style="display:none"></div><small id="codDica" style="display:none">Código de pareamento (logs). Pareia no painel do criador (Termux).</small></div>
<div class="card"><h3>⚙️ Definições</h3>
<label>Nome deste anfitrião (aparece na rede)</label><input id="nome" placeholder="ex.: Servidor Luanda">
<label>Exigir rede do criador? (sem sync há 30 min → recusa entradas, sem modo offline)</label>
<select id="exigir"><option value="">Não — funciona sempre (recomendado)</option><option value="1">Sim — só quando ligado à rede</option></select>
<label>PIN de admin (deixa vazio se estás nesta máquina)</label><input id="pin" type="password" placeholder="PIN dos logs">
<button onclick="guardar()">💾 Guardar</button><div class="msg" id="msg"></div>
<small id="reinicia" style="display:none">⚠️ Reinicia o servidor para aplicar a porta/nome no arranque.</small></div>
<div class="card"><h3>🌐 Rede Urbanix</h3><div id="rede">…</div><button class="mini" onclick="location.reload()">Atualizar</button></div>
</main><script>
const $=(i)=>document.getElementById(i);const j=(u)=>fetch(u).then(r=>r.json());
async function p(caminho,corpo){const r=await fetch(caminho,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(corpo)});return r.json().catch(()=>({ok:false,erro:"sem resposta"}));}
j("/admin-local/estado").then(e=>{ if(e.pinNecessario && !e.autenticado){ document.body.innerHTML="<main><h1>🔒</h1><div class='card'><label>PIN de admin (estás noutra máquina)</label><input id='p' type='password'><button onclick='sessionStorage.setItem("pin",document.getElementById("p").value);location.reload()'>Entrar</button></div></main>"; return;}
 $("estado").innerHTML=e.pareado?"<b style='color:#86efac'>✅ Pareado com o criador — passes GOLD ativos</b>":"<b style='color:#fca5a5'>❌ Sem pareamento — GOLD inativo</b>";
 if(e.codigo){$("cod").style.display="block";$("cod").textContent=e.codigo;$("codDica").style.display="block";}
 $("nome").value=e.nome??"";$("exigir").value=e.exigirRede?"1":"";
 $("rede").innerHTML=e.rede?("Nós conhecidos: <b>"+e.rede.nos+"</b>"+(e.rede.atualizadoHaMin!=null?(" · mapa de há "+e.rede.atualizadoHaMin+" min"):" · ainda sem mapa (espera o criador sincronizar)")):"—";
});
async function guardar(){const m=$("msg");m.className="msg";m.textContent="… a guardar …";
 const r=await p("/admin-local/guardar",{pin:sessionStorage.getItem("pin")??$("pin").value,nome:$("nome").value.trim(),exigirRede:$("exigir").value==="1"});
 if(!r.ok){m.className="msg err";m.textContent="❌ "+(r.error??"erro");return;}
 m.className="msg ok";m.textContent="✅ Guardado.";if(r.reinicia)$("reinicia").style.display="block";}
</script></body></html>`;

const eLocal = (req) => { const ip = String(req.socket?.remoteAddress ?? ""); return ip === "127.0.0.1" || ip === "::1" || ip === "::ffff:127.0.0.1"; };
async function adminLocalAutorizado(req, pin) {
  if (eLocal(req)) return true;
  const cfg = await serverCfg();
  return typeof pin === "string" && pin.length > 0 && pin === cfg.pin;
}
// ═══════ fim CONFIG LOCAL ═══════
function normalizeMeta(id, raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  return {
    id, name: cleanText(r.name, 24) || `Servidor ${id}`, type: r.type === "public" ? "public" : "private",
    ownerName: cleanText(r.ownerName, 16) || "Cidadão", ownerKey: typeof r.ownerKey === "string" ? r.ownerKey : "",
    // Legacy worlds without a profile migrate to the default ×5 profile, without changing player balances.
    economyDifficulty: sanitizeEconomyDifficulty(r.economyDifficulty ?? defaultEconomyDifficulty()),
    maxPlayers: clampInt(r.maxPlayers, 2, 16, 8), createdAt: Number.isFinite(r.createdAt) ? r.createdAt : Date.now(),
  };
}
const onlineCount = (world) => { const since = Date.now() - ONLINE_MS; let n = 0; for (const p of state.players) if (p.world === world && p.lastSeen > since) n++; return n; };
const publicMeta = (m) => ({ id: m.id, name: m.name, type: m.type, max: m.maxPlayers, players: onlineCount(m.id), owner: m.ownerName, createdAt: m.createdAt });

async function loadWorldFiles(id) {
  const dir = serverDir(id);
  const w = await readJson(path.join(dir, "world.json"));
  if (w) {
    for (const lot of Array.isArray(w.lots) ? w.lots : []) state.lots.push({ ...lot, world: id });
    if (Number.isFinite(w.worldDay)) state.worldDays[id] = w.worldDay;
    // o relógio recomeça a contar a partir do arranque (senão ficava sempre "fim do dia" depois de reiniciar)
    if (w.worldClock && Number.isFinite(w.worldClock.minute)) state.worldClock[id] = { minute: w.worldClock.minute, ts: Date.now() };
  }
  const c = await readJson(path.join(dir, "chat.json"));
  if (c) {
    for (const entry of Array.isArray(c.chat) ? c.chat.slice(-300) : []) state.chat.push({ ...entry, world: id });
    if (Number.isSafeInteger(c.nextChatId)) state.nextChatId = Math.max(state.nextChatId, c.nextChatId);
  }
  let files = [];
  try { files = await fs.readdir(path.join(dir, "players")); } catch { /* sem jogadores ainda */ }
  for (const f of files) {
    if (!f.endsWith(".json") || f.endsWith(".save.json")) continue;
    const p = await readJson(path.join(dir, "players", f));
    if (p && typeof p.id === "string" && (typeof p.sessionToken === "string" || typeof p.sessionTokenHash === "string")) { if (migratePlayerAuth(p)) dirtyWorlds.add(id); state.players.push({ ...p, world: id, lastSeen: Number(p.lastSeen) || 0, lastChatAt: 0, data: p.data && typeof p.data === "object" ? p.data : {} }); }
  }
}

async function loadState() {
  let dirs = [];
  try { dirs = (await fs.readdir(SERVERS_DIR, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name); } catch { /* primeira execução */ }
  for (const id of dirs) {
    if (!SAFE_ID.test(id)) continue;
    const meta = await readJson(path.join(serverDir(id), "meta.json"));
    if (!meta) continue;
    servers.set(id, normalizeMeta(id, meta));
    await loadWorldFiles(id);
  }
  // Migração: o formato antigo guardava todos os mundos em data/world.json
  const legacy = await readJson(DATA_FILE);
  if (legacy && typeof legacy === "object") {
    const legacyPlayers = Array.isArray(legacy.players) ? legacy.players : [];
    const legacyLots = Array.isArray(legacy.lots) ? legacy.lots : [];
    const legacyChat = Array.isArray(legacy.chat) ? legacy.chat : [];
    const canonicalLegacyId = (value) => {
      const id = String(value ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
      return /^[A-Z0-9]{1,12}$/.test(id) ? id : "";
    };
    const serverRecords = new Map();
    const rawServers = legacy.servers ?? legacy.worlds;
    if (Array.isArray(rawServers)) {
      for (const record of rawServers) {
        const id = canonicalLegacyId(record?.id ?? record?.world ?? record?.code);
        if (id) serverRecords.set(id, record?.meta && typeof record.meta === "object" ? record.meta : record);
      }
    } else if (rawServers && typeof rawServers === "object") {
      for (const [key, record] of Object.entries(rawServers)) {
        const id = canonicalLegacyId(record?.id ?? record?.world ?? key);
        if (id) serverRecords.set(id, record?.meta && typeof record.meta === "object" ? record.meta : record);
      }
    }
    const rawIds = [
      ...legacyPlayers.map((p) => p?.world), ...legacyLots.map((l) => l?.world), ...legacyChat.map((c) => c?.world),
      ...Object.keys(legacy.worldDays ?? {}), ...Object.keys(legacy.worldClock ?? {}), ...serverRecords.keys(),
    ];
    const ids = new Set(rawIds.map(canonicalLegacyId).filter(Boolean));
    for (const id of ids) {
      if (servers.has(id)) continue;
      const savedMeta = serverRecords.get(id);
      const fallbackMeta = { name: id === "PUBLICO" ? "Mundo público" : `Mundo ${id}`, type: id === "PUBLICO" ? "public" : "private", maxPlayers: 16, ownerName: "Anfitrião" };
      servers.set(id, normalizeMeta(id, { ...fallbackMeta, ...(savedMeta && typeof savedMeta === "object" ? savedMeta : {}) }));
      for (const player of legacyPlayers.filter((p) => canonicalLegacyId(p?.world) === id)) { migratePlayerAuth(player); state.players.push({ ...player, world: id }); }
      state.lots.push(...legacyLots.filter((l) => canonicalLegacyId(l?.world) === id).map((l) => ({ ...l, world: id })));
      state.chat.push(...legacyChat.filter((c) => canonicalLegacyId(c?.world) === id).slice(-300).map((c) => ({ ...c, world: id })));
      const day = legacy.worldDays?.[id] ?? Object.entries(legacy.worldDays ?? {}).find(([key]) => canonicalLegacyId(key) === id)?.[1];
      const clock = legacy.worldClock?.[id] ?? Object.entries(legacy.worldClock ?? {}).find(([key]) => canonicalLegacyId(key) === id)?.[1];
      if (day !== undefined && Number.isFinite(Number(day))) state.worldDays[id] = Number(day);
      if (clock && Number.isFinite(Number(clock.minute))) state.worldClock[id] = { minute: Number(clock.minute), ts: Date.now() };
      dirtyWorlds.add(id);
    }
    if (Number.isSafeInteger(legacy.nextChatId)) state.nextChatId = Math.max(state.nextChatId, legacy.nextChatId);
    if (ids.size > 0) console.log(`Migrados ${ids.size} mundo(s) antigos para data/servers/.`);
    await persist();
    // O arquivo legado também pode conter segredos: arquiva apenas após remover tokens em claro.
    let legacyAuthMigrated = false;
    for (const player of legacyPlayers) legacyAuthMigrated = migratePlayerAuth(player) || legacyAuthMigrated;
    if (legacyAuthMigrated) await writeAtomic(DATA_FILE, JSON.stringify(legacy));
    try { await fs.rename(DATA_FILE, `${DATA_FILE}.migrado`); } catch { /* ignore */ }
  }
  state.chat = state.chat.slice(-500);
  if (dirtyWorlds.size) await persist();
}

// Só reescreve os ficheiros que realmente mudaram (poupa bateria e flash do telemóvel).
const playerKey = (p) => JSON.stringify([p.id, p.sessionTokenHash, p.name, p.color, p.look ?? null, p.data ?? {}]);
async function flushWorld(id) {
  const meta = servers.get(id);
  if (!meta) return;
  const dir = serverDir(id); const jobs = [];
  const put = (file, key, text) => {
    if (lastWritten.get(file) === key) return;
    lastWritten.set(file, key);
    jobs.push(writeAtomic(file, text).catch((error) => { lastWritten.delete(file); console.error("Falha ao gravar", file, error.message); }));
  };
  const metaText = JSON.stringify(meta); put(path.join(dir, "meta.json"), metaText, metaText);
  const worldText = JSON.stringify({ lots: state.lots.filter((l) => l.world === id), worldDay: state.worldDays?.[id] ?? 0, worldClock: state.worldClock?.[id] ?? null });
  put(path.join(dir, "world.json"), worldText, worldText);
  const chatText = JSON.stringify({ nextChatId: state.nextChatId, chat: state.chat.filter((c) => c.world === id).slice(-300) });
  put(path.join(dir, "chat.json"), chatText, chatText);
  for (const p of state.players) {
    if (p.world !== id || !SAFE_ID.test(p.id)) continue;
    put(path.join(dir, "players", `${p.id}.json`), playerKey(p), JSON.stringify({ id: p.id, sessionTokenHash: p.sessionTokenHash, expiresAt: p.expiresAt ?? 0, world: id, name: p.name, color: p.color, look: p.look ?? null, data: p.data ?? {}, lastSeen: p.lastSeen, x: p.x, z: p.z, city: p.city }));
  }
  await Promise.all(jobs);
}
function persist(world) {
  if (world) dirtyWorlds.add(world);
  persistChain = persistChain.catch(() => {}).then(async () => {
    const ids = [...dirtyWorlds]; dirtyWorlds.clear();
    for (const id of ids) await flushWorld(id);
  });
  return persistChain;
}
// Gravação adiada: a posição (várias vezes por segundo) não vai a disco; o resto é escrito no máximo 1x a cada 2 s e ao terminar.
let persistTimer = null;
function persistSoon(world) {
  if (world) dirtyWorlds.add(world);
  if (persistTimer) return;
  persistTimer = setTimeout(() => { persistTimer = null; persist().catch(() => {}); }, 2000);
}
async function flushPersist() { await sportsService.flush().catch(()=>{}); if (persistTimer) { clearTimeout(persistTimer); persistTimer = null; } try { await persist(); } catch { /* ignore */ } }
// Jogadores inativos saem da memória (o ficheiro fica em disco e volta a ser carregado quando entram de novo).
function pruneState() {
  const cutoff = Date.now() - 3 * 24 * 3600 * 1000; const owners = new Set(state.lots.map((l) => l.ownerId));
  const before = state.players.length;
  state.players = state.players.filter((p) => p.lastSeen > cutoff || owners.has(p.id) || (Array.isArray(p.data?.friendIds) && p.data.friendIds.length > 0));
  for (const [key, a] of ambs) if (!state.players.some((p) => p.id === a.auth)) ambs.delete(key);
  return before - state.players.length;
}
setInterval(() => { pruneState(); }, 10 * 60 * 1000).unref();
for (const sig of ["SIGINT", "SIGTERM"]) process.once(sig, () => { for (const id of servers.keys()) dirtyWorlds.add(id); clearInterval(restaurantTimer);clearInterval(publicInteriorTimer);Promise.all([flushPersist(),restaurantService.flush()]).finally(() => process.exit(0)); });

const playerSavePath = (world, id) => path.join(serverDir(world), "players", `${id}.save.json`);
async function loadPlayerSave(world, id) {
  if (!SAFE_ID.test(id)) return null;
  const blob = await readJson(playerSavePath(world, id));
  return blob && typeof blob === "object" && blob.save && typeof blob.save === "object" ? { savedAt: Number(blob.savedAt) || 0, save: blob.save } : null;
}
function newServerId() {
  for (let attempt = 0; attempt < 50; attempt++) {
    let id = ""; for (let i = 0; i < 6; i++) id += ID_ALPHABET[Math.floor(Math.random() * ID_ALPHABET.length)];
    if (!servers.has(id)) return id;
  }
  return null;
}
const createRate = new Map();
const realtimePeers = new Set();

// Apenas os NPCs usam uma autoridade cliente; o trânsito é simulado no processo Node do servidor.
const clampN = (v) => Math.max(-100000, Math.min(100000, Math.round(safeNumber(v, 0))));
function sanitizeAmb(raw) {
  if (!raw || typeof raw !== "object") return null;
  const n = [];
  for (const e of Array.isArray(raw.n) ? raw.n.slice(0, 150) : []) {
    if (!Array.isArray(e)) continue;
    const id = String(e[0] ?? "").slice(0, 24); if (!id) continue;
    n.push([id, clampN(e[1]), clampN(e[2]), clampN(e[3]), clampN(e[4]) & 7, typeof e[5] === "string" ? e[5].slice(0, 40) : ""]);
  }
  // O cliente já não pode publicar nem substituir posições do trânsito.
  return { n };
}
function nearNpcs(list, me) {
  const mx = me.x * 10, mz = me.z * 10, r2 = NPC_RADIUS10 * NPC_RADIUS10;
  return list.filter((e) => (e[4] & 1) === 0 && (e[1] - mx) ** 2 + (e[2] - mz) ** 2 < r2);
}

function cleanWorld(value) {
  return String(value ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
}
function cleanName(value) {
  return String(value ?? "").trim().replace(/[<>]/g, "").slice(0, 16) || "Cidadão";
}
function sanitizeCar(c) {
  if (!c || typeof c !== "object") return null;
  const m = String(c.m ?? "");
  if (!/^[a-z]{3,10}$/.test(m)) return null;
  return { m, c: Math.max(0, Math.min(0xffffff, Math.floor(safeNumber(c.c, 0xef4444)))), x: Math.max(-198, Math.min(198, safeNumber(c.x, 0))), z: Math.max(-198, Math.min(198, safeNumber(c.z, 0))), ry: safeNumber(c.ry, 0), d: c.d ? 1 : 0, n: Math.max(0, Math.min(3, Math.floor(safeNumber(c.n, 0)))) };
}

function safeNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function trafficKey(world, city) { return `${world}|${city}`; }
function getTrafficState(world, city) {
  const key = trafficKey(world, city);
  let traffic = trafficStates.get(key);
  if (!traffic) {
    traffic = createTrafficState(city, Date.now());
    trafficStates.set(key, traffic);
  }
  return traffic;
}
function trafficObstacles(world, city) {
  const fresh = Date.now() - ONLINE_MS;
  const boxes=state.players.filter(p=>p.world===world&&(p.city??'caos')===city&&p.lastSeen>fresh&&p.taxiTrip?.state!=='riding'&&!p.ride&&!p.indoors&&!p.insideHome).map(p=>{
    if(p.car?.d===1){const ry=safeNumber(p.car.ry,p.ry),sn=Math.abs(Math.sin(ry)),cn=Math.abs(Math.cos(ry));return {x:p.car.x,z:p.car.z,hx:sn*2.3+cn*1.1,hz:cn*2.3+sn*1.1};}
    return {x:p.x,z:p.z,hx:.65,hz:.65,pedestrian:true};
  });
  return boxes.concat(state.players.filter(p=>p.world===world&&(p.city??'caos')===city&&p.taxiTrip&&['arriving','waiting','riding'].includes(p.taxiTrip.state)&&p.lastSeen>fresh).map(p=>({x:p.taxiTrip.x,z:p.taxiTrip.z,hx:1.5,hz:1.5})));
}
const trafficTimer = setInterval(() => {
  const now = Date.now();
  const fresh = now - ONLINE_MS;
  for (const [key, traffic] of trafficStates) {
    const split = key.indexOf("|");
    const world = key.slice(0, split), city = key.slice(split + 1);
    const active = state.players.some((p) => p.world === world && (p.city ?? "caos") === city && p.lastSeen > fresh);
    if (!active) { traffic.lastStepAt = now; continue; }
    let remaining = Math.min(0.2, Math.max(0, (now - traffic.lastStepAt) / 1000));
    const lead=state.players.find(p=>p.world===world&&(p.city??'caos')===city&&p.lastSeen>fresh);const cal=playerData(lead);traffic.calendar={day:(state.worldDays?.[world]??0)+1,minute:worldMinute(world)};
    const obstacles = trafficObstacles(world, city);
    while (remaining > 0.0001) {
      const step = Math.min(0.05, remaining);
      stepTraffic(traffic, step, obstacles, now / 1000);
      remaining -= step;
    }
    for(const p of state.players)if(p.world===world&&(p.city??'caos')===city&&p.lastSeen>fresh&&p.taxiTrip){const t=p.taxiTrip;const obstacles=traffic.cars.filter(c=>c.enabled!==false).map(c=>{const p=trafficCenter(c),h=trafficHeading(c),v=c.v??0;return {x:p.x,z:p.z,vx:v*Math.sin(h),vz:v*Math.cos(h)};});for(const o of state.players)if(o!==p&&o.world===world&&(o.city??'caos')===city&&o.lastSeen>fresh&&o.taxiTrip&&['arriving','waiting','riding'].includes(o.taxiTrip.state))obstacles.push({x:o.taxiTrip.x,z:o.taxiTrip.z});stepTaxiTrip(t,.033,now/1000,obstacles);if(t.state==='riding'){p.x=t.x;p.z=t.z;p.ry=t.ry;}else if(t.state==='complete'&&!t.delivered){p.x=t.dropoff.walk.x;p.z=t.dropoff.walk.z;t.delivered=true;}else if(t.state==='dropped'&&!t.delivered){const e=t.exit??{x:t.x,z:t.z};p.x=e.x;p.z=e.z;t.delivered=true;}}
    traffic.lastStepAt = now;
  }
}, 1000 / 30);
trafficTimer.unref?.();
function sanitizeHome(input) {
  const raw = input && typeof input === "object" ? input : {};
  const expansion = Math.max(0, Math.min(3, Math.floor(safeNumber(raw.expansion, 0))));
  const capacity = HOME_CAPACITY[expansion];
  const used = new Set();
  const layout = Array.isArray(raw.layout) ? raw.layout.slice(0, capacity+10).flatMap((entry, index) => {
    if (!entry || typeof entry !== "object" || !HOME_ITEMS.has(String(entry.itemId))) return [];
    const slot = Number(entry.slot);
    if (!Number.isInteger(slot) || slot < 0 || slot >= capacity || (!Number.isFinite(entry.x)&&used.has(slot))) return [];
    if(!Number.isFinite(entry.x))used.add(slot);
    const rotation = [0, 90, 180, 270].includes(Number(entry.rotation)) ? Number(entry.rotation) : 0;
    return [{ uid: String(entry.uid ?? `visit_${index}`).slice(0, 48), itemId: String(entry.itemId), slot, rotation,...sanitizeSpatialPlacement(entry,expansion) }];
  }) : [];
  const theme = HOME_STYLES.has(String(raw.theme)) ? String(raw.theme) : "basic";
  return { layout, theme, expansion,...(raw.plan?{plan:sanitizePlan(raw.plan,expansion)}:{}),...(typeof raw.lightsOn==='boolean'?{lightsOn:raw.lightsOn}:{}),...(raw.devices?{devices:Object.fromEntries(Object.entries(raw.devices).slice(0,100).filter(([k,v])=>k.length<=48&&typeof v==='boolean'))}:{}) };
}
function worldMinute(world) {
  state.worldClock = state.worldClock ?? {};
  const c = state.worldClock[world] ?? (state.worldClock[world] = { minute: 480, ts: Date.now() });
  // 9.6 — 1 minuto de jogo = 1 segundo real (dia de 24 min). O dia avança sempre ao chegar às 24:00,
  // mesmo que nem todos os jogadores estejam a dormir: o mundo não fica preso nas 23:59.
  const total = c.minute + (Date.now() - c.ts) / 1000;
  if (total >= 1440) {
    const days = Math.floor(total / 1440);
    state.worldDays = state.worldDays ?? {};
    state.worldDays[world] = (state.worldDays[world] ?? 0) + days;
    c.minute = total - days * 1440;
    c.ts = Date.now();
    state.worldClock[world] = c;
  }
  return Math.min(1439.99, c.minute + (Date.now() - c.ts) / 1000);
}
function environmentForWorld(world, city, now = Date.now()) {
  return worldEnvironment(city, state.worldDays?.[world] ?? 0, worldMinute(world), now);
}
const HOME_ACCESS = ["private", "friends", "all"];
function activeHomeDesign(player){const data=playerData(player);return data.homePropertiesVersion===1?(data.homes?.[player.homeProperty]??{}):data.home;}
function homeAccessOf(player) { const a = playerData(player).homeAccess; return HOME_ACCESS.includes(a) ? a : "friends"; }
function canSeeHome(owner, viewerId) {
  if (owner.id === viewerId) return true;
  const a = homeAccessOf(owner);
  if (a === "all") return true;
  if (a === "private") return false;
  const ids = playerData(owner).friendIds;
  return Array.isArray(ids) && ids.includes(viewerId);
}
/** O jogador está online e DENTRO da própria casa (a regra para qualquer visita). */
function ownerInsideHome(p, now = Date.now()) { return Boolean(p && p.insideHome && p.lastSeen > now - ONLINE_MS); }
function inviteOf(owner, viewerId, now = Date.now()) { const viewer = state.players.find((x) => x.id === viewerId); const t = viewer?.homeInvites?.[owner.id]; return typeof t === "number" && now - t < INVITE_TTL_MS; }
/** Casas abertas para mim agora: dono lá dentro e (convite OU acesso permitido). */
function openHomesFor(me, now = Date.now()) {
  const out = [];
  for (const p of state.players) {
    if (p.id === me.id || p.world !== me.world || !ownerInsideHome(p, now)) continue;
    if(playerData(p).homePropertiesVersion===1){const loc=PERSONAL_HOMES[p.homeProperty];if(!loc||(me.visiting===p.id&&me.visitingProperty!==p.homeProperty)||(me.city??'caos')!==loc.city||Math.hypot(me.x-loc.x,me.z-loc.z)>loc.radius)continue;}
    const invited = inviteOf(p, me.id, now);
    const ids = playerData(p).friendIds;
    if (me.visiting === p.id) { out.push({ id: p.id, name: p.name, invited,propertyId:p.homeProperty??null }); continue; } // quem já está lá dentro mantém o acesso enquanto o dono estiver em casa
    const chk = visitCheck({ ownerInside: true, access: homeAccessOf(p), isFriend: Array.isArray(ids) && ids.includes(me.id), invited });
    if (chk.ok) out.push({ id: p.id, name: p.name, invited,propertyId:p.homeProperty??null });
  }
  return out;
}
function starterTenants(world, now = Date.now()) { return Math.max(1, state.players.filter((p) => p.world === world && p.lastSeen > now - ONLINE_MS && p.tenure !== "owned").length); }
function playerData(player) {
  const data = player?.data && typeof player.data === "object" ? player.data : {};
  return data;
}
function onlineEconomyOf(player) {
  const data = playerData(player);
  const normalized = normalizeOnlineEconomy(data.onlineEconomy);
  data.onlineEconomy = normalized;
  player.data = data;
  return normalized;
}
function applyOnlineEconomyTx(player, tx) {
  const data = playerData(player);
  const result = applyOnlineTransaction(data.onlineEconomy, tx);
  if (result.ok) { data.onlineEconomy = result.economy; player.data = data; }
  return result;
}
function applyOnlineBankEconomyTx(player, tx) {
  const data = playerData(player);
  const result = applyOnlineBankTx(data.onlineEconomy, tx);
  if (result.ok) { data.onlineEconomy = result.economy; player.data = data; }
  return result;
}
function overlayOnlineEconomy(save, economy) {
  if (!save || typeof save !== "object" || Array.isArray(save)) return save;
  const profile = onlineEconomySnapshot(economy);
  return { ...save, money: profile.cash, bank: profile.bank, inv: profile.inv, bag: profile.bag, gear: profile.gear };
}
function authPlayer(body) {
  const id = String(body.playerId ?? "");
  const sessionToken = String(body.sessionToken ?? "");
  if (!id || !sessionToken) return null;
  const player = state.players.find((p) => p.id === id && playerTokenMatches(p, sessionToken)) || null;
  // 9.8.5 — a sessão tem validade. Saves antigos (sem expiresAt) continuam a entrar e ganham uma ao entrar.
  if (player && player.expiresAt && player.expiresAt < Date.now()) return null;
  return player;
}
function queueTrafficCollision(me, previousPosition) {
  if(me.taxiTrip?.state==='riding')return;
  if (me.indoors || me.insideHome || me.visiting) return; // dentro de um edifício não se é atropelado na rua
  const trafficState = getTrafficState(me.world, me.city ?? "caos");
  const hit = playerTrafficHit(me, trafficState, previousPosition);
  if (hit && Date.now() - (me.lastTrafficHitAt ?? 0) > 1400) {
    const id = (me.nextCollisionId ?? 0) + 1;
    me.nextCollisionId = id;
    me.lastTrafficHitAt = Date.now();
    me.pendingCollisions = Array.isArray(me.pendingCollisions) ? me.pendingCollisions : [];
    me.pendingCollisions.push({ id, ...hit, at: Date.now() });
    if (me.pendingCollisions.length > 12) me.pendingCollisions.shift();
  }
}
function ackTrafficCollisions(me, ack) {
  const id = clampInt(ack, 0, Number.MAX_SAFE_INTEGER, 0);
  me.pendingCollisions = (Array.isArray(me.pendingCollisions) ? me.pendingCollisions : []).filter((event) => event.id > id);
}
function realtimePlayers(me, now = Date.now(), lean = false) {
  const onlineSince = now - ONLINE_MS;
  return state.players.filter((p) => p.world === me.world && (p.city ?? "caos") === (me.city ?? "caos") && p.lastSeen > onlineSince && p.id !== me.id).map((p) => ({
    id: p.id, seatId:p.seatId??null, name: p.name, color: p.color, x: p.x, z: p.z, ry: p.ry, anim: p.anim, ts: p.lastSeen,
    home: lean ? undefined : canSeeHome(p, me.id) ? sanitizeHome(activeHomeDesign(p)) : null, homeLocked: !canSeeHome(p, me.id), look: p.look ?? null, car: p.car ?? null, ride: p.taxiTrip?.state==='riding'?`taxi:${p.taxiTrip.id}`:(p.ride??null),
    // 9.4 — o painel do jogador mostra o estado dele (vida, fome, energia, diversão), como no cartão dos habitantes.
    vitals: p.vitals ?? null,
    // dentro de uma casa (a sua ou de visita) a pessoa NÃO está na rua: o cliente esconde o avatar
    inside: Boolean(p.insideHome || p.visiting || p.indoors),
  }));
}
function applyRealtimeInput(me, data) {
  { const vitals = normaliseVitals(data.vitals); if (vitals) me.vitals = vitals; }
  if(!acceptsMove831(me,data))return;
  const now = Date.now();
  const previous = { x: me.x, z: me.z };
  me.x = Math.max(-198, Math.min(198, safeNumber(data.x, me.x)));
  me.z = Math.max(-198, Math.min(198, safeNumber(data.z, me.z)));
  me.city = ["caos", "porto", "serra", "neon"].includes(data.city) ? data.city : (me.city ?? "caos");
  me.ry = safeNumber(data.ry, me.ry);
  {const anim = String(data.anim ?? "idle"); me.anim = anim === "walk" ? "walk" : anim === "phone" ? "phone" : "idle";}
  me.car = sanitizeCar(data.car);
  if(me.taxiTrip?.state==='riding'){me.x=me.taxiTrip.x;me.z=me.taxiTrip.z;me.ry=me.taxiTrip.ry;}
  me.indoors = Boolean(data.indoors); me.insideHome = Boolean(data.insideHome); me.visiting = data.visiting ? String(data.visiting).slice(0, 64) : null;
  const rideId = data.ride ? String(data.ride).slice(0, 64) : "";
  if (rideId && rideId !== me.id) {
    const fresh = now - ONLINE_MS;
    const driver = state.players.find((p) => p.id === rideId && p.world === me.world && (p.city ?? "caos") === me.city && p.lastSeen > fresh);
    const riders = state.players.filter((p) => p.world === me.world && p.ride === rideId && p.id !== me.id && p.lastSeen > fresh).length;
    me.ride = driver?.car?.d === 1 && riders < 3 ? rideId : null;
  } else me.ride = null;
  if(me.seatId){const seat=(WORLD_SEATS[me.city??'caos']??[]).find(s=>s.id===me.seatId);if(!seat||Math.hypot(me.x-seat.x,me.z-seat.z)>1||me.indoors||me.ride||me.car?.d===1)me.seatId=null;}
  me.lastSeen = now;
  me.lastWsAt = now;
  me.lastRealtimeInputAt = now;
  ackTrafficCollisions(me, data.collisionAck);
  queueTrafficCollision(me, previous);
}
const pollReplies832=new Map();let pollRevision832=0;const pollEpoch832=randomUUID().replace(/-/g,'').slice(0,16);
// CORS: em desenvolvimento aceita a rede local; em produção só a mesma origem e a allowlist.
// Definir ALLOW_ORIGIN com origens HTTPS exatas quando a interface viver noutro hostname.
const ALLOW_ORIGIN = String(process.env.ALLOW_ORIGIN ?? "").trim();
const CREATE_COOLDOWN_MS = Math.max(0, Number(process.env.CREATE_COOLDOWN_MS ?? 3000));
const SAVE_COOLDOWN_MS = Math.max(0, Number(process.env.SAVE_COOLDOWN_MS ?? 3000));
const SESSION_DAYS = Math.max(1, Number(process.env.SESSION_DAYS ?? 30));
const SESSION_TTL_MS = SESSION_DAYS * 86_400_000;
function corsHeaders(req) {
  const headers = {
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,X-Player-Id,Authorization",
  };
  const origin = String(req?.headers?.origin ?? "");
  if (!origin) return headers; // same-origin / curl / clients sem Origin
  const allowed = corsAllowOrigin({ origin, host: String(req?.headers?.host ?? ""), allowOrigin: ALLOW_ORIGIN, nodeEnv: process.env.NODE_ENV });
  if (allowed === "*") headers["Access-Control-Allow-Origin"] = "*";
  else if (allowed) { headers["Access-Control-Allow-Origin"] = allowed; headers["Vary"] = "Origin"; }
  return headers;
}
// Validação do save no servidor: tipos, números finitos, profundidade e limites do jogo.
// Não torna o save autoritativo (isso é uma mudança de arquitetura), mas fecha o abuso trivial
// — `money: 1e15`, `NaN`, `__proto__` — e impede que um save corrompido quebre o servidor.
const SAVE_MAX_DEPTH = 8, SAVE_MAX_ARRAY = 5000, SAVE_MAX_MONEY = 1_000_000_000;
function sanitizeSaveBlob(value, depth = 0, trail = "") {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error(`Save inválido: número inválido em ${trail || "raiz"}.`);
    if (/money|balance|saldo|dinheiro/i.test(trail) && Math.abs(value) > SAVE_MAX_MONEY) throw new Error("Save recusado: dinheiro fora dos limites do jogo.");
    return value;
  }
  if (typeof value !== "object") throw new Error(`Save inválido em ${trail || "raiz"}.`);
  if (depth > SAVE_MAX_DEPTH) throw new Error("Save recusado: estrutura demasiado profunda.");
  if (Array.isArray(value)) {
    if (value.length > SAVE_MAX_ARRAY) throw new Error("Save recusado: lista demasiado grande.");
    return value.map((v) => sanitizeSaveBlob(v, depth + 1, trail));
  }
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
    if (k.length > 120) throw new Error("Save recusado: chave inválida.");
    out[k] = sanitizeSaveBlob(v, depth + 1, `${trail}.${k}`);
  }
  return out;
}
function sendJson(res, status, data) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...corsHeaders(res.req),
  };
  let text = JSON.stringify(data);
  if(res.poll832&&status===200&&!data?.error&&text.length>=256&&text.length<128000){
    const {key,base}=res.poll832,now=Date.now();let old=pollReplies832.get(key);if(old&&now-old.at>90000)old=null;
    const value=JSON.parse(text),revision=pollEpoch832+':'+(++pollRevision832).toString(36);
    text=JSON.stringify(encodePoll832(old,value,base,revision));
    pollReplies832.delete(key);pollReplies832.set(key,{value,revision,at:now});
    while(pollReplies832.size>256)pollReplies832.delete(pollReplies832.keys().next().value);
  }
  // Respostas grandes vão comprimidas (gzip, nível 1: quase sem CPU) — poupa dados móveis.
  if (text.length > 1024 && /\bgzip\b/.test(String(res.req?.headers?.["accept-encoding"] ?? ""))) {
    zlib.gzip(text, { level: 1 }, (error, buffer) => {
      if (error) { res.writeHead(status, headers); res.end(text); return; }
      res.writeHead(status, { ...headers, "Content-Encoding": "gzip", Vary: headers.Vary ? `${headers.Vary}, Accept-Encoding` : "Accept-Encoding", "Content-Length": buffer.length });
      res.end(buffer);
    });
    return;
  }
  res.writeHead(status, headers);
  res.end(text);
}
async function readBody(req, limit = 128_000) {
  let data = "";
  for await (const chunk of req) {
    data += chunk;
    if (data.length > limit) throw new Error("Pedido demasiado grande.");
  }
  return data ? JSON.parse(data) : {};
}

async function handleServers(req, res, url) {
  if (req.method === "GET") {
    const now = Date.now();
    // TODOS os servidores públicos (mesmo vazios), com os mais cheios primeiro; privados nunca aparecem aqui.
    const list = [...servers.values()].filter((m) => m.type === "public").map(publicMeta)
      .sort((a, b) => b.players - a.players || b.createdAt - a.createdAt);
    const mine = String(url.searchParams.get("ids") ?? "").split(",").map((v) => cleanWorld(v)).filter(Boolean).slice(0, 20)
      .map((id) => servers.get(id)).filter(Boolean).map(publicMeta);
    return sendJson(res, 200, { online: true, now, host: HOST_NAME, count: servers.size, maxServers: MAX_SERVERS, servers: list, mine });
  }
  if (req.method !== "POST") return sendJson(res, 405, { error: "Método não permitido." });
  let body;
  try { body = await readBody(req); } catch (error) { return sendJson(res, 400, { error: error.message || "JSON inválido." }); }
  const action = String(body.action ?? "create");
  if (action === "create") {
    const ip = req.socket.remoteAddress ?? "?";
    if (Date.now() - (createRate.get(ip) ?? 0) < CREATE_COOLDOWN_MS) return sendJson(res, 429, { error: "Espera uns segundos antes de criar outro servidor." });
    if (servers.size >= MAX_SERVERS) return sendJson(res, 409, { error: `Este anfitrião já tem ${servers.size} servidores (máximo ${MAX_SERVERS}). Entra num existente ou pede ao dono para apagar um.` });
    const id = newServerId();
    if (!id) return sendJson(res, 500, { error: "Não foi possível gerar um código." });
    createRate.set(ip, Date.now());
    const ownerName = cleanName(body.ownerName);
    const type = body.type === "public" ? "public" : "private";
    const ownerKey = `${randomUUID()}${randomUUID()}`;
    const suppliedEconomy = body.economyDifficulty ?? defaultEconomyDifficulty();
    const economyDifficulty = sanitizeEconomyDifficulty(suppliedEconomy);
    if (body.economyDifficulty != null) {
      const bars = ["hunger", "health", "fun", "energy"];
      const inRange = (v, lo, hi) => Number.isFinite(Number(v)) && Number(v) >= lo && Number(v) <= hi;
      const validTop = inRange(suppliedEconomy?.purchases, 0, 1000) && inRange(suppliedEconomy?.gains, 0.01, 1000) && inRange(suppliedEconomy?.recurring, 0, 1000);
      const validBars = bars.every((k) => inRange(suppliedEconomy?.needs?.[k]?.decay, 0, 10) && inRange(suppliedEconomy?.needs?.[k]?.recovery, 0, 10) && inRange(suppliedEconomy?.needs?.[k]?.pricePerPoint, 0, 1_000_000));
      if (!validTop || !validBars) return sendJson(res, 400, { error: "Configuração económica incompleta ou fora dos limites. Revê todos os campos antes de criar o servidor." });
    }
    const meta = normalizeMeta(id, { name: cleanText(body.name, 24) || `Servidor de ${ownerName}`, type, ownerName, ownerKey, maxPlayers: body.maxPlayers, economyDifficulty, createdAt: Date.now() });
    servers.set(id, meta);
    await persist(id);
    return sendJson(res, 200, { ok: true, server: publicMeta(meta), ownerKey });
  }
  if (action === "delete") {
    const id = cleanWorld(body.id); const meta = servers.get(id);
    if (!meta) return sendJson(res, 404, { error: "Servidor não encontrado." });
    if (!meta.ownerKey || String(body.ownerKey ?? "") !== meta.ownerKey) return sendJson(res, 403, { error: "Só o criador pode apagar este servidor." });
    servers.delete(id); dirtyWorlds.delete(id);publicInteriorService.removeWorld(id);restaurantService.removeWorld(id);
    state.players = state.players.filter((p) => p.world !== id);
    state.lots = state.lots.filter((l) => l.world !== id);
    state.chat = state.chat.filter((c) => c.world !== id);
    delete state.worldDays[id]; delete state.worldClock[id];
    for (const key of [...ambs.keys()]) if (key.startsWith(`${id}|`)) ambs.delete(key);
    for (const key of [...trafficStates.keys()]) if (key.startsWith(`${id}|`)) trafficStates.delete(key);
    for (const key of [...lastWritten.keys()]) if (key.startsWith(serverDir(id))) lastWritten.delete(key);
    lotsRev++;
    await persistChain.catch(() => {});
    await sportsService.removeWorld(serverDir(id));await wardrobeFlush();
    await fs.rm(serverDir(id), { recursive: true, force: true });
    return sendJson(res, 200, { ok: true });
  }
  return sendJson(res, 400, { error: "Ação inválida." });
}

async function handleApi(req, res, url) {
  const requestOrigin = String(req.headers.origin ?? "");
  if (req.method === "POST" && requestOrigin && !corsAllowOrigin({ origin: requestOrigin, host: String(req.headers.host ?? ""), allowOrigin: ALLOW_ORIGIN, nodeEnv: process.env.NODE_ENV })) {
    return sendJson(res, 403, { error: "Origem não autorizada." });
  }
  if (req.method === "OPTIONS") return sendJson(res, 204, {});
  if (url.pathname === "/api/health" && req.method === "GET") return sendJson(res, 200, { ok: true, version:"9.9.9j", mode: "termux-multiplayer", now: Date.now() });
  if (url.pathname === "/api/gold/validar" && req.method === "GET") return sendJson(res, 200, await goldValidarUrl(url));
  if (url.pathname === "/api/gold/checar" && req.method === "GET") return sendJson(res, 200, await goldChecarUrl(url));
  if (url.pathname === "/api/gold/parear" && req.method === "POST") {
    const bodyP = await readBody(req).catch(() => ({}));
    const g = await goldEstado();
    if (g.pareadoEm) return sendJson(res, 409, { error: "Este servidor já está pareado com o criador." });
    const codigo = cleanText(bodyP.codigo ?? "", 12).toUpperCase();
    if (!g.pareamento || codigo !== g.pareamento) return sendJson(res, 403, { error: "Código de pareamento errado — vê o código 👑 nos logs do arranque deste servidor." });
    const chave = cleanText(bodyP.chaveSync ?? "", 64);
    const segredo = cleanText(bodyP.segredoToken ?? "", 128);
    if (!/^[A-Za-z0-9_-]{16,64}$/.test(chave) || !/^[A-Za-z0-9_-]{16,128}$/.test(segredo)) return sendJson(res, 400, { error: "Chave/segredo inválidos (vêm do painel do criador)." });
    g.chaveSync = chave; g.segredo = segredo; g.pareamento = null; g.pareadoEm = new Date().toISOString().slice(0, 16);
    await writeAtomic(GOLD_FILE, JSON.stringify(g, null, 2));
    console.log(`✅ GOLD pareado com o criador (${g.pareadoEm}). Os passes GOLD já funcionam neste servidor.`);
    return sendJson(res, 200, { ok: true, pareadoEm: g.pareadoEm });
  }
  if (url.pathname === "/api/gold/estado" && req.method === "GET") {
    const g = await goldEstado();
    const r = await redeEstado();
    const idadeMin = r.atualizadoEm ? Math.round((Date.now() - r.atualizadoEm) / 60000) : null;
    return sendJson(res, 200, { pareado: !!g.pareadoEm || !!process.env.GOLD_SYNC_KEY, rede: { nos: r.conhecidos.length, atualizadoHaMin: idadeMin } });
  }
  // REDE: qualquer um vê o estado deste nó e quem ele conhece (dados públicos do jogo)
  if (url.pathname === "/api/rede" && req.method === "GET") {
    const g = await goldEstado();
    const r = await redeEstado();
    return sendJson(res, 200, { eu: { ...redeEu(), url: g.eu?.url ?? null }, rede: r.conhecidos, atualizadoEm: r.atualizadoEm });
  }
  // REDE: o KeyServ do criador distribui o mapa completo (autenticado pela chave pareada)
  if (url.pathname === "/api/rede/sincronizar" && req.method === "POST") {
    const bodyR = await readBody(req).catch(() => ({}));
    const g = await goldEstado();
    const chaveCerta = String(process.env.GOLD_SYNC_KEY || g.chaveSync || "");
    if (!chaveCerta || cleanText(bodyR.chave ?? "", 128) !== chaveCerta) return sendJson(res, 403, { error: "Chave da rede errada — só o criador distribui o mapa." });
    const nos = Array.isArray(bodyR.nos) ? bodyR.nos.filter((x) => x && typeof x.url === "string" && /^https?:\/\//.test(x.url)).slice(0, 40).map((x) => ({
      url: cleanText(x.url, 200), nome: cleanText(x.nome ?? "", 40) || null, jogadores: Math.max(0, Math.min(9999, Number(x.jogadores) || 0)),
      servidores: Math.max(0, Math.min(99, Number(x.servidores) || 0)), versao: cleanText(x.versao ?? "", 16) || null, visto: Number(x.visto) || Date.now(),
    })) : [];
    REDE = { conhecidos: nos, atualizadoEm: Date.now() };
    await writeAtomic(REDE_FILE, JSON.stringify(REDE, null, 2));
    return sendJson(res, 200, { ok: true, total: nos.length });
  }
  if (url.pathname === "/api/gold/sincronizar" && req.method === "POST") {
    const bodySync = await readBody(req).catch(() => ({}));
    const g = await goldEstado();
    const chaveCerta = String(process.env.GOLD_SYNC_KEY || g.chaveSync || "");
    if (!chaveCerta) return sendJson(res, 500, { error: "Servidor ainda não pareado: usa o código 👑 dos logs no painel do criador (ou define GOLD_SYNC_KEY)." });
    if (cleanText(bodySync.chave ?? "", 128) !== chaveCerta) return sendJson(res, 403, { error: "Chave de sincronização errada — pareia primeiro este servidor com o código 👑 dos logs." });
    if (bodySync.acao === "puxar") return sendJson(res, 200, { ok: true, passes: g.passes });
    if (bodySync.acao === "enviar") {
      const lista = Array.isArray(bodySync.passes) ? bodySync.passes.filter((x) => x && typeof x.h === "string" && /^[0-9a-z]{6,32}$/.test(x.h)).slice(0, 500) : [];
      if (!lista.length) return sendJson(res, 400, { error: "Lista de passes vazia ou inválida." });
      g.passes = lista.map((x) => ({ h: x.h, p: cleanText(x.p ?? "", 40), d: cleanText(x.d ?? "", 64) || null, n: cleanText(x.n ?? "", 24) || null, at: cleanText(x.at ?? "", 20) || null, rev: x.rev ? String(x.rev).slice(0, 20) : null, dono: x.dono === true }));
      await writeAtomic(GOLD_FILE, JSON.stringify(g, null, 2));
      return sendJson(res, 200, { ok: true, total: g.passes.length });
    }
    return sendJson(res, 400, { error: "Ação desconhecida." });
  }
  if (url.pathname === "/api/servers") return handleServers(req, res, url);
  if(url.pathname==='/api/phone-media'){
    const me=authPlayer({playerId:req.headers['x-player-id'],sessionToken:String(req.headers.authorization??'').replace(/^Bearer /,'')});if(!me)return sendJson(res,401,{error:'Sessão inválida.'});
    const dir=serverDir(me.world);if(req.method==='POST'&&!await phoneMediaAllowed(dir,me))return sendJson(res,403,{error:'Precisas de um smartphone para publicar ficheiros.'});return handlePhoneMedia(req,res,{me,dir,canRead:id=>phoneMediaReferenced(dir,id,me.id),inUse:id=>phoneMediaReferenced(dir,id)});
  }
  if (url.pathname !== "/api/world") return sendJson(res, 404, { error: "Endpoint não encontrado." });

  if (req.method === "GET") {
    const since = Date.now() - 15_000;
    const counts = new Map();
    for (const player of state.players) {
      if (player.lastSeen > since) counts.set(player.world, (counts.get(player.world) || 0) + 1);
    }
    const worlds = [...counts.entries()].map(([world, count]) => ({ world, count }));
    return sendJson(res, 200, { worlds, online: true });
  }
  if (req.method !== "POST") return sendJson(res, 405, { error: "Método não permitido." });

  let body;
  try { body = await readBody(req, url.searchParams.get("save") ? 900_000 : 128_000); }
  catch (error) { return sendJson(res, 400, { error: error.message || "JSON inválido." }); }
  const type = String(body.type ?? "");

  if (type === "join") {
    const world = cleanWorld(body.world);
    const meta = world ? servers.get(world) : null;
    if (!meta) return sendJson(res, 404, { error: "Servidor não encontrado. Confirma o código ou cria um servidor." });
    const name = cleanName(body.name);
    const playerId = String(body.playerId ?? "");
    const sessionToken = String(body.sessionToken ?? "");
    let existing = null;
    if (playerId && sessionToken) {
      existing = state.players.find((p) => p.id === playerId && p.world === world && playerTokenMatches(p, sessionToken)) || null;
      if (!existing && SAFE_ID.test(playerId)) {
        // jogador inativo que saiu da memória: recupera o perfil do disco
        const saved = await readJson(path.join(serverDir(world), "players", `${playerId}.json`));
        if (saved && saved.id === playerId && playerTokenMatches(saved, sessionToken)) {
          migratePlayerAuth(saved); existing = { ...saved, world, lastSeen: 0, lastChatAt: 0, data: saved.data && typeof saved.data === "object" ? saved.data : {} };
          state.players.push(existing);
        }
      }
    }
    if (onlineCount(world) - (existing && existing.lastSeen > Date.now() - ONLINE_MS ? 1 : 0) >= meta.maxPlayers) return sendJson(res, 409, { error: `Servidor cheio (${meta.maxPlayers}/${meta.maxPlayers}).` });
    // REDE_EXIGIDA=1: servidor pareado sem mapa da rede há >30 min recusa entradas (sem "offline").
    {
      const cfg = await serverCfg();
      if (exigirRedeAtivo(cfg)) {
        const g = await goldEstado();
        if ((g.pareadoEm || process.env.GOLD_SYNC_KEY) && (!REDE?.atualizadoEm || Date.now() - REDE.atualizadoEm > 30 * 60000)) {
          return sendJson(res, 503, { error: "Servidor fora da rede Urbanix (sem sincronização do criador). Volta mais tarde." });
        }
      }
    }
    const server = publicMeta(meta);
    if (existing) {
      const economy = onlineEconomySnapshot(onlineEconomyOf(existing));
      existing.name = name;
      if (body.look) { const gp = await goldValidaJoin(body); existing.look = gp ? sanitizeLookGold(body.look, gp) : sanitizeLook(body.look); }
      existing.lastSeen = Date.now();
      if (!existing.expiresAt || existing.expiresAt < Date.now() + SESSION_TTL_MS / 2) existing.expiresAt = Date.now() + SESSION_TTL_MS;
      persistSoon(world);
      const stored = await loadPlayerSave(world, existing.id);
      if (stored?.save) stored.save = overlayOnlineEconomy(stored.save, economy);
      server.players = onlineCount(world);
      return sendJson(res, 200, { playerId: existing.id, sessionToken, color: existing.color, data: { home: playerData(existing).home ?? null }, economy, world, server, economyDifficulty: meta.economyDifficulty, save: stored });
    }
    const issuedToken = `${randomUUID()}${randomUUID()}`;
    const created = {
      id: randomUUID(), sessionTokenHash: secretHash(issuedToken), expiresAt: Date.now() + SESSION_TTL_MS, world, name,
      color: COLORS[Math.floor(Math.random() * COLORS.length)], x: 0, z: 0, ry: 0,
      anim: "idle", data: { onlineEconomy: createOnlineEconomy(ONLINE_STARTING_CASH_CONFIG) }, lastSeen: Date.now(), lastChatAt: 0, look: await (async () => { const gp = await goldValidaJoin(body); return gp ? sanitizeLookGold(body.look, gp) : sanitizeLook(body.look); })(),
    };
    state.players.push(created);
    await persist(world);
    server.players = onlineCount(world);
    return sendJson(res, 200, { playerId: created.id, sessionToken: issuedToken, color: created.color, data: null, economy: onlineEconomySnapshot(created.data.onlineEconomy), world, server, economyDifficulty: meta.economyDifficulty, save: null });
  }

  const me = authPlayer(body);
  if (!me) return sendJson(res, 401, { error: "Sessão inválida ou expirada. Volte ao menu e entre novamente." });
  const world = me.world;
  const meta = servers.get(world) ?? {};
  const requestId = typeof body.requestId === "string" && /^[A-Za-z0-9_-]{8,96}$/.test(body.requestId) ? body.requestId : randomUUID();
  const pollKey=pollKey832(body);if(body.poll832===1&&pollKey&&pollKey.length<1024)res.poll832={key:world+':'+me.id+':'+pollKey,base:typeof body.pollBase832==='string'?body.pollBase832.slice(0,100):null};
  if(type==='prestige_reset'){
    // Atomic multiplayer side of the voluntary prestige reset: remove this player's owned lots
    // and pending shop proceeds before the client writes the fresh personal save.
    state.lots = state.lots.filter((l) => !(l.world === world && l.ownerId === me.id));
    lotsRev++;
    me.homeProperty = null; me.insideHome = false; me.indoors = false; me.visiting = null;
    const data = playerData(me); data.inbox = [];
    for (const key of ["home", "homes", "activeHomeId", "homePropertiesVersion", "mansion83", "mansionReceipts83", "mansionResidence83"]) delete data[key];
    me.data = data; await persist(world);
    return sendJson(res, 200, { ok: true, lotsRev });
  }
  if(type==='mansion83'){
    try{
      const economy=onlineEconomyOf(me);
      const result=await mansionRequest83({me,dir:serverDir(world)},{...body,balance:economy.cash,maxBalance:1_000_000_000});
      let updated=onlineEconomyOf(me);
      if(result.cost>0){const debit=applyOnlineEconomyTx(me,{id:`mansion:${result.op}:cost`,kind:'debit',amount:result.cost});if(!debit.ok)return sendJson(res,409,{error:debit.error,economy:onlineEconomySnapshot(updated)});updated=debit.economy;}
      if(result.reward>0){const credit=applyOnlineEconomyTx(me,{id:`mansion:${result.op}:reward`,kind:'credit',amount:result.reward});if(!credit.ok)return sendJson(res,409,{error:credit.error,economy:onlineEconomySnapshot(updated)});updated=credit.economy;}
      persistSoon(world);
      return sendJson(res,200,{...result,economy:onlineEconomySnapshot(updated)});
    }catch(e){return sendJson(res,409,{error:e.message});}
  }
  if(type.startsWith('wardrobe_')){
    try{
      me.look??=sanitizeLook({});const economy=onlineEconomyOf(me);
      const result=await wardrobeRequest({me,dir:serverDir(world)},{...body,funds:economy.cash});
      let updated=economy;
      if(result.cost>0){const debit=applyOnlineEconomyTx(me,{id:`wardrobe:${body.op}`,kind:'debit',amount:result.cost});if(!debit.ok)return sendJson(res,409,{error:debit.error,economy:onlineEconomySnapshot(updated)});updated=debit.economy;}
      persistSoon(world);
      return sendJson(res,200,{...result,economy:onlineEconomySnapshot(updated)});
    }catch(e){return sendJson(res,400,{error:e.message||'Falha no atelier.'});}
  }
  if (type.startsWith("phone_")) {
    try {
      let iceServers = [{urls:"stun:stun.l.google.com:19302"}];
      if (process.env.PHONE_ICE_SERVERS) iceServers = JSON.parse(process.env.PHONE_ICE_SERVERS);
      await sportsService.request({me,players:state.players,dir:serverDir(world),day:1+(state.worldDays?.[world]??0),minute:worldMinute(world)},{type:'sports_profile'});
      const result = await telecomRequest({me,players:state.players,dir:serverDir(world),iceServers},body);
      return sendJson(res,200,result);
    } catch (e) { return sendJson(res,400,{error:e.message || "Falha no telefone."}); }
  }
  if(type==='home_enter'){
    const id=String(body.propertyId??''),loc=PERSONAL_HOMES[id];
    if(!loc||(me.city??'caos')!==loc.city||Math.hypot(me.x-loc.x,me.z-loc.z)>loc.radius||me.car?.d===1||me.ride)return sendJson(res,409,{error:'Aproxima-te a pé da entrada desta casa, na cidade certa.'});
    if(loc.owned&&!state.lots.some(l=>l.world===world&&l.lotId===loc.id&&l.ownerId===me.id))return sendJson(res,403,{error:'Esta casa não te pertence.'});
    me.homeProperty=id;me.homeRevoked=null;me.insideHome=true;me.indoors=true;const data=playerData(me);data.homePropertiesVersion=1;data.homes??={};persistSoon(world);return sendJson(res,200,{ok:true,propertyId:id});
  }
  if(type==='home_exit'){me.homeProperty=null;me.insideHome=false;me.indoors=false;return sendJson(res,200,{ok:true});}
  migrateStaff77(state.lots,state.players,world);
  if(type.startsWith('business_staff_')){try{const r=businessStaff77({me,lots:state.lots,world,people:publicInteriorService.npcs.worlds.get(world)?.people},body);lotsRev++;persistSoon(world);return sendJson(res,200,r);}catch(e){return sendJson(res,409,{error:e.message});}}
  if(type.startsWith('business_layout_')){
    try{
      let before=null,own=null,oldRevision=0;
      if(body.type==='business_layout_set'){
        const lotId=String(body.lotId),room=publicInteriorService.snapshot(world,'lot:'+lotId);
        if(room.players.some(p=>p.id!==me.id)||room.npcs.length)throw Error('Reorganiza quando os visitantes saírem, para não mover móveis sobre pessoas.');
        const loc=businessLocation(lotId,body.layout),player=room.players.find(p=>p.id===me.id);
        if(player&&loc.boxes?.some(b=>Math.abs(player.x-b.x)<b.w/2+.55&&Math.abs(player.z-b.z)<b.d/2+.55))throw Error('Afasta-te da posição onde queres colocar o móvel.');
        own=state.lots.find(l=>l.world===world&&l.lotId===lotId&&l.ownerId===me.id);if(!own)throw Error('Só o dono pode reorganizar este negócio.');
        const fallback=playerData(me).businessOps?.[lotId]??{};before=structuredClone(own.layout77??fallback);oldRevision=own.layoutRevision77??0;
      }
      const r=businessLayoutRequest({me,lots:state.lots,world,players:state.players},body);
      if(body.type==='business_layout_set'){
        try{
          const def=LOTS.find(l=>l.id===String(body.lotId));const delta=businessLayoutEconomyDelta(String(body.lotId),before,body.layout,def?.price??0,own.level??1,meta.economyDifficulty,body.economyAction??null);
          const amount=delta.debit-delta.credit;
          if(amount>0){const tx=applyOnlineEconomyTx(me,{id:`layout-debit:${body.lotId}:${requestId}`,kind:'debit',amount});if(!tx.ok)throw Error(tx.error);if(tx.duplicate)throw Error('Pedido económico repetido.');r.economy=onlineEconomySnapshot(tx.economy);}
          else if(amount<0){const tx=applyOnlineEconomyTx(me,{id:`layout-credit:${body.lotId}:${requestId}`,kind:'credit',amount:-amount});if(!tx.ok)throw Error(tx.error);if(tx.duplicate)throw Error('Pedido económico repetido.');r.economy=onlineEconomySnapshot(tx.economy);}
          else r.economy=onlineEconomySnapshot(onlineEconomyOf(me));
        }catch(error){own.layout77=before;own.layoutRevision77=oldRevision;throw error;}
        lotsRev++;persistSoon(world);
      }
      return sendJson(res,200,r);
    }catch(e){return sendJson(res,409,{error:e.message});}
  }
  if(type.startsWith('interior_')){try{if(type!=='interior_leave'&&String(body.interiorId??'').startsWith('mansion_')&&!mansionHasPass83(serverDir(world),me.id,body.interiorId))throw Error('Paga a entrada na bilheteira da mansão.');return sendJson(res,200,publicInteriorService.request({me,world},body));}catch(e){return sendJson(res,409,{error:e.message});}}
  if(type.startsWith('restaurant_')){
    try{
      const current=onlineEconomyOf(me);
      const result=await restaurantService.request({me,players:state.players,lots:state.lots,world,dir:serverDir(world),day:(state.worldDays?.[world]??0)+1,minute:worldMinute(world),changed:()=>{lotsRev++;persistSoon(world);},creditEconomy:(playerId,amount,source)=>{const owner=state.players.find(p=>p.id===playerId&&p.world===world);if(!owner)return false;const value=Math.floor(Number(amount)||0);if(value<=0)return true;const tx=applyOnlineEconomyTx(owner,{id:`restaurant-income:${source}`,kind:'credit',amount:value});if(tx.ok)persistSoon(world);return tx.ok;}}, {...body,balance:current.cash,econ:sanitizeEconomyDifficulty(servers.get(world)?.economyDifficulty)});
      let economy=onlineEconomyOf(me);
      for(const receipt of result.economyReceipts??[]){
        const kind=receipt.kind==='charge'?'debit':receipt.kind==='refund'?'credit':null;
        if(!kind||!receipt.cost)continue;
        const tx=applyOnlineEconomyTx(me,{id:`restaurant:${receipt.restaurant}:${receipt.id}:${receipt.kind}`,kind,amount:receipt.cost});
        if(!tx.ok)return sendJson(res,409,{error:tx.error,economy:onlineEconomySnapshot(economy)});
        economy=tx.economy;
      }
      result.snapshot.economy=onlineEconomySnapshot(economy);
      persistSoon(world);
      return sendJson(res,200,result);
    }catch(e){return sendJson(res,409,{error:e.message});}
  }
  if(type==='seat_stand'){me.seatId=null;return sendJson(res,200,{ok:true});}
  if(type==='seat_sit'){
    const seat=(WORLD_SEATS[me.city??'caos']??[]).find(s=>s.id===body.seatId);
    if(!seat||Math.hypot(me.x-seat.x,me.z-seat.z)>3.5||me.indoors||me.ride||me.car?.d===1)return sendJson(res,400,{error:'Aproxima-te de um assento livre, a pé.'});
    if(state.players.some(p=>p.id!==me.id&&p.world===me.world&&p.city===me.city&&p.seatId===seat.id&&p.lastSeen>Date.now()-ONLINE_MS))return sendJson(res,409,{error:'Este assento está ocupado.'});
    me.seatId=seat.id;me.x=seat.x;me.z=seat.z;return sendJson(res,200,{ok:true,seatId:seat.id});
  }
  const gameDay = 1 + (state.worldDays?.[world] ?? 0);
  const gameMinute = worldMinute(world);
  if(type.startsWith("sports_")){
    try{
      const result=await sportsService.request({me,players:state.players,dir:serverDir(world),day:gameDay,minute:gameMinute},body);
      let economy=onlineEconomyOf(me);
      if(result.cost>0){const debit=applyOnlineEconomyTx(me,{id:`sports:${result.costTx}`,kind:'debit',amount:result.cost});if(!debit.ok)return sendJson(res,409,{error:debit.error,economy:onlineEconomySnapshot(economy)});economy=debit.economy;}
      for(const effect of result.effects??[]){const amount=Math.max(0,Math.floor(Number(effect.money)||0));if(!amount)continue;const credit=applyOnlineEconomyTx(me,{id:`sports:${effect.id}`,kind:'credit',amount});if(!credit.ok)return sendJson(res,409,{error:credit.error,economy:onlineEconomySnapshot(economy)});economy=credit.economy;}
      result.economy=onlineEconomySnapshot(economy);
      return sendJson(res,200,result);
    }catch(e){return sendJson(res,400,{error:e.message||"Falha no desporto."});}
  }


  if (type === "permit_start" || type === "permit_step" || type === "permit_cancel") {
    const lotId = String(body.lotId ?? "");
    const lot = LOTS.find((entry) => entry.id === lotId);
    if (!lot || lot.kind !== "plot") return sendJson(res, 400, { error: "A burocracia só se aplica à compra de terrenos livres." });
    const owned = state.lots.some((entry) => entry.world === world && entry.lotId === lotId);
    const data = playerData(me); const permits = data.permits && typeof data.permits === "object" ? data.permits : {};
    const current = permits[lotId];
    if (type === "permit_start") {
      const result = startPermit(lot, owned, current, gameDay, gameMinute);
      if (!result.ok) return sendJson(res, result.status, { error: result.error });
      data.permits = { ...permits, [lotId]: result.permit }; me.data = data; persistSoon(world);
      return sendJson(res, 200, { ok: true, permit: result.permit });
    }
    if (type === "permit_cancel") {
      if (!current) return sendJson(res, 404, { error: "Não existe processo para este terreno." });
      const next = { ...permits }; delete next[lotId]; data.permits = next; me.data = data; persistSoon(world);
      return sendJson(res, 200, { ok: true });
    }
    if (owned) return sendJson(res, 409, { error: "Este terreno já tem dono." });
    const result = advancePermit(lot, current, gameDay, gameMinute, body.fee);
    if (!result.ok) return sendJson(res, result.status, { error: result.error });
    const economy = onlineEconomyOf(me);
    const finalFee = result.chargedFee > 0 ? purchaseCost(result.chargedFee, servers.get(world)?.economyDifficulty) : 0;
    if (finalFee > 0) {
      result.message = result.message.replace(`(-$${result.chargedFee})`, `(-$${finalFee})`);
      result.chargedFee = finalFee;
    }
    const debit = finalFee > 0 ? applyOnlineEconomyTx(me, { id: `permit:${lotId}:${requestId}`, kind: "debit", amount: finalFee }) : null;
    if (debit && !debit.ok) return sendJson(res, 409, { error: debit.error, economy: onlineEconomySnapshot(economy) });
    if (debit?.duplicate) return sendJson(res, 409, { error: "Pedido económico repetido.", economy: onlineEconomySnapshot(debit.economy) });
    data.permits = { ...permits, [lotId]: result.permit }; me.data = data; persistSoon(world);
    return sendJson(res, 200, { ok: true, permit: result.permit, chargedFee: result.chargedFee, message: result.message, economy: onlineEconomySnapshot(debit?.economy ?? economy) });
  }

  if (type === "gear_buy") {
    const key = String(body.gearId ?? "");
    const prices = { rod: [0, 120, 450, 1500], pick: [0, 150, 600, 2200], bike: [0, 350], pack: [0, 200, 700] };
    if (!Object.hasOwn(prices, key)) return sendJson(res, 400, { error: "Equipamento inválido." });
    const economy = onlineEconomyOf(me), nextLevel = economy.gear[key] + 1, basePrice = prices[key][nextLevel];
    if (basePrice === undefined) return sendJson(res, 409, { error: "Este equipamento já está no nível máximo.", economy: onlineEconomySnapshot(economy) });
    const cost = purchaseCost(basePrice, meta.economyDifficulty);
    const debit = applyOnlineEconomyTx(me, { id: `gear-buy:${key}:${requestId}`, kind: "debit", amount: cost });
    if (!debit.ok) return sendJson(res, 409, { error: debit.error, economy: onlineEconomySnapshot(economy) });
    if (debit.duplicate) return sendJson(res, 409, { error: "Pedido económico repetido.", economy: onlineEconomySnapshot(debit.economy) });
    debit.economy.gear[key] = nextLevel; playerData(me).onlineEconomy = debit.economy;
    persistSoon(world);
    return sendJson(res, 200, { ok: true, gearId: key, level: nextLevel, cost, economy: onlineEconomySnapshot(debit.economy) });
  }

  if (type === "save_put") {
    const bruto = body.save;
    if (!bruto || typeof bruto !== "object" || Array.isArray(bruto)) return sendJson(res, 400, { error: "Save inválido." });
    let save;
    try { save = sanitizeSaveBlob(bruto); }
    catch (error) { return sendJson(res, 400, { error: error.message || "Save inválido." }); }
    const currentEconomy = onlineEconomyOf(me);
    const requestedRevision = Number(body.economyRevision);
    if (!Number.isSafeInteger(requestedRevision) || requestedRevision !== currentEconomy.revision) {
      return sendJson(res, 409, { error: "O perfil económico mudou noutro pedido. Sincroniza e tenta outra vez.", economy: onlineEconomySnapshot(currentEconomy) });
    }
    if (Date.now() - (me.lastSavePutAt || 0) < SAVE_COOLDOWN_MS) return sendJson(res, 429, { error: "Espera uns segundos entre gravações." });
    const reconciled = reconcileOnlineEconomy(currentEconomy, save, Date.now(), servers.get(world)?.economyDifficulty);
    if (!reconciled.ok) return sendJson(res, 429, { error: reconciled.error, economy: onlineEconomySnapshot(reconciled.economy), retryAfterMs: reconciled.retryAfterMs ?? null });
    const data = playerData(me); data.onlineEconomy = reconciled.economy; me.data = data;
    save = overlayOnlineEconomy(save, reconciled.economy);
    const savedAt = Date.now();
    const text = JSON.stringify({ savedAt, save });
    if (text.length > 850_000) return sendJson(res, 413, { error: "Save demasiado grande." });
    me.lastSavePutAt = savedAt;
    try { await writeAtomic(playerSavePath(world, me.id), text); }
    catch (error) { console.error("Falha ao gravar o save de", me.id, error.message); return sendJson(res, 500, { error: "Não foi possível gravar o save no servidor." }); }
    persistSoon(world);
    return sendJson(res, 200, { ok: true, savedAt, economy: onlineEconomySnapshot(reconciled.economy) });
  }

  if (type === "save_get") {
    const stored = await loadPlayerSave(world, me.id);
    if (stored?.save) stored.save = overlayOnlineEconomy(stored.save, onlineEconomyOf(me));
    return sendJson(res, 200, { ok: true, save: stored, economy: onlineEconomySnapshot(onlineEconomyOf(me)) });
  }

  if(['taxi_request','taxi_board','taxi_cancel','taxi_exit','taxi_release','taxi_status'].includes(type)){
    try{
      let taxiEconomy = null;
      if(type==='taxi_request'){
        if(me.taxiTrip&&['arriving','waiting','riding'].includes(me.taxiTrip.state))throw Error('Já tens um táxi pedido.');
        if(me.indoors||me.insideHome||me.car?.d===1||me.ride)throw Error('Sai para a rua e sai do veículo antes de chamar.');
        me.taxiTrip=createTaxiTrip(me.city??'caos',{x:me.x,z:me.z},body.destination,globalThis.crypto.randomUUID());getTrafficState(world,me.city??'caos');
      }
      if(type==='taxi_board'){
        if(!me.taxiTrip)throw Error('Não há táxi pedido.');
        if(!me.taxiTrip.paid){const profile=onlineEconomyOf(me);boardTaxi(me.taxiTrip,me,profile.cash);const debit=applyOnlineEconomyTx(me,{id:`taxi:${me.taxiTrip.id}:fare`,kind:'debit',amount:me.taxiTrip.fare});if(!debit.ok){me.taxiTrip.state='waiting';me.taxiTrip.paid=false;throw Error(debit.error);}taxiEconomy=onlineEconomySnapshot(debit.economy);me.seatId=null;persistSoon(world);}
      }
      if(type==='taxi_cancel'&&me.taxiTrip){
        if(me.taxiTrip.state==='riding'){const out=exitTaxi(me.taxiTrip,{x:me.taxiTrip.x,z:me.taxiTrip.z});if(out.refund>0){const refund=applyOnlineEconomyTx(me,{id:`taxi:${me.taxiTrip.id}:refund`,kind:'credit',amount:out.refund});if(refund.ok)taxiEconomy=onlineEconomySnapshot(refund.economy);}}
        else cancelTaxi(me.taxiTrip);
      }
      if(type==='taxi_exit'&&me.taxiTrip){
        if(me.taxiTrip.state==='riding'){const out=exitTaxi(me.taxiTrip,{x:me.taxiTrip.x,z:me.taxiTrip.z});if(out.exit){me.x=out.exit.x;me.z=out.exit.z;}if(out.refund>0){const refund=applyOnlineEconomyTx(me,{id:`taxi:${me.taxiTrip.id}:refund`,kind:'credit',amount:out.refund});if(refund.ok)taxiEconomy=onlineEconomySnapshot(refund.economy);}}
        else cancelTaxi(me.taxiTrip);
      }
      if(type==='taxi_release'&&me.taxiTrip&&!['arriving','waiting','riding'].includes(me.taxiTrip.state))me.taxiTrip=null;
      const taxis=state.players.filter(p=>p.world===world&&(p.city??'caos')===(me.city??'caos')&&p.lastSeen>Date.now()-ONLINE_MS&&p.taxiTrip&&['arriving','waiting','riding'].includes(p.taxiTrip.state)).map(p=>p.taxiTrip);
      persistSoon(world);
      return sendJson(res,200,{trip:me.taxiTrip??null,taxis,...(taxiEconomy?{economy:taxiEconomy}:{})});
    }catch(e){return sendJson(res,409,{error:e.message});}
  }
  if (type === "sync") {
    { const vitals = normaliseVitals(body.vitals); if (vitals) me.vitals = vitals; }
    const realtimeFresh = Date.now() - (me.lastWsAt ?? 0) < 1800;
    const acceptHttpMove=!realtimeFresh&&acceptsMove831(me,body);
    const previousSyncPosition = me.lastSyncPosition ?? { x: me.x, z: me.z };
    if (acceptHttpMove) {
      me.x = Math.max(-198, Math.min(198, safeNumber(body.x, me.x)));
      me.z = Math.max(-198, Math.min(198, safeNumber(body.z, me.z)));
      me.city = ["caos","porto","serra","neon"].includes(body.city) ? body.city : "caos";
      me.ry = safeNumber(body.ry, me.ry);
      if(me.seatId){const seat=(WORLD_SEATS[me.city??'caos']??[]).find(s=>s.id===me.seatId);if(!seat||Math.hypot(me.x-seat.x,me.z-seat.z)>1||body.indoors)me.seatId=null;}
      {const anim = String(body.anim ?? "idle"); me.anim = anim === "walk" ? "walk" : anim === "phone" ? "phone" : "idle";}
      me.car = sanitizeCar(body.car);
    }
    me.sleeping = Boolean(body.sleeping);
    if(acceptHttpMove){me.indoors = Boolean(body.indoors); me.insideHome = Boolean(body.insideHome); me.visiting = body.visiting ? String(body.visiting).slice(0, 64) : null;} me.tenure = body.tenure === "owned" ? "owned" : "starter";
    state.worldDays = state.worldDays ?? {};
    {
      const onl = state.players.filter((p) => p.world === world && p.lastSeen > Date.now() - 15_000 || p.id === me.id);
      if (onl.length > 0 && onl.every((p) => p.sleeping)) { state.worldDays[world] = (state.worldDays[world] ?? 0) + 1; state.worldClock = state.worldClock ?? {}; state.worldClock[world] = { minute: 420, ts: Date.now() }; for (const p of onl) p.sleeping = false; }
    }
    let rideDenied = false;
    if (acceptHttpMove) {
      const rideId = body.ride ? String(body.ride) : "";
      if (rideId && rideId !== me.id) {
        const fresh = Date.now() - 15_000;
        const drv = state.players.find((p) => p.id === rideId && p.world === world && (p.city ?? "caos") === me.city && p.lastSeen > fresh);
        const riders = state.players.filter((p) => p.world === world && p.ride === rideId && p.id !== me.id && p.lastSeen > fresh).length;
        if (drv && drv.car && drv.car.d === 1 && riders + (drv.car.n ?? 0) < 3) me.ride = rideId; else { me.ride = null; rideDenied = true; }
      } else me.ride = null;
    }
    if (body.shopUse && typeof body.shopUse === "object") {
      for (const [useLotId, per] of Object.entries(body.shopUse).slice(0, 60)) {
        const own = state.lots.find((e) => e.world === world && e.lotId === useLotId && e.ownerId === me.id);
        if (!own || !per || typeof per !== "object") continue;
        const stock = goodsOf(own);
        for (const [pid, n] of Object.entries(per).slice(0, 60)) {
          const g = stock[pid]; const units = Math.max(0, Math.min(60, Math.floor(safeNumber(n, 0))));
          if (g && units) { g.q = Math.max(0, g.q - units); lotsRev++; }
        }
      }
    }
    const incomingData = body.data && typeof body.data === "object" ? body.data : {};
    const data = playerData(me);
    if(incomingData.home&&typeof incomingData.home==='object'){
      if(data.homePropertiesVersion===1){const id=String(incomingData.homeProperty??'');if(me.insideHome&&id&&id===me.homeProperty&&PERSONAL_HOMES[id]){data.homes??={};data.homes[id]=sanitizeHome(incomingData.home);data.home=data.homes[id];}}
      else data.home=sanitizeHome(incomingData.home);
    }
    data.friendRequests = Array.isArray(data.friendRequests) ? data.friendRequests : [];
    data.friendIds = Array.isArray(data.friendIds) ? data.friendIds : [];
    // 9.4 — pedidos enviados, encontros e prémios de encontro por levantar.
    data.friendSent = Array.isArray(data.friendSent) ? data.friendSent : [];
    data.meetupInvites = Array.isArray(data.meetupInvites) ? data.meetupInvites : [];
    data.meetups = Array.isArray(data.meetups) ? data.meetups : [];
    data.meetupRewards = Array.isArray(data.meetupRewards) ? data.meetupRewards : [];
    data.inbox = Array.isArray(data.inbox) ? data.inbox : [];
    me.data = data;
    if(me.taxiTrip?.state==='riding'){me.x=me.taxiTrip.x;me.z=me.taxiTrip.z;me.ry=me.taxiTrip.ry;}
    me.lastSeen = Date.now();
    persistSoon(world);
    // 👑 GOLD (9.9.9o): revalida o passe a CADA sync — revogado perde o look gold já,
    // mesmo com a sessão aberta (antes só no join; o token durava 7 dias).
    let goldRevokedNow = false;
    if (me.look?.gold) {
      const gp = await goldValidaJoin({ goldToken: body.goldToken ?? "", goldDevice: body.goldDevice ?? "", name: me.name });
      if (!gp) { me.look = sanitizeLook(me.look); goldRevokedNow = true; console.log(`👑🚫 GOLD revogado/expirado detetado no sync: ${me.name} (${me.id}) — look limpo.`); }
    }
    const onlineSince = Date.now() - 15_000;
    // NPCs: o primeiro jogador de cada cidade publica apenas os estados dos habitantes; o trânsito pertence ao servidor.
    const ambKey = `${world}|${me.city}`;
    let amb = ambs.get(ambKey);
    if (!amb) { amb = { auth: null, seq: 0, n: [] }; ambs.set(ambKey, amb); }
    if (amb.auth !== me.id) {
      const authLive = amb.auth && state.players.some((p) => p.id === amb.auth && p.world === world && (p.city ?? "caos") === me.city && p.lastSeen > Date.now() - AUTH_TIMEOUT_MS);
      if (!authLive) { amb.auth = me.id; amb.n = []; amb.seq++; }
    }
    let ambOut = { auth: amb.auth === me.id, seq: amb.seq };
    if (ambOut.auth) {
      const inc = sanitizeAmb(body.amb);
      if (inc) { if(Array.isArray(body.amb?.residents)){const rows=body.amb.residents.filter(n=>n&&typeof n==='object').map(n=>({...n,employerLotId:staffAssignments77(state.lots,world).find(w=>w.id===n.id)?.lotId,look:sanitizeLook(n.look)}));publicInteriorService.registerResidents(world,me.city,rows);}amb.n = inc.n; publicInteriorService.updateAmbient(world,me.city,amb.n);amb.seq++; ambOut.seq = amb.seq; }
    } else if (Number(body.ambSeq) !== amb.seq) {
      ambOut = { auth: false, seq: amb.seq, n: nearNpcs(amb.n, me) };
    }
    if (!realtimeFresh) queueTrafficCollision(me, previousSyncPosition);
    me.lastSyncPosition = { x: me.x, z: me.z };
    ackTrafficCollisions(me, body.collisionAck);
    const collisions = me.pendingCollisions ?? [];
    const trafficState = getTrafficState(world, me.city ?? "caos");
    const now = Date.now();
    const fastViaWs=body.net===NET831&&body.realtime===true&&realtimeFresh;
    const rawTraffic=fastViaWs?undefined:snapshotTraffic(trafficState,now);
    const traffic=body.net===NET831?undefined:rawTraffic;
    const tc=body.net===NET831&&rawTraffic?compactTraffic831(rawTraffic,me):undefined;
    const players = fastViaWs?undefined:realtimePlayers(me, now,body.net===NET831);
    const environment = environmentForWorld(world, me.city ?? "caos", now);
    const sameLots = Number(body.lotsRev) === lotsRev;
    const lots = sameLots ? undefined : state.lots.filter((lot) => lot.world === world).map((lot) => ({ lotId: lot.lotId, ownerId: lot.ownerId, ownerName: lot.ownerName, level: lot.level, build: lot.build ?? null, salePrice: lot.salePrice ?? null, goods: publicGoods(lot) }));
    // 9.4 — encontro cumprido: os dois jogadores no mesmo sítio ganham o prémio (uma vez).
    for (const meetup of data.meetups) {
      if (!meetup || meetup.status !== "accepted") continue;
      const other = state.players.find((p) => p.id === meetup.withId && p.world === world);
      if (!other || other.lastSeen < Date.now() - 15_000) continue;
      if (!meetupMet(meetup, me, other)) continue;
      const otherData = playerData(other);
      otherData.meetupRewards = Array.isArray(otherData.meetupRewards) ? otherData.meetupRewards : [];
      const prize = meetupReward();
      meetup.status = "done"; meetup.doneAt = Date.now();
      if (!data.meetupRewards.some((r) => r.id === meetup.id)) data.meetupRewards.push({ id: meetup.id, money: prize.money, fame: prize.fame, withName: other.name, placeName: meetup.placeName });
      if (!otherData.meetupRewards.some((r) => r.id === meetup.id)) otherData.meetupRewards.push({ id: meetup.id, money: prize.money, fame: prize.fame, withName: me.name, placeName: meetup.placeName });
      const otherMeetup = (Array.isArray(otherData.meetups) ? otherData.meetups : []).find((m) => m.id === meetup.id);
      if (otherMeetup) { otherMeetup.status = "done"; otherMeetup.doneAt = meetup.doneAt; }
      other.data = otherData;
    }
    const chatSince = Number.isSafeInteger(body.chatSince) ? body.chatSince : 0;
    const chat = state.chat.filter((entry) => entry.world === world && entry.id > chatSince).slice(-80).map(({ id, pid, name, color, text, at }) => ({ id, pid: pid ?? null, name, color, text, at: at ?? null }));
    return sendJson(res, 200, {
      now, staffing77:staffAssignments77(state.lots,world),lotsRev, rideDenied, traffic, tc, collisions, environment, worldDay: state.worldDays[world] ?? 0, worldMinute: environment.minute, sleepers: state.players.filter((p) => p.world === world && p.lastSeen > onlineSince && p.sleeping).length, onlineCount: state.players.filter((p) => p.world === world && p.lastSeen > onlineSince).length, homeRevoked:me.homeRevoked??null,goldRevoked:goldRevokedNow||null,homeAccess: homeAccessOf(me), homesOpen: openHomesFor(me, now), homeGuests: state.players.filter((p) => p.world === world && p.visiting === me.id && p.lastSeen > now - ONLINE_MS).length, starterCount: starterTenants(world, now), amb: ambOut, publicInteriors:publicInteriorService.cityState(world,me.city),players, lots,
      friendRequests: data.friendRequests.slice(0, 20), friendIds: data.friendIds.slice(0, 100), permits: data.permits && typeof data.permits === "object" ? data.permits : {}, chat,
      friends: data.friendIds.slice(0, 100).map((fid) => { const f = state.players.find((p) => p.id === fid && p.world === world); return f ? { id: f.id, name: f.name, online: f.lastSeen > onlineSince, city: f.city ?? "caos", vitals: f.vitals ?? null } : null; }).filter(Boolean),
      friendSent: data.friendSent.slice(0, 50), meetupInvites: data.meetupInvites.slice(0, 20), meetups: data.meetups.slice(0, 20), meetupRewards: data.meetupRewards.slice(0, 20),
      inbox: data.inbox.slice(0, 20).map((i) => ({ id: i.id, fromName: i.fromName, amount: i.amount, note: i.note ?? null })),
    });
  }

  if (type === "home_access") {
    const a = String(body.access ?? "");
    if (!HOME_ACCESS.includes(a)) return sendJson(res, 400, { error: "Opção inválida." });
    const d = playerData(me); d.homeAccess = a; me.data = d;
    persistSoon(world);
    return sendJson(res, 200, { ok: true, access: a });
  }

  if (type === "house_visit") {
    // Aceita o id do dono (convite / lista de casas abertas) ou o lote da casa.
    let owner = null;
    if (body.ownerId) owner = state.players.find((p) => p.id === String(body.ownerId) && p.world === world);
    else { const entry = state.lots.find((e) => e.world === world && e.lotId === String(body.lotId ?? "")); if (!entry) return sendJson(res, 404, { error: "Esta casa não tem dono." }); owner = state.players.find((p) => p.id === entry.ownerId && p.world === world); }
    if (!owner) return sendJson(res, 404, { error: "O dono já não existe." });
    if(playerData(owner).homePropertiesVersion===1){const loc=PERSONAL_HOMES[owner.homeProperty];const requested=body.lotId?'lot:'+String(body.lotId):owner.homeProperty;if(!loc||requested!==owner.homeProperty||(me.city??'caos')!==loc.city||Math.hypot(me.x-loc.x,me.z-loc.z)>loc.radius)return sendJson(res,403,{error:'Dirige-te à casa exata onde o dono se encontra. Não podes abrir outra casa deste dono à distância.'});}
    if(PERSONAL_HOMES[owner.homeProperty]?.owned&&!state.lots.some(l=>l.world===world&&l.ownerId===owner.id&&'lot:'+l.lotId===owner.homeProperty))return sendJson(res,403,{error:'O dono já não possui esta casa.'});
    const ids = playerData(owner).friendIds;
    const chk = owner.id === me.id
      ? { ok: true }
      : visitCheck({ ownerInside: ownerInsideHome(owner), access: homeAccessOf(owner), isFriend: Array.isArray(ids) && ids.includes(me.id), invited: inviteOf(owner, me.id) });
    if (!chk.ok) return sendJson(res, 403, { error: chk.reason });
    me.visiting = owner.id === me.id ? null : owner.id;me.visitingProperty=owner.homeProperty??null;
    return sendJson(res, 200, { ok: true, ownerId: owner.id, ownerName: owner.name,propertyId:owner.homeProperty??null, home: sanitizeHome(activeHomeDesign(owner)) });
  }

  if (type === "home_leave") { me.visiting = null;me.visitingProperty=null; return sendJson(res, 200, { ok: true }); }

  if (type === "home_invite") {
    // Só quem está dentro da própria casa pode convidar; o convidado só entra enquanto o dono continuar lá dentro.
    if (!ownerInsideHome(me)) return sendJson(res, 403, { error: "🚪 Só podes convidar alguém estando dentro da tua casa." });
    const target = state.players.find((p) => p.id === String(body.targetId ?? "") && p.world === world && p.id !== me.id);
    if (!target || target.lastSeen < Date.now() - ONLINE_MS) return sendJson(res, 404, { error: "Esse jogador não está online." });
    target.homeInvites = target.homeInvites && typeof target.homeInvites === "object" ? target.homeInvites : {};
    target.homeInvites[me.id] = Date.now();
    return sendJson(res, 200, { ok: true, targetName: target.name });
  }

  if (type === "home_online") {
    // Lista para o dono escolher quem convidar (amigos primeiro).
    const now = Date.now(); const ids = playerData(me).friendIds;
    const list = state.players.filter((p) => p.world === world && p.id !== me.id && p.lastSeen > now - ONLINE_MS)
      .map((p) => ({ id: p.id, name: p.name, friend: Array.isArray(ids) && ids.includes(p.id), invited: Boolean(p.homeInvites?.[me.id] && now - p.homeInvites[me.id] < INVITE_TTL_MS), here: p.visiting === me.id }))
      .sort((a, b) => Number(b.friend) - Number(a.friend));
    return sendJson(res, 200, { ok: true, players: list });
  }

  if (type === "friend_request") {
    const targetId = String(body.targetId ?? "");
    if (!targetId || targetId === me.id) return sendJson(res, 400, { error: "Jogador inválido." });
    const target = state.players.find((p) => p.id === targetId && p.world === world && p.lastSeen > Date.now() - 60_000);
    if (!target) return sendJson(res, 404, { error: "Esse jogador já não está disponível." });
    const data = playerData(target);
    const requests = Array.isArray(data.friendRequests) ? data.friendRequests : [];
    if (requests.some((request) => request.fromId === me.id)) return sendJson(res, 200, { ok: true, alreadySent: true });
    if (requests.length >= 20) return sendJson(res, 409, { error: "A caixa de pedidos desse jogador está cheia." });
    data.friendRequests = [...requests, { fromId: me.id, name: me.name, at: Date.now() }];
    target.data = data;
    { const own = playerData(me); own.friendSent = [...(Array.isArray(own.friendSent) ? own.friendSent : []).filter((r) => r.toId !== target.id), { toId: target.id, name: target.name, at: Date.now() }].slice(-50); me.data = own; }
    await persist(world);
    return sendJson(res, 200, { ok: true });
  }

  if (type === "friend_accept") {
    const fromId = String(body.fromId ?? "");
    if (!fromId || fromId === me.id) return sendJson(res, 400, { error: "Pedido inválido." });
    const sender = state.players.find((p) => p.id === fromId && p.world === world);
    const ownData = playerData(me);
    const requests = Array.isArray(ownData.friendRequests) ? ownData.friendRequests : [];
    if (!sender || !requests.some((request) => request.fromId === fromId)) return sendJson(res, 404, { error: "Pedido não encontrado." });
    ownData.friendIds = [...new Set([...(Array.isArray(ownData.friendIds) ? ownData.friendIds : []), fromId])];
    ownData.friendRequests = requests.filter((request) => request.fromId !== fromId);
    const senderData = playerData(sender);
    senderData.friendIds = [...new Set([...(Array.isArray(senderData.friendIds) ? senderData.friendIds : []), me.id])];
    me.data = ownData; sender.data = senderData;
    { const sd = playerData(sender); sd.friendSent = (Array.isArray(sd.friendSent) ? sd.friendSent : []).filter((r) => r.toId !== me.id); sender.data = sd; }
    await persist(world);
    return sendJson(res, 200, { ok: true });
  }

  // 9.4 — recusar um pedido de amizade (só desaparece da lista de quem recebeu).
  if (type === "friend_decline") {
    const fromId = String(body.fromId ?? "");
    const ownData = playerData(me);
    const requests = Array.isArray(ownData.friendRequests) ? ownData.friendRequests : [];
    if (!fromId || !requests.some((request) => request.fromId === fromId)) return sendJson(res, 404, { error: "Pedido não encontrado." });
    ownData.friendRequests = requests.filter((request) => request.fromId !== fromId);
    me.data = ownData;
    const sender = state.players.find((p) => p.id === fromId && p.world === world);
    if (sender) { const sd = playerData(sender); sd.friendSent = (Array.isArray(sd.friendSent) ? sd.friendSent : []).filter((r) => r.toId !== me.id); sender.data = sd; }
    await persist(world);
    return sendJson(res, 200, { ok: true });
  }

  // 9.4 — remover a amizade (a partir dos Contactos): corta dos dois lados e cancela encontros pendentes.
  if (type === "friend_remove") {
    const targetId = String(body.targetId ?? "");
    const ownData = playerData(me);
    const friends = Array.isArray(ownData.friendIds) ? ownData.friendIds : [];
    if (!targetId || !friends.includes(targetId)) return sendJson(res, 404, { error: "Não está na tua lista de amigos." });
    ownData.friendIds = friends.filter((id) => id !== targetId);
    ownData.meetups = (Array.isArray(ownData.meetups) ? ownData.meetups : []).filter((m) => m.withId !== targetId);
    ownData.meetupInvites = (Array.isArray(ownData.meetupInvites) ? ownData.meetupInvites : []).filter((i) => i.fromId !== targetId);
    ownData.friendSent = (Array.isArray(ownData.friendSent) ? ownData.friendSent : []).filter((r) => r.toId !== targetId);
    me.data = ownData;
    const target = state.players.find((p) => p.id === targetId && p.world === world);
    if (target) {
      const td = playerData(target);
      td.friendIds = (Array.isArray(td.friendIds) ? td.friendIds : []).filter((id) => id !== me.id);
      td.meetups = (Array.isArray(td.meetups) ? td.meetups : []).filter((m) => m.withId !== me.id);
      td.meetupInvites = (Array.isArray(td.meetupInvites) ? td.meetupInvites : []).filter((i) => i.fromId !== me.id);
      target.data = td;
    }
    await persist(world);
    return sendJson(res, 200, { ok: true, targetName: target?.name ?? null });
  }

  // 9.4 — marcar encontro: proposta com sítio e ponto no mapa; o outro aceita ou recusa.
  if (type === "meetup_propose") {
    const targetId = String(body.targetId ?? "");
    if (!targetId || targetId === me.id) return sendJson(res, 400, { error: "Jogador inválido." });
    const target = state.players.find((p) => p.id === targetId && p.world === world && p.lastSeen > Date.now() - ONLINE_MS);
    if (!target) return sendJson(res, 404, { error: "Esse jogador não está online." });
    const mine = Array.isArray(playerData(me).friendIds) ? playerData(me).friendIds : [];
    const theirs = Array.isArray(playerData(target).friendIds) ? playerData(target).friendIds : [];
    if (!mine.includes(targetId) || !theirs.includes(me.id)) return sendJson(res, 403, { error: "Marcar encontro só com amigos." });
    const placeName = String(body.placeName ?? "").slice(0, 60);
    if (!placeName) return sendJson(res, 400, { error: "Escolhe um sítio para o encontro." });
    const city = ["caos", "porto", "serra", "neon"].includes(String(body.city)) ? String(body.city) : (me.city ?? "caos");
    const x = Math.max(-198, Math.min(198, safeNumber(body.x, me.x)));
    const z = Math.max(-198, Math.min(198, safeNumber(body.z, me.z)));
    const td = playerData(target);
    td.meetupInvites = (Array.isArray(td.meetupInvites) ? td.meetupInvites : []).filter((i) => i.fromId !== me.id);
    if (td.meetupInvites.length >= 15) return sendJson(res, 409, { error: "Essa pessoa tem encontros por responder." });
    const id = randomUUID();
    td.meetupInvites.push({ id, fromId: me.id, fromName: me.name, city, placeId: String(body.placeId ?? "").slice(0, 40), placeName, x, z, at: Date.now(), day: Math.max(0, Math.floor(Number(body.day) || 0)) });
    target.data = td;
    await persist(world);
    return sendJson(res, 200, { ok: true, id, targetName: target.name, placeName });
  }

  // 9.4 — responder a um convite de encontro (aceitar cria o encontro nos dois lados).
  if (type === "meetup_answer") {
    const id = String(body.id ?? "");
    const ownData = playerData(me);
    const invites = Array.isArray(ownData.meetupInvites) ? ownData.meetupInvites : [];
    const invite = invites.find((i) => i.id === id);
    if (!invite) return sendJson(res, 404, { error: "Convite não encontrado." });
    ownData.meetupInvites = invites.filter((i) => i.id !== id);
    me.data = ownData;
    const sender = state.players.find((p) => p.id === invite.fromId && p.world === world);
    if (body.accept !== true) { await persist(world); return sendJson(res, 200, { ok: true, accepted: false, fromName: sender?.name ?? invite.fromName }); }
    const entry = { id, withId: invite.fromId, withName: sender?.name ?? invite.fromName, city: invite.city, placeId: invite.placeId, placeName: invite.placeName, x: invite.x, z: invite.z, status: "accepted", at: Date.now(), ...(invite.day ? { day: invite.day } : {}) };
    ownData.meetups = [...(Array.isArray(ownData.meetups) ? ownData.meetups : []).filter((m) => m.id !== id), entry].slice(-16);
    me.data = ownData;
    if (sender) {
      const sd = playerData(sender);
      sd.meetups = [...(Array.isArray(sd.meetups) ? sd.meetups : []).filter((m) => m.id !== id), { ...entry, withId: me.id, withName: me.name }].slice(-16);
      sender.data = sd;
    }
    await persist(world);
    return sendJson(res, 200, { ok: true, accepted: true, meetup: entry });
  }

  // 9.4 — desmarcar um encontro já aceite.
  if (type === "meetup_cancel") {
    const id = String(body.id ?? "");
    const ownData = playerData(me);
    const list = Array.isArray(ownData.meetups) ? ownData.meetups : [];
    const entry = list.find((m) => m.id === id);
    if (!entry) return sendJson(res, 404, { error: "Encontro não encontrado." });
    ownData.meetups = list.filter((m) => m.id !== id);
    me.data = ownData;
    const other = state.players.find((p) => p.id === entry.withId && p.world === world);
    if (other) { const od = playerData(other); od.meetups = (Array.isArray(od.meetups) ? od.meetups : []).filter((m) => m.id !== id); other.data = od; }
    await persist(world);
    return sendJson(res, 200, { ok: true });
  }

  // 9.4 — levantar o prémio de um encontro cumprido.
  if (type === "meetup_claim") {
    const ownData = playerData(me);
    const rewards = Array.isArray(ownData.meetupRewards) ? ownData.meetupRewards : [];
    const ids = new Set(Array.isArray(body.ids) ? body.ids.map(String) : []);
    const taken = rewards.filter((r) => ids.has(r.id));
    ownData.meetupRewards = rewards.filter((r) => !ids.has(r.id));
    me.data = ownData;
    await persist(world);
    return sendJson(res, 200, { ok: true, total: taken.reduce((sum, r) => sum + Math.max(0, Math.floor(Number(r.money) || 0)), 0), fame: taken.reduce((sum, r) => sum + Math.max(0, Math.floor(Number(r.fame) || 0)), 0), received: taken.map((r) => ({ withName: r.withName, placeName: r.placeName })) });
  }

  // 🎪 9.9.9n — feira online: presença na feira + vendas ENTRE JOGADORES sem taxas.
  if (type === "feira_online") {
    const now = Date.now();
    const myFriends = Array.isArray(playerData(me).friendIds) ? playerData(me).friendIds : [];
    const players = state.players.filter((pp) => pp.world === world && pp.id !== me.id && pp.lastSeen > now - ONLINE_MS)
      .map((pp) => ({ id: pp.id, name: pp.name, city: pp.city ?? "caos", friend: myFriends.includes(pp.id), here: (pp.city ?? "caos") === "serra" && pp.x > 53 && pp.x < 147 && pp.z > 63 && pp.z < 147 }));
    const listings = [];
    for (const pp of state.players) {
      if (pp.world !== world) continue;
      for (const l of (Array.isArray(playerData(pp).feiraListings) ? playerData(pp).feiraListings : []))
        listings.push({ lid: l.lid, sellerId: pp.id, sellerName: pp.name, mine: pp.id === me.id, pid: l.pid, price: l.price });
    }
    return sendJson(res, 200, { ok: true, players, listings });
  }
  if (type === "feira_list") {
    const pid = String(body.pid ?? "").slice(0, 48);
    const price = Math.floor(safeNumber(body.price, 0));
    if (!/^[a-z0-9_]+$/.test(pid) || price < 1 || price > 1_000_000) return sendJson(res, 400, { error: "Item ou preço inválido." });
    const eco = onlineEconomyOf(me);
    if ((eco.inv[pid] || 0) < 1) return sendJson(res, 409, { error: "Não tens esse item no inventário online." });
    eco.inv[pid]--;
    const data = playerData(me);
    data.feiraListings = [...(Array.isArray(data.feiraListings) ? data.feiraListings : []), { lid: randomUUID(), pid, price, at: Date.now() }].slice(-30);
    me.data = data;
    await persist(world);
    return sendJson(res, 200, { ok: true, pid, price, economy: onlineEconomySnapshot(eco) });
  }
  if (type === "feira_unlist") {
    const lid = String(body.lid ?? "");
    const data = playerData(me);
    const list = Array.isArray(data.feiraListings) ? data.feiraListings : [];
    const entry = list.find((x) => x.lid === lid);
    if (!entry) return sendJson(res, 404, { error: "Anúncio não encontrado." });
    data.feiraListings = list.filter((x) => x.lid !== lid);
    const eco = onlineEconomyOf(me);
    eco.inv[entry.pid] = (eco.inv[entry.pid] || 0) + 1;
    me.data = data;
    await persist(world);
    return sendJson(res, 200, { ok: true, economy: onlineEconomySnapshot(eco) });
  }
  if (type === "feira_buy_player") {
    const lid = String(body.lid ?? "");
    let seller = null, listing = null;
    for (const pp of state.players) {
      if (pp.world !== world || pp.id === me.id) continue;
      const l = (Array.isArray(playerData(pp).feiraListings) ? playerData(pp).feiraListings : []).find((x) => x.lid === lid);
      if (l) { seller = pp; listing = l; break; }
    }
    if (!seller || !listing) return sendJson(res, 404, { error: "Esse anúncio já não existe." });
    const price = Math.floor(Number(listing.price) || 0);
    if (price < 1) return sendJson(res, 400, { error: "Preço inválido." });
    // sem taxas: paga-se exatamente o preço anunciado e o vendedor recebe exatamente o mesmo.
    const debit = applyOnlineEconomyTx(me, { id: `feira-buy:${lid}`, kind: "debit", amount: price });
    if (!debit.ok || debit.duplicate) return sendJson(res, 409, { error: debit.duplicate ? "Pedido repetido." : "Saldo insuficiente para esta compra.", economy: onlineEconomySnapshot(onlineEconomyOf(me)) });
    const creditRes = applyOnlineEconomyTx(seller, { id: `feira-sale:${lid}`, kind: "credit", amount: price });
    if (!creditRes.ok) {
      applyOnlineEconomyTx(me, { id: `feira-buy-refund:${lid}`, kind: "credit", amount: price });
      return sendJson(res, 409, { error: "Não foi possível concluir a venda (dinheiro devolvido)." });
    }
    const sd = playerData(seller);
    sd.feiraListings = (Array.isArray(sd.feiraListings) ? sd.feiraListings : []).filter((x) => x.lid !== lid);
    sd.inbox = [...(Array.isArray(sd.inbox) ? sd.inbox : []), { id: `feira-sale:${lid}`, fromId: me.id, fromName: me.name, amount: 0, note: `🎪 Vendeste ${listing.pid} na feira por $${price} (sem taxas)` }].slice(-20);
    seller.data = sd;
    const eco = onlineEconomyOf(me);
    eco.inv[listing.pid] = (eco.inv[listing.pid] || 0) + 1;
    me.data = playerData(me);
    await persist(world);
    return sendJson(res, 200, { ok: true, pid: listing.pid, price, sellerName: seller.name, economy: onlineEconomySnapshot(debit.economy) });
  }

  // 9.7.0 — a transferência antiga (só entre amigos e sem comprovativo) foi removida:
  // agora só existe o WyPress, com conta, limites e comprovativo assinado.
  // ── 9.9.9j TRANSFERÊNCIA BANCÁRIA (diferente do WyPress): banco → banco de outro jogador.
  // ⚡ Sem demora: chega já, taxa 2% (mín $5). 🕐 Com demora: chega em ~30 min, sem taxa.
  if (type === "bank_transfer") {
    const destinoNome = cleanText(String(body.to ?? ""), 24);
    const amount = Math.floor(safeNumber(body.amount, 0));
    const mode = body.mode === "normal" ? "normal" : "instant";
    const base = String(body.requestId ?? `${Date.now()}-${Math.floor(Math.random() * 1e6)}`).replace(/[^A-Za-z0-9:_-]/g, "").slice(0, 64) || String(Date.now());
    if (!destinoNome || !Number.isSafeInteger(amount) || amount <= 0 || amount > 1_000_000) return sendJson(res, 400, { error: "Nome do destinatário ou valor inválido (máx $1.000.000)." });
    const alvo = state.players.find((p) => p.world === world && p.name === destinoNome && p.id !== me.id);
    if (!alvo) return sendJson(res, 404, { error: "Jogador não existe neste servidor (o nome tem de ser exato)." });
    const fee = mode === "instant" ? Math.max(5, Math.ceil(amount * 0.02)) : 0;
    const total = amount + fee;
    if (onlineEconomyOf(me).bank < total) return sendJson(res, 409, { error: `Saldo bancário insuficiente (transferência + taxa = $${total.toLocaleString("pt-BR")}).` });
    const debit = applyOnlineBankEconomyTx(me, { id: `bt-send:${base}`, kind: "debit", amount: total });
    if (!debit.ok) return sendJson(res, 409, { error: debit.error });
    if (debit.duplicate) return sendJson(res, 409, { error: "Pedido de transferência repetido." });
    const dataAlvo = playerData(alvo);
    dataAlvo.bankIncoming = [{ id: `bt:${base}`, from: me.name, amount, mode, at: Date.now(), readyAt: mode === "instant" ? Date.now() : Date.now() + 30 * 60000 }, ...(Array.isArray(dataAlvo.bankIncoming) ? dataAlvo.bankIncoming : [])].slice(0, 40);
    alvo.data = dataAlvo;
    await persist(world);
    return sendJson(res, 200, { ok: true, fee, total, entrega: mode === "instant" ? "entrega imediata" : "entrega em ~30 min", economy: onlineEconomySnapshot(debit.economy) });
  }
  if (type === "bank_transfer_claim") {
    const data = playerData(me);
    const lista = Array.isArray(data.bankIncoming) ? data.bankIncoming : [];
    const agora = Date.now();
    const prontos = lista.filter((t) => t && t.readyAt <= agora);
    let pago = 0; const pagos = []; const de = [];
    for (const t of prontos) {
      const credit = applyOnlineBankEconomyTx(me, { id: `bt-claim:${t.id}`, kind: "credit", amount: Math.floor(Number(t.amount) || 0) });
      if (!credit.ok || credit.duplicate) continue;
      pago += Math.floor(Number(t.amount) || 0); pagos.push(t.id); de.push(String(t.from ?? ""));
    }
    if (pagos.length) { data.bankIncoming = lista.filter((t) => !pagos.includes(t.id)); me.data = data; await persist(world); }
    return sendJson(res, 200, { ok: true, pago, de: [...new Set(de)], pendentes: lista.filter((t) => !pagos.includes(t.id)).map((t) => ({ from: t.from, amount: t.amount, faltaMin: Math.max(0, Math.ceil((t.readyAt - agora) / 60000)) })) });
  }

  if (type === "buy" || type === "upgrade") {
    const lot = LOTS.find((entry) => entry.id === body.lotId);
    if (!lot) return sendJson(res, 400, { error: "Lote inválido." });
    const existing = state.lots.find((entry) => entry.world === world && entry.lotId === lot.id);
    const economy = onlineEconomyOf(me);
    if (type === "buy") {
      if (existing) return sendJson(res, 409, { error: `Já pertence a ${existing.ownerName}.` });
      const cost = purchaseCost(lot.price, meta.economyDifficulty);
      const data = playerData(me);
      let permits = {};
      if (lot.kind === "plot") {
        permits = data.permits && typeof data.permits === "object" ? data.permits : {};
        const gate = canBuyPlot(lot, permits[lot.id], gameDay);
        if (!gate.ok) return sendJson(res, gate.status, { error: gate.error });
      }
      const debit = applyOnlineEconomyTx(me, { id: `lot-buy:${lot.id}:${requestId}`, kind: "debit", amount: cost });
      if (!debit.ok) return sendJson(res, 409, { error: debit.error, economy: onlineEconomySnapshot(economy) });
      if (debit.duplicate) return sendJson(res, 409, { error: "Pedido económico repetido.", economy: onlineEconomySnapshot(debit.economy) });
      if (lot.kind === "plot") { const next = { ...permits }; delete next[lot.id]; data.permits = next; me.data = data; }
      state.lots.push({ world, lotId: lot.id, ownerId: me.id, ownerName: me.name, level: 1, goods: {}, build: null });
      lotsRev++; await persist(world);
      return sendJson(res, 200, { ok: true, cost, economy: onlineEconomySnapshot(debit.economy) });
    }
    if (!existing || existing.ownerId !== me.id) return sendJson(res, 403, { error: "Este negócio não pertence a você." });
    if (lot.kind === "plot") {
      if (!existing.build) return sendJson(res, 409, { error: "Constrói primeiro algo no terreno." });
    }
    const buildDef = lot.kind === "plot" ? PLOT_BUILDS.find((x) => x.id === existing.build) : undefined;
    const cost = purchaseCost(Math.round((buildDef ? buildDef.price : lot.price) * existing.level * 0.8), meta.economyDifficulty);
    const debit = applyOnlineEconomyTx(me, { id: `lot-upgrade:${lot.id}:${requestId}`, kind: "debit", amount: cost });
    if (!debit.ok) return sendJson(res, 409, { error: debit.error, economy: onlineEconomySnapshot(onlineEconomyOf(me)) });
    if (debit.duplicate) return sendJson(res, 409, { error: "Pedido económico repetido.", economy: onlineEconomySnapshot(debit.economy) });
    existing.level += 1;
    lotsRev++; await persist(world);
    return sendJson(res, 200, { ok: true, cost, level: existing.level, economy: onlineEconomySnapshot(debit.economy) });
  }

  if (type === "plot_build" || type === "plot_demolish") {
    const lotId = String(body.lotId ?? ""); const def = LOTS.find((l) => l.id === lotId);
    const entry = state.lots.find((e) => e.world === world && e.lotId === lotId && e.ownerId === me.id);
    if (!def || def.kind !== "plot" || !entry) return sendJson(res, 403, { error: "Este terreno não pertence a você." });
    let economy = onlineEconomyOf(me);
    if (type === "plot_build") {
      const b = PLOT_BUILDS.find((x) => x.id === String(body.build ?? ""));
      if (!b) return sendJson(res, 400, { error: "Construção inválida." });
      if (entry.build) return sendJson(res, 409, { error: "Já existe uma construção neste terreno. Demole-a primeiro." });
      const cost = purchaseCost(b.price, servers.get(world)?.economyDifficulty);
      const debit = applyOnlineEconomyTx(me, { id: `plot-build:${lotId}:${requestId}`, kind: "debit", amount: cost });
      if (!debit.ok) return sendJson(res, 409, { error: debit.error, economy: onlineEconomySnapshot(economy) });
      if (debit.duplicate) return sendJson(res, 409, { error: "Pedido económico repetido.", economy: onlineEconomySnapshot(debit.economy) });
      economy = debit.economy;
      entry.build = b.id; entry.level = 1;
    } else {
      const b = PLOT_BUILDS.find((x) => x.id === entry.build);
      const baseRefund = b ? Math.round(b.price * 0.25 * Math.max(1, entry.level ?? 1)) : 0;
      const credit = baseRefund ? applyOnlineEconomyTx(me, { id: `plot-demolish:${lotId}:${requestId}`, kind: "credit", amount: purchaseCost(baseRefund, servers.get(world)?.economyDifficulty) }) : null;
      if (credit && !credit.ok) return sendJson(res, 409, { error: credit.error });
      if (credit?.duplicate) return sendJson(res, 409, { error: "Pedido económico repetido.", economy: onlineEconomySnapshot(credit.economy) });
      if (credit) economy = credit.economy;
      entry.build = null; entry.level = 1;
    }
    lotsRev++; await persist(world);
    return sendJson(res, 200, { ok: true, build: entry.build, economy: onlineEconomySnapshot(economy) });
  }

  if (type === "shop_stock" || type === "shop_price") {
    const entry = state.lots.find((e) => e.world === world && e.lotId === String(body.lotId ?? ""));
    if (!entry || entry.ownerId !== me.id) return sendJson(res, 403, { error: "Este negócio não pertence a você." });
    const prod = productOf(entry.lotId, String(body.productId ?? ""));
    if (!prod) return sendJson(res, 400, { error: "Este negócio não vende esse produto." });
    const stock = goodsOf(entry); const cur = stock[prod.id];
    if (type === "shop_stock") {
      const qty = Math.max(1, Math.min(200, Math.floor(safeNumber(body.qty, 0))));
      const add = Math.min(qty, MAX_UNITS - (cur?.q ?? 0));
      if (add <= 0) return sendJson(res, 409, { error: `Limite de ${MAX_UNITS} unidades deste produto.` });
      const cost = add * prod.wholesale;
      const economy = onlineEconomyOf(me);
      const debit = applyOnlineEconomyTx(me, { id: `shop-stock:${entry.lotId}:${prod.id}:${requestId}`, kind: "debit", amount: cost });
      if (!debit.ok) return sendJson(res, 409, { error: debit.error, economy: onlineEconomySnapshot(economy) });
      if (debit.duplicate) return sendJson(res, 409, { error: "Pedido económico repetido.", economy: onlineEconomySnapshot(debit.economy) });
      stock[prod.id] = { q: (cur?.q ?? 0) + add, p: prod.retail };
      lotsRev++; await persist(world);
      return sendJson(res, 200, { ok: true, added: add, cost, goods: publicGoods(entry), economy: onlineEconomySnapshot(debit.economy) });
    }
    const b = priceBounds(prod); const price = Math.max(b.min, Math.min(b.max, Math.round(safeNumber(body.price, prod.retail))));
    stock[prod.id] = { q: cur?.q ?? 0, p: price };
    lotsRev++; await persist(world);
    return sendJson(res, 200, { ok: true, price, goods: publicGoods(entry) });
  }

  if (type === "shop_buy") {
    const entry = state.lots.find((e) => e.world === world && e.lotId === String(body.lotId ?? ""));
    if (!entry) return sendJson(res, 404, { error: "Esta loja não tem dono." });
    if (entry.ownerId === me.id) return sendJson(res, 400, { error: "Não podes comprar na tua própria loja." });
    const owner = state.players.find((p) => p.id === entry.ownerId && p.world === world);
    if (!owner) return sendJson(res, 404, { error: "O dono desta loja já não existe." });
    const prod = productOf(entry.lotId, String(body.productId ?? ""));
    if (!prod) return sendJson(res, 400, { error: "Produto inválido." });
    if (Date.now() - (me.lastShopAt || 0) < 250) return sendJson(res, 429, { error: "Calma, uma compra de cada vez." });
    const qty = Math.max(1, Math.min(MAX_BUY, Math.floor(safeNumber(body.qty, 1))));
    const stock = goodsOf(entry); const g = stock[prod.id];
    if (!g || g.q < qty) return sendJson(res, 409, { error: "Sem stock suficiente.", goods: publicGoods(entry) });
    const toBag = body.toBag === true;
    const carried = toBag ? carriedFromProduct(prod) : null;
    if (toBag && (!carried || prod.home || !prod.fx)) return sendJson(res, 400, { error: "Este produto não pode ser guardado na mochila." });
    const buyerProfile = onlineEconomyOf(me);
    const bagQty = toBag ? Math.min(qty, Math.floor(bagFree(buyerProfile.bag, Object.values(buyerProfile.inv).reduce((sum, n) => sum + n, 0)) / Math.max(1, carried.slot))) : qty;
    if (bagQty < 1) return sendJson(res, 409, { error: "A mochila está cheia.", economy: onlineEconomySnapshot(buyerProfile), goods: publicGoods(entry) });
    const gross = prod.retail * bagQty;
    if (Math.floor(safeNumber(body.expect, -1)) !== gross) return sendJson(res, 409, { error: "O preço mudou. Confirma de novo.", goods: publicGoods(entry) });
    const economy = sanitizeEconomyDifficulty(servers.get(world)?.economyDifficulty);
    // q110/q20: o preço da etiqueta é o preço final — o comprador paga o que está à venda
    // e o vendedor recebe o valor da venda (ganhos a 100% no padrão).
    const total = gross;
    const sellerAmount = Math.max(0, Math.round(earnedMoney(gross, economy)));
    const sellerProfile = onlineEconomyOf(owner);
    if (sellerProfile.cash + sellerAmount > 1_000_000_000) return sendJson(res, 409, { error: "O saldo do vendedor atingiu o limite de segurança." });
    const debit = applyOnlineEconomyTx(me, { id: `shop-buy:${entry.lotId}:${prod.id}:${requestId}`, kind: "debit", amount: total });
    if (!debit.ok) return sendJson(res, 409, { error: debit.error, economy: onlineEconomySnapshot(buyerProfile) });
    if (debit.duplicate) return sendJson(res, 409, { error: "Pedido económico repetido.", economy: onlineEconomySnapshot(debit.economy) });
    if (toBag) { const bagResult = bagAdd(debit.economy.bag, carried.id, bagQty, Object.values(debit.economy.inv).reduce((sum, n) => sum + n, 0), carried); debit.economy.bag = bagResult.bag; playerData(me).onlineEconomy = debit.economy; }
    if (sellerAmount > 0) { const sale = applyOnlineEconomyTx(owner, { id: `shop-sale:${entry.lotId}:${prod.id}:${me.id}:${requestId}`, kind: "credit", amount: sellerAmount }); if (!sale.ok) { applyOnlineEconomyTx(me, { id: `shop-rollback:${entry.lotId}:${requestId}`, kind: "credit", amount: total }); return sendJson(res, 409, { error: sale.error, economy: onlineEconomySnapshot(onlineEconomyOf(me)) }); } }
    me.lastShopAt = Date.now();
    g.q -= bagQty; lotsRev++;
    const ownerData = playerData(owner); ownerData.inbox = Array.isArray(ownerData.inbox) ? ownerData.inbox : [];
    const note = `${me.name} comprou ${bagQty}× ${prod.name} em ${LOTS.find((l) => l.id === entry.lotId)?.name ?? entry.lotId}`;
    if (ownerData.inbox.length >= 200) ownerData.inbox[ownerData.inbox.length - 1].amount += sellerAmount;
    else ownerData.inbox.push({ id: randomUUID(), fromId: me.id, fromName: me.name, amount: sellerAmount, at: Date.now(), note });
    owner.data = ownerData;
    await persist(world);
    return sendJson(res, 200, { ok: true, productId: prod.id, qty: bagQty, total, sellerAmount, goods: publicGoods(entry), economy: onlineEconomySnapshot(debit.economy) });
  }

  // 9.5 — mercado de terrenos entre jogadores: pôr à venda, retirar e comprar a outro jogador.
  if (type === "lot_list" || type === "lot_unlist" || type === "lot_purchase") {
    const lotId = String(body.lotId ?? "");
    const def = LOTS.find((l) => l.id === lotId);
    const entry = state.lots.find((e) => e.world === world && e.lotId === lotId);
    if (!def || def.kind !== "plot") return sendJson(res, 400, { error: "Só os terrenos livres podem ser vendidos entre jogadores." });

    if (type === "lot_list") {
      const r = marketList({ entry, def, price: body.price, meId: me.id });
      if (!r.ok) return sendJson(res, r.status, { error: r.error });
      lotsRev++; await persist(world);
      return sendJson(res, 200, { ok: true, price: r.salePrice, net: r.net, fee: r.fee });
    }
    if (type === "lot_unlist") {
      const r = marketUnlist({ entry, meId: me.id });
      if (!r.ok) return sendJson(res, r.status, { error: r.error });
      lotsRev++; await persist(world);
      return sendJson(res, 200, { ok: true });
    }
    const seller = entry ? state.players.find((p) => p.id === entry.ownerId && p.world === world) : null;
    const sellerData = seller ? playerData(seller) : null;
    const asking = Math.floor(Number(entry?.salePrice) || 0), buyerEconomy = onlineEconomyOf(me), sellerEconomy = seller ? onlineEconomyOf(seller) : null;
    if (!seller || !sellerData || asking <= 0 || entry.ownerId === me.id) return sendJson(res, 409, { error: "Este terreno já não está à venda." });
    if (buyerEconomy.cash < asking) return sendJson(res, 409, { error: "Saldo insuficiente para comprar este terreno.", economy: onlineEconomySnapshot(buyerEconomy) });
    const sellerNet = Math.round(asking * 0.95);
    if (sellerEconomy && sellerEconomy.cash + sellerNet > 1_000_000_000) return sendJson(res, 409, { error: "O saldo do vendedor atingiu o limite de segurança." });
    const debit = applyOnlineEconomyTx(me, { id: `market-buy:${lotId}:${requestId}`, kind: "debit", amount: asking });
    if (!debit.ok) return sendJson(res, 409, { error: debit.error, economy: onlineEconomySnapshot(buyerEconomy) });
    if (debit.duplicate) return sendJson(res, 409, { error: "Pedido económico repetido.", economy: onlineEconomySnapshot(debit.economy) });
    const r = marketPurchase({ entry, def, buyerId: me.id, buyerName: me.name, seller, sellerData });
    if (!r.ok) { const refund = applyOnlineEconomyTx(me, { id: `market-refund:${lotId}:${requestId}`, kind: "credit", amount: asking }); return sendJson(res, r.status, { error: r.error, economy: onlineEconomySnapshot(refund.economy) }); }
    if (seller && r.net > 0) applyOnlineEconomyTx(seller, { id: `market-sale:${lotId}:${me.id}:${requestId}`, kind: "credit", amount: r.net });
    if (seller) seller.data = sellerData;
    lotsRev++; await persist(world);
    return sendJson(res, 200, { ok: true, price: r.price, fee: r.fee, sellerName: r.sellerName, build: r.build, level: r.level, economy: onlineEconomySnapshot(debit.economy) });
  }

  if (type === "sell") {
    const index = state.lots.findIndex((entry) => entry.world === world && entry.lotId === String(body.lotId) && entry.ownerId === me.id);
    if (index < 0) return sendJson(res, 404, { error: "Este negócio já não pertence a você." });
    const currentLot = state.lots[index];
    let goodsRefund = 0;
    for (const [pid, g] of Object.entries(goodsOf(currentLot))) { const prod = productOf(currentLot.lotId, pid); if (prod && g.q > 0) goodsRefund += Math.round(g.q * prod.wholesale * 0.4); }
    const def = LOTS.find((l) => l.id === currentLot.lotId);
    const build = PLOT_BUILDS.find((b) => b.id === currentLot.build);
    const baseRefund = def?.kind === "plot" ? Math.round(def.price * 0.5 + (build ? build.price * 0.5 * (currentLot.level ?? 1) : 0)) : Math.round((def?.price ?? 0) * 0.5 * (currentLot.level ?? 1));
    const payout = earnedMoney(baseRefund + goodsRefund, servers.get(world)?.economyDifficulty);
    const economy = onlineEconomyOf(me);
    const credit = payout > 0 ? applyOnlineEconomyTx(me, { id: `lot-sell:${currentLot.lotId}:${requestId}`, kind: "credit", amount: payout }) : null;
    if (credit && !credit.ok) return sendJson(res, 409, { error: credit.error, economy: onlineEconomySnapshot(economy) });
    const [removed] = state.lots.splice(index, 1); lotsRev++;if(me.homeProperty==='lot:'+removed.lotId){me.homeRevoked=me.homeProperty;me.homeProperty=null;me.insideHome=false;me.indoors=false;}
    await persist(world);
    return sendJson(res, 200, { ok: true, lotId: removed.lotId, goodsRefund, payout, economy: onlineEconomySnapshot(credit?.economy ?? economy) });
  }

  if (type === "chat") {
    const text = String(body.text ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 120);
    if (!text) return sendJson(res, 200, { ok: true });
    if (Date.now() - (me.lastChatAt || 0) < 700) return sendJson(res, 429, { error: "Espera um instante antes de enviar outra mensagem." });
    me.lastChatAt = Date.now();
    state.chat.push({ id: state.nextChatId++, world, pid: me.id, name: me.name, color: me.color, text, at: Date.now() });
    state.chat = state.chat.slice(-500);
    persistSoon(world);
    return sendJson(res, 200, { ok: true });
  }

  if (type === "leave") {
    me.lastSeen = 0;me.seatId=null;
    persistSoon(world);
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 400, { error: "Ação inválida." });
}

const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon",
  ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf", ".txt": "text/plain; charset=utf-8",
  ".mp3":"audio/mpeg", ".ogg":"audio/ogg", ".wav":"audio/wav",
  ".webmanifest": "application/manifest+json; charset=utf-8",
};

// 8.9.3 — Os ficheiros do jogo iam crus: 4 MB de CityGame.js por cada visita nova e
// sem cache longa. Agora vão comprimidos (brotli/gzip, guardados em memória) e os
// ficheiros com hash no nome ficam "imutáveis" no browser. Foi isto que fazia o
// Render marcar MB/s a cada carregamento.
const compressedCache = new Map();
const COMPRESSIBLE = new Set([".js", ".mjs", ".css", ".html", ".json", ".svg", ".txt", ".webmanifest", ".map"]);
function acceptEncoding(req, name) {
  return new RegExp(`(^|,)\\s*${name}\\s*(;|,|$)`, "i").test(String(req.headers["accept-encoding"] ?? ""));
}
async function compressedFile(file, stat, encoding) {
  const key = `${file}|${stat.mtimeMs}|${encoding}`;
  const hit = compressedCache.get(key);
  if (hit) return hit;
  const raw = await fs.readFile(file);
  const body = encoding === "br"
    ? zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: raw.length } })
    : zlib.gzipSync(raw, { level: 6 });
  // mantém o cache pequeno: o jogo tem ~14 MB de ficheiros
  if (compressedCache.size > 60) compressedCache.clear();
  const entry = { body, raw, etag: `"${stat.size.toString(36)}-${Math.round(stat.mtimeMs).toString(36)}-${encoding}"` };
  compressedCache.set(key, entry);
  return entry;
}
async function sendStaticFile(req, res, file) {
  const stat = await fs.stat(file);
  const ext = path.extname(file).toLowerCase();
  const hashed = file.includes(`${path.sep}assets${path.sep}`);
  const cacheControl = hashed
    ? "public, max-age=31536000, immutable"
    : (ext === ".html" || file.endsWith("sw.js") || ext === ".webmanifest") ? "no-cache" : "public, max-age=86400";
  const etagBase = `"${stat.size.toString(36)}-${Math.round(stat.mtimeMs).toString(36)}"`;
  if (String(req.headers["if-none-match"] ?? "") === etagBase) { res.writeHead(304, { ETag: etagBase, "Cache-Control": cacheControl, "X-Content-Type-Options": "nosniff" }); return res.end(); }
  if (COMPRESSIBLE.has(ext) && stat.size > 1024) {
    const encoding = acceptEncoding(req, "br") ? "br" : acceptEncoding(req, "gzip") ? "gzip" : null;
    if (encoding) {
      const packed = await compressedFile(file, stat, encoding);
      if (String(req.headers["if-none-match"] ?? "") === packed.etag) { res.writeHead(304, { ETag: packed.etag, "Cache-Control": cacheControl, Vary: "Accept-Encoding" }); return res.end(); }
      res.writeHead(200, {
        "Content-Type": MIME[ext] || "application/octet-stream", "Content-Length": packed.body.length,
        "Content-Encoding": encoding, "Cache-Control": cacheControl, Vary: "Accept-Encoding", ETag: packed.etag,
      });
      return res.end(req.method === "HEAD" ? undefined : packed.body);
    }
  }
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream", "Content-Length": stat.size, "Cache-Control": cacheControl, ETag: etagBase, "X-Content-Type-Options": "nosniff", "Referrer-Policy": "same-origin" });
  if (req.method === "HEAD") return res.end();
  const stream = createReadStream(file); stream.on("error", () => res.destroy()); res.on("close", () => stream.destroy()); stream.pipe(res);
}

await loadState();
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    // CONFIGURAÇÃO LOCAL — para quem monta o servidor na própria máquina (antes de pôr online)
    if (url.pathname === "/admin-local" && req.method === "GET") { res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); res.end(ADMIN_LOCAL_HTML); return; }
    if (url.pathname === "/admin-local/estado" && req.method === "GET") {
      const cfg = await serverCfg();
      const g = await goldEstado();
      const r = await redeEstado();
      const autenticado = await adminLocalAutorizado(req, String(url.searchParams.get("pin") ?? ""));
      if (!autenticado) return sendJson(res, 401, { pinNecessario: true, autenticado: false });
      return sendJson(res, 200, { autenticado: true, pinNecessario: false, nome: cfg.nome ?? "", exigirRede: cfg.exigirRede === true, pareado: !!g.pareadoEm || !!process.env.GOLD_SYNC_KEY, codigo: g.pareadoEm ? null : g.pareamento ?? null, rede: { nos: r.conhecidos.length, atualizadoHaMin: r.atualizadoEm ? Math.round((Date.now() - r.atualizadoEm) / 60000) : null } });
    }
    if (url.pathname === "/admin-local/guardar" && req.method === "POST") {
      const bodyL = await readBody(req).catch(() => ({}));
      if (!(await adminLocalAutorizado(req, cleanText(bodyL.pin ?? "", 24)))) return sendJson(res, 401, { error: "PIN errado (ou usa a própria máquina do servidor)." });
      const cfg = await serverCfg();
      const reinicia = bodyL.porta !== undefined && Number(bodyL.porta) !== PORT;
      if (bodyL.nome !== undefined) cfg.nome = cleanText(bodyL.nome, 40);
      if (bodyL.exigirRede !== undefined) cfg.exigirRede = bodyL.exigirRede === true;
      await writeAtomic(SERVER_CFG_FILE, JSON.stringify(cfg, null, 2));
      return sendJson(res, 200, { ok: true, reinicia });
    }
    if (url.pathname.startsWith("/api/")) return await handleApi(req, res, url);
    if (API_ONLY) return sendJson(res, 404, { error: "API apenas. Abra a interface Vite na porta 3000." });
    if (req.method !== "GET" && req.method !== "HEAD") return sendJson(res, 405, { error: "Método não permitido." });
    // 9.8.5 — sem build, a raiz deixou de rebentar com 500: diz o que fazer.
    if (!existsSync(path.join(DIST_DIR, "index.html"))) {
      // 9.9.9j — pacote só-servidor: este endereço é multiplayer, o jogo é distribuído à parte.
      return sendJson(res, 200, {
        servidor: "Urbanix — servidor multiplayer (o jogo em si é distribuído à parte pelo criador)",
        comoJogar: "Abre o jogo Urbanix e ligar-te a este endereço na lista de servidores.",
        api: "/api/health",
        versao: "9.9.9j",
      });
    }
    const decoded = decodeURIComponent(url.pathname);
    const requested = path.resolve(DIST_DIR, `.${decoded}`);
    if (requested !== DIST_DIR && !requested.startsWith(DIST_DIR + path.sep)) return sendJson(res, 403, { error: "Caminho inválido." });
    let file = requested;
    try {
      const stat = await fs.stat(file);
      if (stat.isDirectory()) file = path.join(file, "index.html");
      await fs.access(file);
    } catch {
      // Ficheiros com extensão (manifest, ícones, scripts) em falta devolvem 404 em vez da página do jogo.
      if (path.extname(decoded)) return sendJson(res, 404, { error: "Ficheiro não encontrado. Execute npm run build." });
      file = path.join(DIST_DIR, "index.html");
    }
    if(['.mp3','.ogg','.wav'].includes(path.extname(file))){
      const stat=await fs.stat(file),size=stat.size;let start=0,end=size-1,code=200;
      if(req.headers.range){const match=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);if(!match||(!match[1]&&!match[2])){res.writeHead(416,{'Content-Range':`bytes */${size}`});return res.end();}if(!match[1])start=Math.max(0,size-Number(match[2]));else{start=Number(match[1]);if(match[2])end=Math.min(end,Number(match[2]));}if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=size||end<start){res.writeHead(416,{'Content-Range':`bytes */${size}`});return res.end();}code=206;}
      res.writeHead(code,{'Content-Type':MIME[path.extname(file)],'Accept-Ranges':'bytes','Content-Length':end-start+1,'Cache-Control':'public, max-age=3600',...(code===206?{'Content-Range':`bytes ${start}-${end}/${size}`}:{})});
      if(req.method==='HEAD')return res.end();const stream=createReadStream(file,{start,end});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);return;
    }
    return await sendStaticFile(req, res, file);
  } catch (error) {
    console.error("Erro no servidor:", error);
    if (!res.headersSent) sendJson(res, 500, { error: "Erro interno do servidor." });
  }
});

server.on("upgrade", (req, socket, head) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const key = req.headers["sec-websocket-key"];
  if (url.pathname !== "/ws" || req.headers.upgrade?.toLowerCase() !== "websocket" || req.headers["sec-websocket-version"] !== "13" || typeof key !== "string") {
    socket.write("HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n"); socket.destroy(); return;
  }
  socket.write([
    "HTTP/1.1 101 Switching Protocols", "Upgrade: websocket", "Connection: Upgrade",
    `Sec-WebSocket-Accept: ${websocketAccept(key)}`, "\r\n",
  ].join("\r\n"));
  const peer = { socket, buffer: Buffer.alloc(0), player: null, lastInputAt: 0, closed: false };
  realtimePeers.add(peer);
  const drop = (code = 1000, reason = "") => {
    if (peer.closed) return;
    peer.closed = true; realtimePeers.delete(peer);
    if (!socket.destroyed) closeWebSocket(socket, code, reason);
  };
  const onMessage = (raw) => {
    let message;
    try { message = JSON.parse(raw); } catch { return drop(1007, "JSON inválido"); }
    if (!peer.player) {
      if (message.type !== "auth") return drop(1008, "Autenticação necessária");
      const player = authPlayer(message);
      if (!player) return drop(1008, "Sessão inválida");
      peer.player = player;
      peer.net=message.net===NET831?NET831:0;peer.wire=createWire831();peer.lastSnapshotAt=0;
      if (typeof message.hidden === "boolean") peer.hidden = message.hidden; // reconexão com a aba fechada continua calada
      player.lastSeen = Date.now();
      try { socket.write(encodeWebSocketFrame(JSON.stringify({ type: "ready", net:peer.net, now: Date.now() }))); } catch { drop(); }
      return;
    }
    if (message.type === "input") {
      const now = Date.now();
      // 9.9.1 — o aviso «escondi-me» não pode cair no tecto dos 24 ms: se o input anterior
      // fosse recente, o servidor ficava a mandar snapshots para uma aba que ninguém vê.
      const mudaVisibilidade = typeof message.hidden === "boolean" && message.hidden !== (peer.hidden === true);
      if (!mudaVisibilidade && now - peer.lastInputAt < 24) return;
      peer.lastInputAt = now;
      // 8.9.3 — com o jogo em segundo plano ninguém está a ver nada: param os snapshots.
      if (typeof message.hidden === "boolean") {
        const wasHidden = peer.hidden === true;
        peer.hidden = message.hidden;
        if (wasHidden && !message.hidden) peer.wire = createWire831(); // volta com um retrato completo
      }
      if (message.hidden === true) { peer.player.lastSeen = now; return; }
      applyRealtimeInput(peer.player, message);
    } else if (message.type === "leave") {
      peer.player.lastSeen = 0;peer.player.seatId=null;
      drop();
    }
  };
  socket.on("data", (chunk) => consumeWebSocketFrames(peer, chunk, onMessage, drop));
  socket.on("close", () => drop());
  socket.on("error", () => drop());
  if (head?.length) consumeWebSocketFrames(peer, head, onMessage, drop);
});

// Negotiated clients: 15 Hz players/deltas, 5 Hz compact nearby traffic.
const realtimeSnapshotTimer = setInterval(() => {
  const now = Date.now(),cache=new Map();
  for (const peer of realtimePeers) {
    const me = peer.player;
    if (!me || peer.closed || peer.socket.destroyed || now - me.lastSeen > ONLINE_MS) continue;
    if (peer.hidden) { me.lastSeen = now; peer.lastSnapshotAt = now; continue; }
    // 8.9.3 — todos os clientes a 15 Hz. Antes os que não falavam o protocolo binário
    // recebiam 30 snapshots JSON por segundo (o dobro do tráfego, sem ganho visível).
    if(now-(peer.lastSnapshotAt??0)<65)continue;
    if(peer.net===NET831){
      // Do not queue obsolete deltas. Closing forces a clean full baseline on reconnect.
      if(peer.socket.writableLength>65536){closeWebSocket(peer.socket,1013,'Ligação lenta: ressincronizar');peer.socket.destroy();realtimePeers.delete(peer);continue;}
      peer.lastSnapshotAt=now;
    }
    const key=me.world+':'+(me.city??'caos');let shared=cache.get(key);
    if(!shared){shared={traffic:snapshotTraffic(getTrafficState(me.world,me.city??'caos'),now),environment:environmentForWorld(me.world,me.city??'caos',now)};cache.set(key,shared);}
    const data={now,city:me.city??'caos',players:realtimePlayers(me,now,peer.net===NET831),...shared,collisions:Array.isArray(me.pendingCollisions)?me.pendingCollisions:[],me};
    const payload=peer.net===NET831?packWire831(peer.wire,data):{type:'snapshot',now,players:data.players,traffic:data.traffic,environment:data.environment,collisions:data.collisions};
    try { peer.socket.write(encodeWebSocketFrame(JSON.stringify(payload))); }
    catch { realtimePeers.delete(peer); peer.closed = true; peer.socket.destroy(); }
  }
}, 1000 / 30);
realtimeSnapshotTimer.unref?.();
const realtimePingTimer = setInterval(() => {
  const frame = encodeWebSocketFrame(Buffer.alloc(0), 0x9);
  for (const peer of realtimePeers) {
    if (!peer.closed && !peer.socket.destroyed) {
      try { peer.socket.write(frame); } catch { realtimePeers.delete(peer); peer.socket.destroy(); }
    }
  }
}, 25_000);
realtimePingTimer.unref?.();

server.keepAliveTimeout = 30_000;
server.on("connection", (socket) => socket.setNoDelay(true));
const CODIGO_ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
try { await serverCfg(); } catch (e) { console.error("config local:", e.message); }
try {
  const g = await goldEstado();
  if (!process.env.GOLD_SYNC_KEY && !g.pareadoEm) {
    g.pareamento ||= Array.from({ length: 6 }, () => CODIGO_ALFABETO[Math.floor(Math.random() * CODIGO_ALFABETO.length)]).join("");
    await writeAtomic(GOLD_FILE, JSON.stringify(g, null, 2));
    console.log(`👑 PAREAMENTO GOLD — código: ${g.pareamento}`);
    console.log("   Este servidor ainda não aceita passes GOLD. No painel do criador (KeyServ), usa este código em \"🔗 Parear servidor\". Nada de variáveis de ambiente!");
  } else if (g.pareadoEm) console.log(`👑 GOLD pareado desde ${g.pareadoEm} — passes ativos neste servidor.`);
} catch (e) { console.error("GOLD arranque:", e.message); }

server.listen(PORT, HOST, () => {
  console.log(`\nUrbanix multiplayer ativo em ${HOST}:${PORT}`);
  if (!API_ONLY && !process.env.HOST) {
    console.log(`Local: http://127.0.0.1:${PORT}`);
    const interfaces = os.networkInterfaces();
    for (const [name, list] of Object.entries(interfaces)) {
      for (const address of list || []) {
        if (address.family === "IPv4" && !address.internal) console.log(`${name}: http://${address.address}:${PORT}`);
      }
    }
  }
  console.log(`Anfitrião "${HOST_NAME}" · até ${MAX_SERVERS} servidores · dados em data/servers/<CÓDIGO>/ (meta, mundo, chat e um ficheiro por jogador). Ctrl+C para parar.\n`);
});

