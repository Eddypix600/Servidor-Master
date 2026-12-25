// WyEntrega 2.0 — rede de encomendas da cidade.
// Módulo partilhado (browser + servidor): só funções puras + estado dentro da conta móvel.
// Tudo é virtual: preços, distâncias e estafetas pertencem ao jogo.
import{gameId8}from'./id8.mjs';

/** Lojas da rede. `anchor` é o ponto da loja dentro da cidade (mesma escala do save x/z). */
export const DELIVERY_STORES=[
 {id:'cantina',name:'Cantina do Caos',kind:'refeição',anchor:[18,42],open:[8,23],line:'Cozinha quente da baixa'},
 {id:'mercado',name:'Mercado Central',kind:'mercearia',anchor:[-46,20],open:[7,22],line:'Bancas e produtos frescos'},
 {id:'farmacia',name:'Farmácia Nova Vida',kind:'saúde',anchor:[52,16],open:[8,22],line:'Saúde e bem-estar'},
 {id:'arcada',name:'Arcada',kind:'lazer',anchor:[-20,-58],open:[10,2],line:'Jogos, filmes e diversão'},
 {id:'wytel',name:'WyTel Store',kind:'tecnologia',anchor:[36,-34],open:[9,21],line:'Acessórios do telefone'}
];
export const DELIVERY_CATALOG=[
 {id:'meal',store:'cantina',name:'Prato do dia',price:85,weight:1,prep:6,effect:'hunger',value:35,tags:['quente','almoço','jantar']},
 {id:'coffee',store:'cantina',name:'Café & lanche',price:45,weight:.5,prep:3,effect:'energy',value:20,tags:['rápido','manhã']},
 {id:'espetada',store:'cantina',name:'Espetada da casa',price:130,weight:1.2,prep:9,effect:'hunger',value:55,tags:['grelhado','noite']},
 {id:'meia',store:'cantina',name:'Meia de leite',price:35,weight:.3,prep:2,effect:'energy',value:12,tags:['rápido']},
 {id:'cesta',store:'mercado',name:'Cesta de mercearia',price:160,weight:4,prep:10,effect:'hunger',value:70,tags:['família','pesado']},
 {id:'fruta',store:'mercado',name:'Saco de fruta',price:60,weight:1.5,prep:4,effect:'hunger',value:25,tags:['fresco']},
 {id:'agua',store:'mercado',name:'Garrafão de água',price:40,weight:5,prep:3,effect:'energy',value:18,tags:['pesado']},
 {id:'remedio',store:'farmacia',name:'Kit de saúde',price:110,weight:.4,prep:5,effect:'energy',value:45,tags:['urgente']},
 {id:'vitaminas',store:'farmacia',name:'Vitaminas',price:75,weight:.3,prep:4,effect:'energy',value:26,tags:['urgente']},
 {id:'leisure',store:'arcada',name:'Kit de lazer',price:60,weight:.8,prep:5,effect:'fun',value:30,tags:['noite','jogo']},
 {id:'filme',store:'arcada',name:'Sessão em casa',price:95,weight:.2,prep:2,effect:'fun',value:42,tags:['digital','noite']},
 {id:'cartao',store:'wytel',name:'Cartão de dados 100 MB',price:50,weight:.1,prep:2,effect:null,value:0,data:100,tags:['digital','rápido']},
 {id:'carregador',store:'wytel',name:'Carregador rápido',price:180,weight:.6,prep:6,effect:'energy',value:0,tags:['acessório']}
];
/** Contexto por cidade. O hub é onde a rede tem armazém; a posição do jogador define a distância. */
export const CITY_HUB={caos:[0,0],neon:[-10,10],porto:[10,-6],serra:[6,8]};
export const VEHICLES={bike:{id:'bike',name:'Bicicleta',speed:38,fee:0},moto:{id:'moto',name:'Mota',speed:66,fee:4},carro:{id:'carro',name:'Carrinha',speed:54,fee:7}};
const COURIERS=[
 {name:'Nelson Kiala',rating:4.9,color:'#d4f77d'},{name:'Ana Chissapa',rating:4.8,color:'#bce7c2'},
 {name:'Bruno Teca',rating:4.6,color:'#efd39c'},{name:'Marta Lemos',rating:5,color:'#c5c8ee'},
 {name:'Zé Manel',rating:4.4,color:'#b3d6db'},{name:'Íris Domingos',rating:4.7,color:'#e5bba0'},
 {name:'Paulo Nzuzi',rating:4.5,color:'#a9d5c4'},{name:'Cátia Bunga',rating:4.9,color:'#f0c8d8'}
];
/**
 * 9.6 — o que chega à mochila quando a encomenda é entregue.
 * A WyEntrega passou a ser a via legítima de comprar sem estar na loja: os artigos
 * entram no saco do jogador (comida, remédios e utilidades), não numa prateleira da app.
 */
