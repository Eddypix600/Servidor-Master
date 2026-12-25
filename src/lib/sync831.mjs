// Negotiated wire format: legacy clients retain the original protocol.
export const NET831=831;
export function createWire831(){return{players:new Map(),trafficAt:0,environmentAt:0,seq:0,city:null};}
export function compactTraffic831(traffic,me){return traffic.filter(c=>c.enabled!==false&&Math.hypot(c.x-me.x,c.z-me.z)<145).map(c=>[c.i,Math.round(c.pos*100)/100,Math.round(c.v*100)/100,c.ghost?1:0]);}
export function packWire831(w,{now,city,players,traffic,environment,collisions,me}){
 const reset=w.city!==city;if(reset){w.players.clear();w.city=city;w.trafficAt=0;w.environmentAt=0;}
 const out={type:'snapshot',net:NET831,seq:++w.seq,now,reset},changed=[],removed=[],seen=new Set();
 for(const p of players){seen.add(p.id);const key=JSON.stringify(p);if(w.players.get(p.id)!==key){const prev=w.players.has(p.id)?JSON.parse(w.players.get(p.id)):null;changed.push(prev?Object.fromEntries(Object.entries(p).filter(([k,v])=>k==='id'||JSON.stringify(v)!==JSON.stringify(prev[k]))):p);w.players.set(p.id,key);}}
 for(const id of w.players.keys())if(!seen.has(id)){removed.push(id);w.players.delete(id);}
 if(changed.length)out.up=changed;if(removed.length)out.remove=removed;
 if(now-w.trafficAt>=200){w.trafficAt=now;out.tc=compactTraffic831(traffic,me);}
 if(now-w.environmentAt>=5000){w.environmentAt=now;out.environment=environment;}
 if(collisions?.length)out.collisions=collisions;
 return out;
}
export function createReceiver831(){return{seq:0,now:0,players:new Map()};}
export function receiveWire831(w,d){
 if(d.net!==NET831)return d;
 if(!Number.isSafeInteger(d.seq)||d.seq<=w.seq)return null;
 w.seq=d.seq;w.now=d.now;if(d.reset)w.players.clear();
 for(const id of d.remove??[])w.players.delete(id);
 for(const p of d.up??[])w.players.set(p.id,{...w.players.get(p.id),...p});
 return{...d,players:[...w.players.values()]};
}
export function acceptsMove831(me,body){if(body.net!==NET831)return true;const n=Number(body.moveSeq);if(!Number.isSafeInteger(n)||n<1||n<=(me.moveSeq831??0))return false;me.moveSeq831=n;return true;}
