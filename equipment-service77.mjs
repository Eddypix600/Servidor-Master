import ROOMS from'./src/lib/public-interiors77.json'with{type:'json'};
import{workplaceLayout,WORKPLACE_PROFILES}from'./src/lib/workplace-layouts.mjs';import{gamingLayout,GAMING_PROFILES}from'./src/lib/gaming-layouts.mjs';
export function equipmentRoom(id){if(['sportsclub','stadium'].includes(ROOMS[id]?.kind))return{kind:'sports',stations:[{id:'stands_0',title:'Bancada · lugar de espectador',x:8.7,z:7,playerOnly:true}],reservations:new Map()};let l,kind;if(WORKPLACE_PROFILES[id]){l=workplaceLayout(WORKPLACE_PROFILES[id].kind,id);kind='workplace';}else if(GAMING_PROFILES[id]){l=gamingLayout(GAMING_PROFILES[id].kind,id);kind='gaming';}else return null;return{kind,stations:l[kind].stations,reservations:new Map()};}
export function equipmentAction(q,p,b,now){
 if(b.action==='release'){for(const[id,r]of q.reservations)if(r.actorId===p.id)q.reservations.delete(id);return;}
 if(b.action!=='reserve')throw Error('Ação de equipamento inválida.');const st=q.stations.find(s=>s.id===b.stationId);if(!st)throw Error('Equipamento desconhecido.');if(q.kind==='workplace'&&!st.playerOnly)throw Error('Este posto é reservado à equipa.');
 if(Math.hypot(p.x-st.x,p.z-st.z)>2.6)throw Error('Aproxima-te do equipamento.');
 const taken=q.reservations.get(st.id);if(taken&&taken.actorId!==p.id)throw Error('Equipamento ocupado. Aguarda a tua vez.');
 if([...q.reservations.values()].some(r=>r.actorId===p.id&&r.stationId!==st.id))throw Error('Já estás a utilizar outro equipamento.');
 q.reservations.set(st.id,{stationId:st.id,actorId:p.id,name:p.name,resident:false,since:now});
}
export function stepEquipmentResidents(q,sim,world,id,now){if(q.kind==='sports')return;
 const actors=[...(sim.worlds.get(world)?.actors.values()??[])].filter(a=>a.interiorId===id);
 for(const[key,r]of q.reservations)if(r.resident&&!actors.some(a=>a.id===r.actorId))q.reservations.delete(key);
 for(const a of actors){
  if(!a.equipment){const station=q.stations.find(s=>!s.playerOnly&&!q.reservations.has(s.id));if(!station){a.managed=true;a.phase='waiting_equipment';continue;}q.reservations.set(station.id,{stationId:station.id,actorId:a.id,name:a.name,resident:true,since:now});a.equipment={stationId:station.id,stage:'approach',at:now};a.stationId=station.id;sim.move(world,a.id,station,'approach');}
  const e=a.equipment;if(e.stage==='approach'&&!a.path.length){e.stage='active';e.at=now;a.phase=q.kind==='gaming'?'playing':'working';}
  if(e.stage==='active'&&now-e.at>20000){q.reservations.delete(e.stationId);e.stage='leaving';sim.depart(world,a.id);}
 }
}
export const equipmentSnapshot=q=>({kind:q.kind,reservations:[...q.reservations.values()].map(r=>({...r})),stations:q.stations.map(({id,title,game,action,x,z,playerOnly})=>({id,title,game,action,x,z,playerOnly:!!playerOnly}))});
