import {promises as fs,readFileSync} from 'node:fs';import path from 'node:path';import {wardrobeAction} from './src/lib/wardrobe.mjs';
const shops=JSON.parse(readFileSync(new URL('./src/lib/clothing-shops.json',import.meta.url),'utf8'));let chain=Promise.resolve();
export function wardrobeRequest(ctx,b){const task=chain.catch(()=>{}).then(()=>handle(ctx,b));chain=task;return task;}
async function handle({me,dir},b){const file=path.join(dir,'wardrobe.json');let db;try{db=JSON.parse(await fs.readFile(file,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;db={accounts:{}};}
if(['wardrobe_buy','wardrobe_dye'].includes(b.type)&&(!b.op||String(b.op).length>100))throw Error('Compra sem identificador válido.');const old=db.accounts[me.id];const action=String(b.type).slice(9);const shop=shops.find(s=>s.city===(me.city??'caos'));const atShop=!!shop&&Math.abs(me.x-shop.x)<shop.w/2+4&&Math.abs(me.z-shop.z)<shop.d/2+4;
const result=wardrobeAction(old,me.look,action,b,atShop);db.accounts[me.id]=result.wardrobe;me.look=result.wardrobe.look;
await fs.mkdir(dir,{recursive:true});await fs.writeFile(file+'.tmp',JSON.stringify(db));await fs.rename(file+'.tmp',file);return {ok:true,...result};}

export const wardrobeFlush=()=>chain.catch(()=>{});
