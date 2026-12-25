import {advanceMunicipal,municipalAction} from './municipal-service77.mjs';
// Borrow only actors already admitted from the real city. Never spawn a replacement here.
export function stepMunicipalResidents(q,sim,world,id,now){
 const actors=[...(sim.worlds.get(world)?.actors.values()??[])].filter(a=>a.interiorId===id);
 const live=new Set(actors.map(a=>a.id));q.staff??={};
 for(const [role,s]of Object.entries(q.staff))if(!live.has(s.id))delete q.staff[role];
 for(const [pid,t]of q.tickets)if(t.resident&&!live.has(pid))q.tickets.delete(pid);
 for(const a of actors){
  if(a.staff){
   const index=Number(a.id.slice(a.id.lastIndexOf('_')+1)),role=['reception','contracts','urban','protocol'][index];
   if(!role)continue;
   if(!a.civic){const p=q.layout.people[index],C=q.layout.civic.cell,target={x:(p.cell%q.layout.cols+.5-q.layout.cols/2)*C,z:(Math.floor(p.cell/q.layout.cols)+.5-q.layout.rows/2)*C};a.civic={role,target,stage:'to_work',at:now};sim.move(world,a.id,target,'to_work');}
   const c=a.civic;
   if(c.stage==='to_work'&&!a.path.length){c.stage='working';c.at=now;a.phase='working';}
   if(c.stage==='working'&&now-c.at>120000&&![...q.tickets.values()].some(t=>t.sector===role&&['called','serving'].includes(t.phase))){c.stage='to_break';sim.move(world,a.id,q.layout.civic.contracts,'to_break');}
   else if(c.stage==='to_break'&&!a.path.length){c.stage='break';c.at=now;a.phase='break';}
   else if(c.stage==='break'&&now-c.at>8000){c.stage='returning';sim.move(world,a.id,c.target,'returning');}
   else if(c.stage==='returning'&&!a.path.length){c.stage='finishing_shift';c.at=now;a.phase='working';}
   else if(c.stage==='finishing_shift'&&now-c.at>60000&&![...q.tickets.values()].some(t=>t.sector===role&&['called','serving'].includes(t.phase))){c.stage='leaving';sim.depart(world,a.id);}
   q.staff[role]={id:a.id,name:a.name,role,phase:a.phase,available:a.phase==='working'};
   continue;
  }
  if(!a.civic){a.civic={stage:'to_reception',at:now};sim.move(world,a.id,q.layout.civic.reception,'to_reception');}
  const c=a.civic;
  if(c.stage==='to_reception'&&!a.path.length){c.stage='reception';c.at=now;a.phase='reception';}
  if(c.stage==='reception'&&now-c.at>=3000){
   const sector=[...a.id].reduce((n,ch)=>n+ch.charCodeAt(0),0)%2?'urban':'protocol';
   municipalAction(q,a,{action:'ticket',sector},now);const t=q.tickets.get(a.id);t.resident=true;t.name=a.name;a.number=t.number;
   const occupied=new Set(actors.filter(b=>b!==a&&b.civic).map(b=>b.civic.seat));const seat=q.layout.civic.seats.find(s=>!occupied.has(s.id));c.seat=seat?.id;c.stage='waiting';sim.move(world,a.id,seat?.approach??q.layout.civic.reception,'to_wait');
  }
  const t=q.tickets.get(a.id);if(!t)continue;
  if(t.phase==='waiting'&&!a.path.length)a.phase='waiting';
  if(t.phase==='called'&&c.stage!=='to_counter'){
   c.stage='to_counter';sim.move(world,a.id,q.layout.civic.counters.find(n=>n.id===t.sector).service,'to_counter');t.callTimeout=Math.max(50000,a.path.length*q.layout.civic.cell/2/2.6*1000+30000);
  }
  if(t.phase==='called'&&c.stage==='to_counter'&&!a.path.length){
   const p=q.layout.civic.counters.find(n=>n.id===t.sector).service;
   if(q.staff[t.sector]?.available&&Math.hypot(a.x-p.x,a.z-p.z)<=2.6){municipalAction(q,a,{action:'begin'},now);c.stage='serving';c.at=now;a.phase='serving';}
  }
  if(t.phase==='serving'&&now-c.at>11000){municipalAction(q,a,{action:'finish'},now);}
  if(['done','missed'].includes(t.phase)&&c.stage!=='leaving'){c.stage='leaving';sim.depart(world,a.id);}
 }
 advanceMunicipal(q,now);
}
