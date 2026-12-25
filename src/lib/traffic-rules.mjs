// Fonte única: semáforos e travagem iguais em solo e no servidor.
// 🎪 A feira da Serra ocupa x 53..147 / z 63..147: as estradas v=100 e h=105 são
// cortadas lá dentro. Os carros saltam o troço cortado (nunca entram na feira nem atropelam lá).
export function feiraGap(cityId, dir, at) {
  if (cityId !== "serra") return undefined;
  if (dir === "v" && at === 100) return [63, 147];
  if (dir === "h" && at === 105) return [53, 147];
  return undefined;
}
export function signalPhase(seconds){const p=((Number(seconds)||0)%30+30)%30;return {h:p<12?'green':p<14?'amber':'red',v:p>=15&&p<27?'green':p>=27&&p<29?'amber':'red',pedestrian:p>=14&&p<15||p>=29,remaining:p<12?12-p:p<14?14-p:p<15?15-p:p<27?27-p:p<29?29-p:30-p};}
export function signalAxis(t){const p=signalPhase(t);return p.h==='green'?'h':p.v==='green'?'v':null;}
export function stopOffset(car,cross){return (car.crossWidths?.[cross]??5)+2+car.len/2;}
export function trafficCenter(c){let lateral=c.lane;if(c.road===0&&Math.abs(c.pos)<16)lateral=Math.sign(c.lane)*(Math.abs(c.lane)+6.5*(1-(c.pos/16)**2)**2);return c.dir==='h'?{x:c.pos,z:c.road+lateral}:{x:c.road+lateral,z:c.pos};}
export function trafficHeading(c){const sign=Math.sign(c.lane),p=trafficCenter(c),q=trafficCenter({...c,pos:c.pos+sign*.03});return Math.atan2(q.x-p.x,q.z-p.z);}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function stepRoadCars(cars,dt,obstacles=[],seconds=0){const d=clamp(Number(dt)||0,0,.05);if(!d)return;const phase=signalPhase(seconds),positions=cars.map(trafficCenter);
 for(let i=0;i<cars.length;i++){const c=cars[i];if(c.enabled===false)continue;const me=positions[i],sign=c.lane>0?1:-1;let target=c.speed,limit=Infinity;if(c.road===0&&Math.abs(c.pos)<24){target=Math.min(target,7);if(c.pos*sign<=-17.99999&&cars.some(o=>o!==c&&o.enabled!==false&&o.road===0&&Math.abs(o.pos)<22&&(o.pos*Math.sign(o.lane)>-18||(o.idx??0)<(c.idx??0)))){const a=Math.max(0,-c.pos*sign-18);limit=a;target=Math.min(target,Math.sqrt(32*a));}} c.ghost=0;c.blk=0;
  if(phase[c.dir]!=='green')for(const cross of c.cross){if(c.road===0&&cross===0)continue;const gap=(cross-c.pos)*sign-stopOffset(c,cross);if(gap>=-.001){const available=Math.max(0,gap);limit=Math.min(limit,available);target=Math.min(target,Math.sqrt(2*16*available));}}
  const obstacle=(x,z,hx,hz,v,same=false,pedestrian=false,yields=true)=>{const lateral=c.dir==='h'?Math.abs(me.z-z)-(hz+1.1):Math.abs(me.x-x)-(hx+1.1);if(lateral>.15)return;const ahead=(c.dir==='h'?x-me.x:z-me.z)*sign;if(ahead<0&&!(pedestrian&&ahead>-c.len/2))return;const gap=ahead-(c.dir==='h'?hx:hz)-c.len/2;if(gap>Math.max(14,c.v*c.v/32+5))return;if(!same&&!pedestrian&&!yields&&gap>1.5)return;const safe=pedestrian?1.6:1.2,available=Math.max(0,gap-safe);limit=Math.min(limit,available);target=Math.min(target,Math.sqrt(2*16*available),same&&gap<8?Math.max(0,v):c.speed);};
  for(let j=0;j<cars.length;j++){if(j===i||cars[j].enabled===false)continue;const o=cars[j],p=positions[j];if(Math.abs(p.x-me.x)>35||Math.abs(p.z-me.z)>35)continue;const same=o.dir===c.dir&&o.road===c.road&&o.lane===c.lane;if(o.dir===c.dir&&o.road===c.road&&!same)continue;obstacle(p.x,p.z,o.dir==='h'?o.len/2:1.1,o.dir==='h'?1.1:o.len/2,o.v,same,false,(c.idx??i)>(o.idx??j));}
  for(const o of obstacles){if(o.pedestrian)continue;if(Math.abs(o.x-me.x)>35||Math.abs(o.z-me.z)>35)continue;obstacle(o.x,o.z,o.hx,o.hz,0,false,!!o.pedestrian,true);}
  if(c.gap&&(sign>0&&c.pos>c.gap[0]&&c.pos<c.gap[1]||sign<0&&c.pos<c.gap[1]&&c.pos>c.gap[0])){c.pos=sign>0?c.gap[1]+1:c.gap[0]-1;}
  c.v=Math.max(0,c.v+clamp(target-c.v,-24*d,7*d));const travel=Math.min(c.v*d,limit);if(travel<c.v*d+.00001&&Number.isFinite(limit)&&limit<.025)c.v=0;c.pos+=Math.max(0,travel)*sign;
  if(c.gap&&(sign>0&&c.pos>c.gap[0]&&c.pos<c.gap[1]||sign<0&&c.pos<c.gap[1]&&c.pos>c.gap[0])){c.pos=sign>0?c.gap[1]+1:c.gap[0]-1;}
  if(sign>0&&c.pos>c.to+30||sign<0&&c.pos<c.from-30){c.pos=sign>0?c.from-30:c.to+30;for(let k=0;k<12&&cars.some(o=>o!==c&&o.enabled!==false&&o.dir===c.dir&&o.road===c.road&&o.lane===c.lane&&Math.abs(o.pos-c.pos)<(o.len+c.len)/2+7);k++)c.pos-=sign*12;}
  if(c.gap&&(sign>0&&c.pos>c.gap[0]&&c.pos<c.gap[1]||sign<0&&c.pos<c.gap[1]&&c.pos>c.gap[0])){c.pos=sign>0?c.gap[1]+1:c.gap[0]-1;}
  positions[i]=trafficCenter(c);
 }
}
