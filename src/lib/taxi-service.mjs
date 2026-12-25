// 8.6 · Táxi: rotas na estrada, anti-encravamento, cancelar e sair a qualquer momento.
// Mantém a API histórica (taxiStop, taxiRoute, createTaxiTrip, boardTaxi, stepTaxiTrip) e acrescenta
// estado de viagem útil para o telefone: progresso, tempo estimado, espera e reembolso parcial.
import { CITY_ROADS } from './map-roads.mjs';
import { signalPhase } from './traffic-rules.mjs';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const TAXI_STATES = ['arriving', 'waiting', 'riding', 'complete', 'cancelled', 'dropped'];
export const TAXI_ACTIVE = ['arriving', 'waiting', 'riding'];
export const TAXI_WAIT_MAX = 120;      // segundos à espera do passageiro
export const TAXI_FARE_BASE = 18;      // bandeirada
export const TAXI_FARE_UNIT = 0.18;    // por metro
export const TAXI_CRUISE = 11;         // velocidade média usada no tempo estimado
export const TAXI_REFUND_SHARE = 0.5;  // devolução se saíres no primeiro quarto

const isActive = (t) => !!t && TAXI_ACTIVE.includes(t.state);
const routeOf = (t) => (['arriving', 'waiting'].includes(t.state) ? t.arrival : t.route);

/** Ponto de recolha/entrega na berma mais próxima de uma rua. */
export function taxiStop(city, p) {
  if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z) || Math.abs(p.x) > 200 || Math.abs(p.z) > 200) throw Error('Escolhe um ponto válido nesta cidade.');
  let best;
  for (const [i, r] of CITY_ROADS[city].entries()) {
    let along = Math.max(r.from + 10, Math.min(r.to - 10, r.dir === 'h' ? p.x : p.z));
    if (r.at === 0 && Math.abs(along) < 20) along = along < 0 ? -20 : 20;
    const foot = r.dir === 'h' ? { x: along, z: r.at } : { x: r.at, z: along }, d = dist(p, foot);
    if (!best || d < best.distance) {
      const side = (r.dir === 'h' ? p.z : p.x) >= r.at ? 1 : -1;
      best = { ...foot, road: i, distance: d, walk: r.dir === 'h' ? { x: along, z: r.at + side * (r.w / 2 + 2) } : { x: r.at + side * (r.w / 2 + 2), z: along } };
    }
  }
  return best;
}

/** Rota de estrada entre dois pontos (Dijkstra na grelha de ruas). */
export function taxiRoute(city, from, to) {
  const roads = CITY_ROADS[city], nodes = [], edges = [], add = (p, rs) => { const i = nodes.length; nodes.push({ ...p, roads: rs }); edges.push([]); return i; };
  for (let i = 0; i < roads.length; i++) for (let j = i + 1; j < roads.length; j++) {
    const a = roads[i], b = roads[j];
    if (a.dir === b.dir) continue;
    const h = a.dir === 'h' ? a : b, v = a.dir === 'v' ? a : b;
    if (v.at < h.from || v.at > h.to || h.at < v.from || h.at > v.to || (v.at === 0 && h.at === 0)) continue;
    add({ x: v.at, z: h.at }, [i, j]);
  }
  const start = add(from, [from.road]), end = add(to, [to.road]);
  for (let r = 0; r < roads.length; r++) {
    const road = roads[r], on = nodes.map((p, i) => ({ p, i })).filter((n) => n.p.roads.includes(r)).sort((a, b) => (road.dir === 'h' ? a.p.x - b.p.x : a.p.z - b.p.z));
    for (let j = 1; j < on.length; j++) {
      const a = on[j - 1], b = on[j], av = road.dir === 'h' ? a.p.x : a.p.z, bv = road.dir === 'h' ? b.p.x : b.p.z;
      if (road.at === 0 && av < 0 && bv > 0) continue;
      const d = dist(a.p, b.p);
      edges[a.i].push({ to: b.i, d }); edges[b.i].push({ to: a.i, d });
    }
  }
  const costs = new Map([[start, 0]]), previous = new Map(), todo = new Set(nodes.map((_, i) => i));
  while (todo.size) {
    let at = -1, min = Infinity;
    for (const i of todo) if ((costs.get(i) ?? Infinity) < min) { at = i; min = costs.get(i); }
    if (at < 0) break;
    todo.delete(at);
    if (at === end) break;
    for (const e of edges[at]) if (min + e.d < (costs.get(e.to) ?? Infinity)) { costs.set(e.to, min + e.d); previous.set(e.to, at); }
  }
  if (!costs.has(end)) throw Error('Não há percurso de estrada para este destino.');
  const route = [];
  for (let i = end; i !== undefined; i = previous.get(i)) { route.unshift(nodes[i]); if (i === start) break; }
  const points = [];
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1], b = route[i], dx = b.x - a.x, dz = b.z - a.z, n = Math.hypot(dx, dz);
    if (n < .01) continue;
    const offset = { x: dz / n * 1.5, z: dx / n * 1.5 };
    if (!points.length) points.push({ x: a.x + offset.x, z: a.z + offset.z, axis: Math.abs(dx) > Math.abs(dz) ? 'h' : 'v' });
    points.push({ x: b.x + offset.x, z: b.z + offset.z, axis: Math.abs(dx) > Math.abs(dz) ? 'h' : 'v', junction: i < route.length - 1 });
  }
  if (points.length < 2) throw Error('Escolhe um destino um pouco mais afastado.');
  return { points, length: costs.get(end) };
}

