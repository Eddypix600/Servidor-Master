import{account80,command80,view80,CAPACITY80,mobileDataCost80,coverage80}from'./src/lib/mobile80.mjs';
import{scryptSync,timingSafeEqual,randomBytes}from'node:crypto';
import {mediaInfo,removeMedia} from './phone-media.mjs';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {phoneOf,modelOf,purchase,useData,useDevice} from './src/lib/telecom.mjs';
import {readFileSync} from 'node:fs';
const SHOPS=JSON.parse(readFileSync(new URL('./src/lib/phone-shops.json',import.meta.url),'utf8'));
const stores=new Map();const savedText=new Map();const calls=new Map();let chain=Promise.resolve();
const clean=(v,n)=>String(v??'').replace(/[\u0000-\u001f]/g,' ').trim().slice(0,n);
export function telecomRequest(ctx,body){const task=chain.catch(()=>{}).then(()=>handle(ctx,body));chain=task;return task;}
async function handle({me,players,dir,iceServers=[]},b){
 const file=path.join(dir,'telecom.json');let db=stores.get(file);
 if(!db){try{db=JSON.parse(await fs.readFile(file,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;db={accounts:{},posts:[],messages:[]};}stores.set(file,db);}
 const account=id=>db.accounts[id]??=( {phone:phoneOf(null),receipts:[],blocked:[]} );
 const a=account(me.id);a.name=clean(me.name,30);a.following??=[];a.phone=phoneOf(a.phone);let p=a.phone;const now=Date.now();
 const same=id=>players.find(x=>x.id===id&&x.world===me.world);
 const online=id=>{const x=same(id);return x&&now-x.lastSeen<15000;};
 const home=!!me.insideHome&&!me.visiting;
 const network=n=>{if(db.mobile80?.[me.id]?.battery<=0)throw Error('Bateria descarregada.');if(db.mobile80?.[me.id]?.airplane)throw Error('Modo avião ligado.');return useData(p,n,home,now);};
 const history=(id,text)=>{const h=account(id).phone.history;h.push({text,at:now});if(h.length>40)h.shift();};
 const finish=(c,status)=>{if(['ended','rejected','missed','failed'].includes(c.status))return;c.status=status;c.ended=now;history(c.from,`Chamada ${status} · ${c.toName}`);history(c.to,`Chamada ${status} · ${c.fromName}`);};
 for(const [id,c] of calls){if(c.world!==me.world)continue;if(now-c.created>30000&&c.status==='ringing')finish(c,'missed');if(c.status==='active'){
  if(!online(c.from)||!online(c.to)||now-c.fromSeen>15000||now-c.toSeen>15000)finish(c,'ended');
  else if(c.audioFrom&&c.audioTo) {const seconds=Math.floor((now-c.billedAt)/1000);if(seconds>0){const payer=account(c.from).phone;const bill=Math.min(seconds,payer.voice);payer.voice-=bill;c.billedAt+=seconds*1000;if(payer.voice<=0)finish(c,'ended');}}
 }if(c.status==='active'&&!(c.audioFrom&&c.audioTo)&&now-c.started>35000)finish(c,'failed');if(c.ended&&now-c.ended>60000)calls.delete(id);}
 const live=[...calls.values()].find(c=>c.world===me.world&&(c.from===me.id||c.to===me.id)&&!c.ended);
 const oldMedia=new Set(db.posts.map(p=>p.media?.id).filter(Boolean));
 const action=String(b.type).slice(6);let signals=[];if(db.mobile80?.[me.id]?.airplane&&['sms','call','answer'].includes(action))throw Error('Desliga o modo avião.');
 const mobile=account80(db,me.id);command80(db,me.id,'poll',{}, {now});mobile.coverage=coverage80(mobile.operator,me.x,me.z,!!me.indoors);if(mobile.charging&&!home&&!SHOPS.some(s=>s.city===(me.city??'caos')&&Math.hypot(me.x-s.x,me.z-s.z)<15))mobile.charging=false;let pinVerified=false;
 if(action==='mobile80'){
  const what=String(b.action??'poll');
  if(what==='pin'){
   if(!/^\d{6}$/.test(String(b.newPin??'')))throw Error('Usa um PIN de seis algarismos.');
   if(a.pin80)throw Error('O PIN já está definido.');
   const salt=randomBytes(16).toString('hex');a.pin80={salt,hash:scryptSync(String(b.newPin),salt,32).toString('hex')};
  }else{
   if(['transfer','order','cancel','request','deposit','withdraw','purchase97'].includes(what)){
    if(now<(a.pinLock80??0))throw Error('PIN bloqueado temporariamente. Aguarda um minuto.');
    if(!a.pin80)throw Error('Define primeiro o PIN WyPress.');
    const input=String(b.pin??'').slice(0,6),hash=scryptSync(input,a.pin80.salt,32);pinVerified=timingSafeEqual(hash,Buffer.from(a.pin80.hash,'hex'));
    if(!pinVerified){a.pinFails80=(a.pinFails80??0)+1;if(a.pinFails80>=5){a.pinLock80=now+60000;a.pinFails80=0;}throw Error('PIN incorreto.');}a.pinFails80=0;
   }
   const needsNetwork=['install','update','transfer','request','order','cancel','deposit','withdraw','purchase97'].includes(what);
   // Repeated financial requests return their receipt without charging network twice.
   const duplicate=b.op&&mobile.seenOps[b.op];
   const cost80=mobileDataCost80(mobile,what,b);const hasNetwork=modelOf(p).tier>=1&&!mobile.airplane&&(p.data>=cost80||home&&p.wifiUntil>now);
   command80(db,me.id,what,{...b,name:me.name},{now,tier:modelOf(p).tier,capacity:CAPACITY80[p.model]??128,connected:hasNetwork,authorized:pinVerified,canCharge:home||SHOPS.some(s=>s.city===(me.city??'caos')&&Math.hypot(me.x-s.x,me.z-s.z)<15),peers:players.filter(x=>x.world===me.world).map(x=>x.id)});
   if(needsNetwork&&!duplicate)network(cost80);
  }
 }
 else if(action==='buy'){
  const op=clean(b.op,80);if(!op)throw Error('Compra sem identificador.');
  if(!a.receipts.some(r=>r.id===op)){
   const shop=SHOPS.find(s=>s.city===(me.city??'caos'));
   const atShop=shop&&Math.abs(me.x-shop.x)<shop.w/2+8&&Math.abs(me.z-shop.z)<shop.d/2+8;
   const result=purchase(p,b.kind,b.item,Number(b.funds),atShop,now);p=a.phone=result.phone;
   a.receipts.push({id:op,cost:result.cost,at:now});a.receipts=a.receipts.slice(-200);
  }
 }
 // 9.2.2 — comprar guarda o aparelho na lista; passar a usá-lo é uma acção à parte.
 else if(action==='use'){p=a.phone=useDevice(p,clean(b.item??b.id,80));}
 else if(action==='feed'){network(1);}
 else if(action==='social_profile'){network(.1);}
 else if(action==='follow'){
  const target=same(b.to)??(db.accounts[b.to]?.name?{id:b.to}:null);if(!target||target.id===me.id||a.blocked.includes(target.id)||account(target.id).blocked.includes(me.id))throw Error('Perfil indisponível neste servidor.');
  if(now-(a.lastFollow??0)<600)throw Error('Espera um instante.');network(.1);a.lastFollow=now;
  a.following=a.following.includes(target.id)?a.following.filter(id=>id!==target.id):[...a.following,target.id].slice(-1000);
 }
 else if(action==='share'){
  const source=db.posts.find(p=>p.id===b.id);const root=source?.sharedFrom?db.posts.find(p=>p.id===source.sharedFrom):source;
  if(!root||a.blocked.includes(root.author)||account(root.author).blocked.includes(me.id))throw Error('Publicação indisponível.');
  if(root.author===me.id)throw Error('A publicação já está no teu perfil.');if((root.shares??[]).includes(me.id))throw Error('Já partilhaste esta publicação.');
  if(now-(a.lastPost??0)<5000)throw Error('Espera 5 segundos entre publicações.');network(.2);a.lastPost=now;root.shares=[...(root.shares??[]),me.id].slice(-500);
  db.posts.push({id:randomUUID(),author:me.id,name:me.name,text:root.text,media:root.media??null,sharedFrom:root.id,originalAuthor:root.author,originalName:root.name,at:now,likes:[],comments:[],shares:[]});db.posts=db.posts.slice(-100);
 }
 else if(action==='post'){
  const text=clean(b.text,[0,180,400,800][modelOf(p).tier]);let media=null;if(b.mediaId){const info=await mediaInfo(dir,b.mediaId);if(!info||info.owner!==me.id)throw Error('Anexo inválido ou de outro jogador.');media={id:info.id,kind:info.kind,mime:info.mime,bytes:info.bytes};}if(!text&&!media)throw Error('Escreve uma publicação ou escolhe uma foto/vídeo.');
  if(now-(a.lastPost??0)<5000)throw Error('Espera 5 segundos entre posts.');network(2+(media?.bytes??0)/1024/1024);a.lastPost=now;
  db.posts.push({id:randomUUID(),author:me.id,name:me.name,text,media,at:now,likes:[],comments:[],shares:[]});db.posts=db.posts.slice(-100);
 }
 else if(action==='like'||action==='comment'||action==='delete'){
  const post=db.posts.find(x=>x.id===b.id);if(!post)throw Error('Publicação já indisponível.');
  if(action==='delete'){if(post.author!==me.id)throw Error('Só podes apagar os teus posts.');const removed=db.posts.filter(x=>x.id===post.id||x.sharedFrom===post.id);db.posts=db.posts.filter(x=>!removed.includes(x));if(post.sharedFrom){const root=db.posts.find(x=>x.id===post.sharedFrom);if(root)root.shares=(root.shares??[]).filter(id=>id!==me.id);}if(post.media&&!db.posts.some(x=>x.media?.id===post.media.id))await removeMedia(dir,post.media.id,me.id);}
  else {if(now-(a.lastSocial??0)<600)throw Error('Espera um instante.');a.lastSocial=now;network(0.1);if(action==='like'){post.likes=post.likes.includes(me.id)?post.likes.filter(x=>x!==me.id):[...post.likes,me.id].slice(-500);}else{const text=clean(b.text,200);if(!text)throw Error('Comentário vazio.');post.comments.push({author:me.id,name:me.name,text,at:now});post.comments=post.comments.slice(-30);}}
 }
 else if(action==='sms'){
  let target=same(b.to);
  if(!target&&/^[A-Za-z0-9_-]{1,64}$/.test(String(b.to??''))){try{const saved=JSON.parse(await fs.readFile(path.join(dir,'players',String(b.to)+'.json'),'utf8'));if(saved.id===b.to&&saved.world===me.world)target={id:saved.id,name:saved.name,world:saved.world};}catch{/* perfil inexistente */}}
  if(!target)throw Error('Contacto indisponível neste servidor.');if(target.id===me.id)throw Error('Escolhe outro jogador.');
  if(account(target.id).blocked.includes(me.id))throw Error('Não foi possível entregar.');
  const text=clean(b.text,300);if(!text)throw Error('Mensagem vazia.');if(now-(a.lastSms??0)<1000)throw Error('Espera um segundo.');if(p.voice<5)throw Error('Sem saldo de voz (SMS custa 5 segundos).');p.voice-=5;a.lastSms=now;
  db.messages.push({id:randomUUID(),from:me.id,to:target.id,name:me.name,text,at:now});db.messages=db.messages.slice(-1000);
 }
 else if(action==='profile'){
  if(b.bio!==undefined){network(.1);a.bio=clean(b.bio,180);}
  if(b.notes!==undefined){if(modelOf(p).tier<1)throw Error('Notas precisam de um smartphone.');p.notes=clean(b.notes,4000);}
  if(['ocean','violet','sunset'].includes(b.theme)&&(b.theme==='ocean'||modelOf(p).tier>=2))p.theme=b.theme;
  if(Array.isArray(b.contacts))p.contacts=b.contacts.filter(x=>x&&typeof x.id==='string').slice(0,[10,30,80,200][modelOf(p).tier]).map(x=>({id:clean(x.id,64),name:clean(x.name,30)}));
 }
 else if(action==='block'){const id=clean(b.to,64);a.following=a.following.filter(x=>x!==id);if(db.accounts[id])db.accounts[id].following=(db.accounts[id].following??[]).filter(x=>x!==me.id);a.blocked=a.blocked.includes(id)?a.blocked.filter(x=>x!==id):[...a.blocked,id].slice(-100);if(live&&(live.from===id||live.to===id))finish(live,'ended');}
 else if(action==='call'){
  if(live)throw Error('Já tens uma chamada em curso.');if(p.voice<10)throw Error('Precisas de pelo menos 10 segundos de voz.');const target=same(b.to);
  if(!target||target.id===me.id||!online(target.id)||account(target.id).blocked.includes(me.id)||a.blocked.includes(target.id))throw Error('Jogador indisponível.');
  if([...calls.values()].some(c=>!c.ended&&(c.from===target.id||c.to===target.id)))throw Error('Linha ocupada.');
  const c={id:randomUUID(),world:me.world,from:me.id,to:target.id,fromName:me.name,toName:target.name,status:'ringing',created:now,fromSeen:now,toSeen:now,signals:[]};calls.set(c.id,c);
 }
 else if(action==='answer'||action==='hangup'||action==='signal'||action==='connected'){
  const c=calls.get(b.call);if(!c||c.world!==me.world||![c.from,c.to].includes(me.id)||c.ended)throw Error('Chamada terminada.');
  if(action==='connected'){if(c.status!=='active')throw Error('Chamada não atendida.');if(c.from===me.id)c.audioFrom=true;else c.audioTo=true;if(c.audioFrom&&c.audioTo&&!c.connectedAt)c.connectedAt=c.billedAt=now;}
  else if(action==='answer'){if(c.to!==me.id||c.status!=='ringing')throw Error('Não podes atender esta chamada.');c.status='active';c.started=c.billedAt=now;}
  else if(action==='hangup')finish(c,b.failed?'failed':c.status==='ringing'?'rejected':'ended');
  else {const text=JSON.stringify(b.signal);if(text.length>16000||!['offer','answer','candidate'].includes(b.signal?.kind))throw Error('Sinal inválido.');if(c.signals.length>=100)throw Error('Demasiados sinais.');c.signals.push({id:randomUUID(),to:c.from===me.id?c.to:c.from,signal:b.signal});}
 }
 const call=[...calls.values()].reverse().find(c=>c.world===me.world&&(c.from===me.id||c.to===me.id)&&(!c.ended||now-c.ended<15000));
 if(call){if(call.from===me.id)call.fromSeen=now;else call.toSeen=now;const ack=new Set(Array.isArray(b.ack)?b.ack:[]);call.signals=call.signals.filter(s=>s.to!==me.id||!ack.has(s.id));signals=call.signals.filter(s=>s.to===me.id);}
 db.posts=db.posts.filter(p=>!p.sharedFrom||db.posts.some(root=>root.id===p.sharedFrom));
 for(const id of oldMedia)if(!db.posts.some(p=>p.media?.id===id)){const info=await mediaInfo(dir,id);if(info)await removeMedia(dir,id,info.owner);}
 const profile=id=>{const u=db.accounts[id];const onlineUser=same(id);if(!u&&!onlineUser)return null;if(id!==me.id&&(a.blocked.includes(id)||(u?.blocked??[]).includes(me.id)))return null;return {id,name:onlineUser?.name??u?.name??'Jogador',bio:u?.bio??'',following:(u?.following??[]).filter(x=>!a.blocked.includes(x)),followers:Object.entries(db.accounts).filter(([pid,v])=>(v.following??[]).includes(id)&&!a.blocked.includes(pid)&&!(v.blocked??[]).includes(me.id)).map(([pid])=>pid),posts:db.posts.filter(p=>p.author===id).length};};
 const people=[...new Set([...Object.keys(db.accounts),...players.filter(x=>x.world===me.world).map(x=>x.id)])].map(profile).filter(Boolean).slice(0,200).map(({following,followers,...p})=>({...p,followersCount:followers.length,followingCount:following.length}));
 const social={me:profile(me.id),people,profile:['social_profile','follow'].includes(action)?profile(b.profileId??b.to??me.id):undefined};
 command80(db,me.id,'poll',{}, {now});
 const serialized=JSON.stringify(db);if(savedText.get(file)!==serialized){await fs.mkdir(dir,{recursive:true});const temp=file+'.tmp';await fs.writeFile(temp,serialized);await fs.rename(temp,file);savedText.set(file,serialized);}
 command80(db,me.id,'poll',{}, {now});
 return {ok:true,mobile80:{...view80(mobile),pinSet:!!a.pin80},social,phone:p,receipts:a.receipts,blocked:a.blocked,atHome:home,wifi:home&&p.wifiUntil>now,
  players:players.filter(x=>x.world===me.world&&x.id!==me.id&&now-x.lastSeen<15000).map(x=>({id:x.id,name:x.name})),
  posts:['feed','post','like','comment','delete','share'].includes(action)?db.posts.filter(x=>!a.blocked.includes(x.author)&&!(db.accounts[x.author]?.blocked??[]).includes(me.id)&&(!x.originalAuthor||(!a.blocked.includes(x.originalAuthor)&&!(db.accounts[x.originalAuthor]?.blocked??[]).includes(me.id)))&&(!x.sharedFrom||db.posts.some(root=>root.id===x.sharedFrom))).slice(-50).reverse():undefined,
  messages:db.messages.filter(x=>(x.to===me.id||x.from===me.id)&&!a.blocked.includes(x.from)).slice(-100),
  call:call?Object.fromEntries(Object.entries(call).filter(([k])=>k!=='signals')):null,signals,iceServers};
}

export async function phoneMediaReferenced(dir,id,viewer=null){
 const file=path.join(dir,'telecom.json');let db=stores.get(file);if(!db){try{db=JSON.parse(await fs.readFile(file,'utf8'));}catch{return false;}}
 const hidden=author=>viewer&&((db.accounts[viewer]?.blocked??[]).includes(author)||(db.accounts[author]?.blocked??[]).includes(viewer));
 return db.posts.some(p=>p.media?.id===id&&(!p.sharedFrom||db.posts.some(root=>root.id===p.sharedFrom))&&!hidden(p.author)&&(!p.originalAuthor||!hidden(p.originalAuthor)));
}

export async function phoneMediaAllowed(dir,me){let db=stores.get(path.join(dir,'telecom.json'));if(!db){try{db=JSON.parse(await fs.readFile(path.join(dir,'telecom.json'),'utf8'));}catch{return false;}}return modelOf(phoneOf(db.accounts[me.id]?.phone)).tier>=1;}

// Editorial posts use the same serialized store as real Wychat users.
export function publishSports82(dir,post){const task=chain.catch(()=>{}).then(async()=>{const file=path.join(dir,'telecom.json');let db=stores.get(file);if(!db){try{db=JSON.parse(await fs.readFile(file,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;db={accounts:{},posts:[],messages:[]};}stores.set(file,db);}db.sportsPublished82??=[];if(db.sportsPublished82.includes(post.id))return;db.accounts['wysports82']??={name:'WySports · Redação',bio:'Calendário da cidade e resultados efetivamente disputados.',following:[],blocked:[]};db.posts.push({id:post.id,author:'wysports82',name:'WySports · Redação',text:clean(post.text,1800),at:Date.now(),likes:[],comments:[],shares:[]});db.posts=db.posts.slice(-100);db.sportsPublished82.push(post.id);db.sportsPublished82=db.sportsPublished82.slice(-500);await fs.mkdir(dir,{recursive:true});const text=JSON.stringify(db);await fs.writeFile(file+'.tmp',text);await fs.rename(file+'.tmp',file);savedText.set(file,text);});chain=task;return task;}
