import {municipalLayout} from './src/lib/municipal-layouts.mjs';
// One queue per public room/world. Wall clock authority; no client-controlled timers.
export function municipalQueue(id){return{layout:municipalLayout(id),next:1,tickets:new Map(),board:'Receção · retira a tua senha',completed:0,staff:{}};}
export function advanceMunicipal(q,now){
 for(const t of q.tickets.values())if((t.phase==='called'&&now-t.calledAt>(t.callTimeout??50000))||(t.phase==='serving'&&now-t.startedAt>180000))t.phase='missed';
 for(const sector of ['urban','protocol']){
  if(!q.staff[sector]?.available)continue;
  if([...q.tickets.values()].some(t=>t.sector===sector&&['called','serving'].includes(t.phase)))continue;
  const t=[...q.tickets.values()].filter(t=>t.sector===sector&&t.phase==='waiting'&&now-t.issued>=4000).sort((a,b)=>a.serial-b.serial)[0];
  if(t){t.phase='called';t.calledAt=now;q.board=`${t.number} → ${sector==='urban'?'Balcão U':'Balcão P'}`;}
 }
}
export function municipalAction(q,p,body,now){
 advanceMunicipal(q,now);const action=body.action,t=q.tickets.get(p.id);
 if(action==='ticket'){
  if(!['urban','protocol'].includes(body.sector))throw Error('Serviço inválido.');
  if(t&&!['done','missed'].includes(t.phase))throw Error('Já tens uma senha ativa.');
  const serial=q.next++;q.tickets.set(p.id,{playerId:p.id,number:(body.sector==='urban'?'U':'P')+String(serial).padStart(3,'0'),serial,sector:body.sector,issued:now,phase:'waiting'});
 }else if(action==='cancel')q.tickets.delete(p.id);
 else if(action==='begin'){
  if(t?.phase!=='called')throw Error('Aguarda a tua chamada.');
  if(!q.staff[t.sector]?.available)throw Error('O funcionário deste balcão ainda não está disponível. Aguarda no local.');
  const c=q.layout.civic.counters.find(c=>c.id===t.sector);
  if(Math.hypot(p.x-c.service.x,p.z-c.service.z)>2.6)throw Error('Dirige-te ao balcão indicado.');
  t.phase='serving';t.startedAt=now;
 }else if(action==='finish'){
  if(t?.phase!=='serving')throw Error('Não tens atendimento em curso.');t.phase='done';q.completed++;
 }else throw Error('Ação municipal inválida.');
 advanceMunicipal(q,now);
}
export function municipalSnapshot(q,now){advanceMunicipal(q,now);return{staff:Object.values(q.staff).map(s=>({...s})),board:q.board,completed:q.completed,tickets:[...q.tickets.values()].map(t=>({...t})),counters:['urban','protocol'].map(id=>({id,busy:[...q.tickets.values()].find(t=>t.sector===id&&['called','serving'].includes(t.phase))?.playerId??null}))};}
