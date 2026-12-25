import{gameId8}from'./id8.mjs';
import{createOrder,cancelOrder,rateOrder,reorder,consumeItem,stepOrder,quoteDelivery,statusLabel,deliveryItem}from'./delivery.mjs';
import{accountCode,cardStatus,limitsFor,receiptHash,validateTransfer,withdrawFee,netWithdraw,discounted,sanitizeWypress,receivedToday,SMALL_TRANSFER,PURCHASE_DISCOUNT,CARD_RENEW_FEE,signReceipt}from'./wypress97.mjs';
// Shared deterministic mobile domain. Server supplies authority and clock; no browser balance trusted.
export const APP80=[
{id:'wypress',name:'WyPress',size:18,tier:1,core:true,description:'Carteira móvel, transferências e comprovativos.'},
{id:'appstore',name:'WyApps',size:12,tier:1,core:true,description:'Instalar, atualizar e remover aplicações.'},
{id:'network80',name:'Ligação',size:6,tier:0,core:true,description:'Rede móvel, SIM e modo avião.'},
{id:'orders80',name:'WyEntrega',size:24,tier:1,description:'Rede de encomendas: catálogo, cotação, estafeta e rastreio em direto.'},
{id:'pulse80',name:'Pulso',size:32,tier:1,description:'Jogo de reflexos com recorde persistente.'},
{id:'memory80',name:'Pares',size:26,tier:1,description:'Jogo de memória com partidas e vitórias guardadas.'},
{id:'inbox80',name:'Central',size:5,tier:0,core:true,description:'Avisos de pagamentos, instalações e entregas.'},
{id:'bankinfo80',name:'Saldo bancário',size:4,tier:0,core:true,description:'Consulta o saldo, nível, validade e limite da conta bancária.'},
{id:'calendar80',name:'Calendário',size:3,tier:0,core:true,description:'12 meses de 30 dias, ritmo de negócios do mês e despesa dos terrenos no dia 1.'},
{id:'camera80',name:'Câmara Wy',size:80,tier:1,description:'Câmara de jogo com visor, captura fotográfica e acesso rápido à galeria.'},
{id:'gallery80',name:'Galeria',size:48,tier:1,description:'Organiza e revê as fotografias guardadas da cidade.'},
{id:'landview80',name:'Terrenos',size:72,tier:1,description:'Mapa cadastral da cidade, terrenos próprios e estado das parcelas.'},
{id:'runner80',name:'Longa Rota',size:128,tier:2,description:'Jogo de corrida sem fim: toca na faixa para te moveres e desvia-te de obstáculos e inimigos.'},
{id:'bubble80',name:'Bolhas à Pressa',size:160,tier:2,description:'Estoura as bolhas certas antes de o cronómetro acabar.'},
{id:'siege80',name:'Cerco Neon',size:224,tier:3,description:'Desafio difícil de sobrevivência: movimenta-te entre faixas e evita projéteis e inimigos.'}
];
export const GOODS80=[{id:'meal',name:'Refeição da cidade',price:85,effect:'hunger',value:35},{id:'coffee',name:'Café & lanche',price:45,effect:'energy',value:20},{id:'leisure',name:'Kit de lazer',price:60,effect:'fun',value:30}];
export const CAPACITY80={tecla:48,pocket:128,nova:256,ultra:512,brisa:192,arco:384,vertice:768,horizonte:1536,cume:2048,estrela:3072};
export const NETWORK80=[{id:'wytel',name:'WyTel',factor:1},{id:'mare',name:'Maré Móvel',factor:.9},{id:'nexo',name:'Nexo',factor:1.15}];
export function account80(db,id){db.mobile80??={};const a=db.mobile80[id]??=( {balance:0,battery:100,powerAt:Date.now(),charging:false,installed:['wypress','appstore','network80','inbox80','bankinfo80','calendar80'],versions:{},airplane:false,operator:'wytel',ledger:[],orders:[],inventory:[],notices:[],seenOps:{},scores:{}} );
 if(!Array.isArray(a.installed))a.installed=[];if(!a.installed.includes('bankinfo80'))a.installed.push('bankinfo80');if(!a.installed.includes('calendar80'))a.installed.push('calendar80');
 // 9.7.0 — o WyPress é uma conta virtual a sério: não há oferta de boas-vindas, só entra
 // dinheiro carregado no banco.
 a.balance=Math.max(0,Math.floor(Number(a.balance)||0));
 a.wypress97??={code:null,tier:null,cardIssuedAt:null,openedAt:null,receivedToday:0,day:0,pending:[],history:[]};
 if(!Array.isArray(a.wypress97.pending))a.wypress97.pending=[];
 if(!Array.isArray(a.wypress97.history))a.wypress97.history=[];
 return a;}
