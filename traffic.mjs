import {trafficPool,applyTrafficDemand} from './src/lib/traffic-demand.mjs';
import {stepRoadCars,trafficCenter,trafficHeading,feiraGap} from './src/lib/traffic-rules.mjs';
import {CAR_DESIGNS,npcCarModel} from './src/lib/car-designs.mjs';
/** Simulação autoritativa do trânsito. Este módulo corre apenas no servidor Node.js. */
import { CITY_ROADS, CITY_TRAFFIC } from "./src/lib/map-roads.mjs";

// Mundo 2x2 (v5.5): as ruas e o número de carros vêm de src/lib/map-roads.mjs (a mesma fonte do cliente).
export const TRAFFIC_CITIES = Object.fromEntries(Object.keys(CITY_ROADS).map((id) => [id, { count: CITY_TRAFFIC[id], roads: CITY_ROADS[id] }]));

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const laneSign = (car) => car.lane > 0 ? 1 : -1;
const carCenter=trafficCenter;
const carHalf = (car) => car.dir === "h"
  ? { hx: car.len / 2, hz: 1 }
  : { hx: 1, hz: car.len / 2 };

export function createTrafficState(cityId, now = Date.now()) {
  const def = TRAFFIC_CITIES[cityId];
  if (!def) throw new Error(`Cidade de trânsito desconhecida: ${cityId}`);
  const cars = [];
  for (let i = 0; i < trafficPool(def.count); i++) {
    const road = def.roads[i % def.roads.length];
    const isBus = i % 9 === 4;
    const len = CAR_DESIGNS[npcCarModel(cityId,i)].length;
    const speed = (isBus ? 9 : 12) + (i % 4) * 3.5;
    const cross = def.roads
      .filter((other) => other.dir !== road.dir && other.at > road.from && other.at < road.to && road.at > other.from && road.at < other.to)
      .map((other) => other.at).sort((a, b) => a - b);
    const span = road.to - road.from + 60;
    cars.push({
      idx: i, road: road.at, dir: road.dir, speed, lane: i % 2 === 0 ? 1.5 : -1.5,
      len, from: road.from, to: road.to, gap: feiraGap(cityId, road.dir, road.at),
      pos: road.from - 30 + ((i * 37.3) % span), v: speed, cross,crossWidths:Object.fromEntries(def.roads.filter(r=>r.dir!==road.dir).map(r=>[r.at,r.w/2])), blk: 0, ghost: 0,
    });
  }
  for(const c of cars)if(c.road===0&&Math.abs(c.pos)<24)c.pos=-Math.sign(c.lane)*26;
  // Mesma regra de espaçamento inicial do cliente.
  for (let pass = 0; pass < 6; pass++) {
    let moved = false;
    for (const car of cars) {
      const sg = laneSign(car);
      for (const other of cars) {
        if (other === car || other.dir !== car.dir || other.road !== car.road || other.lane !== car.lane) continue;
        if (Math.abs(other.pos - car.pos) < (car.len + other.len) / 2 + 8 && other.idx < car.idx) {
          car.pos -= sg * ((car.len + other.len) / 2 + 10);
          moved = true;
        }
      }
    }
    if (!moved) break;
  }
  return { cityId, cars, createdAt: now, lastStepAt: now, previous: new Map() };
}

/** Avança os carros no servidor. Obstáculos são veículos conduzidos por jogadores. */
export function stepTraffic(state, dtSeconds, obstacles = [], nowSeconds = Date.now() / 1000) {
  const d = clamp(Number(dtSeconds) || 0, 0, 0.05);
  if (d <= 0) return;
  applyTrafficDemand(state.cars,TRAFFIC_CITIES[state.cityId].count,state.calendar?.day??1,state.calendar?.minute??720,d,Number(process.env.CITY_TRAFFIC_DENSITY??1));
  stepRoadCars(state.cars,d,obstacles,nowSeconds);
  state.lastStepAt += d * 1000;
}

export function snapshotTraffic(state, at = Date.now()) {
  return state.cars.map((car) => {
    const { x, z } = carCenter(car);
    return {
      enabled:car.enabled!==false,i: car.idx, pos: car.pos, v: car.v, x, z,
      ry:trafficHeading(car),
      dir: car.dir, len: car.len, ghost: car.ghost > 0, at,
    };
  });
}

/** Testa interseção entre o movimento de um jogador e a caixa de um carro. */
export function playerTrafficHit(player, trafficState, previousPosition = null) {
  if (!player || player.ride) return null;
  const driving = Boolean(player.car?.d === 1);
  const px = Number(player.x) || 0;
  const pz = Number(player.z) || 0;
  const oldX = Number(previousPosition?.x ?? px);
  const oldZ = Number(previousPosition?.z ?? pz);
  const half = driving ? { hx: 2.1, hz: 1.05 } : { hx: 0.48, hz: 0.48 };

  for (const car of trafficState.cars) {
    if(car.enabled===false)continue;
    if(car.v<.5&&(!driving||Math.hypot(px-oldX,pz-oldZ)<.025))continue;
    const center = carCenter(car);
    const roadHalf = carHalf(car);
    const hx = half.hx + roadHalf.hx;
    const hz = half.hz + roadHalf.hz;
    // Verifica o ponto final e o segmento percorrido entre atualizações de rede.
    const steps = Math.max(1, Math.ceil(Math.hypot(px - oldX, pz - oldZ) / 0.35));
    for (let step = 0; step <= steps; step++) {
      const t = step / steps;
      const x = oldX + (px - oldX) * t;
      const z = oldZ + (pz - oldZ) * t;
      if (Math.abs(x - center.x) <= hx && Math.abs(z - center.z) <= hz) {
        let dx = x - center.x;
        let dz = z - center.z;
        if(Math.hypot(dx,dz)<1e-6){dx=car.dir==='v'?Math.sign(car.lane):0;dz=car.dir==='h'?Math.sign(car.lane):0;}
        const length = Math.hypot(dx, dz) || 1;
        return {
          kind: driving ? "vehicle" : "pedestrian",
          carIndex: car.idx,
          damage: driving ? 6 : 10,
          knockX: driving ? 0 : (dx / length) * 30,
          knockZ: driving ? 0 : (dz / length) * 30,
        };
      }
    }
  }
  return null;
}
