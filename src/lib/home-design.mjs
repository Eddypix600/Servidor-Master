import PRODUCTS from './products.json' with {type:'json'};
const EXCLUSIVE=Object.fromEntries(PRODUCTS.homeItems.map(i=>[i.id,i]));
// Shared spatial rules for the house editor and public design sanitization.
export const HOME_CELL=3.8;
export const HOME_EXTRAS=[
 ['armchair77','Poltrona estofada','🪑',240,'Conforto',4],['drawer77','Cómoda de seis gavetas','🗄️',280,'Mobiliário',2],['nightstand77','Mesa de cabeceira com gaveta','🛏️',120,'Mobiliário',1],['roundtable77','Mesa de jantar redonda','🍽️',260,'Mobiliário',3],['kitchenisland77','Ilha de cozinha com prateleiras','🍳',440,'Cozinha',3],['shoerack77','Sapateira aberta','👟',140,'Mobiliário',1],['coatrack77','Cabide de entrada','🧥',95,'Decoração',1],['aquarium77','Aquário com móvel','🐠',360,'Decoração',3],

 ['sofa_module','Módulo de sofá reto','🛋️',260,'Conforto',4],['sofa_corner','Canto de sofá em L','🛋️',290,'Conforto',4],['sofa_chaise','Chaise modular','🛋️',330,'Conforto',5],
 ['rug_tile','Tapete modular areia','🧶',70,'Tapetes',1],['rug_tile_dark','Tapete modular grafite','🧶',70,'Tapetes',1],['rug_large','Tapete tecido grande','🧶',210,'Tapetes',3],['rug_round','Tapete redondo','🧶',150,'Tapetes',2],
 ['media_unit','Móvel de TV','🗄️',320,'Mobiliário',3],['side_table','Mesa de apoio','🪵',110,'Mobiliário',1],['table_lamp','Candeeiro de mesa','💡',85,'Iluminação',1],['vase_decor','Jarra com flores','💐',55,'Objetos de mesa',1],['book_stack','Livros decorativos','📚',40,'Objetos de mesa',1]
].map(([id,name,icon,price,category,comfort])=>({id,name,icon,price,category,comfort}));
const SPECS={armchair77:[1.55,1.5,1.55],drawer77:[2.2,.85,1.35,'support'],nightstand77:[.9,.8,.9,'support'],roundtable77:[2.5,2.5,1.17,'support'],kitchenisland77:[2.8,1.3,1.17,'support'],shoerack77:[1.5,.65,.95],coatrack77:[.9,.9,2.5],aquarium77:[1.8,.8,1.8],
 bed:[2.4,3.6,.96],chair:[1.05,1.05,1.65],sofa:[2.85,1.5,1.55],sofa_module:[2.4,2.4,1.55],sofa_corner:[2.4,2.4,1.55],sofa_chaise:[2.4,2.4,.9],
 table:[2.4,2.1,1.17,'support'],desk:[2.4,1.3,1.17,'support'],side_table:[1.1,1.1,1.05,'support'],media_unit:[3.4,1.2,.78,'support'],
 tv:[1.7,.42,1.12,'top'],console:[.65,.52,.28,'top'],vase_decor:[.45,.45,.7,'top'],table_lamp:[.48,.48,.85,'top'],book_stack:[.55,.42,.2,'top'],
 rug:[2.4,2.4,.018,'rug'],rug_tile:[2.4,2.4,.018,'rug'],rug_tile_dark:[2.4,2.4,.018,'rug'],rug_large:[4.8,3.6,.018,'rug'],rug_round:[3.2,3.2,.018,'rug'],painting:[1.65,.12,1.2,'wall'],neon:[1.8,.1,1.2,'wall'],
 lamp:[.65,.65,2.55],plant:[1.1,1.1,1.8],bookshelf:[1.95,.6,2.7],wardrobe:[1.8,.9,2.85],fridge:[1.2,1.05,2.7],shower:[1.35,1.35,3],computer:[1.95,1.2,1.8]
};
export function homeModelKey(id){if(SPECS[id])return id;if(!EXCLUSIVE[id])return id;if(EXCLUSIVE[id].spec?.shape==='frame'||/quadro|poster|espelho|letreiro|painel|ecra/.test(id))return'painting';if(EXCLUSIVE[id].spec?.shape==='flat'||/tapete/.test(id))return'rug_large';if(/sofa/.test(id))return'sofa';if(/cadeira|poltrona|pufe/.test(id))return'chair';if(/mesa|secretaria/.test(id))return'table';if(/estante|biblioteca/.test(id))return'bookshelf';if(/candeeiro/.test(id))return'lamp';if(/vaso|jarra/.test(id))return'vase_decor';if(/monitor|televis|tv_/.test(id))return'tv';if(/consola/.test(id))return'console';if(/cama_/.test(id))return'bed';return id;}
export function homeSpec(id){const model=homeModelKey(id),raw=EXCLUSIVE[id]?.spec;const a=SPECS[model]??(raw?[raw.w*1.5,raw.d*1.5,raw.h*1.5,raw.shape==='table'?'support':raw.shape==='flat'?'rug':raw.shape==='frame'?'wall':'floor']:[1.5,1.5,1.8]);return{w:a[0],d:a[1],h:a[2],layer:a[3]??'floor'};}
export function homeDims(expansion=0){return expansion>=3?{cols:8,rows:6}:expansion===2?{cols:7,rows:6}:expansion===1?{cols:6,rows:6}:{cols:6,rows:5};}
export function homePosition(p,expansion=0){const {cols,rows}=homeDims(expansion);return{x:Number.isFinite(p.x)?p.x:((p.slot%cols)+.5-cols/2)*HOME_CELL,z:Number.isFinite(p.z)?p.z:(Math.floor(p.slot/cols)+.5-rows/2)*HOME_CELL};}
export function homeEdges(design){const{cols,rows}=homeDims(design.expansion),out=[];const W=cols*HOME_CELL,D=rows*HOME_CELL;for(let x=0;x<cols;x++){out.push({id:`n:${x}`,axis:'h',x:(x+.5-cols/2)*HOME_CELL,z:-D/2,len:HOME_CELL});if(x!==Math.floor(cols/2))out.push({id:`s:${x}`,axis:'h',x:(x+.5-cols/2)*HOME_CELL,z:D/2,len:HOME_CELL});}for(let z=0;z<rows;z++)for(const side of[-1,1])out.push({id:`${side<0?'w':'e'}:${z}`,axis:'v',x:side*W/2,z:(z+.5-rows/2)*HOME_CELL,len:HOME_CELL});for(const e of design.plan?.walls??[]){const v=e.axis==='v';out.push({id:e.id,axis:e.axis,x:(e.x-cols/2+(v?0:.5))*HOME_CELL,z:(e.z-rows/2+(v?.5:0))*HOME_CELL,len:HOME_CELL,door:!!e.door});}return out;}
export function wallBoxes(design){return homeEdges(design).filter(e=>!/[nsew]:/.test(e.id)).flatMap(e=>{const part=(offset,len)=>({x:e.x+(e.axis==='h'?offset:0),z:e.z+(e.axis==='v'?offset:0),w:e.axis==='h'?len:.16,d:e.axis==='v'?len:.16});return e.door?[part(-1.55,.7),part(1.55,.7)]:[part(0,e.len)];});}
export function sanitizePlan(raw,expansion=0){const{cols,rows}=homeDims(expansion),used=new Set();const walls=(Array.isArray(raw?.walls)?raw.walls:[]).slice(0,96).flatMap(e=>{if(!e||!['h','v'].includes(e.axis)||!Number.isInteger(e.x)||!Number.isInteger(e.z))return[];if(e.axis==='h'?(e.x<0||e.x>=cols||e.z<1||e.z>=rows):(e.x<1||e.x>=cols||e.z<0||e.z>=rows))return[];const id=`${e.axis}:${e.x}:${e.z}`;if(used.has(id))return[];used.add(id);return[{id,axis:e.axis,x:e.x,z:e.z,door:!!e.door}];});return{id:typeof raw?.id==='string'?raw.id.slice(0,40):'custom',walls};}
export function planReachable(plan,expansion=0){const{cols,rows}=homeDims(expansion),walls=sanitizePlan(plan,expansion).walls,q=[(rows-1)*cols+Math.floor(cols/2)],seen=new Set(q);for(const cell of q){const x=cell%cols,z=Math.floor(cell/cols);for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,nz=z+dz;if(nx<0||nz<0||nx>=cols||nz>=rows)continue;const axis=dx?'v':'h',wx=dx?Math.max(x,nx):x,wz=dz?Math.max(z,nz):z;if(walls.some(e=>e.axis===axis&&e.x===wx&&e.z===wz&&!e.door))continue;const n=nz*cols+nx;if(!seen.has(n)){seen.add(n);q.push(n);}}}return seen.size===cols*rows;}
export const HOME_PLANS=[{id:'open',name:'Estúdio aberto',price:0,description:'Espaço livre para distribuir zonas.'},{id:'suite',name:'Quarto e sala',price:650,description:'Quarto separado, sala aberta e circulação central.'},{id:'family',name:'Casa com três zonas',price:1100,description:'Dois espaços privados e sala, com portas acessíveis.'}];
export function presetPlan(id,expansion=0){const{rows}=homeDims(expansion),walls=[];if(id!=='open'){for(let z=0;z<rows;z++)walls.push({axis:'v',x:3,z,door:z===rows-2});if(id==='family')for(let x=0;x<3;x++)walls.push({axis:'h',x,z:2,door:x===2});}return sanitizePlan({id,walls},expansion);}
/** 9.6.2 — caixa de um móvel com rotação livre: qualquer ângulo (0–315, passos de 45°)
 *  devolve a caixa alinhada aos eixos que o móvel ocupa, para as regras de sobreposição. */
