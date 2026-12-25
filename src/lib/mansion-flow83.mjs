import{gamingNav}from'./gaming-flow.mjs';import{steerStep,turnTowards}from'./locomotion77.mjs';
export function createMansionFlow83(layout){const nav=gamingNav(layout),l=layout.mansion;return{layout,nav,actors:l.staff.map((name,i)=>({id:'mansion_staff_'+i,name,role:'staff',serial:i,x:l.staffPosts[i].x,z:l.staffPosts[i].z,ry:Math.PI,path:[],timer:3+i*2,stop:0})),serial:0,spawn:2,completed:0,time:0,open:true};}
export function stepMansionFlow83(w,dt,player=null,paused=false){if(paused)return;dt=Math.max(0,Math.min(.1,dt));w.time+=dt;const l=w.layout.mansion;
function route(a,to){a.path=w.nav.path(a,to);return a.path.length>0;}
w.spawn-=dt;if(w.open&&w.spawn<=0&&w.actors.filter(a=>a.role==='visitor').length<4&&(!player||Math.hypot(player.x-l.entry.x,player.z-l.entry.z)>2)&&w.actors.every(a=>Math.hypot(a.x-l.entry.x,a.z-l.entry.z)>1.4)){const i=++w.serial,a={id:'mansion_guest_'+i,name:['Mila','Artur','Vera','Nuno','Dália','José'][i%6]+' · visitante',role:'visitor',serial:i,...l.entry,ry:Math.PI,path:[],timer:0,stop:0};if(route(a,l.stops[0])){w.actors.push(a);w.spawn=12;}}
for(const a of w.actors){if(a.path.length){const p=a.path[0],ox=a.x,oz=a.z;if(Math.hypot(a.x-p.x,a.z-p.z)<.15){a.path.shift();continue;}const m=steerStep({id:a.id,x:a.x,z:a.z,gx:p.x,gz:p.z,speed:a.role==='staff'?1.8:2.8,dt,bodies:w.actors.filter(o=>o!==a).concat(player?[{id:'human',x:player.x,z:player.z}]:[]),free:(x,z)=>w.nav.clear(a,{x,z}),memory:a.steering??(a.steering={})});a.x=m.x;a.z=m.z;if(m.moving)a.ry=turnTowards(a.ry,Math.atan2(a.x-ox,a.z-oz),dt);continue;}
a.timer-=dt;if(a.timer>0)continue;
if(a.role==='staff'){const p=l.staffPosts[a.serial],to={x:p.x+(a.stop%2?0:1.4),z:p.z};if(w.nav.free(to))route(a,to);a.stop++;a.timer=5+a.serial;}
else{a.stop++;if(a.stop>=l.stops.length+1){a.done=true;w.completed++;continue;}const target=a.stop===l.stops.length?l.entry:l.stops[a.stop];if(!route(a,target)){a.stop--;a.timer=2;}else a.timer=3;}}
w.actors=w.actors.filter(a=>!a.done);}