export const DELIVERY_CARRY={
 meal:[['marmita',1]], coffee:[['cafe',1]], espetada:[['marmita',1]], meia:[['cafe',1]],
 cesta:[['fruta',2],['baguete',1],['agua',1]], fruta:[['fruta',3]], agua:[['agua',3]],
 remedio:[['kit_socorros',1]], vitaminas:[['analgesico',1]],
 leisure:[['baralho',1]], filme:[['livro',1]], cartao:[], carregador:[['pilhas',1]]
};
/** Lista de coisas que uma encomenda entrega na mochila: [{id,qty}] já somadas. */
export function deliveredCarry(lines){
 const out=[];
 for(const l of Array.isArray(lines)?lines:[]){
  const map=DELIVERY_CARRY[String(l?.id)]??[];
  const q=Math.max(0,Math.floor(Number(l?.qty)||0));
  if(!q) continue;
  for(const [id,per] of map){
   const n=Math.max(0,Math.floor(per))*q;
   if(!n) continue;
   const cur=out.find(x=>x.id===id);
   if(cur) cur.qty+=n; else out.push({id,qty:n});
  }
 }
 return out;
}

const LOCKERS=[{id:'locker-baixa',name:'Cacifo da Baixa',anchor:[8,12]},{id:'locker-estacao',name:'Cacifo da Estação',anchor:[-30,-8]},{id:'locker-praca',name:'Cacifo da Praça',anchor:[24,-24]}];
const STATUS_LABEL={confirmed:'Confirmada',preparing:'Em preparação',courier_assigned:'Estafeta atribuído',on_the_way:'A caminho',arrived:'Chegou ao destino',delivered:'Entregue',cancelled:'Cancelada',refunded:'Reembolsada'};
const STAGE_OF={confirmed:0,preparing:1,courier_assigned:2,on_the_way:3,arrived:4,delivered:5};

export const deliveryItem=id=>DELIVERY_CATALOG.find(x=>x.id===id)??null;
export const deliveryStore=id=>DELIVERY_STORES.find(x=>x.id===id)??DELIVERY_STORES[0];
export const statusLabel=status=>STATUS_LABEL[status]??status;
export const isOpen=at=>{const h=new Date(at).getHours();return DELIVERY_STORES.map(s=>{const[o,c]=s.open;const open=c<o?(h>=o||h<c):(h>=o&&h<c);return {...s,isOpen:open};});};

/** Hora de ponta, chuva e noite mudam preço e tempo. Determinístico: a mesma hora dá o mesmo valor. */
export function demandFactor(at=Date.now(),weather=''){
 const h=new Date(at).getHours();let f=1;
 if(h>=12&&h<14)f=1.28;else if(h>=19&&h<22)f=1.38;else if(h>=0&&h<5)f=1.18;else if(h>=9&&h<11)f=1.08;
 if(/chuva|rain|tempestade|storm/i.test(String(weather)))f*=1.22;
 return Math.round(f*100)/100;
}
const round2=n=>Math.round(n*100)/100;
/** Distância (unidades da cidade) da loja ao ponto de entrega. */
export function distanceKm(storeId,ctx={}){
 const s=deliveryStore(storeId);const hub=CITY_HUB[ctx.city??'caos']??CITY_HUB.caos;
 const sx=hub[0]+s.anchor[0],sz=hub[1]+s.anchor[1];
 const px=Number(ctx.x)||0,pz=Number(ctx.z)||0;
 const units=Math.hypot(px-sx,pz-sz);
 return Math.round(units*10)/1000; // 1 unidade da cidade ≈ 10 m fictícios
}
export function distanceBand(km){return km<.25?'muito perto':km<.7?'perto':km<1.2?'média':km<2?'longe':'fora do centro';}

