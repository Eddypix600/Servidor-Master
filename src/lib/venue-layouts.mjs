import{mansionLayout83}from'./mansion-layout83.mjs';
import{renovateVenue77}from'./venue-renovation77.mjs';
import{workplaceLayout}from'./workplace-layouts.mjs';
import{gamingLayout}from'./gaming-layouts.mjs';
import {municipalLayout} from './municipal-layouts.mjs';
import {hospitalLayout} from './hospital-layouts.mjs';
import {VENUE_PLANS} from './venue-plans.mjs';
// Plantas económicas: corredor central e quatro espaços com portas abertas.
export const OUTDOOR_KINDS=['home','housing','park','beach','lake','pier','sportsclub','stadium','umbrellashop','feira']; // 9.9.9f: a feira é pública ao ar livre — sem «Entrar» // 8.9.4: a loja de guarda-chuvas usa painel 2D, não interior 3D
export const hasVenueInterior=kind=>!OUTDOOR_KINDS.includes(kind);
const THEMES={
 factory:['Produção','Gabinete do supervisor','Armazém','Refeitório','industrial_press','conveyor','rack','Trabalhar na máquina','#777d82'],
 school:['Sala de aula A · a tua turma','Gabinete do diretor','Sala de aula B','Biblioteca','classdesk','bookshelf','chair','Ter aulas','#d9ba78'],
 office:['Posto de trabalho','Gabinete da direção','Sala de reuniões','Arquivo','desk','meeting','bookshelf','Trabalhar na secretária','#8aadc1'],
 bank:['Atendimento bancário','Gerência','Cofre','Sala de espera','desk','vault','chair','Falar com o caixa','#d0b97d'],
 hospital:['Consultório','Gabinete médico','Enfermaria','Farmácia','bed','desk','shelf','Receber tratamento','#d5e9e3'],
 market:['Caixas','Administração','Mercearia','Produtos frescos','display','shelf','shelf','Comprar / vender','#a1be82'],
 dealer:['Consultor de vendas','Gabinete comercial','Exposição','Entrega de veículos','desk','car_display','display','Comprar / revender carro','#8aabbf'],
 garage:['Posto de reparação','Gabinete da oficina','Ferramentas','Peças','machine','rack','shelf','Reparar o carro','#89929a'],
 gas:['Caixa do posto','Gerência','Loja de conveniência','Depósito técnico','display','shelf','rack','Pagar combustível','#c0ac7a'],
 restaurant:['Mesas de refeição','Escritório','Cozinha','Despensa','table','stove','shelf','Pedir refeição','#b18460'],
 hotel:['Receção','Gerência','Quarto de hóspedes','Sala de estar','desk','bed','chair','Reservar quarto / descansar','#b39a89'],
 inn:['Receção da estalagem','Gabinete','Quarto rústico','Sala da lareira','desk','bed','table','Reservar quarto / descansar','#a38c70'],
 tech:['Posto de programação','Direção técnica','Laboratório','Sala de formação','desk','rack','meeting','Trabalhar / fazer curso','#7c9fa6'],
 townhall:['Atendimento municipal','Gabinete do presidente','Arquivo municipal','Sala de reuniões','desk','bookshelf','meeting','Consultar contratos','#b6b4a0'],
 station:['Bilheteira','Gabinete de operações','Sala de espera','Expedição','desk','chair','rack','Bilhetes / entregas','#8aabc0'],
 stock:['Terminal de negociação','Gabinete financeiro','Sala de análise','Arquivo','desk','rack','bookshelf','Negociar ações','#7ca495'],
 backpacks:['Balcão de mochilas','Oficina de costura','Exposição de mochilas','Acessórios de viagem','display','shelf','rack','Comprar mochila','#9b8262'],
 clothingstore:['Atendimento e atelier','Gabinete','Exposição de roupas','Provadores','clothesrack','clothesrack','wardrobe','Escolher roupa e calçado','#b58ea7'],
 phonestore:['Balcão WyTel','Gabinete','Telefones em exposição','Assistência técnica','phone_display','phone_display','desk','Telefones e pacotes','#7ea6b4'],
 homestore:['Balcão de vendas','Gabinete','Mobiliário em exposição','Decoração','display','bed','table','Comprar móveis','#b39c89'],
 cinema:['Bilheteira','Sala de projeção','Plateia','Bar do cinema','cinema_screen','chair','display','Comprar bilhete e ver filme','#8f7eaa'],
 club:['Pista de dança','Gabinete','Cabine DJ','Bar','rug','mixer','table','Entrar na pista / dançar','#977aa6'],
 casino:['Mesas de jogo','Gerência','Máquinas','Bar','slotmachine','slotmachine','stool','Jogar no casino','#9e7a7e'],
 gym:['Zona de treino','Gabinete do treinador','Máquinas de exercício','Vestiário','gymbench','gymbench','wardrobe','Treinar','#8b9da3'],
 arcade:['Zona de jogos','Gabinete','Máquinas arcade','Sala de espera','arcadecab','arcadecab','chair','Escolher desafio','#8e7ead'],
 mine:['Frente de extração','Gabinete do encarregado','Depósito de minério','Equipamentos','orepile','orepile','rack','Extrair minério','#77716c'],
 sawmill:['Posto de serração','Gabinete','Madeira preparada','Armazém','sawtable','conveyor','shelf','Serrar madeira','#9c886a'],
 farm:['Estufa de colheita','Gabinete rural','Armazém de sementes','Preparação de produtos','seedbed','seedbed','shelf','Fazer colheita','#94a479'],
 docks:['Terminal de carga','Gabinete portuário','Contentores','Armazém','container','container','conveyor','Carregar contentores','#859ca5'],

 observatory:['Telescópio','Gabinete científico','Arquivo celeste','Laboratório','telescope','bookshelf','desk','Observar estrelas','#8593ad'],
 lighthouse:['Escada do farol','Gabinete do faroleiro','Sala da lanterna','Equipamentos','rack','lamp','desk','Subir ao farol','#b4b1a4'],
 ruins:['Salão antigo','Arquivo arqueológico','Escavação','Relíquias','table','bookshelf','display','Decifrar enigma','#998979']
};
const ZONE_ANCHORS={hospital:[81,41,8,68],school:[21,61,28,88],factory:[10,41,81,18],office:[21,18,68,81],bank:[42,11,8,81],backpacks:[31,28,8,81],market:[31,28,8,81],dealer:[31,18,8,73],garage:[31,0,28,88],gas:[38,81,10,0],restaurant:[1,8,61,83],hotel:[0,8,87,81],inn:[0,8,51,88],tech:[20,28,61,88],townhall:[0,18,60,88],station:[0,8,61,88],stock:[1,21,18,88],clothingstore:[21,68,8,81],phonestore:[21,81,38,8],homestore:[11,28,61,88],cinema:[2,32,88,81],club:[2,43,18,86],casino:[41,18,88,87],gym:[31,18,68,81],arcade:[20,38,88,81],mine:[11,61,48,88],sawmill:[11,43,38,88],farm:[31,8,48,88],docks:[20,61,68,88],observatory:[23,18,68,81],lighthouse:[2,21,38,81],ruins:[21,18,68,81]};
export function venueLayout(kind,id){
 if(kind==='mansion')return mansionLayout83(id??'mansion_caos');
 if(id==='n3_tech')return workplaceLayout('factory',id);
 if(['factory','office','market'].includes(kind))return workplaceLayout(kind,id);
 if(kind==='arcade'||kind==='casino')return gamingLayout(kind,id);
 if(kind==='townhall')return municipalLayout(id);
 if(kind==='hospital')return hospitalLayout(id);
 const t=THEMES[kind],p=VENUE_PLANS[kind];if(!t||!p)throw Error('Interior sem planta: '+kind);
 const cols=10,rows=10,walls=[...p.walls],reserved=new Set([...walls,95,p.service]),items=[];
 for(const [itemId,cell,rot=0]of p.items){if(reserved.has(cell))throw Error(kind+' sobreposição na célula '+cell);reserved.add(cell);items.push({key:'venue_'+kind+'_'+cell,itemId,cell,rot,e:'',name:p.zones[items.length%4],fixed:true});}
 const people=p.people.map((n,i)=>({...n,id:kind+'_person_'+i,rot:Math.PI,activity:n.role}));
 for(const n of people)if(reserved.has(n.cell))throw Error(kind+' NPC sobreposto '+n.cell);
 return renovateVenue77(kind,id,{cols,rows,doorCol:5,floor:kind==='farm'?'#758367':['factory','garage','docks'].includes(kind)?'#8b9294':kind==='hospital'?'#c4d8d2':kind==='school'?'#c2b493':['club','cinema','observatory'].includes(kind)?'#737b91':'#a7a29a',wall:t[8],items,walls,people,concept:p.concept,zones:p.zones,points:[{id:'service',cell:p.service,label:t[7]}],signs:p.zones.map((text,i)=>({cell:ZONE_ANCHORS[kind][i],text}))});
}
export const VENUE_KINDS=[...Object.keys(THEMES),'mansion'];