/** Cria o pedido: táxi a caminho → à espera → viagem. */
export function createTaxiTrip(city, p, destination, id) {
  const pickup = taxiStop(city, p), dropoff = taxiStop(city, destination);
  if (dist(pickup, dropoff) < 12) throw Error('O destino fica demasiado perto.');
  const r = CITY_ROADS[city][pickup.road];
  const spawn = taxiStop(city, r.dir === 'h' ? { x: pickup.x + (pickup.x > 0 ? -65 : 65), z: pickup.z } : { x: pickup.x, z: pickup.z + (pickup.z > 0 ? -65 : 65) });
  const arrival = taxiRoute(city, spawn, pickup), ride = taxiRoute(city, pickup, dropoff);
  const fare = TAXI_FARE_BASE + Math.ceil(ride.length * TAXI_FARE_UNIT);
  return {
    id, city, state: 'arriving', pickup, dropoff,
    arrival: arrival.points, route: ride.points,
    length: ride.length, lengthToPickup: arrival.length,
    base: TAXI_FARE_BASE, perUnit: TAXI_FARE_UNIT, fare,
    index: 1, x: arrival.points[0].x, z: arrival.points[0].z, ry: 0, v: 0,
    wait: 0, paid: false, refund: 0, delivered: false,
    blocked: 0, idle: 0, hiccup: 0, off: 0, side: 0, forced: false,
    startedAt: 0, rodeFor: 0,
  };
}

/** Entrar no táxi e pagar a viagem. */
export function boardTaxi(t, p, money) {
  if (t.state !== 'waiting' || dist(p, t.pickup.walk) > 8) throw Error('Aproxima-te do ponto de recolha e aguarda o táxi.');
  if (money < t.fare) throw Error('Saldo insuficiente para a viagem.');
  t.state = 'riding'; t.paid = true; t.index = 0; t.junctionCommitted = -1; t.v = 0;
  t.blocked = 0; t.idle = 0; t.off = 0; t.rodeFor = 0;
  return t.fare;
}

/** Cancelar antes de embarcar: não há cobrança (o dinheiro só sai ao entrar). */
export function cancelTaxi(t) {
  if (!t) throw Error('Não há táxi pedido.');
  if (t.state === 'riding') throw Error('A viagem já começou. Usa "Sair do táxi" para terminar aqui.');
  if (!['arriving', 'waiting'].includes(t.state)) throw Error('Este pedido já terminou.');
  t.state = 'cancelled'; t.v = 0; t.cancelledAt = t.wait ?? 0;
  return t;
}

/**
 * Sair do táxi durante a viagem. Devolve o ponto de saída (berma) para o jogo colocar o atleta.
 * Se sair no primeiro quarto do percurso devolve metade da tarifa (reembolso único).
 */
export function exitTaxi(t, at = null) {
  if (!t) throw Error('Não há táxi pedido.');
  if (t.state !== 'riding') throw Error('Não estás dentro do táxi.');
  const progress = taxiProgress(t);
  const spot = at ?? { x: t.x, z: t.z };
  const stop = taxiStop(t.city, spot);
  t.state = 'dropped'; t.v = 0;
  t.exit = { x: stop.walk.x, z: stop.walk.z };
  t.refund = !t.refundPaid && progress < .25 ? Math.round(t.fare * TAXI_REFUND_SHARE) : 0;
  t.refundPaid = t.refund > 0;
  t.droppedAt = progress;
  return { exit: t.exit, refund: t.refund, progress };
}

