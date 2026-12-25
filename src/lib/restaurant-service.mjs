import{arrangeDining77}from'./dining-arrangement77.mjs';
import{steerStep,turnTowards}from'./locomotion77.mjs';
import {restaurantLayout,restaurantProfile,restaurantMenu,restaurantPath,RESTAURANT_CELL as CELL} from './restaurant-layouts.mjs';
import {purchaseCost,defaultEconomyDifficulty,sanitizeEconomyDifficulty} from './economy-difficulty.mjs';
// Preço final do prato: compras ×3 sobre o valor da ementa (q: pratos de restaurante ×3).
const menuPrice=(r,base)=>purchaseCost(base,r.econ??defaultEconomyDifficulty());
const layouts=new Map();export const diningLayout=(id,w)=>{const config=w?.restaurants?.[id]?.layoutConfig??{},key=id+JSON.stringify(config);if(!layouts.has(key)){if(layouts.size>200)layouts.clear();layouts.set(key,arrangeDining77(restaurantLayout(id),config));}return layouts.get(key);};
export const createDiningWorld=()=>({restaurants:{},receipts:{},seq:{},clock:0});
export function diningRoom(w,id){if(!w.restaurants[id]){const l=diningLayout(id,w),p=restaurantProfile(id);w.restaurants[id]={id,players:{},guests:[],queue:[],orders:[],dirty:{},waiters:[0,1].map(i=>({id:'waiter_'+i,name:i?'Nuno':'Marta',x:l.pass.x+i*2,z:l.pass.z,path:[],task:null,phase:'idle',t:0})),stock:Object.fromEntries(restaurantMenu(id).map(p=>[p.id,{q:20,p:p.price}])),workers:p.owned?0:3,spawn:8,next:1,sales:[],owner:null,day:1,econ:null};}return w.restaurants[id];}
function receipt(w,pid,data){w.seq[pid]=(w.seq[pid]??0)+1;const r={seq:w.seq[pid],...data};(w.receipts[pid]??=[]).push(r);if(w.receipts[pid].length>160)w.receipts[pid].splice(0,w.receipts[pid].length-160);return r;}
const approach=(l,s)=>{const t=l.tables.find(t=>t.id===s.table),dx=s.x-t.x,dz=s.z-t.z,d=Math.hypot(dx,dz)||1;return{x:s.x+dx/d*1.6,z:s.z+dz/d*1.6};};
const active=o=>!['cancelled','abandoned','done'].includes(o.phase);
export function diningSnapshot(w,id,pid){const r=diningRoom(w,id),menu=restaurantMenu(id).map(p=>({...p,price:menuPrice(r,r.stock[p.id]?.p??p.price),available:r.workers>0&&(!r.realResidents||(r.chef?.ready&&r.waiters.length))?Math.max(0,r.stock[p.id]?.q??0):0}));return {id,layoutConfig:r.layoutConfig??{},realResidents:!!r.realResidents,chef:r.chef??null,clock:w.clock,players:Object.values(r.players).map(p=>({id:p.id,name:p.name,x:p.x,z:p.z,seat:p.seat,look:p.look,color:p.color,stage:p.stage})),guests:r.guests,queue:r.queue??[],waiters:r.waiters,orders:r.orders.filter(o=>active(o)||o.player===pid).map(({lines,...o})=>({...o,lines:o.player===pid||!o.player?lines:[]})),dirty:r.dirty,menu,workers:r.workers,mine:r.players[pid]??null,receipts:w.receipts[pid]??[],sales:r.sales};}
export function diningAction(w,id,pid,name,type,b={},now=Date.now()/1000){const r=diningRoom(w,id),l=diningLayout(id,w);if(b.econ)r.econ=sanitizeEconomyDifficulty(b.econ);let p=r.players[pid];
 if(type==='enter'){for(const other of Object.values(w.restaurants))if(other.id!==id&&other.players[pid])diningAction(w,other.id,pid,name,'leave',{},now);p=r.players[pid]??={id:pid,name:name.slice(0,24),x:l.entry.x,z:l.entry.z,seat:null,seen:now,moved:now};}
 if(!p)throw Error('Entra no restaurante primeiro.');
 if(b.position&&Number.isFinite(b.position.x)&&Number.isFinite(b.position.z)){const dt=Math.min(3,Math.max(.05,now-p.moved)),d=Math.hypot(b.position.x-p.x,b.position.z-p.z);if(!p.seat&&d<=dt*9+1&&Math.abs(b.position.x)<l.cols*CELL/2&&Math.abs(b.position.z)<l.rows*CELL/2){p.x=b.position.x;p.z=b.position.z;p.moved=now;}}
 p.seen=now;
 const seat=l.tables.flatMap(t=>t.seats).find(s=>s.id===b.seatId),current=()=>r.orders.find(o=>o.player===pid&&active(o));
 if(type==='sit'){if(!seat||Math.hypot(p.x-seat.x,p.z-seat.z)>3.3)throw Error('Aproxima-te da cadeira.');if(p.seat&&p.seat!==seat.id)throw Error('Levanta-te antes de mudar de cadeira.');if(r.dirty[seat.table]||Object.values(r.players).some(o=>o.id!==pid&&o.seat===seat.id)||r.guests.some(g=>g.seat===seat.id))throw Error('Lugar ocupado ou mesa por limpar.');p.seat=seat.id;p.x=seat.x;p.z=seat.z;}
 if(type==='order'){
  if(typeof b.nonce!=='string'||!/^[a-zA-Z0-9_-]{8,80}$/.test(b.nonce))throw Error('Identificador de pedido inválido.');
  if((p.nonces??[]).includes(b.nonce)||r.orders.some(o=>o.player===pid&&o.nonce===b.nonce))return diningSnapshot(w,id,pid);
  if(!p.seat)throw Error('Senta-te numa cadeira antes de pedir.');if(current())throw Error('Já tens um pedido em curso.');if(!r.workers||(r.realResidents&&(!r.chef?.ready||!r.waiters.length)))throw Error('Aguarda a chegada da equipa de cozinha e atendimento.');if(r.owner===pid)throw Error('Usa a gestão para o stock; não podes comprar a ti próprio.');
  if(!Array.isArray(b.lines)||!b.lines.length||b.lines.length>8)throw Error('Seleciona entre 1 e 8 produtos.');const ids=new Set(),menu=restaurantMenu(id),lines=b.lines.map(line=>{const product=menu.find(p=>p.id===line.id),q=line.qty;if(!product||ids.has(line.id)||!Number.isInteger(q)||q<1||q>5)throw Error('Produto ou quantidade inválida.');ids.add(line.id);const stock=r.stock[product.id];if(!stock||stock.q<q)throw Error('Produto esgotado.');return {...product,qty:q,price:menuPrice(r,stock.p)};});
  const total=lines.reduce((s,p)=>s+p.price*p.qty,0);if(b.expect!==total)throw Error('O preço mudou. Confirma novamente.');if(!Number.isFinite(b.balance)||b.balance<total)throw Error('Saldo insuficiente.');for(const line of lines)r.stock[line.id].q-=line.qty;
  const s=l.tables.flatMap(t=>t.seats).find(s=>s.id===p.seat);const o={id:id+'_'+r.next++,nonce:b.nonce,player:pid,name:p.name,seat:p.seat,table:s.table,phase:'queued',t:0,lines,total,prep:Math.max(...lines.map(p=>p.prep)),paid:true,created:w.clock};r.orders.push(o);(p.nonces??=[]).push(b.nonce);if(p.nonces.length>128)p.nonces.shift();receipt(w,pid,{id:o.id,restaurant:id,kind:'charge',cost:total});
 }
 if(type==='cancel'){const o=current();if(!o||o.phase!=='queued')throw Error('Só podes cancelar antes de começar a preparação.');o.phase='cancelled';for(const line of o.lines)r.stock[line.id].q+=line.qty;receipt(w,pid,{id:o.id,restaurant:id,kind:'refund',cost:o.total});}
 if(type==='eat'){const o=current();if(!o||o.phase!=='served'||p.seat!==o.seat)throw Error('Aguarda a entrega na tua mesa.');o.phase='done';r.dirty[o.table]=true;receipt(w,pid,{id:o.id,restaurant:id,kind:'meal',fx:o.lines.reduce((s,line)=>{for(const[k,v]of Object.entries(line.fx??{}))s[k]=(s[k]??0)+v*line.qty;return s;},{})});}
 if(type==='stand'||type==='leave'){
  const o=current();if(o){if(o.phase==='queued'){o.phase='cancelled';for(const line of o.lines)r.stock[line.id].q+=line.qty;receipt(w,pid,{id:o.id,restaurant:id,kind:'refund',cost:o.total});}else{o.phase='abandoned';r.dirty[o.table]=true;}}
  if(p.seat){const s=l.tables.flatMap(t=>t.seats).find(s=>s.id===p.seat);const exit=approach(l,s);p.x=exit.x;p.z=exit.z;p.seat=null;}
  if(type==='leave')delete r.players[pid];
 }
 return diningSnapshot(w,id,pid);
}
function assignPath(r,l,a,to){a.path=restaurantPath(l,a,to);a.target=to;return a.path.length>0||Math.hypot(a.x-to.x,a.z-to.z)<3;}
function walk(r,l,a,dt){if(!a.path.length)return true;let p=a.path[0],d=Math.hypot(p.x-a.x,p.z-a.z);if(d<.1){a.path.shift();return !a.path.length;}
 const bodies=[...Object.values(r.players).filter(p=>!p.seat),...r.waiters.filter(b=>b!==a),...r.guests.filter(g=>g!==a&&!['reading','waiting','eating'].includes(g.phase)),...(r.chef&&r.chef!==a?[r.chef]:[])];
 const free=(x,z)=>Math.abs(x)<l.cols*CELL/2-.3&&Math.abs(z)<l.rows*CELL/2-.3&&!l.obstacles.some(b=>{const inside=Math.abs(x-b.x)<b.w/2+.3&&Math.abs(z-b.z)<b.d/2+.3;if(!inside)return false;const was=Math.abs(a.x-b.x)<b.w/2+.3&&Math.abs(a.z-b.z)<b.d/2+.3;return !was||Math.max(Math.abs(x-b.x)/(b.w/2+.3),Math.abs(z-b.z)/(b.d/2+.3))<=Math.max(Math.abs(a.x-b.x)/(b.w/2+.3),Math.abs(a.z-b.z)/(b.d/2+.3));});
 const clear=to=>{const n=Math.max(1,Math.ceil(Math.hypot(to.x-a.x,to.z-a.z)/.2));for(let i=1;i<=n;i++)if(!free(a.x+(to.x-a.x)*i/n,a.z+(to.z-a.z)*i/n))return false;return true;};
 while(a.path.length>1&&d<1.3&&clear(a.path[1])){a.path.shift();p=a.path[0];d=Math.hypot(p.x-a.x,p.z-a.z);}
 const m=steerStep({id:a.id,x:a.x,z:a.z,gx:p.x,gz:p.z,speed:3.5,dt,bodies,free,memory:a.steering??(a.steering={})});
 if(!m.moving){a.blocked=(a.blocked??0)+dt;if(a.blocked>3){const temp={...l,obstacles:l.obstacles.concat(bodies.map(b=>({...b,w:1,d:1})))};const path=restaurantPath(temp,a,a.target);if(path.length)a.path=path;a.blocked=0;}return false;}
 a.ry=turnTowards(a.ry??Math.PI,Math.atan2(m.x-a.x,m.z-a.z),dt);a.x=m.x;a.z=m.z;a.blocked=0;return false;}