export const used80=a=>APP80.filter(x=>a.installed.includes(x.id)).reduce((s,x)=>s+x.size,0);
function note(a,text,at,app){a.notices.unshift({id:gameId8(),text,at,app,read:false});a.notices=a.notices.slice(0,80);}
function entry(a,amount,label,at,id,extra){a.balance=Math.max(0,a.balance+amount);const e={id,amount,label,at};if(extra)Object.assign(e,extra);a.ledger.unshift(e);a.ledger=a.ledger.slice(0,200);}
export function tick80(a,now){
 const elapsed=Math.max(0,Math.min(21600,(now-(a.powerAt??now))/1000));a.battery=Math.max(0,Math.min(100,(a.battery??100)+elapsed*(a.charging?.8:-.0015)));a.powerAt=now;
 a.orders??=[];a.inventory??=[];
 for(const o of a.orders){
  if(!o||typeof o!=='object')continue;
  // Compatibilidade: encomendas antigas (8.3.2) só tinham status 'preparing' e um prazo.
  if(!Array.isArray(o.timeline)){if(o.status==='preparing'&&now>=o.arrives){o.status='delivered';a.inventory.push({id:o.id,product:o.product,qty:o.qty,at:now});note(a,'Encomenda entregue: '+o.name,now,'orders80');}continue;}
  const before=o.status;stepOrder(a,o,now);
  if(o.status!==before){
   const list=o.lines.map(l=>l.qty+'× '+l.name).join(', ');
   note(a,'WyEntrega '+o.code+' · '+statusLabel(o.status)+(o.status==='delivered'?' · '+list:''),now,'orders80');
  }
 }
 if(a.dataGrant){a.pendingData=(a.pendingData??0)+a.dataGrant;a.dataGrant=0;}
}
export function command80(db,id,action,b,{now=Date.now(),tier=1,capacity=128,connected=true,authorized=false,canCharge=false,peers=[],model='nova',day=1}={}){
const a=account80(db,id);tick80(a,now);if(action==='poll'){deliverQueued(db,id,a,now);return a;}
 // 9.7.1 — a 0% o telemóvel está desligado: só responde ao carregador (e ao próprio estado).
 if(a.battery<=0&&!['charge','poll','view'].includes(action))throw Error('O telefone está sem bateria. Carrega-o em casa ou numa loja WyTel.');if(action==='charge'){if(b.enabled&&!canCharge)throw Error('Carrega o telefone em casa ou numa loja WyTel.');a.charging=!!b.enabled;return a;}
if(action==='read'){for(const n of a.notices)n.read=true;return a;}
if(action==='airplane'){a.airplane=!!b.enabled;return a;}
if(action==='operator'){if(!NETWORK80.some(x=>x.id===b.operator))throw Error('Operadora inválida.');a.operator=b.operator;return a;}
if(action==='score'){if(!['pulse80','memory80','runner80','bubble80','siege80'].includes(b.app)||!a.installed.includes(b.app))throw Error('Jogo não instalado.');const n=Math.floor(Number(b.score));if(!Number.isFinite(n)||n<0||n>10000)throw Error('Pontuação inválida.');a.scores[b.app]=Math.max(n,a.scores[b.app]??0);return a;}
if(action==='consume'){consumeItem(a,b.id,now);return a;}
if(action==='uninstall'){const app=APP80.find(x=>x.id===b.app);if(!app||app.core)throw Error('Aplicação essencial não pode ser removida.');a.installed=a.installed.filter(x=>x!==b.app);return a;}
if(action==='install'||action==='update'){if(!connected||a.airplane||a.battery<=0)throw Error('Liga a rede para descarregar aplicações.');const app=APP80.find(x=>x.id===b.app);if(!app||tier<app.tier)throw Error('Modelo incompatível.');if(!a.installed.includes(app.id)){if(used80(a)+app.size>capacity)throw Error('Armazenamento insuficiente.');a.installed.push(app.id);}a.versions[app.id]=2;note(a,app.name+' · versão 2 instalada',now,app.id);return a;}
if(!['transfer','order','cancel','request','rate','reorder','link','deposit','withdraw','purchase97'].includes(action))throw Error('Ação móvel inválida.');
if(action!=='link'&&(tier<1||!connected||a.airplane||a.battery<=0))throw Error('Precisas de smartphone com ligação à rede.');
// 9.7.0 — ligar a conta ao banco é o primeiro passo (o código só o dono o tem): não pede PIN.
if(!authorized&&action!=='link')throw Error('Confirma o PIN WyPress.');
const op=String(b.op??'')||('op-'+action+'-'+now+'-'+Math.random().toString(36).slice(2,8));if(!/^[\w-]{8,100}$/.test(op))throw Error('Operação sem identificador válido.');if(a.seenOps[op])return a;if(Object.keys(a.seenOps).length>=10000)throw Error('Limite de operações da carteira atingido.');
if(action==='transfer'||action==='request'){
 // 9.7.0 — destinatário pelo código da conta (WP-…) ou pelo nome completo da conta.
 const alvo=resolveWypress(db,id,b,peers);
 const amount=Number(b.amount);
 if(action==='request'){
  if(!alvo||alvo.id===id)throw Error('Destinatário indisponível neste mundo.');
  if(!Number.isSafeInteger(amount)||amount<=0||amount>1000000)throw Error('Valor inválido.');
  if(now-(a.lastRequest??0)<5000)throw Error('Aguarda antes de pedir novamente.');
  a.lastRequest=now;
  note(account80(db,alvo.id),'Pedido de $'+amount+' de '+String(b.name??id).slice(0,30),now,'wypress');
 }else{
  const w=ensureWypress(db,id,a);
  const check=validateTransfer({account:w.acc,model,amount,to:alvo?{code:alvo.wy.code}:null,receivedToday:receivedToday(w.meta,day),now});
  if(check.error)throw Error(check.error);
  if(!alvo)throw Error('Não existe nenhuma conta WyPress com esse código ou nome.');
  if(a.balance<amount)throw Error('Saldo WyPress insuficiente.');
  const receipt=signReceipt({id:op,kind:'transfer',fromCode:w.meta.code,toCode:alvo.wy.code,fromName:String(b.name??id).slice(0,40),toName:alvo.name,amount,at:now,fee:0});
  entry(a,-amount,'Transferência para '+alvo.name.slice(0,30),now,op,{kind:'transfer',code:alvo.wy.code,hash:receipt.hash});
  a.wypress97={...a.wypress97,history:[receipt,...(a.wypress97.history??[])].slice(0,100)};
  // Online, o dinheiro cai já. Offline, o comprovativo fica guardado no servidor e o dinheiro
  // entra quando o destinatário voltar — a data e o hash são os do envio.
  if(db.mobile80?.[alvo.id])deliverWypress(db,alvo.id,receipt,now);
  else{(db.wypressQueue??={})[alvo.id]=[receipt,...((db.wypressQueue??{})[alvo.id]??[])].slice(0,200);}
  a.lastReceipt97=receipt;
 }
}
// 9.7.0 — ligar a app à conta do banco e pagar compras com desconto WyPress.
if(action==='link'){
 const code=String(b.code??'').trim().toUpperCase();
 if(!/^WP-\d{4}-\d{2}$/.test(code))throw Error('O código da conta tem o formato WP-1234-56.');
 linkWypress(db,id,{code,tier:b.tier,cardIssuedAt:b.cardIssuedAt,model},now);
 note(a,'WyPress ligado à conta '+code,now,'wypress');
 return a;
}
if(action==='deposit'){depositWypress(db,id,b.amount,{now,atBank:!!b.atBank});note(a,'Carregaste $'+Math.floor(Number(b.amount)||0)+' no WyPress (banco, sem taxa)',now,'wypress');return a;}
if(action==='withdraw'){const r=withdrawWypress(db,id,b.amount,{now,atBank:!!b.atBank,model});note(a,'Levantaste $'+Math.floor(Number(b.amount)||0)+' para o banco · taxa $'+r.fee,now,'wypress');return a;}
if(action==='purchase97'){
 const item=GOODS80.find(x=>x.id===b.item);
 if(!item)throw Error('Artigo desconhecido.');
 const r=wynpressPurchase(db,id,item.price,item.name,{now});
 note(a,'Compraste '+item.name+' com WyPress · poupaste $'+r.saved,now,'wypress');
 return a;
}
const ctx={now,city:b.city,x:b.x,z:b.z,weather:b.weather};
if(action==='order'){if(!a.installed.includes('orders80'))throw Error('Instala WyEntrega.');
 if(a.orders.filter(o=>o.timeline&&!['delivered','cancelled','refunded'].includes(o.status)).length>=6)throw Error('Já tens 6 entregas em curso. Aguarda uma conclusão.');
 const order=createOrder(a,{items:b.items,product:b.product,qty:b.qty,address:b.address,mode:b.mode,locker:b.locker,tip:b.tip,express:b.express},ctx);
 note(a,'Encomenda '+order.code+' confirmada · chega em '+Math.max(1,Math.round((order.etaAt-now)/60000))+' min',now,'orders80');
}
if(action==='cancel'){const o=a.orders.find(x=>x.id===b.id);if(!o)throw Error('Encomenda inexistente.');
 const picked=Boolean(o.readyAt&&now>=o.readyAt);cancelOrder(a,o,now);
 note(a,'WyEntrega '+o.code+' · '+(picked?'estafeta em rota, devolvido 50% dos artigos':'cancelada e reembolsada'),now,'orders80');
}
if(action==='rate'){const o=a.orders.find(x=>x.id===b.id);if(!o)throw Error('Encomenda inexistente.');rateOrder(a,o,b.stars,now);note(a,'Obrigado pela avaliação · '+o.code,now,'orders80');}
if(action==='reorder'){const o=a.orders.find(x=>x.id===b.id);if(!o)throw Error('Encomenda inexistente.');
 if(a.orders.filter(x=>x.timeline&&!['delivered','cancelled','refunded'].includes(x.status)).length>=6)throw Error('Já tens 6 entregas em curso.');
 const copy=reorder(a,o,ctx);note(a,'Repetiste '+o.code+' · nova encomenda '+copy.code,now,'orders80');}
a.seenOps[op]=true;return a;
}
export function view80(a){const {seenOps,...safe}=a;return safe;}