/** Progresso da viagem (0 a 1). */
export function taxiProgress(t) {
  if (!isActive(t)) return t?.state === 'complete' ? 1 : 0;
  const route = routeOf(t);
  if (t.state === 'arriving' || t.state === 'waiting') {
    // Fase de recolha: 0% quando é chamado, 100% quando chega à berma.
    const total = route.reduce((a, p, i) => (i ? a + dist(route[i - 1], p) : 0), 0) || 1;
    const done = route.slice(0, Math.max(0, t.index)).reduce((a, p, i) => (i ? a + dist(route[i - 1], p) : 0), 0);
    return t.state === 'waiting' ? 1 : clamp(done / total, 0, 1);
  }
  const travelled = Math.max(0, route.slice(0, Math.max(0, t.index)).reduce((a, p, i) => (i ? a + dist(route[i - 1], p) : 0), 0));
  return clamp(travelled / Math.max(1, t.length ?? 1), 0, 1);
}

/** Tempo estimado até ao destino (segundos), com margem para cruzamentos. */
export function taxiEta(t) {
  if (!isActive(t) || t.state === 'waiting') return 0;
  const route = routeOf(t);
  let left = 0;
  for (let i = Math.max(0, t.index); i < route.length; i++) left += dist(i ? route[i - 1] : t, route[i]);
  const junctions = route.slice(Math.max(0, t.index)).filter((p) => p.junction).length;
  // 1.35 cobre as paragens em semáforos e o desvio à volta de carros parados.
  return Math.round((left / TAXI_CRUISE) * 1.35 + junctions * 1.5);
}

/** Resumo curto para o telefone (sem expor a geometria toda). */
export function taxiStatus(t) {
  if (!t) return null;
  return {
    id: t.id, state: t.state, fare: t.fare, paid: !!t.paid, refund: t.refund ?? 0,
    progress: taxiProgress(t), eta: taxiEta(t),
    waitLeft: t.state === 'waiting' ? Math.max(0, Math.round(TAXI_WAIT_MAX - (t.wait ?? 0))) : 0,
    waitMax: TAXI_WAIT_MAX, hiccup: t.hiccup ?? 0, exit: t.exit ?? null,
    length: Math.round(t.length ?? 0), droppedAt: t.droppedAt ?? null,
  };
}

/** Um ponto bloqueia o caminho? Devolve a projeção frontal e o desvio lateral. */
function blockerAhead(t, dx, dz, obstacles, reach) {
  let best = null;
  for (const o of obstacles) {
    if (!o || !Number.isFinite(o.x) || !Number.isFinite(o.z)) continue;
    const vx = o.x - t.x, vz = o.z - t.z;
    if (Math.hypot(vx, vz) > reach) continue;
    const ahead = vx * dx + vz * dz;              // >0 = à frente
    const lateral = vx * dz - vz * dx;            // desvio lateral
    if (ahead < .4 || ahead > reach || Math.abs(lateral) > 1.9) continue;
    // Trânsito que segue no mesmo sentido e a andar não é um bloqueio: segue-o em vez de parar.
    const flowing = (o.vx ?? 0) * dx + (o.vz ?? 0) * dz;
    if (flowing > 2 && ahead > 2.2) continue;
    if (!best || ahead < best.ahead) best = { ahead, lateral, x: o.x, z: o.z, kind: o.kind ?? 'car' };
  }
  return best;
}

/**
 * Um passo do táxi. Nunca fica preso: se um carro ou outro táxi bloquear,
 * desvia-se para o lado, depois passa devagar e, em último caso, o motorista
 * salta para o ponto seguinte da rota.
 */
