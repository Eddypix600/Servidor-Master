import{promises as fs}from'node:fs';import path from'node:path';import{mansionAction83,freshMansion83,mansionOf}from'./src/lib/mansion83.mjs';import{mansionLayout83}from'./src/lib/mansion-layout83.mjs';import{createMansionFlow83,stepMansionFlow83}from'./src/lib/mansion-flow83.mjs';
let chain=Promise.resolve();const worlds=new Map();
const diskText832=db=>JSON.stringify(Object.fromEntries(Object.entries(db).filter(([k])=>k!=='visits')));
async function persist832(w,dir){const text=diskText832(w.db);if(text===w.savedText)return;await fs.mkdir(dir,{recursive:true});const file=path.join(dir,'mansions83.json');await fs.writeFile(file+'.tmp',text);await fs.rename(file+'.tmp',file);w.savedText=text;}
export function mansionRequest83(ctx,b){const task=chain.catch(()=>{}).then(()=>handle(ctx,b));chain=task;return task;}
async function handle({me,dir},b){const m=mansionOf(b.id);if(!m)throw Error('Mansão desconhecida.');if((me.city??'caos')!==m.city||Math.hypot(me.x-m.x,me.z-m.z)>Math.hypot(m.w,m.d)/2+12)throw Error('Aproxima-te da mansão.');if(me.car?.d===1||me.ride)throw Error('Sai do veículo.');
let w=worlds.get(dir);if(!w){let db;try{db=JSON.parse(await fs.readFile(path.join(dir,'mansions83.json'),'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;db=freshMansion83();}db.visits={};w={db,flows:new Map(),savedText:diskText832(db)};worlds.set(dir,w);}const now=Date.now();let sim=w.flows.get(m.id);if(!sim){sim={world:createMansionFlow83(mansionLayout83(m.id)),at:now};w.flows.set(m.id,sim);}sim.world.open=w.db.properties[m.id]?.open!==false;
const before=sim.world.completed;let elapsed=Math.min(2,(now-sim.at)/1000);sim.at=now;while(elapsed>.001){const dt=Math.min(.05,elapsed);stepMansionFlow83(sim.world,dt);elapsed-=dt;}
const property=w.db.properties[m.id];if(property&&sim.world.completed>before&&property.open){const n=sim.world.completed-before,gross=n*m.entry,wages=n*Math.round(m.entry*.35);property.visitors+=n;property.staffPaid+=wages;property.treasury+=gross-wages;property.lastFlow=now;}
if(b.action==='flow'){await persist832(w,dir);return{ok:true,property:property??null};}
const result=mansionAction83(w.db,{action:b.action,id:m.id,playerId:me.id,name:me.name,balance:Number(b.balance),maxBalance:Number(b.maxBalance??Infinity),op:b.op,now,value:b.value});await persist832(w,dir);return{ok:true,...result,actors:b.poll832===1?sim.world.actors.map(({id,name,role,serial,x,z,ry,path})=>({id,name,role,serial,x,z,ry,path:path.length?[{x,z}]:[]})):sim.world.actors,completed:sim.world.completed};}
export const mansionFlush83=()=>chain.catch(()=>{});

export function mansionHasPass83(dir,pid,id){return (worlds.get(dir)?.db.visits?.[pid+':'+id]?.expires??0)>Date.now();}