export function homeBounds(p,design){const s=homeSpec(p.itemId),pos=homePosition(p,design.expansion),a=((Number(p.rotation)||0)%360)*Math.PI/180,c=Math.abs(Math.cos(a)),n=Math.abs(Math.sin(a));return{...pos,w:s.w*c+s.d*n,d:s.w*n+s.d*c};}
const bounds=homeBounds;
/** Normaliza a rotação para passos de `step` graus dentro de 0–359. */
export function snapRotation(deg,step=45){const d=Number(deg);if(!Number.isFinite(d))return 0;const n=Math.round(d/step)*step;return((n%360)+360)%360;}
export const ROTATION_STEP=45;
const overlaps=(a,b,margin=0)=>Math.abs(a.x-b.x)<(a.w+b.w)/2-margin&&Math.abs(a.z-b.z)<(a.d+b.d)/2-margin;
export function placementError(design,p){const s=homeSpec(p.itemId),b=bounds(p,design),{cols,rows}=homeDims(design.expansion);if(!Number.isFinite(b.x)||!Number.isFinite(b.z))return'Posição inválida.';if(s.layer==='wall'){const e=homeEdges(design).find(e=>e.id===p.wallId&&!e.door);if(!e)return'Escolhe uma parede sem porta.';if(design.layout.some(a=>a.uid!==p.uid&&a.wallId===p.wallId))return'Esse segmento de parede já tem um objeto.';return null;}
 if(s.layer==='top'){const parent=design.layout.find(a=>a.uid===p.supportId&&homeSpec(a.itemId).layer==='support');if(!parent)return'Escolhe uma mesa ou móvel de apoio.';const pb=bounds(parent,design);if(parent.itemId==='roundtable77'&&Math.hypot(Math.abs(b.x-pb.x)+b.w/2,Math.abs(b.z-pb.z)+b.d/2)>pb.w/2-.02)return'O objeto tem de caber no tampo redondo.';if(Math.abs(b.x-pb.x)+b.w/2>pb.w/2-.02||Math.abs(b.z-pb.z)+b.d/2>pb.d/2-.02)return'O objeto tem de caber totalmente sobre o apoio.';if(design.layout.some(a=>a.uid!==p.uid&&a.supportId===p.supportId&&overlaps(b,bounds(a,design),.01)))return'Já existe um objeto nessa zona do tampo.';return null;}
 if(Math.abs(b.x)+b.w/2>cols*HOME_CELL/2-.12||Math.abs(b.z)+b.d/2>rows*HOME_CELL/2-.12)return'O móvel ultrapassa a casa.';
 const door={x:(Math.floor(cols/2)+.5-cols/2)*HOME_CELL,z:rows*HOME_CELL/2-.9,w:2.6,d:1.8};if(s.layer!=='rug'&&overlaps(b,door))return'Mantém a entrada livre.';
 if(wallBoxes(design).some(w=>overlaps(b,w,-.02)))return'Existe uma parede nessa posição.';
 if(design.layout.some(a=>{if(a.uid===p.uid)return false;const as=homeSpec(a.itemId);return s.layer==='rug'?as.layer==='rug'&&overlaps(b,bounds(a,design),.025):!['top','wall','rug'].includes(as.layer)&&overlaps(b,bounds(a,design),.025);}))return'Os móveis não podem sobrepor-se. Tapetes podem ficar debaixo dos móveis.';
 return null;
}
export function placeFromInventory(home,itemId,position){const index=home.inventory.indexOf(itemId);if(index<0)throw Error('Não tens esse artigo no inventário.');const p={uid:`home_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,itemId,slot:0,rotation:0,...position};const why=placementError(home,p);if(why)throw Error(why);const inventory=[...home.inventory];inventory.splice(index,1);return{...home,inventory,layout:[...home.layout,p]};}
export function storeHomeItem(home,uid){const removed=new Set([uid,...home.layout.filter(p=>p.supportId===uid).map(p=>p.uid)]);return{...home,inventory:[...home.inventory,...home.layout.filter(p=>removed.has(p.uid)).map(p=>p.itemId)],layout:home.layout.filter(p=>!removed.has(p.uid))};}
export function renderHomeItems(home){return home.layout.map(p=>{const s=homeSpec(p.itemId),pos=homePosition(p,home.expansion);let y=0,rotation=p.rotation??0;if(s.layer==='top'){const parent=home.layout.find(a=>a.uid===p.supportId);y=parent?homeSpec(parent.itemId).h:0;}if(s.layer==='wall'){const all=homeEdges(home),e=all.find(e=>e.id===p.wallId)??all.filter(e=>!e.door).sort((a,b)=>Math.hypot(a.x-pos.x,a.z-pos.z)-Math.hypot(b.x-pos.x,b.z-pos.z))[0];if(e){pos.x=e.x+(e.axis==='v'?(e.x<0?.12:-.12):0);pos.z=e.z+(e.axis==='h'?(e.z<0?.12:-.12):0);rotation=e.axis==='v'?90:0;}y=1.7;}return{key:p.uid,itemId:p.itemId,cell:p.slot??0,rot:rotation/90,e:'',name:p.itemId,position:pos,y,nonBlocking:['top','wall','rug'].includes(s.layer)};});}
export function sanitizeSpatialPlacement(p,expansion=0){const{cols,rows}=homeDims(expansion),extra={};if(Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<=cols*HOME_CELL/2&&Math.abs(p.z)<=rows*HOME_CELL/2){extra.x=Math.round(p.x*100)/100;extra.z=Math.round(p.z*100)/100;}if(typeof p.wallId==='string'&&p.wallId.length<48)extra.wallId=p.wallId;if(typeof p.supportId==='string'&&p.supportId.length<=48)extra.supportId=p.supportId;return extra;}
// Legacy purchases contained their own stand; preserve that use when upgrading.
export function upgradeLegacyHome(home){if(home.spatialVersion===1)return home;let layout=home.layout.map(p=>({...p}));const edges=homeEdges(home);for(const p of layout){const pos=homePosition(p,home.expansion),s=homeSpec(p.itemId);if(s.layer==='wall'&&!p.wallId){const e=edges.filter(e=>!e.door).sort((a,b)=>Math.hypot(a.x-pos.x,a.z-pos.z)-Math.hypot(b.x-pos.x,b.z-pos.z))[0];p.wallId=e.id;p.x=pos.x;p.z=pos.z;}if(['tv','console'].includes(p.itemId)&&!p.supportId){const id=`legacy_stand_${p.uid}`.slice(0,48),stand={uid:id,itemId:p.itemId==='tv'?'media_unit':'side_table',slot:p.slot,rotation:p.rotation??0,...pos};p.supportId=id;p.x=pos.x;p.z=pos.z;layout.push(stand);}}return{...home,layout,spatialVersion:1};}

/** 9.6.2 — mover um móvel já colocado (arrasto no painel 2D), incluindo o que está em cima dele. */
export function moveHomeItem(design,uid,x,z,rotation){
  const current=design.layout.find(p=>p.uid===uid);if(!current)return{home:design,error:'Móvel não encontrado.'};
  const next={...current,x,z,rotation:snapRotation(rotation??current.rotation??0)};
  const why=placementError(design,next);if(why)return{home:design,error:why};
  const before=homePosition(current,design.expansion),after=homePosition(next,design.expansion);
  const dx=after.x-before.x,dz=after.z-before.z;
  return{home:{...design,layout:design.layout.map(p=>p.uid===uid?next:p.supportId===uid?{...p,x:(homePosition(p,design.expansion).x+dx),z:(homePosition(p,design.expansion).z+dz)}:p)},error:null};
}
/** 9.6.2 — rotação de um móvel colocado; recusa rodar um apoio com objetos em cima. */
export function rotateHomeItem(design,uid,rotation){
  const current=design.layout.find(p=>p.uid===uid);if(!current)return{home:design,error:'Móvel não encontrado.'};
  const next={...current,rotation:snapRotation(rotation)};
  if(design.layout.some(p=>p.supportId===uid))return{home:design,error:'Tira primeiro os objetos que estão em cima.'};
  const why=placementError(design,next);if(why)return{home:design,error:why};
  return{home:{...design,layout:design.layout.map(p=>p.uid===uid?next:p)},error:null};
}
/** Valor da decoração — soma do preço dos móveis colocados e guardados. */
export function homeLayoutValue(design,priceOf){
  const price=(id)=>Math.max(0,Number(priceOf?.(id))||0);
  return{placed:design.layout.reduce((t,p)=>t+price(p.itemId),0),stored:(design.inventory??[]).reduce((t,id)=>t+price(id),0)};
}
/**
 * 9.6.2 — «arrumar automaticamente»: distribui os artigos do inventário por posições válidas.
 * A ordem importa: tapetes primeiro (podem ficar debaixo de tudo), depois móveis de chão,
 * apoios, objetos de tampo e por fim quadros nas paredes. Nada é vendido nem perdido.
 */
export function autoArrange(design,itemIds=design.inventory){
  const {cols,rows}=homeDims(design.expansion),half={x:cols*HOME_CELL/2,z:rows*HOME_CELL/2};
  let home={...design};
  const pending=[...itemIds];const left=[];
  const order={'rug':0,'floor':1,'support':2,'top':3,'wall':4};
  pending.sort((a,b)=>(order[homeSpec(a).layer]??1)-(order[homeSpec(b).layer]??1));
  const step=HOME_CELL/2;
  for(const itemId of pending){
    const s=homeSpec(itemId);let placed=false;
    if(s.layer==='wall'){
      const taken=new Set(home.layout.map(p=>p.wallId));
      const wall=homeEdges(home).filter(e=>!e.door&&!/[nsew]:/.test(e.id)||!e.door&&/[nsew]:/.test(e.id)).find(e=>!taken.has(e.id));
      if(wall){const idx=home.inventory.indexOf(itemId);if(idx>=0){const inventory=[...home.inventory];inventory.splice(idx,1);home={...home,inventory,layout:[...home.layout,{uid:`auto_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,itemId,slot:0,rotation:wall.axis==='v'?90:0,x:wall.x,z:wall.z,wallId:wall.id,auto:true}]};placed=true;}}
    }else if(s.layer==='top'){
      // 9.6.2 — os objetos de tampo repartem o tampo em grelha (TV ao lado do rádio, vaso ao
      // lado do candeeiro) em vez de caírem todos no mesmo ponto. Se o tampo encher, tenta o
      // apoio seguinte; sem lugar nenhum, fica no inventário.
      for(const support of home.layout.filter(p=>homeSpec(p.itemId).layer==='support')){
        if(placed)break;
        const sp=homeSpec(support.itemId),pos=homePosition(support,home.expansion);
        const nx=Math.max(1,Math.floor(sp.w/Math.max(.4,s.w))),nz=Math.max(1,Math.floor(sp.d/Math.max(.4,s.d)));
        for(let iz=0;iz<nz&&!placed;iz++)for(let ix=0;ix<nx&&!placed;ix++){
          const x=pos.x+((ix+.5)/nx-.5)*Math.max(0,sp.w-s.w),z=pos.z+((iz+.5)/nz-.5)*Math.max(0,sp.d-s.d);
          const candidate={itemId,uid:'probe_top',slot:0,rotation:0,x:Math.round(x*100)/100,z:Math.round(z*100)/100,supportId:support.uid};
          if(placementError(home,candidate))continue;
          const idx=home.inventory.indexOf(itemId);if(idx<0)continue;
          const inventory=[...home.inventory];inventory.splice(idx,1);
          home={...home,inventory,layout:[...home.layout,{...candidate,uid:`auto_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,auto:true}]};placed=true;
        }
      }
    }else{
      // candidatos em grelha; cada artigo começa num ponto diferente da lista para espalhar
      const spots=[];for(let z=-half.z+1;z<=half.z-1;z+=step)for(let x=-half.x+1;x<=half.x-1;x+=step)spots.push({x:Math.round(x*10)/10,z:Math.round(z*10)/10});
      const offset=(home.layout.length*7)%Math.max(1,spots.length);
      for(let i=0;i<spots.length&&!placed;i++){
        const spot=spots[(i+offset)%spots.length];
        const candidate={itemId,uid:'probe',slot:0,rotation:0,...spot};
        if(placementError(home,candidate))continue;
        const idx=home.inventory.indexOf(itemId);if(idx<0)continue;
        const inventory=[...home.inventory];inventory.splice(idx,1);
        home={...home,inventory,layout:[...home.layout,{...candidate,uid:`auto_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,auto:true}]};placed=true;
      }
    }
    if(!placed)left.push(itemId);
  }
  return{home,left};
}

