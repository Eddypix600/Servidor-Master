import MANSIONS from './mansions83.json' with{type:'json'};
export{MANSIONS};
export const SERVICES83={tour:{title:'Visita guiada · salões e jardim',cost:95},tea:{title:'Chá da casa · salão de jantar',cost:65},suite:{title:'Dormir na suíte de luxo',cost:450},spa:{title:'Ritual de descanso · jardim de inverno',cost:120}};
export const mansionOf=id=>MANSIONS.find(m=>m.id===id);
export function freshMansion83(){return{version:1,properties:{},receipts:[],visits:{}};}
export function sanitizeMansion83(raw){const out=freshMansion83();for(const m of MANSIONS){const p=raw?.properties?.[m.id];if(p&&typeof p.ownerId==='string')out.properties[m.id]={ownerId:p.ownerId.slice(0,100),ownerName:String(p.ownerName??'Proprietário').slice(0,40),open:p.open!==false,treasury:Math.max(0,Math.floor(Number(p.treasury)||0)),visitors:Math.max(0,Math.floor(Number(p.visitors)||0)),staffPaid:Math.max(0,Math.floor(Number(p.staffPaid)||0)),lastFlow:Math.max(0,Number(p.lastFlow)||0)};}out.receipts=Array.isArray(raw?.receipts)?raw.receipts.filter(r=>r&&typeof r.op==='string').slice(-100):[];return out;}
export function mansionAction83(state,{action,id,playerId,name,balance=0,maxBalance=Infinity,op,now=Date.now(),value}){
 const m=mansionOf(id);if(!m)throw Error('Mansão desconhecida.');if(!state.properties)Object.assign(state,freshMansion83());state.visits??={};state.receipts??=[];
 const old=op&&state.receipts.find(r=>r.op===op&&r.playerId===playerId);if(old)return{...old,duplicate:true,property:state.properties[id]??null};
 const p=state.properties[id],owner=p?.ownerId===playerId;let cost=0,reward=0,message='',effect=null;const visitKey=playerId+':'+id;const hasPass=state.visits[visitKey]?.expires>now;
 if(action==='status')return{property:p??null,owner,cost:0,reward:0};
 if(!op||String(op).length>100)throw Error('Operação sem identificador.');
 if(action==='buy'){if(p)throw Error('Esta mansão já tem proprietário.');cost=m.price;message='Escritura concluída: a mansão é tua. A equipa permanece no local.';}
 else if(action==='enter'){if(p&&!p.open&&!owner)throw Error('Mansão em modo residência privada.');cost=owner?0:m.entry;message=owner?'Bem-vindo à tua residência.':'Entrada paga · válida até saíres (máximo 2 horas).';}
 else if(action==='leave'){delete state.visits[visitKey];message='Visita encerrada.';}
 else if(action==='tour'||action==='tea'||action==='suite'||action==='spa'){if(!hasPass)throw Error('Compra primeiro a entrada na bilheteira.');cost=SERVICES83[action].cost;if(owner&&action==='suite')cost=35;effect=action;message=action==='tour'?'O guia espera no átrio. Aproxima-te para começar.':action==='suite'?'Descansaste na suíte de luxo.':action==='tea'?'Chá e pastelaria servidos pela equipa.':'Descanso concluído no jardim de inverno.';}
 else if(action==='reside'){if(!owner)throw Error('Só o proprietário pode definir residência.');effect='reside';message='Esta mansão é agora a tua residência de luxo.';}
 else if(action==='open'){if(!owner)throw Error('Só o proprietário pode gerir as visitas.');message=value===false?'Residência privada · sem novos turistas.':'Visitas turísticas abertas.';}
 else if(action==='collect'){if(!owner)throw Error('Só o proprietário pode levantar receitas.');reward=p.treasury;message=reward?`Receitas líquidas levantadas: $${reward}.`:'Ainda não há receitas para levantar.';}
 else if(action==='flow'){if(!owner||!p.open)throw Error('Turismo indisponível.');const elapsed=Math.max(0,now-p.lastFlow),n=Math.min(1,Math.floor(elapsed/30000));if(n>0){const gross=n*m.entry,wages=n*Math.round(m.entry*.35);p.treasury+=gross-wages;p.staffPaid+=wages;p.visitors+=n;p.lastFlow=now;}message='Contabilidade turística atualizada.';}
 else throw Error('Ação desconhecida.');
 if(!Number.isFinite(balance)||balance<cost)throw Error(`Dinheiro insuficiente. Precisas de $${cost}.`);
 if(action==='collect'&&balance+reward>maxBalance)throw Error('O saldo atingiria o limite de segurança; levanta uma quantia menor mais tarde.');
 if(action==='buy')state.properties[id]={ownerId:playerId,ownerName:String(name||'Proprietário').slice(0,40),open:true,treasury:0,visitors:0,staffPaid:0,lastFlow:now};
 if(action==='enter')state.visits[visitKey]={expires:now+7200000};
 if(action==='open'){p.open=value!==false;p.lastFlow=now;}
 if(action==='collect')p.treasury=0;
 const receipt={op,playerId,id,action,cost,reward,effect,message,at:now};state.receipts.push(receipt);state.receipts=state.receipts.slice(-100);return{...receipt,property:state.properties[id]??null,owner:state.properties[id]?.ownerId===playerId};
}
export function applyMansionReceipt83(save,r){save.mansionReceipts83??=[];if(save.mansionReceipts83.includes(r.op))return false;save.mansionReceipts83.push(r.op);save.mansionReceipts83=save.mansionReceipts83.slice(-100);save.money=Math.max(0,save.money-(r.cost||0)+(r.reward||0));const inc=(k,n)=>save[k]=Math.min(100,Math.max(0,(save[k]??50)+n));if(r.effect==='tea'){inc('hunger',38);inc('fun',12);}if(r.effect==='spa'){inc('energy',30);inc('fun',25);}if(r.effect==='suite'){inc('energy',100);inc('health',15);const minutes=(save.clockMinute??480)+480;save.day+=(minutes/1440)|0;save.clockMinute=minutes%1440;}if(r.effect==='reside'){save.mansionResidence83=r.id;if(save.housing)save.housing.tenure='owned';}return true;}
