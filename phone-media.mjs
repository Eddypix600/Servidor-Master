import {promises as fs} from 'node:fs';import path from 'node:path';import {randomUUID} from 'node:crypto';
export const MEDIA_LIMITS={image:2*1024*1024,video:8*1024*1024,world:100*1024*1024,player:20*1024*1024};
const MIME={'image/jpeg':'image','image/png':'image','image/webp':'image','video/mp4':'video','video/webm':'video'};
const indexes=new Map(),locks=new Map(),active=new Set(),reserved=new Map();
async function index(dir){if(!indexes.has(dir))indexes.set(dir,(async()=>{try{return JSON.parse(await fs.readFile(path.join(dir,'media','index.json'),'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;return {};}})());return indexes.get(dir);}
async function commit(dir,db){const next=(locks.get(dir)??Promise.resolve()).catch(()=>{}).then(async()=>{await fs.mkdir(path.join(dir,'media'),{recursive:true});await fs.writeFile(path.join(dir,'media','index.tmp'),JSON.stringify(db));await fs.rename(path.join(dir,'media','index.tmp'),path.join(dir,'media','index.json'));});locks.set(dir,next);await next;}
export async function mediaInfo(dir,id){if(typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id))return null;return (await index(dir))[id]??null;}
export async function removeMedia(dir,id,owner){const db=await index(dir);if(!db[id]||db[id].owner!==owner)return;delete db[id];await fs.rm(path.join(dir,'media',id+'.bin'),{force:true});await commit(dir,db);}
const signature=(b,m)=>m==='image/jpeg'?b[0]===255&&b[1]===216&&b[2]===255:m==='image/png'?b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):m==='image/webp'?b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP':m==='video/mp4'?b.toString('ascii',4,8)==='ftyp':m==='video/webm'?b.subarray(0,4).equals(Buffer.from([26,69,223,163])):false;
function imageSize(b,m){
 if(m==='image/png'&&b.length>=24)return [b.readUInt32BE(16),b.readUInt32BE(20)];
 if(m==='image/jpeg'){let i=2;while(i+8<b.length){if(b[i++]!==255)continue;const marker=b[i++];if(marker===216||marker===217)continue;const n=b.readUInt16BE(i);if(n<2||i+n>b.length)break;if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker))return [b.readUInt16BE(i+5),b.readUInt16BE(i+3)];i+=n;}}
 if(m==='image/webp'&&b.length>=30){const type=b.toString('ascii',12,16);if(type==='VP8X')return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];if(type==='VP8 ')return [b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383];if(type==='VP8L'&&b[20]===47){const n=b.readUInt32LE(21);return [(n&16383)+1,((n>>>14)&16383)+1];}}
 return null;
}
export async function handlePhoneMedia(req,res,{me,dir,canRead,inUse}){
 const json=(code,obj)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(obj));};const key=dir+':'+me.id;
 try{
  if(req.method==='POST'){
   const mime=String(req.headers['content-type']??'').split(';')[0],kind=MIME[mime];if(!kind)return json(415,{error:'Usa JPEG, PNG, WebP, MP4 ou WebM; SVG/HTML não são permitidos.'});
   if(active.has(key)||active.size>=2)return json(429,{error:'Já há envios em curso. Tenta daqui a pouco.'});
   const limit=MEDIA_LIMITS[kind],declared=Number(req.headers['content-length']);if(!Number.isInteger(declared)||declared<=0||declared>limit)return json(413,{error:`Limite: ${limit/1024/1024} MB por ${kind==='video'?'vídeo':'foto'}.`});
   const db=await index(dir);for(const old of Object.values(db))if(Date.now()-old.created>86400000&&!await inUse(old.id))await removeMedia(dir,old.id,old.owner);if(active.has(key)||active.size>=2)return json(429,{error:'Já há envios em curso.'});const rows=Object.values(db),world=rows.reduce((s,m)=>s+m.bytes,0),own=rows.filter(m=>m.owner===me.id).reduce((s,m)=>s+m.bytes,0);const pending=[...reserved.values()].filter(r=>r.dir===dir).reduce((s,r)=>s+r.bytes,0);
   if(world+pending+declared>MEDIA_LIMITS.world||own+declared>MEDIA_LIMITS.player)return json(413,{error:'Armazenamento de multimédia cheio (20 MB por jogador / 100 MB por servidor). Apaga publicações antigas.'});
   active.add(key);reserved.set(key,{dir,bytes:declared});const id=randomUUID(),part=path.join(dir,'media',id+'.part');let file;let bytes=0,head=Buffer.alloc(0);
   try{await fs.mkdir(path.dirname(part),{recursive:true});file=await fs.open(part,'wx');for await(const chunk of req){bytes+=chunk.length;if(bytes>limit||bytes>declared)throw Error('Ficheiro maior do que o limite.');if(head.length<32)head=Buffer.concat([head,chunk.subarray(0,32-head.length)]);await file.write(chunk);}await file.close();file=null;if(bytes!==declared||!signature(head,mime))throw Error('O conteúdo não corresponde ao formato indicado.');
    if(kind==='image'){const size=imageSize(await fs.readFile(part),mime);if(!size||size.some(n=>n<1||n>4096)||size[0]*size[1]>4000000)throw Error('Foto inválida ou demasiado grande: até 4 megapíxeis e 4096 px por lado.');}
    await fs.rename(part,path.join(dir,'media',id+'.bin'));const info={id,owner:me.id,kind,mime,bytes,created:Date.now()};db[id]=info;await commit(dir,db);return json(201,{ok:true,media:info});
   }catch(e){await file?.close().catch(()=>{});await fs.rm(part,{force:true});await fs.rm(path.join(dir,'media',id+'.bin'),{force:true});delete db[id];throw e;}finally{active.delete(key);reserved.delete(key);}
  }
  const id=new URL(req.url,'http://local').searchParams.get('id'),info=await mediaInfo(dir,id);if(!info)return json(404,{error:'Ficheiro indisponível.'});
  if(req.method==='DELETE'){if(info.owner!==me.id)return json(403,{error:'Não é teu.'});if(await inUse(id))return json(409,{error:'Apaga primeiro a publicação que usa este ficheiro.'});await removeMedia(dir,id,me.id);return json(200,{ok:true});}
  if(req.method!=='GET')return json(405,{error:'Método inválido.'});if(info.owner!==me.id&&!await canRead(id))return json(403,{error:'Sem acesso a esta publicação.'});
  const file=await fs.open(path.join(dir,'media',id+'.bin'),'r');res.writeHead(200,{'Content-Type':info.mime,'Content-Length':info.bytes,'X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store','Content-Disposition':`inline; filename="wychat-${info.id}.${info.mime.split('/')[1]}"`});const stream=file.createReadStream();stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
 }catch(e){if(!res.headersSent)return json(400,{error:e.message||'Falha na multimédia.'});res.destroy();}
}