/**
 * 9.6.2 — colocar um artigo do inventário a partir de um ponto livre do painel 2D.
 *  · chão, tapete e apoios: ficam exactamente onde o jogador largou (posição livre);
 *  · quadros/letreiros: vão para a parede mais próxima sem porta;
 *  · objetos de tampo: vão para o apoio mais próximo.
 * Lança erro com a razão quando não cabe.
 */
export function placeItemAnywhere(home,itemId,x,z,rotation=0){
  const s=homeSpec(itemId);
  if(s.layer==='wall'){
    const taken=new Set(home.layout.map(p=>p.wallId));
    const edge=homeEdges(home).filter(e=>!e.door&&!taken.has(e.id))
      .sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];
    if(!edge)throw Error('Já não há paredes livres para pendurar isto.');
    return placeFromInventory(home,itemId,{x:edge.x,z:edge.z,wallId:edge.id,rotation:edge.axis==='v'?90:0});
  }
  if(s.layer==='top'){
    const support=home.layout.filter(p=>homeSpec(p.itemId).layer==='support')
      .sort((a,b)=>{const ap=homePosition(a,home.expansion),bp=homePosition(b,home.expansion);return Math.hypot(ap.x-x,ap.z-z)-Math.hypot(bp.x-x,bp.z-z);})[0];
    if(!support)throw Error('Precisas de uma mesa ou móvel de apoio para pousar isso.');
    const pos=homePosition(support,home.expansion);
    return placeFromInventory(home,itemId,{x:pos.x,z:pos.z,supportId:support.uid,rotation:0});
  }
  return placeFromInventory(home,itemId,{x,z,z,rotation:snapRotation(rotation)});
}
/** Guardar todos os móveis colocados de volta no inventário (sem vender nada). */
export function storeAllHomeItems(design){
  if(!design.layout.length)return{home:design,stored:0};
  return{home:{...design,inventory:[...(design.inventory??[]),...design.layout.map(p=>p.itemId)],layout:[]},stored:design.layout.length};
}
