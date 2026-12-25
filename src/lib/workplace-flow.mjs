import{steerStep,turnTowards}from'./locomotion77.mjs';
import{gamingNav}from'./gaming-flow.mjs';export const workplaceNav=gamingNav;
export function createWorkplaceFlow(l,residents=null){return{residents,layout:l,nav:gamingNav(l),visitors:[],spawn:1,serial:0,time:0,completed:0,player:null};}
export function reserveWorkplace(w,id){const s=w.layout.workplace.stations.find(s=>s.id===id);if(!s)throw Error('Equipamento desconhecido');if(w.player||w.visitors.some(v=>v.station===id))return false;w.player=id;return true;}
export function releaseWorkplace(w){w.player=null;}
export function stepWorkplace(w,dt,player,paused=false){if(paused)return;dt=Math.min(.1,Math.max(0,dt));w.time+=dt;const l=w.layout.workplace;function route(v,to,phase){v.path=w.nav.path(v,to);v.phase=phase;v.stuck=0;return v.path.length>0;}
w.spawn-=dt;if(w.spawn<=0&&w.visitors.length<l.cap&&(!player||Math.hypot(player.x-l.entry.x,player.z-l.entry.z)>1.4)&&w.visitors.every(v=>Math.hypot(v.x-l.entry.x,v.z-l.entry.z)>1.4)){const resident=w.residents?w.residents.acquire():null;if(w.residents&&!resident){w.spawn=1;}else{const i=++w.serial,v={id:resident?.id??'work_npc_'+i,serial:i,record:resident,name:resident?.name??['Mila','Davi','Luz','Bento','Íris','Nuno'][i%6],...l.entry,phase:'reception',path:[],timer:2,station:null,ry:Math.PI,stuck:0};route(v,l.reception,'reception');w.visitors.push(v);w.spawn=resident?3:16;}}
for(const v of w.visitors){if(v.path.length){while(v.path.length>1&&Math.hypot(v.path[0].x-v.x,v.path[0].z-v.z)<1.15&&w.nav.clear(v,v.path[1]))v.path.shift();const p=v.path[0],d=Math.hypot(p.x-v.x,p.z-v.z),ox=v.x,oz=v.z;
 const m=steerStep({id:v.id,x:ox,z:oz,gx:p.x,gz:p.z,speed:2.7,dt,bodies:w.visitors.filter(n=>n!==v).concat(player?[{id:'player',x:player.x,z:player.z}]:[]),free:(x,z)=>w.nav.clear(v,{x,z}),memory:v.steering??(v.steering={})});
 if(m.moving){v.ry=turnTowards(v.ry,Math.atan2(m.x-ox,m.z-oz),dt);v.x=m.x;v.z=m.z;v.stuck=0;if(d<.12||Math.hypot(p.x-v.x,p.z-v.z)<.12)v.path.shift();}else{v.stuck+=dt;if(v.stuck>2){const goal=v.path.at(-1),path=w.nav.path(v,goal);if(path.length)v.path=path;v.stuck=0;}}continue;}
v.timer-=dt;if(v.timer>0)continue;
if(v.phase==='reception'||v.phase==='waiting'){const free=l.stations.filter(s=>!s.playerOnly&&s.id!==w.player&&!w.visitors.some(n=>n!==v&&n.station===s.id));const s=free[(v.serial-1)%Math.max(1,free.length)];if(s&&route(v,s,'approach')){v.station=s.id;v.timer=0;}else{v.phase='waiting';v.timer=2;}}
else if(v.phase==='approach'){v.phase='active';v.timer=24+v.serial%12;v.ry=Math.PI;}
else if(v.phase==='active'){v.station=null;if(!w.visitors.some(n=>n!==v&&['restApproach','resting'].includes(n.phase))&&(!player||Math.hypot(player.x-l.restSeat.x,player.z-l.restSeat.z)>1.5)&&route(v,l.restSeat.approach,'restApproach')){}else route(v,l.entry,'exit');}
else if(v.phase==='restApproach'){v.phase='resting';v.timer=9;}
else if(v.phase==='resting')route(v,l.entry,'exit');
else if(v.phase==='exit'){v.phase='done';w.completed++;if(v.record)w.residents?.release(v.record.id,true);}}
w.visitors=w.visitors.filter(v=>v.phase!=='done');}