export function stepTaxiTrip(t, dt, seconds, obstacles = []) {
  if (!isActive(t)) return t;
  dt = Math.min(.1, Math.max(0, dt));
  if (t.state === 'waiting') { t.wait = (t.wait ?? 0) + dt; if (t.wait > TAXI_WAIT_MAX) { t.state = 'cancelled'; t.v = 0; } return t; }
  const route = routeOf(t), target = route[t.index];
  if (!target) { t.state = t.state === 'arriving' ? 'waiting' : 'complete'; t.v = 0; return t; }

  // Direção da estrada neste troço.
  const near = route[Math.max(0, Math.min(route.length - 1, t.index))];
  const prev = route[Math.max(0, t.index - 1)] ?? near;
  let dx = near.x - prev.x, dz = near.z - prev.z;
  if (Math.hypot(dx, dz) < .01) { dx = target.x - t.x; dz = target.z - t.z; }
  const len = Math.max(1e-6, Math.hypot(dx, dz));
  dx /= len; dz /= len;
  const px = -dz, pz = dx; // perpendicular (lado positivo)

  // Bloqueio à frente → manobra, sem nunca voltar a encravar.
  const block = blockerAhead(t, dx, dz, obstacles, 6.5);
  if (block) {
    t.clear = 0;
    t.blocked = (t.blocked ?? 0) + dt;
    if (t.blocked > .6) {
      // escolhe o lado com mais espaço e desvia-se para lá (máx. 1.4 da linha da via)
      if (!t.side) t.side = block.lateral >= 0 ? -1 : 1;
      t.off = clamp((t.off ?? 0) + t.side * dt * 3.2, -1.4, 1.4);
    }
    if (t.blocked > 1.8) t.forced = true; // já tentou desviar-se: passa devagar
  } else {
    // Só volta à via depois de a estrada estar livre algum tempo (evita oscilar).
    t.clear = (t.clear ?? 0) + dt;
    if (t.clear > .5) {
      t.blocked = 0;
      t.side = 0;
      t.forced = false;
      t.off = (t.off ?? 0) * Math.max(0, 1 - dt * 2.4);
      if (Math.abs(t.off) < .02) t.off = 0;
    }
  }

  // Nunca passar por cima do monumento central.
  let off = t.off ?? 0;
  if (Math.hypot(target.x + px * off, target.z + pz * off) < 5.2) { off = 0; t.off = 0; }
  const aim = { x: target.x + px * off, z: target.z + pz * off };
  const d = dist(t, aim);
  const aimDx = (aim.x - t.x) / Math.max(1e-6, d), aimDz = (aim.z - t.z) / Math.max(1e-6, d);
  t.ry = Math.atan2(aimDx, aimDz);

  if (d < .6) { // chegou ao ponto
    t.x = aim.x; t.z = aim.z; t.index++; t.junctionCommitted = -1; t.idle = 0;
    return t;
  }

  // Semáforo: só entra no cruzamento com verde; depois de entrar, sai sempre.
  let signalLimit = Infinity;
  if (target.junction && t.junctionCommitted !== t.index) {
    if (d <= 8 && signalPhase(seconds)[target.axis] === 'green') t.junctionCommitted = t.index;
    else if (signalPhase(seconds)[target.axis] !== 'green') signalLimit = Math.max(0, d - 8);
  }

  // Bloqueado: aproxima-se devagar, desvia-se e só pára quando o obstáculo está mesmo em cima.
  const blockedNow = !!block && !t.forced;
  const gap = block ? block.ahead : Infinity;
  const creep = gap > 3.2 ? 4 : Math.abs(t.off ?? 0) > .7 ? 1.8 : 0;
  const cruise = blockedNow ? Math.min(TAXI_CRUISE, creep) : t.forced ? 2.6 : TAXI_CRUISE;
  const desired = Math.min(cruise, Math.sqrt(Math.max(0, 12 * signalLimit)));
  t.v = Math.max(0, Math.min(desired, (t.v ?? 0) + 6 * dt));
  const travel = Math.min(d, t.v * dt, signalLimit);
  const bx = t.x, bz = t.z;
  t.x += aimDx * travel; t.z += aimDz * travel;
  if (t.state === 'riding') t.rodeFor = (t.rodeFor ?? 0) + dt;

  // Vigia: se ficou demasiado tempo sem progredir, salta para o ponto seguinte.
  if (signalLimit === 0) t.idle = 0; // parado no vermelho é normal
  else if (Math.hypot(t.x - bx, t.z - bz) < .012) {
    t.idle = (t.idle ?? 0) + dt;
    if (t.idle > 12) {
      const next = route[Math.min(route.length - 1, t.index + 1)] ?? target;
      t.x = next.x; t.z = next.z; t.index = Math.min(route.length, t.index + 1);
      t.idle = 0; t.blocked = 0; t.forced = false; t.off = 0; t.side = 0; t.hiccup = (t.hiccup ?? 0) + 1;
    }
  } else if (signalLimit !== 0) t.idle = 0;
  return t;
}