/** Cotação: sem efeitos secundários. Usada no ecrã de confirmação. */
export function quoteDelivery(a,body={},ctx={}){
 const items=Array.isArray(body.items)?body.items:body.product?[{id:body.product,qty:Number(body.qty)||1}]:[];
 if(!items.length)throw Error('Escolhe pelo menos um artigo.');
 if(items.length>8)throw Error('Demasiadas linhas na encomenda.');
 const lines=[];let subtotal=0,weight=0,prep=0,slow=0;
 for(const raw of items){
  const item=deliveryItem(String(raw.id));if(!item)throw Error('Artigo indisponível.');
  const qty=Math.floor(Number(raw.qty));if(!Number.isInteger(qty)||qty<1||qty>9)throw Error('Quantidade inválida.');
  const store=deliveryStore(item.store);
  const opened=isOpen(ctx.now??Date.now()).find(s=>s.id===item.store)?.isOpen;
  if(opened===false){const open=isOpen(ctx.now??Date.now()).filter(x=>x.isOpen).map(x=>x.name);throw Error(store.name+' está fechada agora (abre às '+String(store.open[0]).padStart(2,'0')+':00).'+(open.length?' Abertas: '+open.join(', ')+'.':''));}
  lines.push({id:item.id,name:item.name,store:item.store,storeName:store.name,qty,price:item.price,total:round2(item.price*qty),effect:item.effect,value:item.value,data:item.data??0});
  subtotal+=item.price*qty;weight+=item.weight*qty;prep=Math.max(prep,item.prep+Math.max(0,qty-1));slow+=item.weight*qty>3?1:0;
 }
 subtotal=round2(subtotal);
 const storeIds=[...new Set(lines.map(l=>l.store))];
 const km=Math.max(...storeIds.map(id=>distanceKm(id,ctx)));
 const surge=demandFactor(ctx.now??Date.now(),ctx.weather);
 const vehicle=VEHICLES[km>1.6||weight>6?'carro':km>.5?'moto':'bike'];
 const express=Boolean(body.express);
 const base=6;
 const distanceFee=round2(km*9.5);
 const weightFee=round2(Math.max(0,weight-2)*2.2);
 const multiFee=storeIds.length>1?round2((storeIds.length-1)*4):0;
 let fee=round2((base+distanceFee+weightFee+multiFee+vehicle.fee)*surge*(express?1.6:1));
 const etaMin=Math.max(4,Math.round((prep+(km*1000)/(vehicle.speed*14)+(express?-2:0))*100)/100);
 const tip=Math.max(0,Math.min(500,Math.round(Number(body.tip)||0)));
 const total=round2(subtotal+fee+tip);
 return {lines,subtotal,fee,distanceKm:km,band:distanceBand(km),surge,vehicle,express,weight:round2(weight),prepMin:prep,etaMin,tip,total,stores:storeIds.map(id=>deliveryStore(id).name),lockers:LOCKERS,note:surge>1.25?'Hora de ponta: a taxa de rede está mais alta.':''};
}
/** Cria a encomenda e debita a carteira. Chamado por command80. */
export function createOrder(a,body={},ctx={}){
 const q=quoteDelivery(a,body,ctx);
 if(a.balance<q.total)throw Error('Saldo WyPress insuficiente.');
 const now=ctx.now??Date.now();
 const mode=['street','home','locker'].includes(body.mode)?body.mode:'street';
 const locker=LOCKERS.find(l=>l.id===body.locker)??LOCKERS[0];
 const address=String(body.address??(mode==='home'?'Minha casa':mode==='locker'?locker.name:'Onde estou')).replace(/[\u0000-\u001f]/g,' ').trim().slice(0,100);
 const c=COURIERS[Math.floor(Math.random()*COURIERS.length)];
 const accepted=now+Math.round(q.prepMin*60000*0.18);
 const ready=now+Math.round(q.prepMin*60000);
 const eta=now+Math.round(q.etaMin*60000);
 const order={
  id:gameId8(),code:'WY-'+String(Math.floor(Math.random()*9000)+1000),
  lines:q.lines.map(({storeName,effect,value,data,...l})=>l),
  subtotal:q.subtotal,fee:q.fee,tip:q.tip,total:q.total,
  surge:q.surge,vehicle:q.vehicle.id,express:q.express,distanceKm:q.distanceKm,etaMin:q.etaMin,prepMin:q.prepMin,band:q.band,
  address,mode,destination:mode==='locker'?{mode,x:(CITY_HUB[ctx.city??'caos']??[0,0])[0]+locker.anchor[0],z:(CITY_HUB[ctx.city??'caos']??[0,0])[1]+locker.anchor[1]}:{mode,x:Number(ctx.x)||0,z:Number(ctx.z)||0},
  status:'confirmed',stage:0,createdAt:now,acceptedAt:accepted,readyAt:ready,etaAt:eta,
  courier:{...c,vehicle:q.vehicle.name,deliveries:120+Math.floor(Math.random()*900)},
  rating:null,items:q.lines.length,created:now,arrives:eta,
  timeline:[{at:now,status:'confirmed',label:'Encomenda confirmada · $'+q.total.toFixed(2)}]
 };
 a.balance-=q.total;a.ledger.unshift({id:order.id,amount:-q.total,label:'WyEntrega · '+q.lines.map(l=>l.qty+'× '+l.name).join(', ').slice(0,70),at:now});a.ledger=a.ledger.slice(0,200);
 a.orders.unshift(order);a.orders=a.orders.slice(0,60);
 a.deliveryStats??={orders:0,spent:0,rated:0,tips:0};
 a.deliveryStats.orders++;a.deliveryStats.spent=round2(a.deliveryStats.spent+q.total);a.deliveryStats.tips=round2(a.deliveryStats.tips+q.tip);
 return order;
}
/** Avança o rastreio. Idempotente: só escreve quando o estado muda. */
export function stepOrder(a,order,now=Date.now()){
 if(!order||['delivered','cancelled','refunded'].includes(order.status))return order;
 const push=(status,label)=>order.timeline.push({at:now,status,label});
 if(now>=order.etaAt){order.status='delivered';order.stage=5;order.deliveredAt=now;
  for(const l of order.lines){const item=deliveryItem(l.id);const existing=(a.inventory??[]).find(x=>x.product===l.id&&!x.used);
   if(existing)existing.qty+=l.qty;else (a.inventory??=[]).push({id:gameId8(),product:l.id,qty:l.qty,orderId:order.id,at:now});
   if(item?.data)a.dataGrant=(a.dataGrant??0)+item.data*l.qty;}
  push('delivered','Entregue por '+order.courier.name);
 }
 else if(now>=order.etaAt-45000){order.status='arrived';order.stage=4;push('arrived',order.courier.name+' está à porta');}
 else if(now>=order.readyAt){order.status='on_the_way';order.stage=3;push('on_the_way',order.courier.name+' saiu com a encomenda');}
 else if(now>=order.acceptedAt){order.status='courier_assigned';order.stage=2;push('courier_assigned',order.courier.name+' aceitou a entrega');}
 else if(now>=order.createdAt+8000){order.status='preparing';order.stage=1;push('preparing',(order.lines[0]?.name??'Encomenda')+' em preparação');}
 order.stage=STAGE_OF[order.status]??order.stage;
 return order;
}
export function cancelOrder(a,order,now=Date.now()){
 if(!order)throw Error('Encomenda inexistente.');
 if(['delivered','cancelled','refunded'].includes(order.status))throw Error('Esta encomenda já não pode ser cancelada.');
 const picked=Boolean(order.readyAt&&now>=order.readyAt);
 const refund=picked?round2(order.subtotal*0.5):order.total;
 order.status=picked?'refunded':'cancelled';order.stage=0;order.cancelledAt=now;order.refund=refund;
 order.timeline.push({at:now,status:order.status,label:picked?'Estafeta já em rota · devolvido 50% dos artigos':'Cancelada · devolvido $'+refund.toFixed(2)});
 a.balance=round2(a.balance+refund);
 a.ledger.unshift({id:gameId8(),amount:refund,label:(picked?'Reembolso parcial · ':'Reembolso · ')+order.code,at:now});a.ledger=a.ledger.slice(0,200);
 return order;
}
export function rateOrder(a,order,stars,now=Date.now()){
 if(!order||order.status!=='delivered')throw Error('Só podes avaliar entregas concluídas.');
 const n=Math.floor(Number(stars));if(!(n>=1&&n<=5))throw Error('Escolhe de 1 a 5 estrelas.');
 if(order.rating)throw Error('Esta entrega já foi avaliada.');
 order.rating=n;order.ratedAt=now;
 const tip=n===5?round2(Math.min(20,order.subtotal*0.1)):0;
 if(tip&&a.balance>=tip){a.balance=round2(a.balance-tip);a.ledger.unshift({id:gameId8(),amount:-tip,label:'Gorjeta · '+order.courier.name,at:now});a.ledger=a.ledger.slice(0,200);}
 a.deliveryStats??={orders:0,spent:0,rated:0,tips:0};a.deliveryStats.rated++;
 order.timeline.push({at:now,status:'rated',label:'Avaliação '+n+'/5'+(tip?' · gorjeta $'+tip.toFixed(2):'')});
 return order;
}
export function consumeItem(a,id,now=Date.now()){
 const list=a.inventory??[];const i=list.findIndex(x=>x.id===id);
 if(i<0)throw Error('Artigo já utilizado.');
 const item=list.splice(i,1)[0];const g=deliveryItem(item.product);
 a.rewards??=[];
 if(g?.effect)a.rewards.push({id:item.id,effect:g.effect,value:(g.value||0)*item.qty});
 if(g?.data){/* dados móveis: sinalizado para o chamador aplicar no telefone */a.dataGrant=(a.dataGrant??0)+g.data*item.qty;}
 a.rewards=a.rewards.slice(-200);
 return {item,consumed:g};
}
export function reorder(a,order,ctx={}){
 if(!order)throw Error('Encomenda inexistente.');
 return createOrder(a,{items:order.lines.map(l=>({id:l.id,qty:l.qty})),address:order.address,mode:order.mode,tip:order.tip},ctx);
}
export function orderSummary(order){
 return {code:order.code,status:order.status,label:STATUS_LABEL[order.status]??order.status,stage:order.stage,etaAt:order.etaAt,arrives:order.etaAt,courier:order.courier,total:order.total,address:order.address,timeline:order.timeline??[],lines:order.lines,rating:order.rating??null,refund:order.refund??0};
}
/** Progresso 0..1 usado pela barra de rastreio. */
export function orderProgress(order,now=Date.now()){
 if(!order)return 0;
 if(['delivered','refunded','cancelled'].includes(order.status))return 1;
 const start=order.createdAt??now,end=order.etaAt??now+1;
 return Math.max(0,Math.min(.99,(now-start)/Math.max(1,end-start)));
}
export function trackingSteps(order){
 const steps=[['confirmed','Confirmada'],['preparing','Preparação'],['courier_assigned','Estafeta'],['on_the_way','A caminho'],['arrived','À porta'],['delivered','Entregue']];
 const at=STAGE_OF[order?.status]??0;
 return steps.map(([id,label],i)=>({id,label,done:i<at,current:i===at}));
}
export {LOCKERS,COURIERS,STATUS_LABEL,STAGE_OF};
