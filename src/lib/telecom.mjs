// v9.9.9c — escada compacta a partir de $30.000 (decisão do utilizador):
// tecla 30k · pocket 40k · brisa 55k · nova 70k · arco 95k · ultra 120k ·
// vertice 150k · horizonte 190k + dois novos modelos de topo.
export const PHONES = [
 {id:'tecla',name:'Wy Tecla',price:30000,tier:0,description:'Chamadas, SMS, contactos e calculadora.'},
 {id:'pocket',name:'Wy Pocket',price:40000,tier:1,description:'Wychat, dados móveis, notas, mapa e Wi-Fi.'},
 {id:'brisa',name:'Wy Brisa',price:55000,tier:1,description:'WyOS compacto · 192 MB para aplicações · perfil económico.'},
 {id:'nova',name:'Wy Nova',price:70000,tier:2,description:'Tudo do Pocket, temas, publicações longas e maior agenda.'},
 {id:'arco',name:'Wy Arco',price:95000,tier:2,description:'384 MB para aplicações · temas completos e agenda ampliada.'},
 {id:'ultra',name:'Wy Ultra',price:120000,tier:3,description:'Temas exclusivos, posts de 800 caracteres e agenda ampliada.'},
 {id:'vertice',name:'Wy Vértice',price:150000,tier:3,description:'768 MB para aplicações · capacidade ampliada para jogos.'},
 {id:'horizonte',name:'Wy Horizonte',price:190000,tier:3,description:'1536 MB para aplicações · grande capacidade da linha Wy.'},
 {id:'cume',name:'Wy Cume',price:250000,tier:3,description:'2048 MB para aplicações · desempenho de topo da linha Wy.'},
 {id:'estrela',name:'Wy Estrela',price:320000,tier:3,description:'3072 MB para aplicações · o flagship absoluto da WyTel.'}
];
export const PACKS = [
 {id:'voz',name:'Voz 10 min',price:30,voice:600,data:0},
 {id:'vozplus',name:'Voz 60 min',price:140,voice:3600,data:0},
 {id:'dados',name:'Dados 100 MB',price:50,voice:0,data:100},
 {id:'dadosplus',name:'Dados 1 GB',price:250,voice:0,data:1024},
 {id:'combo',name:'Combo 30 min + 500 MB',price:180,voice:1800,data:500}
];
export function newPhone(){return {model:'tecla',voice:120,data:0,wifiUntil:0,contacts:[],notes:'',theme:'ocean',history:[],owned:['tecla']};}
export function phoneOf(v){ const base=newPhone(); if(!v||typeof v!=='object')return base;
 // 9.2.2 — `owned` guarda os telefones comprados. Comprar já não troca o telefone que tens na mão:
 // só passa a estar disponível em "usar". Saves antigos recebem o modelo em uso.
 const model=PHONES.some(p=>p.id===v.model)?v.model:'tecla';
 const owned=Array.from(new Set([...(Array.isArray(v.owned)?v.owned.filter(x=>PHONES.some(p=>p.id===x)):[]),model]));
 return {...base,...v,model,owned,voice:Math.max(0,Number(v.voice)||0),data:Math.max(0,Number(v.data)||0),contacts:Array.isArray(v.contacts)?v.contacts.slice(0,200):[],history:Array.isArray(v.history)?v.history.slice(-40):[]}; }
export const modelOf = p => PHONES.find(m=>m.id===p.model) ?? PHONES.find(m=>m.id==='tecla');
export function purchase(phone,kind,id,funds,atShop,now=Date.now()){
 const p=phoneOf(phone); let cost=0;
 // 9.2.2 — comprar guarda o aparelho na lista (owned) sem trocar o estilo do telefone em uso.
 if(kind==='device') { const m=PHONES.find(x=>x.id===id); if(!m)throw Error('Modelo inválido.'); if(!atShop)throw Error('Visita uma loja WyTel para comprar um telefone.'); if((p.owned??[]).includes(m.id))throw Error('Já tens este modelo.'); cost=m.price;p.owned=[...(p.owned??[]),m.id]; }
 else if(kind==='pack'){const pack=PACKS.find(x=>x.id===id);if(!pack)throw Error('Pacote inválido.');if(pack.data&&modelOf(p).tier<1)throw Error('Este telefone não suporta dados móveis.');cost=pack.price;p.voice+=pack.voice;p.data+=pack.data;}
 else if(kind==='wifi'){if(modelOf(p).tier<1)throw Error('Precisas de um telefone com Wi-Fi.');cost=300;p.wifiUntil=Math.max(now,p.wifiUntil)+7*86400000;}
 else throw Error('Compra inválida.');
 if(!Number.isFinite(funds)||funds<cost)throw Error('Dinheiro insuficiente.');
 return {phone:p,cost};
}
/** 9.2.2 — passar a usar um telefone que já é teu (a troca de estilo só acontece aqui). */
export function useDevice(phone,id){
 const p=phoneOf(phone); const m=PHONES.find(x=>x.id===id);
 if(!m)throw Error('Modelo inválido.');
 if(!(p.owned??[]).includes(m.id))throw Error('Ainda não tens este telefone.');
 if(m.id===p.model)throw Error('Já estás a usar este telefone.');
 p.model=m.id; return p;
}
export function useData(p,amount,atHome,now=Date.now()){if(modelOf(p).tier<1)throw Error('Esta aplicação precisa de um smartphone.');if(atHome&&p.wifiUntil>now)return;if(p.data<amount)throw Error('Sem dados. Compra um pacote ou usa a NET de casa.');p.data=Math.max(0,p.data-amount);}
