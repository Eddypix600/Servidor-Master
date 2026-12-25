// Colisões e navegação (A*) de cada cidade. Os habitantes preferem passeios e contornam edifícios.
import {groundHeight,lampSpots,ObstacleIndex,SMALL_PROP_SCALE,FURNITURE} from "./world-physics";
import { feiraGeo } from "./feira.mjs";
import type {SeatSpot,Obstacle} from "./world-physics";
import type { CityDef, Lot } from "./world";
import { placeSolid, waterRects } from "./world";
import { SIDEWALK } from "./cityplan";
import { rng } from "./game";

const CELL = 2;

export type TreeSpot = { x: number; z: number; s: number };
export type Prop = { type: "tree" | "bench" | "bin" | "hydrant" | "planter"; x: number; z: number; rot: number; id?:string; y?:number };
export type Pad = { x: number; z: number; w: number; d: number; dir: "h" | "v"; side: 1 | -1; forPlace?: string; shop?: boolean; places?: string[] };

/** 9.9.9f — true se (x,z) cai dentro de um recinto aberto (kind "feira"), com margem de 2 m. */
function insideOpenVenue(city: CityDef, x: number, z: number): boolean {
  return city.places.some((pl) => pl.kind === "feira" && Math.abs(x - pl.x) < pl.w / 2 + 2 && Math.abs(z - pl.z) < pl.d / 2 + 2);
}

export class CityMap {
  readonly half: number;
  readonly n: number;
  readonly trees: TreeSpot[] = [];
  readonly pads: Pad[] = [];
  readonly props: Prop[] = [];
  readonly seats:SeatSpot[]=[];
  readonly lamps:ReturnType<typeof lampSpots>;
  private furniture=new ObstacleIndex([]);
  private grid: Uint8Array;
  private cost: Float32Array;
  private water: { x: number; z: number; w: number; d: number }[];
  // obstáculos estáticos pré-calculados (cx, cz, meia-largura, meia-profundidade) para blocked() não percorrer objetos a cada chamada
  private rects = new Float32Array(0); private nRects = 0;
  private treeCells = new Map<number, number[]>();
  // buffers reutilizados pelo A* (evita alocar ~100 KB por pesquisa de caminho)
  private pedestrianEdges = new Map<number,boolean>();
  private aG = new Float32Array(0); private aParent = new Int32Array(0); private aFs = new Float32Array(0);
  private aSeen = new Uint32Array(0); private aClosed = new Uint32Array(0); private aStamp = 0; private aHeap: number[] = [];

  constructor(readonly city: CityDef, readonly lots: Lot[]) {
    this.half = city.half;
    this.n = Math.ceil((city.half * 2) / CELL);
    this.water = waterRects(city);
    // 9.9.9f — candeeiros não entram em recintos abertos (ex.: a Feira da Serra tem os seus próprios postes)
    this.lamps=lampSpots(city).filter(p=>Math.hypot(p.x,p.z)>14&&!insideOpenVenue(city,p.x,p.z));
    this.buildRects();
    this.generatePads();
    this.generateTrees();
    this.buildTreeCells();
    this.generateProps();
    // 9.9.9f — mobilidade de rua (árvores/bancos/lixeiras) também fica de fora de recintos abertos
    if (this.props.length) this.props = this.props.filter((p) => !insideOpenVenue(this.city, p.x, p.z));
    this.addSeatsAndColliders();
    this.buildTreeCells();
    this.grid = new Uint8Array(this.n * this.n);
    this.cost = new Float32Array(this.n * this.n);
    for (let j = 0; j < this.n; j++) for (let i = 0; i < this.n; i++) {
      const x = this.cx(i), z = this.cx(j);
      const idx = j * this.n + i;
      this.grid[idx] = this.blocked(x, z, .55) ? 1 : 0;
      const kind = this.surface(x, z);
      this.cost[idx] = kind === 2 ? 2.4 : kind === 1 ? 0.7 : 1;
    }
  }

  private cx(i: number) { return -this.half + (i + 0.5) * CELL; }
  private ci(v: number) { return Math.max(0, Math.min(this.n - 1, Math.floor((v + this.half) / CELL))); }

