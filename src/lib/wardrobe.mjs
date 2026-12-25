import CATALOG from './wardrobe-catalog.json' with {type:'json'};
import { accSlotOf, isAccessory } from './accessories.mjs';
export {CATALOG};
const fields={top:'outfit',bottom:'legs',shoes:'shoeStyle',hat:'headwear',accessory:'accessory'};
const colorFields={top:['top','accent'],bottom:['bottom'],shoes:['shoes'],hat:['hat'],accessory:[]};
const hex=v=>typeof v==='string'&&/^#[0-9a-fA-F]{6}$/.test(v);
// 9.2.0 — acessórios: vários ao mesmo tempo, um por zona. `w.accs` são os ids das peças vestidas.
const accItem=(id)=>CATALOG.find(i=>i.id===id);
/** Escreve no look os acessórios vestidos (estilos + qualidade por estilo). */
function syncAccessories(w){
  const ids=(Array.isArray(w.accs)?w.accs:[]).filter(id=>w.owned.includes(id)).filter(id=>{const it=accItem(id);return it&&it.slot==='accessory'&&it.style>0;});
  const styles=[],zones=new Set(),accQ=[];
  for(const id of ids){const it=accItem(id);const z=accSlotOf(it.style);if(zones.has(z))continue;zones.add(z);styles.push(it.style);accQ[it.style]=it.tier;}
  w.accs=ids;
  w.look.accs=styles;w.look.accQ=accQ;w.look.accessory=styles[0]??0;w.look.accessoryQuality=accQ[styles[0]]??0;
  if(ids.length)w.equipped.accessory=ids[ids.length-1];else w.equipped.accessory='accessory-0-0';
  return w;
}
export function wardrobeOf(raw,look){if(raw?.version===1&&raw.owned&&raw.look){const w=JSON.parse(JSON.stringify(raw));if(!Array.isArray(w.accs)){const first=`accessory-${w.look?.accessory??0}-${w.look?.accessoryQuality??0}`;w.accs=w.owned.includes(first)&&(w.look?.accessory??0)>0?[first]:[];}w.accs=w.accs.filter(id=>w.owned.includes(id));syncAccessories(w);return w;}if(!look)throw Error('Escolhe primeiro um personagem.');const w={version:1,owned:[],equipped:{},colors:{},look:{...look},receipts:[],seq:0};for(const [slot,field]of Object.entries(fields)){const id=slot==='accessory'?`accessory-${look.accessory??0}-${look.accessoryQuality??0}`:`${slot}-${look[field]??0}-0`;w.owned.push(id);w.equipped[slot]=id;}for(const id of ['hat-0-0','accessory-0-0'])if(!w.owned.includes(id))w.owned.push(id);
 const first=`accessory-${look.accessory??0}-${look.accessoryQuality??0}`;w.accs=w.owned.includes(first)&&(look.accessory??0)>0?[first]:[];syncAccessories(w);return w;}
export function wardrobeAction(raw,look,action,b={},atShop=false){const w=wardrobeOf(raw,look);if(b.op&&raw?.operations?.includes(b.op))return {wardrobe:w,cost:0};if(action==='profile')return {wardrobe:w,cost:0};if(!atShop)throw Error('Entra numa loja de roupa para comprar ou personalizar.');const item=CATALOG.find(i=>i.id===b.item);let cost=0;
 if(action==='body'){if(!['m','f'].includes(b.gender)||![0,1,2].includes(b.build))throw Error('Tipo de corpo inválido.');w.look.gender=b.gender;w.look.build=b.build;if(b.height!==undefined){if(![0,1,2].includes(b.height))throw Error('Altura inválida.');w.look.height=b.height;}for(const key of ['shoulderWidth','shoulderHeight'])if(b[key]!==undefined){if(!Number.isInteger(b[key])||b[key]<0||b[key]>4)throw Error('Ajuste de ombros inválido.');w.look[key]=b[key];}}
 else if(action==='buy'){if(!item)throw Error('Peça inválida.');if(w.owned.includes(item.id))throw Error('Já tens esta peça.');cost=item.price;w.owned.push(item.id);}
 else if(action==='equip'){if(!item||!w.owned.includes(item.id))throw Error('Compra a peça antes de vestir.');
  if(item.slot==='accessory'){
   // vários acessórios ao mesmo tempo: a peça nova só tira as que ocupam a MESMA zona
   if(item.style===0){w.accs=[];}
   else if(!isAccessory(item.style))throw Error('Acessório inválido.');
   else{const zone=accSlotOf(item.style);w.accs=(Array.isArray(w.accs)?w.accs:[]).filter(id=>{const it=accItem(id);return it&&accSlotOf(it.style)!==zone;});w.accs.push(item.id);}
   syncAccessories(w);
  } else {w.equipped[item.slot]=item.id;w.look[fields[item.slot]]=item.style;Object.assign(w.look,w.colors[item.id]??{});w.look[({top:'quality',bottom:'bottomQuality',shoes:'shoeQuality',hat:'hatQuality'})[item.slot]]=item.tier;}
 }
 else if(action==='unequip'){if(!item||!w.owned.includes(item.id))throw Error('Só podes tirar peças tuas.');if(item.slot!=='accessory')throw Error('Só os acessórios se tiram sem trocar de peça.');w.accs=(Array.isArray(w.accs)?w.accs:[]).filter(id=>id!==item.id);syncAccessories(w);}
 else if(action==='dye'){if(!item||!w.owned.includes(item.id))throw Error('Só podes personalizar peças tuas.');const allowed=colorFields[item.slot];if(!allowed.length)throw Error('Esta peça não permite tingimento.');const colors={};for(const field of allowed)if(b.colors?.[field]!==undefined){if(!hex(b.colors[field]))throw Error('Cor inválida.');colors[field]=b.colors[field];}if(!Object.keys(colors).length)throw Error('Escolhe uma cor.');cost=item.dye;w.colors[item.id]={...(w.colors[item.id]??{}),...colors};if(w.equipped[item.slot]===item.id)Object.assign(w.look,colors);}
 else throw Error('Ação de guarda-roupa desconhecida.');
 if(!Number.isFinite(Number(b.funds))||Number(b.funds)<cost)throw Error('Dinheiro insuficiente.');w.operations=[...(w.operations??[]),String(b.op??'')].slice(-500);if(cost>0){w.seq++;w.receipts.push({seq:w.seq,cost});w.receipts=w.receipts.slice(-500);}return {wardrobe:w,cost};}
