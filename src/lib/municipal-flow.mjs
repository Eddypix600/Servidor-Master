import{steerStep,turnTowards}from'./locomotion77.mjs';
import{municipalNav}from'./municipal-layouts.mjs';
const NAMES=['Ana','Joel','Carla','Bruno','Mila','Paulo','Bia','Hugo','Lara','Ivo'];
export function createMunicipalFlow(layout){return{layout,nav:municipalNav(layout),time:0,next:1,spawn:2,visitors:[],ticket:null,counters:layout.civic.counters.map(c=>({...c,busy:null})),events:[],completed:0,maxSeen:0,board:'Receção · retira a tua senha'};}
function event(w,type,data={}){w.events.push({type,time:Math.round(w.time*10)/10,...data});if(w.events.length>120)w.events.shift();}
function route(w,a,target){const path=w.nav.path(a,target);if(!path.length&&Math.hypot(a.x-target.x,a.z-target.z)>.2)return false;a.path=path;return true;}
function seated(w,a){return w.layout.civic.seats.find(s=>s.id===a.seat);}
function leave(w,a){const s=seated(w,a);if(s){a.x=s.approach.x;a.z=s.approach.z;a.seat=null;}a.phase='leaving';route(w,a,w.layout.civic.entry);}
function freeCounter(w,id){const c=w.counters.find(c=>c.id===id);if(c)c.busy=null;}
export function civicTicket(w,sector){if(!['urban','protocol'].includes(sector))throw Error('Serviço inválido.');if(w.ticket&&!['done','missed'].includes(w.ticket.phase))throw Error('Já tens uma senha ativa.');const n=w.next++;w.ticket={id:'player',number:(sector==='urban'?'U':'P')+String(n).padStart(3,'0'),sector,issued:w.time,phase:'waiting',t:0};event(w,'ticket',{number:w.ticket.number});return w.ticket;}
export function civicCancel(w){if(w.ticket){freeCounter(w,w.ticket.sector);event(w,'cancel',{number:w.ticket.number});w.ticket=null;}}
export function civicBegin(w,position){const t=w.ticket;if(!t||t.phase!=='called')throw Error('Aguarda a tua chamada.');const c=w.counters.find(c=>c.id===t.sector);if(Math.hypot(position.x-c.service.x,position.z-c.service.z)>2.6)throw Error('Dirige-te ao balcão indicado.');t.phase='serving';t.t=0;event(w,'player_service',{number:t.number});return t.sector;}
export function civicFinish(w){if(w.ticket?.phase==='serving'){freeCounter(w,w.ticket.sector);w.ticket.phase='done';event(w,'player_done',{number:w.ticket.number});}}
export function stepMunicipalFlow(w,dt,player={x:999,z:999},paused=false){if(paused||w.authoritative)return;dt=Math.max(0,Math.min(.25,dt));w.time+=dt;w.spawn-=dt;
 if(!w.remote&&w.spawn<=0&&w.visitors.length<w.layout.civic.cap){w.spawn=w.layout.civic.interval;const n=w.next++,a={id:'citizen_'+n,name:NAMES[n%NAMES.length],number:(n%2?'P':'U')+String(n).padStart(3,'0'),sector:n%2?'protocol':'urban',issued:w.time,x:w.layout.civic.entry.x+(n%2?.6:-.6),z:w.layout.civic.entry.z,ry:Math.PI,phase:'entering',path:[],t:0,seat:null,stall:0};if(route(w,a,w.layout.civic.reception)){w.visitors.push(a);event(w,'enter',{id:a.id});}}
 w.maxSeen=Math.max(w.maxSeen,w.visitors.length);
 for(const a of [...w.visitors]){a.t+=dt;while(a.path.length>1&&Math.hypot(a.path[0].x-a.x,a.path[0].z-a.z)<1.15&&w.nav.clear(a,a.path[1]))a.path.shift();const target=a.path[0];if(target){const ox=a.x,oz=a.z,d=Math.hypot(target.x-ox,target.z-oz);const m=steerStep({id:a.id,x:ox,z:oz,gx:target.x,gz:target.z,speed:2.7,dt,bodies:w.visitors.filter(b=>b!==a).concat([{id:'player',x:player.x,z:player.z}]),free:(x,z)=>w.nav.clear(a,{x,z}),memory:a.steering??(a.steering={})});if(m.moving){a.x=m.x;a.z=m.z;a.ry=turnTowards(a.ry,Math.atan2(a.x-ox,a.z-oz),dt);a.stall=0;if(d<.1||Math.hypot(target.x-a.x,target.z-a.z)<.1)a.path.shift();}else{a.stall+=dt;if(a.stall>2){const goal=a.path.at(-1),path=w.nav.path(a,goal);if(path.length)a.path=path;a.stall=0;}}continue;}

 if(a.phase==='entering'){a.phase='reception';a.t=0;event(w,'reception',{id:a.id});}
 else if(a.phase==='reception'&&a.t>=3){const used=new Set(w.visitors.map(v=>v.seat)),s=w.layout.civic.seats.find(s=>!used.has(s.id)&&Math.hypot(s.x-player.x,s.z-player.z)>1.3);if(s){a.seat=s.id;a.phase='to_wait';a.t=0;route(w,a,s.approach);}else leave(w,a);}
 else if(a.phase==='to_wait'){const s=seated(w,a);a.x=s.x;a.z=s.z;a.ry=s.rot;a.phase='waiting';a.t=0;event(w,'seated',{id:a.id,seat:s.id});}
 else if(a.phase==='to_counter'){a.phase='serving';a.ry=Math.PI;a.t=0;event(w,'service',{id:a.id,counter:a.sector});}
 else if(a.phase==='serving'&&a.t>9+(Number(a.id.slice(8))%4)*2){freeCounter(w,a.sector);w.completed++;event(w,'completed',{id:a.id});leave(w,a);}
 else if(a.phase==='leaving'){w.visitors=w.visitors.filter(v=>v!==a);event(w,'exit',{id:a.id});}
 }
 if(w.ticket?.phase==='called'){w.ticket.t+=dt;if(w.ticket.t>50){freeCounter(w,w.ticket.sector);w.ticket.phase='missed';event(w,'missed',{number:w.ticket.number});}}
 for(const c of w.counters){if(c.busy)continue;const waiting=w.visitors.filter(a=>a.sector===c.id&&a.phase==='waiting'&&a.t>=4).map(a=>({a,issued:a.issued}));if(w.ticket?.phase==='waiting'&&w.ticket.sector===c.id&&w.time-w.ticket.issued>=4)waiting.push({a:w.ticket,issued:w.ticket.issued});waiting.sort((a,b)=>a.issued-b.issued);const a=waiting[0]?.a;if(!a)continue;c.busy=a.id;w.board=`${a.number} → ${c.id==='urban'?'Balcão U':'Balcão P'}`;event(w,'call',{number:a.number,counter:c.id});if(a.id==='player'){a.phase='called';a.t=0;}else{const s=seated(w,a);a.x=s.approach.x;a.z=s.approach.z;a.seat=null;a.phase='to_counter';a.t=0;if(!route(w,a,c.service)){freeCounter(w,c.id);leave(w,a);}}}
}