export function mobileDataCost80(a,action,b){if(action==='install'&&a.installed.includes(b.app)||action==='update'&&(a.versions[b.app]??1)>=2)return 0;const factor=NETWORK80.find(x=>x.id===a.operator)?.factor??1;const app=APP80.find(x=>x.id===b.app);return Math.round((action==='install'?(app?.size??0):action==='update'?(app?.size??0)*.25:['transfer','order','cancel','request','reorder','rate'].includes(action)?.05:0)*factor*100)/100;}

export function coverage80(operator,x=0,z=0,indoors=false){const towers=operator==='mare'?[[100,60],[-120,-70]]:operator==='nexo'?[[-90,110],[100,-100]]:[[0,0],[-130,80]];const d=Math.min(...towers.map(t=>Math.hypot(Number(x)-t[0],Number(z)-t[1])));return Math.max(1,Math.min(4,4-Math.floor(d/85)-(indoors?1:0)));}

/* ── 9.7.0 — WyPress: contas, comprovativos e fila de entregas ───────────────── */

/** Garante o bloco WyPress e devolve {acc, meta, tier} no formato das regras puras. */
export function ensureWypress(db,id,a=account80(db,id)){
 a.wypress97??={code:null,tier:null,cardIssuedAt:null,openedAt:null,receivedToday:0,day:0,pending:[],history:[]};
 const meta=a.wypress97;
 const acc=meta.code?{code:meta.code,tier:meta.tier,cardIssuedAt:meta.cardIssuedAt,status:'active'}:null;
 return {acc,meta,tier:meta.tier,balance:a.balance};
}
/** Liga a app à conta criada no banco (código, tipo e cartão). */
export function linkWypress(db,id,{code,tier,cardIssuedAt,model},now=Date.now()){
 if(!code||!tier)throw Error('Falta o código ou o tipo de conta.');
 const a=account80(db,id);
 a.wypress97={...(a.wypress97??{}),code:String(code).slice(0,24),tier:String(tier).slice(0,16),cardIssuedAt:Number(cardIssuedAt)||now,model:model??a.wypress97?.model??null,openedAt:Number(a.wypress97?.openedAt)||now,pending:a.wypress97?.pending??[],history:a.wypress97?.history??[]};
 // Registo global (sobrevive a o destinatário estar offline): código → jogador.
 db.wypressAccounts??={};
 const nome=String(db.accounts?.[id]?.name??a.wypress97.name??id).slice(0,40);
 a.wypress97.name=nome;
 db.wypressAccounts[a.wypress97.code.toUpperCase()]={id,name:nome,tier:a.wypress97.tier};
 return a;
}
/** Procura o destinatário por código de conta (WP-…) ou por nome completo exacto. */
export function resolveWypress(db,fromId,b={},peers=[]){
 const alvo=String(b.toCode??b.to??'').trim();
 if(!alvo)return null;
 // 1) registo global: funciona mesmo com o destinatário desligado.
 const reg=db.wypressAccounts?.[alvo.toUpperCase()];
 if(reg&&reg.id!==fromId)return {id:reg.id,name:reg.name,wy:{code:alvo.toUpperCase(),tier:reg.tier}};
 // 2) nome completo exacto (só para contas já registadas).
 if(alvo.length>=6){
  const nome=Object.values(db.wypressAccounts??{}).find(r=>r.id!==fromId&&r.name.toLowerCase()===alvo.toLowerCase());
  if(nome)return {id:nome.id,name:nome.name,wy:{code:Object.keys(db.wypressAccounts).find(k=>db.wypressAccounts[k].id===nome.id),tier:nome.tier}};
 }
 for(const pid of peers){
  if(pid===fromId)continue;
  const a=db.mobile80?.[pid];if(!a?.wypress97?.code)continue;
  if(a.wypress97.code.toUpperCase()===alvo.toUpperCase())return {id:pid,name:String(db.accounts?.[pid]?.name??a.wypress97.name??pid).slice(0,40),wy:a.wypress97};
 }
 if(alvo.length>=6){
  for(const pid of Object.keys(db.mobile80??{})){
   if(pid===fromId)continue;
   const a=db.mobile80[pid],nome=String(db.accounts?.[pid]?.name??a?.wypress97?.name??'').trim();
   if(a?.wypress97?.code&&nome&&nome.toLowerCase()===alvo.toLowerCase())return {id:pid,name:nome.slice(0,40),wy:a.wypress97};
  }
 }
 return null;
}
/** Entrega um comprovativo na conta do destinatário (o dinheiro cai aqui). */
export function deliverWypress(db,toId,receipt,now=Date.now()){
 const other=account80(db,toId);
 other.balance=Math.max(0,Math.floor(Number(other.balance)||0)+Math.max(0,Math.floor(Number(receipt.amount)||0)));
 other.ledger.unshift({id:receipt.id,amount:receipt.amount,label:'Transferência de '+(receipt.fromName??receipt.fromCode),at:now,kind:'transfer',code:receipt.fromCode,hash:receipt.hash});
 other.ledger=other.ledger.slice(0,200);
 other.wypress97={...(other.wypress97??{}),pending:(other.wypress97?.pending??[]).filter(p=>p.id!==receipt.id)};
 note(other,'Recebeste $'+receipt.amount+' de '+(receipt.fromName??receipt.fromCode)+' · '+receipt.hash,now,'wypress');
 return other;
}
/** Entrega tudo o que estava à espera do jogador (chamado a cada poll). */
export function deliverQueued(db,id,a,now=Date.now()){
 const fila=(db.wypressQueue??{})[id];
 if(Array.isArray(fila)&&fila.length){
  for(const r of fila)deliverWypress(db,id,r,now);
  delete db.wypressQueue[id];
 }
 const pend=a.wypress97?.pending??[];
 if(pend.length)a.wypress97={...a.wypress97,pending:[]};
 return a;
}
/** Carregar do banco (só no banco, 0% de taxa). */
export function depositWypress(db,id,amount,{now=Date.now(),atBank=false}={}){
 const n=Math.floor(Number(amount)||0);
 if(!atBank)throw Error('O WyPress só se carrega no banco.');
 if(!(n>=1))throw Error('Valor inválido.');
 const a=account80(db,id);if(!a.wypress97?.code)throw Error('Liga primeiro a conta do banco ao WyPress.');
 entry(a,n,'Carregamento no banco',now,'dep_'+now,{kind:'deposit'});return a;
}
/** Levantar para o banco: 7% de taxa (com teto), mostrada antes de confirmar. */
export function withdrawWypress(db,id,amount,{now=Date.now(),atBank=false,model='nova'}={}){
 const n=Math.floor(Number(amount)||0);if(!(n>=1))throw Error('Valor inválido.');
 const a=account80(db,id);const w=ensureWypress(db,id,a);
 if(!atBank&&!limitsFor(w.tier,model).withdraw)throw Error('Este telemóvel não levanta: vai à agência.');
 if(a.balance<n)throw Error('Saldo WyPress insuficiente.');
 const fee=withdrawFee(n),net=netWithdraw(n);
 entry(a,-n,'Levantamento para o banco (taxa $'+fee+')',now,'wd_'+now,{kind:'withdraw',fee});
 return {balance:a.balance,fee,net};
}
/** Compra paga com WyPress: 5% de desconto, igual para todos. */
export function wynpressPurchase(db,id,price,label,{now=Date.now()}={}){
 const n=discounted(price),a=account80(db,id);
 if(a.balance<n)throw Error('Saldo WyPress insuficiente para esta compra.');
 entry(a,-n,String(label??'Compra')+' · 5% de desconto WyPress',now,'buy_'+now,{kind:'purchase'});
 return {paid:n,saved:Math.max(0,Math.round(Number(price)||0)-n),balance:a.balance};
}