  /** 0 = relva/terreno, 1 = passeio, 2 = estrada */
  surface(x: number, z: number): 0 | 1 | 2 {
    const radial=Math.hypot(x,z);if(radial<12&&radial>4.65)return 2;
    let result: 0 | 1 | 2 = 0;
    for (const r of this.city.roads) {
      const along = r.dir === "h" ? x : z, across = r.dir === "h" ? z : x;
      if (along < r.from || along > r.to) continue;
      const d = Math.abs(across - r.at);
      if (d < r.w / 2) return 2;
      if (d < r.w / 2 + SIDEWALK) result = 1;
    }
    return result;
  }

  /** Faixas de passagem coincidentes com as zebras desenhadas em engine.ts. */
  private crossings: {x:number;z:number;hx:number;hz:number}[] | null = null;
  pedestrianRoad(x: number, z: number) {
    if (this.surface(x,z)!==2) return true;
    if (Math.hypot(x,z)<13) return false;
    if(!this.crossings){this.crossings=[];
      for(const h of this.city.roads.filter(r=>r.dir==='h'))for(const v of this.city.roads.filter(r=>r.dir==='v')){
        if(h.at===0&&v.at===0)continue;
        if(v.at<h.from||v.at>h.to||h.at<v.from||h.at>v.to)continue;
        for(const side of [-1,1]){this.crossings.push({x:v.at+side*(v.w/2+2.2),z:h.at,hx:1.6,hz:h.w/2+.6});this.crossings.push({x:v.at,z:h.at+side*(h.w/2+2.2),hx:v.w/2+.6,hz:1.6});}
      }
    }
    for(const c of this.crossings)if(Math.abs(x-c.x)<c.hx&&Math.abs(z-c.z)<c.hz)return true;
    return false;
  }
  nearestPedestrian(x:number,z:number) {
    const f=this.nearestFree(x,z);
    // 9.7.2 — o percurso passa a começar num nó alinhado à grelha (o centro da célula) e tem de
    // estar ligado ao ponto pedido por uma linha andável. Sem isto, o primeiro passo saía da
    // posição real para um nó do outro lado de um banco/árvore e atravessava-o de lado.
    const centro=(px:number,pz:number)=>({x:this.cx(this.ci(px)),z:this.cx(this.ci(pz))});
    const ok=(nx:number,nz:number)=>!this.grid[this.ci(nz)*this.n+this.ci(nx)]&&this.pedestrianRoad(nx,nz)
      &&this.pedestrianSegment(nx,nz,this.cx(this.ci(nx)),this.cx(this.ci(nz)))&&this.pedestrianSegment(x,z,nx,nz);
    // segunda linha: o nó só tem de estar livre (sem exigir a linha andável até ao ponto pedido),
    // para nunca devolver um nó bloqueado — era isso que deixava percursos sem solução.
    const livre=(nx:number,nz:number)=>!this.grid[this.ci(nz)*this.n+this.ci(nx)]&&this.pedestrianRoad(nx,nz)
      &&this.pedestrianSegment(nx,nz,this.cx(this.ci(nx)),this.cx(this.ci(nz)));
    const c0=centro(f.x,f.z);
    if(ok(c0.x,c0.z))return c0;
    if(ok(f.x,f.z))return f;
    for(let r=1;r<22;r++)for(let a=0;a<24;a++){
      const nx=this.cx(this.ci(x+Math.cos(a*Math.PI/12)*r)),nz=this.cx(this.ci(z+Math.sin(a*Math.PI/12)*r));
      if(this.surface(nx,nz)!==2&&ok(nx,nz))return {x:nx,z:nz};
    }
    for(let r=1;r<22;r++)for(let a=0;a<24;a++){
      const nx=this.cx(this.ci(x+Math.cos(a*Math.PI/12)*r)),nz=this.cx(this.ci(z+Math.sin(a*Math.PI/12)*r));
      if(this.surface(nx,nz)!==2&&livre(nx,nz))return {x:nx,z:nz};
    }
    if(livre(c0.x,c0.z))return c0;
    return f;
  }
  pedestrianSegment(ax:number,az:number,bx:number,bz:number) {
    const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/.1));
    for(let i=1;i<=n;i++){const t=i/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t;if(!this.pedestrianRoad(x,z)||this.blocked(x,z,.45))return false;}
    return true;
  }

  onPier(x: number, z: number) {
    return this.city.piers.some((p) => Math.abs(x - p.x) <= p.w / 2 && Math.abs(z - p.z) <= p.d / 2);
  }

  private buildRects() {
    const out: number[] = [];
    for (const p of this.city.places) if (placeSolid(p)) out.push(p.x, p.z, p.w / 2, p.d / 2);
    for (const b of this.city.houses) out.push(b.x, b.z, b.w / 2, b.d / 2);
    for (const l of this.lots) out.push(l.x, l.z, 2.5, 2.5);
    this.rects = Float32Array.from(out); this.nRects = out.length / 4;
  }
  private buildTreeCells() {
    this.treeCells.clear();
    this.trees.forEach((t, i) => { const k = this.tkey(t.x, t.z); const a = this.treeCells.get(k); if (a) a.push(i); else this.treeCells.set(k, [i]); });
  }
  private tkey(x: number, z: number) { return (Math.floor((x + 512) / 6) << 12) | Math.floor((z + 512) / 6); }

  /** Colisão geométrica usada pelo jogador e pela grelha de navegação. */
  blocked(x: number, z: number, margin = 0.6): boolean {
    if(Math.hypot(x,z)<4.65+margin)return true;
    const h = this.half;
    if(this.furniture.blocked(x,z,margin))return true;
    if (Math.abs(x) > h || Math.abs(z) > h) return true;
    const r = this.rects;
    for (let i = 0, n = this.nRects * 4; i < n; i += 4) if (Math.abs(x - r[i]) < r[i + 2] + margin && Math.abs(z - r[i + 1]) < r[i + 3] + margin) return true;
    if (this.trees.length) {
      const reach = 0.5 + margin * 0.5; // raio máximo de colisão de uma árvore (≤ 6 m, cabe nas células vizinhas)
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        const cell = this.treeCells.get(this.tkey(x + dx * 6, z + dz * 6)); if (!cell) continue;
        for (const ti of cell) { const t = this.trees[ti]; const ex = x - t.x, ez = z - t.z; if (ex * ex + ez * ez < reach * reach) return true; }
      }
    }
    for (const w of this.water) {
      if (Math.abs(x - w.x) < w.w / 2 + margin * 0.4 && Math.abs(z - w.z) < w.d / 2 + margin * 0.4 && !this.onPier(x, z)) return true;
    }
    return false;
  }

  heightAt(x:number,z:number){let h=groundHeight(this.city,x,z);if(this.padAt(x,z))h=Math.max(h,.07);return h;}
  private addSeatsAndColliders(){
    for(const p of this.city.places)if(p.kind==='park')for(const [dx,dz,rot]of [[-5,5,0],[5,-5,Math.PI/2],[5,5,Math.PI/2],[-5,-5,0]])this.props.push({type:'bench',id:'park:'+p.id+':'+dx+':'+dz,x:p.x+dx,z:p.z+dz,rot,y:.3});
    // A small public bench near shop fronts, never across their door or the road.
    for(const l of this.lots.filter(l=>l.kind!=='plot'&&l.kind!=='house')){const x=l.x+4.25,z=l.z+1.5;if(!this.blocked(x,z,1.15)&&!this.padAt(x,z,1)&&this.roadDist(x,z)>1.4&&!this.props.some(p=>Math.hypot(x-p.x,z-p.z)<2.4))this.props.push({type:'bench',id:'shop:'+l.id,x,z,rot:Math.PI/2});}
    const objects:Obstacle[]=this.lamps.map((p,i)=>({id:'lamp:'+i,...p,r:.18}));
    // 9.9.9f — a feira tem os seus próprios obstáculos: palco, carrossel, fonte, montanha-russa, postes, mesas e bancas
    for(const p of this.city.places)if(p.kind==='feira'){
      const G=feiraGeo(p.x,p.z);let k=0;
      objects.push({id:'feiraPalco:'+p.id,x:G.palco.x,z:G.palco.z,rot:0,w:G.palco.w,d:G.palco.d});
      objects.push({id:'feiraCarrossel:'+p.id,x:G.carrossel.x,z:G.carrossel.z,rot:0,r:G.carrossel.r});
      objects.push({id:'feiraFonte:'+p.id,x:G.fonte.x,z:G.fonte.z,rot:0,r:G.fonte.r});
      objects.push({id:'feiraRussa:'+p.id,x:G.russa.x,z:G.russa.z,rot:0,w:G.russa.w,d:G.russa.d});
      for(const o of G.postes)objects.push({id:'feiraPoste:'+p.id+(k++),...o,rot:0});
      for(const o of G.mesas)objects.push({id:'feiraMesa:'+p.id+(k++),...o,rot:0});
      G.bancas.forEach((o,i)=>objects.push({id:'feiraBanca:'+p.id+i,...o}));
    }
    for(const p of this.city.places){if(p.kind==='park')objects.push({id:'fountain:'+p.id,x:p.x,z:p.z,rot:0,r:2.5});if(p.kind==='gas')for(const side of [-1,1]){objects.push({id:'pump:'+p.id+side,x:p.x+side*(p.w/2-.6)*.5,z:p.z+p.d/2+1.8,rot:0,w:.7,d:.5});objects.push({id:'gas-pole:'+p.id+side,x:p.x+side*(p.w/2-.6),z:p.z+p.d/2+2.8,rot:0,w:.3,d:.3});}}
    this.props.forEach((p,i)=>{p.id??='street:'+i;p.y??=this.heightAt(p.x,p.z);const base={id:p.id,x:p.x,z:p.z,rot:p.rot};if(p.type==='bench'){objects.push({...base,w:FURNITURE.benchWidth,d:FURNITURE.benchDepth});this.seats.push({...base,y:p.y,seatHeight:FURNITURE.seatHeight});}else if(p.type==='planter')objects.push({...base,w:1.8*SMALL_PROP_SCALE,d:.8*SMALL_PROP_SCALE});else objects.push({...base,r:p.type==='tree'?.38:(p.type==='bin'?.28:.18)*SMALL_PROP_SCALE});});
    this.furniture=new ObstacleIndex(objects);
  }

  /** distância (livre) ao asfalto da estrada mais próxima */
  roadDist(x: number, z: number): number {
    let best = 99;
    for (const r of this.city.roads) { const along = r.dir === "h" ? x : z, across = r.dir === "h" ? z : x; if (along < r.from - 3 || along > r.to + 3) continue; best = Math.min(best, Math.abs(across - r.at) - r.w / 2); }
    return best;
  }

  padAt(x: number, z: number, margin = 0): Pad | null {
    for (const p of this.pads) if (Math.abs(x - p.x) <= p.w / 2 + margin && Math.abs(z - p.z) <= p.d / 2 + margin) return p;
    return null;
  }

  /** O carro só pode circular na estrada ou nos estacionamentos. */
  driveOk(x: number, z: number): boolean { return (this.surface(x, z) === 2 || !!this.padAt(x, z)) && !this.blocked(x, z, 0.5); }

  /** Ponto transitável (estrada ou estacionamento) mais próximo de (x, z). Usado para tirar o carro de qualquer sítio errado. */
  nearestDrivable(x: number, z: number, maxR = 60): { x: number; z: number } {
    if (this.driveOk(x, z)) return { x, z };
    let best: { x: number; z: number; d: number } | null = null;
    for (let r = 1; r <= maxR; r += 1) {
      const steps = Math.max(8, Math.ceil(r * 6));
      for (let k = 0; k < steps; k++) {
        const a = (k / steps) * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        if (!this.driveOk(px, pz)) continue;
        const d = Math.hypot(px - x, pz - z);
        if (!best || d < best.d) best = { x: px, z: pz, d };
      }
      if (best) return { x: best.x, z: best.z };
    }
    const p = this.pads[0];
    return p ? { x: p.x, z: p.z } : { x, z };
  }

  /** Estacionamento mais próximo de um ponto (opcionalmente só os de uma loja). */
  nearestPad(x: number, z: number, placeId?: string): Pad | null {
    let best: Pad | null = null, bd = 1e9;
    for (const p of this.pads) {
      if (placeId && !(p.forPlace === placeId || p.places?.includes(placeId))) continue;
      const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  private padFits(pad: Pad, margin = 4.8): boolean {
    // o centro da faixa tem de ser transitável com folga para o carro, em toda a extensão
    const len = pad.dir === "h" ? pad.w : pad.d;
    for (let o = -len / 2 + 1.2; o <= len / 2 - 1.2 + 0.01; o += 1.2) {
      const x = pad.dir === "h" ? pad.x + o : pad.x, z = pad.dir === "h" ? pad.z : pad.z + o;
      if (this.blocked(x, z, 0.5)) return false;
    }
    if (Math.abs(pad.x) > this.half - 8 || Math.abs(pad.z) > this.half - 8) return false;
    // longe de cruzamentos (passadeiras e semáforos) e de estradas paralelas
    const halfLen = len / 2, halfDep = (pad.dir === "h" ? pad.d : pad.w) / 2;
    for (const o of this.city.roads) {
      const lo = o.dir === "h" ? pad.z : pad.x, ext = o.dir === "h" ? (pad.dir === "h" ? halfDep : halfLen) : (pad.dir === "h" ? halfLen : halfDep);
      const alongO = o.dir === "h" ? pad.x : pad.z, extAlong = o.dir === "h" ? (pad.dir === "h" ? halfLen : halfDep) : (pad.dir === "h" ? halfDep : halfLen);
      if (alongO + extAlong < o.from - 2 || alongO - extAlong > o.to + 2) continue;
      if (Math.abs(lo - o.at) < o.w / 2 + ext + margin) {
        // a estrada a que o estacionamento está encostado é sempre aceite (distância exata = w/2 + depth/2)
        const own = (o.dir === pad.dir) && Math.abs(Math.abs(lo - o.at) - (o.w / 2 + ext)) < 0.05;
        if (!own) return false;
      }
    }
    return true;
  }
  private padsOverlap(a: Pad, b: Pad, gap = 0.4) { return Math.abs(a.x - b.x) < (a.w + b.w) / 2 + gap && Math.abs(a.z - b.z) < (a.d + b.d) / 2 + gap; }

  /** Estacionamento encostado à estrada mais próxima da porta de uma loja. Devolve o existente se já cobrir essa zona. */
  private shopPad(tx: number, tz: number, id: string) {
    const DEPTH = 3;
    type C = { pad: Pad; score: number };
    // 1.ª tentativa: lugar largo (10 m) com boa folga dos cruzamentos; 2.ª: lugar compacto (8 m) para ruas curtas entre cruzamentos
    const attempts: [number, number][] = [[10, 4.8], [8, 3.6]];
    const cands: C[] = [];
    for (const [LEN, margin] of attempts) {
      for (const road of this.city.roads) {
        const h = road.dir === "h"; const along = h ? tx : tz, across = h ? tz : tx;
        const side: 1 | -1 = across >= road.at ? 1 : -1;
        if (Math.abs(across - road.at) - road.w / 2 > 45) continue;
        for (const sh of [0, 2, -2, 4, -4, 6, -6, 9, -9, 12, -12, 16, -16, 20, -20]) {
          const a = along + sh; if (a < road.from + LEN / 2 + 4 || a > road.to - LEN / 2 - 4) continue;
          const c = road.at + side * (road.w / 2 + DEPTH / 2);
          const pad: Pad = h ? { x: a, z: c, w: LEN, d: DEPTH, dir: "h", side, shop: true } : { x: c, z: a, w: DEPTH, d: LEN, dir: "v", side, shop: true };
          if (!this.padFits(pad, margin)) continue;
          // o lugar compacto leva uma pequena penalização: só ganha quando é claramente mais perto da porta
          cands.push({ pad, score: Math.hypot(pad.x - tx, pad.z - tz) + Math.abs(sh) * 0.2 + (LEN < 10 ? 2 : 0) });
        }
      }
    }
    cands.sort((p, q) => p.score - q.score);
    for (const c of cands) {
      const hit = this.pads.find((q) => this.padsOverlap(c.pad, q));
      if (!hit) { c.pad.places = [id]; this.pads.push(c.pad); return; }
      // já existe um estacionamento nesta zona: se estiver perto da porta, reutiliza-o
      if (Math.hypot(hit.x - tx, hit.z - tz) < 14) { (hit.places ??= []).push(id); return; }
    }
    // último recurso: o estacionamento mais próximo, seja qual for
    const near = this.nearestPad(tx, tz); if (near) (near.places ??= []).push(id);
  }

  private generatePads() {
    const r = rng(this.city.id.charCodeAt(0) * 57 + 11); const cand: Pad[] = [];
    const DEPTH = 3, LEN = 12;
    // 1) estacionamento do stand (os carros novos chegam aqui)
    for (const pl of this.city.places) {
      if (pl.kind !== "dealer") continue;
      const rd = this.city.roads.filter((q) => q.dir === "h" && q.at > pl.z).sort((a, b) => a.at - b.at)[0];
      if (rd) this.pads.push({ x: pl.x, z: rd.at - rd.w / 2 - DEPTH / 2, w: LEN, d: DEPTH, dir: "h", side: -1, forPlace: pl.id, places: [pl.id] });
    }
    // 2) estacionamentos em frente a TODAS as lojas e locais com porta
    const NO_PARK = new Set(["park", "lake", "beach", "pier", "ruins", "lighthouse"]);
    for (const pl of this.city.places) {
      if (pl.kind === "dealer" || NO_PARK.has(pl.kind) || !placeSolid(pl)) continue;
      this.shopPad(pl.x, pl.z + pl.d / 2 + 1.5, pl.id);
    }
    for (const l of this.lots) { if (l.kind === "house" || l.kind === "plot") continue; this.shopPad(l.x, l.z + 5, `lot:${l.id}`); }
    // 3) alguns estacionamentos soltos ao longo das ruas (como antes)
    for (const road of this.city.roads) for (const side of [1, -1] as const) for (let a = road.from + 14; a < road.to - 14; a += 10) {
      const edge = road.at + side * road.w / 2, c = edge + side * DEPTH / 2;
      const pad: Pad = road.dir === "h" ? { x: a, z: c, w: LEN, d: DEPTH, dir: "h", side } : { x: c, z: a, w: DEPTH, d: LEN, dir: "v", side };
      if (this.padFits(pad)) cand.push(pad);
    }
    for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
    let extra = 0;
    for (const pad of cand) { if (extra >= 4) break; if (this.pads.every((q) => Math.hypot(q.x - pad.x, q.z - pad.z) > 30 && !this.padsOverlap(pad, q, 1))) { this.pads.push(pad); extra++; } }
  }


  /** Mobiliário urbano ao longo das ruas: árvores nos canteiros, bancos, caixotes, hidrantes e paragens de autocarro (colisões partilhadas com o desenho e o A*). */
  private generateProps() {
    const r = rng(this.city.id.charCodeAt(0) * 211 + 5); const roads = this.city.roads; const neon = this.city.theme.tree === "none";
    const free = (x: number, z: number, m: number) => !this.blocked(x, z, m) && !this.padAt(x, z, 1.2)&&!this.lamps.some(p=>Math.hypot(x-p.x,z-p.z)<m+.4);
    for (const road of roads) for (const side of [1, -1] as const) {
      const h = road.dir === "h";
      for (let a = road.from + 12, n = 0; a < road.to - 12; a += 11, n++) {
        // longe de cruzamentos (passadeiras, semáforos, candeeiros)
        if (roads.some((o) => o.dir !== road.dir && Math.abs(o.at - a) < o.w / 2 + SIDEWALK + 3 && road.at >= o.from && road.at <= o.to)) continue;
        const pick = r(); const rot = h ? (side > 0 ? 0 : Math.PI) : (side > 0 ? Math.PI / 2 : -Math.PI / 2);
        const at = (off: number) => h ? { x: a, z: road.at + side * (road.w / 2 + off) } : { x: road.at + side * (road.w / 2 + off), z: a };
        if (pick < 0.46 && !neon) { const q = at(6.4); if (free(q.x, q.z, 0.8)) this.props.push({ type: "tree", ...q, rot }); }
        else if (pick < 0.56) { const q = at(6.5); if (free(q.x, q.z, 0.6)) this.props.push({ type: "planter", ...q, rot }); }
        else if (pick < 0.66) { const q = at(4.9); if (free(q.x, q.z, 1.75)) this.props.push({ type: "bench", ...q, rot }); }
        else if (pick < 0.74) { const q = at(5.0); if (free(q.x, q.z, 0.4)) this.props.push({ type: "bin", ...q, rot }); }
        else if (pick < 0.78) { const q = at(4.4); if (free(q.x, q.z, 0.4)) this.props.push({ type: "hydrant", ...q, rot }); }
      }
    }
  }

  private generateTrees() {
    const theme = this.city.theme;
    if (theme.tree === "none" && theme.trees <= 0) return;
    const r = rng(this.city.id.charCodeAt(0) * 131 + this.city.id.length * 17 + 7);
    const h = this.half;
    const target = Math.round(theme.trees * (this.half / 100) ** 2 * 0.75);
    for (let i = 0; i < target * 4 && this.trees.length < target; i++) {
      const x = (r() - 0.5) * h * 2, z = (r() - 0.5) * h * 2, s = 0.8 + r() * 0.6;
      if (this.surface(x, z) !== 0 || this.roadDist(x, z) < SIDEWALK + 2.2 || this.padAt(x, z, 3)) continue;
      if (this.city.places.some((p) => Math.abs(x - p.x) < p.w / 2 + 3.5 && Math.abs(z - p.z) < p.d / 2 + 4.5)) continue;
      if (this.city.houses.some((b) => Math.abs(x - b.x) < b.w / 2 + 3 && Math.abs(z - b.z) < b.d / 2 + 4)) continue;
      if (this.lots.some((l) => Math.hypot(x - l.x, z - l.z) < 6.5) || this.city.chests.some((c) => Math.hypot(x - c.x, z - c.z) < 3.5)) continue;
      if (this.water.some((w) => Math.abs(x - w.x) < w.w / 2 + 3 && Math.abs(z - w.z) < w.d / 2 + 3)) continue;
      if (Math.hypot(x - this.city.spawn.x, z - this.city.spawn.z) < 5) continue;
      if (this.trees.some((t) => Math.hypot(x - t.x, z - t.z) < 3)) continue;
      this.trees.push({ x, z, s });
    }
  }

  nearestFree(x: number, z: number): { x: number; z: number } {
    const i0 = this.ci(x), j0 = this.ci(z);
    if (!this.blocked(x,z,.6)) return { x, z };
    for (let r = 1; r <= 12; r++) {
      let best: { x: number; z: number; d: number } | null = null;
      for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
        const i = i0 + di, j = j0 + dj;
        if (i < 0 || j < 0 || i >= this.n || j >= this.n || this.grid[j * this.n + i]) continue;
        const px = this.cx(i), pz = this.cx(j), d = Math.hypot(px - x, pz - z);
        if (!best || d < best.d) best = { x: px, z: pz, d };
      }
      if (best) return { x: best.x, z: best.z };
    }
    return { x, z };
  }

  private lineClear(ax: number, az: number, bx: number, bz: number) {
    const dist = Math.hypot(bx - ax, bz - az);
    const steps = Math.ceil(dist / 1.0);
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const i = this.ci(ax + (bx - ax) * t), j = this.ci(az + (bz - az) * t);
      if (this.grid[j * this.n + i]) return false;
    }
    return true;
  }

  /** A* com custos por superfície; devolve pontos do mundo já suavizados. */
  findPath(sx: number, sz: number, gx: number, gz: number): { x: number; z: number }[] {
    const start = this.nearestPedestrian(sx, sz), goal = this.nearestPedestrian(gx, gz);
    if (this.pedestrianSegment(start.x, start.z, goal.x, goal.z) && Math.hypot(goal.x - start.x, goal.z - start.z) < 14) return [goal];
    const n = this.n, size = n * n;
    const si = this.ci(start.x) + this.ci(start.z) * n, gi = this.ci(goal.x) + this.ci(goal.z) * n;
    if (this.aG.length !== size) { this.aG = new Float32Array(size); this.aParent = new Int32Array(size); this.aFs = new Float32Array(size); this.aSeen = new Uint32Array(size); this.aClosed = new Uint32Array(size); this.aStamp = 0; }
    const st = ++this.aStamp; const g = this.aG, parent = this.aParent, fs = this.aFs, seen = this.aSeen, closed = this.aClosed; const heap = this.aHeap; heap.length = 0;
    const gOf = (i: number) => (seen[i] === st ? g[i] : Infinity);
    const push = (idx: number, f: number) => {
      fs[idx] = f; heap.push(idx);
      let c = heap.length - 1;
      while (c > 0) { const p = (c - 1) >> 1; if (fs[heap[p]] <= fs[heap[c]]) break; const tmp = heap[p]; heap[p] = heap[c]; heap[c] = tmp; c = p; }
    };
    const pop = () => {
      const top = heap[0], last = heap.pop()!;
      if (heap.length) {
        heap[0] = last; let c = 0;
        for (;;) {
          const l = c * 2 + 1, r = l + 1; let m = c;
          if (l < heap.length && fs[heap[l]] < fs[heap[m]]) m = l;
          if (r < heap.length && fs[heap[r]] < fs[heap[m]]) m = r;
          if (m === c) break;
          const tmp = heap[m]; heap[m] = heap[c]; heap[c] = tmp; c = m;
        }
      }
      return top;
    };
    const goalI = gi % n, goalJ = Math.floor(gi / n);
    const hEst = (idx: number) => { const dx = Math.abs((idx % n) - goalI), dz = Math.abs(Math.floor(idx / n) - goalJ); return (Math.max(dx, dz) + 0.414 * Math.min(dx, dz)) * 0.7; };
    seen[si] = st; g[si] = 0; parent[si] = -1; push(si, hEst(si));
    let expanded = 0, found = false;
    while (heap.length && expanded < 30000) {
      const cur = pop();
      if (closed[cur] === st) continue;
      closed[cur] = st; expanded++;
      if (cur === gi) { found = true; break; }
      const ci = cur % n, cj = Math.floor(cur / n);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = ci + di, nj = cj + dj;
        if (ni < 0 || nj < 0 || ni >= n || nj >= n) continue;
        const nidx = nj * n + ni;
        if (this.grid[nidx] || closed[nidx] === st) continue;
        const key=cur*9+(dj+1)*3+di+1;
        let allowed=this.pedestrianEdges.get(key);
        if(allowed===undefined){allowed=this.pedestrianSegment(this.cx(ci),this.cx(cj),this.cx(ni),this.cx(nj));this.pedestrianEdges.set(key,allowed);}
        if(!allowed)continue;
        if (di && dj && (this.grid[cj * n + ni] || this.grid[nj * n + ci])) continue;
        const step = (di && dj ? 1.414 : 1) * this.cost[nidx];
        const ng = g[cur] + step;
        if (ng < gOf(nidx)) { seen[nidx] = st; g[nidx] = ng; parent[nidx] = cur; push(nidx, ng + hEst(nidx)); }
      }
    }
    if (!found) return [];
    const raw: { x: number; z: number }[] = [];
    for (let cur = gi; cur !== -1 && cur !== si; cur = parent[cur]) raw.push({ x: this.cx(cur % n), z: this.cx(Math.floor(cur / n)) });
    raw.reverse();
    // suavização por linha de vista, mas mantendo curvas junto de estradas (passeios)
    const out: { x: number; z: number }[] = [];
    let ax = start.x, az = start.z, k = 0;
    while (k < raw.length) {
      let far = k;
      for (let t = Math.min(raw.length - 1, k + 6); t > k; t--) if (this.pedestrianSegment(ax, az, raw[t].x, raw[t].z) && this.straightCost(ax, az, raw[t].x, raw[t].z) < 1.5) { far = t; break; }
      out.push(raw[far]); ax = raw[far].x; az = raw[far].z; k = far + 1;
    }
    if(this.pedestrianSegment(ax,az,goal.x,goal.z))out.push(goal);
    // 9.7.2 — o percurso começa sempre onde a pessoa está. Sem isto, o primeiro troço saltava da
    // posição real para o nó da grelha e podia atravessar um banco, um caixote ou uma árvore.
    // 9.7.2 — o percurso começa no nó de partida (o ponto onde a pessoa está, já alinhado à
    // grelha e ligado a ela). Sem isto, o primeiro troço saltava por cima de um banco ou árvore.
    if(out.length&&Math.hypot(out[0].x-start.x,out[0].z-start.z)>0.001)out.unshift({x:start.x,z:start.z});
    return out;
  }

  /** Média do custo de superfície ao longo da reta: evita atalhos que atravessam estradas. */
  private straightCost(ax: number, az: number, bx: number, bz: number) {
    const steps = Math.max(2, Math.ceil(Math.hypot(bx - ax, bz - az) / 1.5));
    let sum = 0;
    for (let s = 0; s <= steps; s++) { const t = s / steps; sum += this.cost[this.ci(az + (bz - az) * t) * this.n + this.ci(ax + (bx - ax) * t)]; }
    return sum / (steps + 1);
  }
}