export function bindDiningResidents(w,id,records){const r=diningRoom(w,id),l=diningLayout(id,w);if(!r.realResidents){r.guests=[];r.queue=[];r.waiters=[];r.chef=null;r.realResidents=true;for(const o of r.orders)if(o.guest&&active(o))o.phase='abandoned';}
 for(const n of records){if([...(r.guests??[]),...(r.queue??[]),...(r.waiters??[]),...(r.chef?[r.chef]:[])].some(a=>a.id===n.id))continue;const ownWorker=n.employerLotId===id,worksHere=n.workPlace===id||ownWorker,chef=worksHere&&n.profession==='Chef';const waiter=worksHere&&(['Barista','Hoteleira'].includes(n.profession)||ownWorker);
 const record={id:n.id,name:n.name,color:n.color,profession:n.profession,stage:n.stage,look:n.look};const a={id:n.id,name:n.name,record,x:l.entry.x,z:l.entry.z,path:[],phase:'returning',task:null,t:0,ry:Math.PI,joined:w.clock};
 if(chef&&!r.chef){r.chef={...a,phase:'to_kitchen',ready:false};assignPath(r,l,r.chef,l.chef);}
 else if(waiter&&r.waiters.length<2){a.home={x:l.pass.x+r.waiters.length*2,z:l.pass.z};assignPath(r,l,a,a.home);r.waiters.push(a);}
 else if(!chef&&!waiter&&r.queue.length<4)r.queue.push({...a,phase:'queue',t:0});
 }
 r.workers=r.waiters.length+(r.chef?1:0);
}
export function stepDining(w,dt,now=Date.now()/1000){dt=Math.max(0,Math.min(dt,.2));w.clock+=dt;
 for(const r of Object.values(w.restaurants)){const l=diningLayout(r.id,w);r.queue??=[];for(const p of Object.values(r.players))if(now-p.seen>25)diningAction(w,r.id,p.id,p.name,'leave',{},now);
  if(!Object.keys(r.players).length&&!r.realResidents){continue;} // Sem clientes reais: não fabrica receitas ilimitadas fora de cena.
  const freeSeats=()=>l.tables.flatMap(t=>t.seats).filter(s=>!r.dirty[s.table]&&!Object.values(r.players).some(p=>p.seat===s.id)&&!r.guests.some(g=>g.seat===s.id));
  const admit=(s,group,record=null)=>{const g={id:record?.id??'npc_'+r.next++,record,group,name:record?.name??['Ana','Rui','Carla','Bruno'][r.next%4],x:l.entry.x,z:l.entry.z,seat:s.id,phase:'entering',path:[],t:0};if(assignPath(r,l,g,approach(l,s)))r.guests.push(g);};
  for(const q of [...r.queue]){q.t+=dt;const seat=freeSeats()[0];if(seat&&r.guests.length<5){admit(seat,q.id,q.record);r.queue=r.queue.filter(v=>v!==q);}else if(q.t>35)r.queue=r.queue.filter(v=>v!==q);}
  r.spawn-=dt;if(!r.realResidents&&r.spawn<=0&&r.guests.length<5&&r.workers>0){r.spawn=12;const seats=freeSeats(),s=seats[0],product=restaurantMenu(r.id).find(p=>(r.stock[p.id]?.q??0)>0);if(s&&product){const group='group_'+r.next;admit(s,group);const pair=seats.find(a=>a.table===s.table&&a.id!==s.id);if(pair&&r.next%3===0&&r.guests.length<5)admit(pair,group);}else if(!s&&r.queue.length<3)r.queue.push({id:'queue_'+r.next++,name:'Cliente em espera',x:l.entry.x+2+r.queue.length*1.5,z:l.entry.z-1,t:0,phase:'queue'});}
  for(const g of [...r.guests]){g.t+=dt;if(g.phase==='entering'&&walk(r,l,g,dt)){const s=l.tables.flatMap(t=>t.seats).find(s=>s.id===g.seat);g.x=s.x;g.z=s.z;g.ry=s.ry;g.phase='reading';g.t=0;}
   else if(g.phase==='reading'&&g.t>3){const s=l.tables.flatMap(t=>t.seats).find(s=>s.id===g.seat),p=restaurantMenu(r.id).find(p=>(r.stock[p.id]?.q??0)>0);if(p){const stock=r.stock[p.id];stock.q--;const o={id:r.id+'_'+r.next++,guest:g.id,name:g.name,seat:g.seat,table:s.table,phase:'awaiting_waiter',t:0,lines:[{...p,price:menuPrice(r,stock.p),qty:1}],total:menuPrice(r,stock.p),prep:p.prep};r.orders.push(o);g.phase='waiting';g.t=0;}else{g.phase='leaving';g.seat=null;assignPath(r,l,g,l.entry);}}
   else if(g.phase==='eating'&&g.t>8){const o=r.orders.find(o=>o.guest===g.id&&o.phase==='served');if(o){o.phase='done';r.sales.push({id:o.id,total:o.total,guest:g.id,lines:o.lines});r.dirty[o.table]=true;}g.seat=null;g.phase='leaving';assignPath(r,l,g,l.entry);}
   else if(g.phase==='leaving'&&(Math.hypot(g.x-l.entry.x,g.z-l.entry.z)<2.2||walk(r,l,g,dt)))r.guests=r.guests.filter(a=>a!==g);
   else if(g.phase==='waiting'&&g.t>100){const o=r.orders.find(o=>o.guest===g.id&&active(o));if(o){o.phase='abandoned';r.dirty[o.table]=true;}g.seat=null;g.phase='leaving';assignPath(r,l,g,l.entry);}
  }
  if(r.realResidents&&r.chef&&r.chef.phase!=='departing'&&!r.chef.ready&&walk(r,l,r.chef,dt)){r.chef.ready=true;r.chef.phase='cooking';}
  // Uma preparação de cada vez; cozinheiros extra aceleram sem saltar fases.
  const cooking=r.orders.find(o=>o.phase==='preparing');if(cooking){cooking.t+=dt;if(cooking.t>=cooking.prep){cooking.phase='ready';cooking.t=0;}}
  else if(r.workers>0&&(!r.realResidents||r.chef?.ready)){for(const o of r.orders)if(o.phase==='queued')o.t+=dt;const o=r.orders.find(o=>o.phase==='queued'&&o.t>=3);if(o){o.phase='preparing';o.t=0;}}
  if(r.realResidents&&!r.guests.length&&!r.queue.length&&!r.orders.some(active)){for(const a of r.waiters)if(a.phase==='idle'&&(w.clock-a.joined>180||!Object.keys(r.players).length)){a.phase='departing';assignPath(r,l,a,l.entry);}if(r.chef&&(w.clock-r.chef.joined>200||!Object.keys(r.players).length)){if(r.chef.phase!=='departing'){r.chef.phase='departing';assignPath(r,l,r.chef,l.entry);}if(Math.hypot(r.chef.x-l.entry.x,r.chef.z-l.entry.z)<2.2||walk(r,l,r.chef,dt))r.chef=null;}}
  for(const a of r.waiters.slice(0,Math.min(2,r.workers))){a.t+=dt;
   if(a.phase==='departing'){if(Math.hypot(a.x-l.entry.x,a.z-l.entry.z)<2.2||walk(r,l,a,dt))r.waiters=r.waiters.filter(b=>b!==a);continue;}
   if(a.phase==='idle'){
    const job=r.orders.find(o=>o.phase==='ready'&&!r.waiters.some(a=>a.task===o.id))??r.orders.find(o=>o.phase==='awaiting_waiter'&&!r.waiters.some(a=>a.task===o.id));
    if(job){a.task=job.id;a.phase=job.phase==='ready'?'pickup':'take_order';const t=l.tables.find(t=>t.id===job.table);assignPath(r,l,a,a.phase==='pickup'?l.pass:t.service);a.t=0;}
    else{const tid=Object.keys(r.dirty).find(id=>!l.tables.find(t=>t.id===id).seats.some(s=>r.guests.some(g=>g.seat===s.id)||Object.values(r.players).some(p=>p.seat===s.id))&&!r.waiters.some(a=>a.task==='clean:'+id));if(tid){a.task='clean:'+tid;a.phase='cleaning_walk';assignPath(r,l,a,l.tables.find(t=>t.id===tid).service);a.t=0;}}
   }else if(a.phase==='returning'){if(walk(r,l,a,dt)){a.phase='idle';a.task=null;}}
   else if(a.phase==='cleaning_walk'){if(walk(r,l,a,dt)){a.phase='cleaning';a.t=0;}}
   else if(a.phase==='cleaning'){if(a.t>3){delete r.dirty[a.task.slice(6)];a.phase='returning';assignPath(r,l,a,a.home??l.pass);}}
   else{const o=r.orders.find(o=>o.id===a.task);if(!o||!active(o)){a.phase='returning';assignPath(r,l,a,a.home??l.pass);continue;}
    if(walk(r,l,a,dt)){
     if(a.phase==='take_order'){o.phase='queued';o.t=0;a.phase='returning';assignPath(r,l,a,a.home??l.pass);}
     else if(a.phase==='pickup'){o.phase='delivering';a.phase='delivery';assignPath(r,l,a,l.tables.find(t=>t.id===o.table).service);}
     else if(a.phase==='delivery'){o.phase='served';o.t=0;const g=r.guests.find(g=>g.id===o.guest);if(g){g.phase='eating';g.t=0;}a.phase='returning';assignPath(r,l,a,a.home??l.pass);}
    }
   }
  }
  if(r.orders.length>32){const finished=r.orders.filter(o=>!active(o)).slice(-12);r.orders=r.orders.filter(o=>active(o)||finished.includes(o));}if(r.sales.length>100)r.sales.splice(0,r.sales.length-100);
 }
}
