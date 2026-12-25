export const MUNICIPAL_CELL=2.8;
export const MUNICIPAL_PROFILES={
 prefeitura:{name:'Prefeitura',city:'caos',type:'municipal',accent:'#436b79',floor:'#c9c6b8',wall:'#e8e4da',size:0,rooms:['Cadastro e urbanismo','Protocolo e registo','Arquivo municipal','Sala de reuniões','Gabinete da presidência','Equipa e copa'],staff:['Lina','Raul','Elisa','Dário']},
 p_prefeitura:{name:'Prefeitura do Porto',city:'porto',type:'municipal',accent:'#377d86',floor:'#c5d1cb',wall:'#e7ebe2',size:0,rooms:['Urbanismo e zona costeira','Registo e certidões','Arquivo do Porto','Conselho municipal','Gabinete da presidência','Equipa e copa'],staff:['Mara','Tomás','Célia','Gil']},
 s_prefeitura:{name:'Casa do Povo',city:'serra',type:'community',accent:'#72834d',floor:'#cabc9e',wall:'#ebe3cf',size:0,rooms:['Terrenos e obras rurais','Atendimento comunitário','Arquivo local','Reunião da comunidade','Gabinete de coordenação','Equipa e copa'],staff:['Rosa','Bento','Inês','Abel']},
 n_prefeitura:{name:'Prefeitura Neon',city:'neon',type:'municipal',accent:'#68619a',floor:'#b9c3ca',wall:'#e6e7ed',size:1,rooms:['Urbanismo e projetos','Registo e protocolo digital','Arquivo municipal','Conselho da cidade','Gabinete da presidência','Equipa e apoio técnico'],staff:['Íris','Nuno','Vera','Dinis']},
 c4_prefeitura:{name:'Tribunal e Cartório',city:'caos',type:'court',accent:'#82604d',floor:'#cbbda8',wall:'#ece4d7',size:1,rooms:['Registo predial e escrituras','Protocolo e certidões','Arquivo de processos','Sala de audiências','Gabinete de apoio jurídico','Equipa e reserva'],staff:['Olívia','Mateus','Sara','Duarte']},
 p4_prefeitura:{name:'Capitania do Porto',city:'porto',type:'port',accent:'#39718d',floor:'#b9cbd0',wall:'#e6ecea',size:0,rooms:['Cadastro e concessões','Protocolo da capitania','Arquivo portuário','Sala de operações e reunião','Gabinete do capitão','Equipa e copa'],staff:['Marina','Rui','Eva','Caetano']},
 n2_prefeitura:{name:'Tribunal Neon',city:'neon',type:'court',accent:'#716778',floor:'#c1bdc8',wall:'#e9e5eb',size:1,rooms:['Registo e apoio documental','Protocolo de processos','Arquivo reservado','Sala de audiências','Gabinete de apoio jurídico','Equipa e apoio técnico'],staff:['Nádia','André','Luz','Simão']}
};
export function municipalProfile(id='prefeitura'){const p=MUNICIPAL_PROFILES[id];if(!p)throw Error('Edifício municipal desconhecido.');return p;}
export function municipalLayout(id='prefeitura'){
 const p=municipalProfile(id),cols=15+p.size,rows=22,doorCol=7,C=MUNICIPAL_CELL,items=[],people=[],edges=[],rooms=[],decor=[],signs=[],points=[];const cell=(x,z)=>z*cols+x,pos=(x,z)=>({x:(x+.5-cols/2)*C,z:(z+.5-rows/2)*C});
 const item=(key,x,z,name,rot=0)=>{items.push({key:`civic_${id}_${key}_${x}_${z}`,itemId:key,cell:cell(x,z),rot,e:'',name,fixed:true});return cell(x,z);};
 const actor=(i,role,x,z,text)=>people.push({id:`${id}_staff_${i}`,name:p.staff[i%p.staff.length],role,cell:cell(x,z),rot:Math.PI,activity:role,color:p.accent,text});
 const edge=(x,z,w,d)=>edges.push({x,z,w,d});
 // Continuous central public corridor; each room has an actual doorway.
 for(let band=0;band<3;band++)for(let side=0;side<2;side++){
 const x=side?9:0,z=band*4,w=side?cols-9:6,title=p.rooms[band*2+side],doorX=side?9:6;
 edge(x,z,w,.055);if(band===2)edge(x,z+4,w,.055);edge(doorX,z,.055,2);edge(doorX,z+3,.055,1);
 const r={id:'sector_'+band+'_'+side,title,x,y:z,w,d:4,door:{x:doorX,z:z+2.5},color:band===2?'#ddd6c6':side?'#e0e4de':'#e7e4d9'};rooms.push(r);decor.push({kind:'door',x:doorX,z:z+2.5,w:1,d:1,text:title});
 if(band===0){item('civic_files',x,z,title);item('plant',x+w-1,z+3,'Ambiente');item('civic_desk',x+2,z+1,title);item('civic_officechair',x+2,z,title,2);item('civic_chair',x+2,z+3,'Lugar de atendimento',2);item('civic_files',x+w-1,z,title);}
 if(band===1&&side===0){item('civic_files',x+2,z+1,title);item('civic_files',x+5,z+1,title);item('civic_files',x+1,z+1,title);item('civic_files',x+4,z+1,title);item('civic_cart',x+1,z+3,'Transporte de processos');item('civic_desk',x+4,z+3,'Consulta do arquivo',2);}
 if(band===1&&side===1){item('civic_board',x+1,z,'Pauta de reunião');item('civic_files',x+5,z,'Material de apoio');item(p.type==='court'?'civic_bench':'civic_meeting',x+3,z+1,title);item('civic_officechair',x+1,z+1,'Reuniões',1);item('civic_officechair',x+5,z+1,'Reuniões',3);item('civic_chair',x+2,z+3,'Espera de sessão',2);item('civic_chair',x+4,z+3,'Espera de sessão',2);}
 if(band===2&&side===0){item('civic_files',x,z,'Documentação');item('plant',x+5,z+3,'Gabinete');item('civic_desk',x+2,z+1,title);item('civic_officechair',x+2,z,title,2);item('civic_chair',x+1,z+3,'Visita',2);item('civic_chair',x+3,z+3,'Visita',2);item('civic_flag',x+5,z,'Identidade municipal');}
 if(band===2&&side===1){item('civic_lockers',x+1,z,title);item('civic_copa',x+4,z,title);item('civic_meeting',x+3,z+2,title);item('civic_chair',x+1,z+2,title,1);item('civic_chair',x+5,z+2,title,3);}
 }
 // Front service hall: low staffed counters, not an interaction circle.
 for(const[x,z,name]of[[2,14,'Receção e senhas'],[10,14,'Contratos e oportunidades']]){item('civic_counter',x,z,name);item('civic_officechair',x,z-1,'Funcionário',2);}
 actor(0,'Rececionista',2,13,'Bom dia. Podes pedir uma senha de protocolo ou de urbanismo aqui. Aguarda a chamada no painel e dirige-te ao balcão indicado.');
 actor(1,'Contratos municipais',10,13,'Os contratos disponíveis continuam no quadro municipal. Lê os objetivos e as condições antes de aceitar.');
 actor(2,p.type==='court'?'Oficial de registo':'Técnica de urbanismo',2,0,'Atendo os processos de terrenos já existentes no jogo. As taxas, prazos e resultados são os mesmos; não cobro por pedir senha.');
 actor(3,'Protocolo e registo',11,0,p.type==='port'?'A capitania recebe e encaminha os pedidos. Licenças de navegação e operações marítimas não são novos serviços jogáveis.':'Conferimos e encaminhamos documentos. Não emitimos documentos pessoais novos nesta versão.');
 // Reception staff is physically behind its counter; avoid duplicate chairs at same cell.
 const seats=[];for(const z of[17,19])for(const x of[1.5,2.05,2.6,11,11.55,12.1]){item('civic_chair',x,z,'Sala de espera',2);seats.push({id:'wait_'+seats.length,cell:cell(x,z),...pos(x,z),rot:Math.PI,approach:pos(x,z+1)});}
 item('civic_board',0,14,'Informação pública');item('civic_flag',0,12,'Identidade institucional');item('civic_cart',4,13,'Formulários e expedientes');item('civic_files',cols-1,13,'Documentação do atendimento');item('civic_water',cols-1,17,'Água para o público');
 item('civic_ticket',4,15,'Dispensador de senhas');item('civic_board',10,16,'Editais e contratos');item('civic_water',0,16,'Água e copos');item('plant',0,20,'Entrada');item('plant',cols-1,20,'Entrada');
 // Accessible WC on the lateral hall with a wide opening facing the circulation.
 const wx=cols-3,wz=12;rooms.push({id:'wc',title:'WC acessível',x:wx,y:wz,w:3,d:4,door:{x:wx,z:14.5},color:'#d6e1de'});edge(wx,wz,3,.055);edge(wx,wz+4,3,.055);edge(wx,wz,.055,2);edge(wx,wz+3,.055,1);item('hospital_toilet',cols-2,13,'WC');item('sink',cols-1,15,'Lavatório');decor.push({kind:'door',x:wx,z:14.5,w:1,d:1,text:'WC acessível'});
 // WC has public lobby access, not a route through the staff room.
 for(let i=items.length-1;i>=0;i--){const x=items[i].cell%cols,z=Math.floor(items[i].cell/cols);if(x>=wx&&z>=wz&&z<wz+4&&!['hospital_toilet','sink'].includes(items[i].itemId))items.splice(i,1);}
 for(let i=items.length-1;i>=0;i--)if(people.some(p=>p.cell===items[i].cell))items.splice(i,1);
 const counters=[{id:'urban',title:p.rooms[0],staff:people[2].id,service:pos(2,2),cell:cell(2,2),room:'sector_0_0'},{id:'protocol',title:p.rooms[1],staff:people[3].id,service:pos(11,2),cell:cell(11,2),room:'sector_0_1'}];
 const entry={...pos(doorCol,rows-1),z:rows*C/2-.65},reception=pos(2,15),contracts=pos(10,15);
 points.push({id:'reception',cell:cell(2,15),label:'Falar na receção · pedir senha'},{id:'contracts',cell:cell(10,15),label:'Consultar quadro de contratos'},{id:'urban',cell:cell(2,2),label:'Atendimento de terrenos e urbanismo'},{id:'protocol',cell:cell(11,2),label:'Atendimento de protocolo e registo'});
 for(const r of rooms)signs.push({cell:cell(r.x+Math.min(3,r.w-1),r.y),text:r.title});
 signs.push({cell:cell(2,15),text:'RECEÇÃO · senhas e encaminhamento'},{cell:cell(3,16),text:'ESPERA · acompanha a tua senha'},{cell:cell(doorCol,12),text:'↑ Balcões e setores · Saída ↓'});
 return{cols,rows,doorCol,floor:p.floor,wall:p.wall,items,walls:[],people,concept:'Atendimento municipal setorizado, espera sentada e fluxo moderado de cidadãos.',zones:[...p.rooms,'Receção e espera','WC acessível'],points,signs,architecture:{kind:'municipal',facilityType:p.type,edges,rooms,decor,accent:p.accent,profile:p.name},civic:{id,entry,reception,contracts,seats,counters,cap:p.size?5:4,interval:p.type==='community'?24:20,cell:C}};
}
export function municipalNav(layout){const C=MUNICIPAL_CELL,N=2,step=C/N,cols=layout.cols*N,rows=layout.rows*N,blocked=new Set(),boxes=[];for(const e of layout.architecture.edges)boxes.push({x:(e.x+e.w/2-layout.cols/2)*C,z:(e.z+e.d/2-layout.rows/2)*C,w:e.w*C,d:e.d*C});for(const it of layout.items){const x=(it.cell%layout.cols+.5-layout.cols/2)*C,z=(Math.floor(it.cell/layout.cols)+.5-layout.rows/2)*C;boxes.push({x,z,w:({civic_meeting:3.105,civic_bench:3.105,civic_counter:3.105,civic_desk:2.805,civic_board:2.4,civic_copa:2.4,civic_files:1.65,civic_chair:1.05,civic_officechair:1.05,civic_ticket:.75,civic_flag:.9,civic_water:.75,civic_cart:.975,civic_lockers:1.65,sink:1.8,hospital_toilet:1.05,plant:1.35}[it.itemId]??1.6),d:({civic_meeting:1.605,civic_bench:1.605,civic_counter:1.2,civic_desk:1.35,civic_board:.6,civic_copa:.975,civic_files:.825,civic_chair:1.05,civic_officechair:1.05,civic_ticket:.75,civic_flag:.75,civic_water:.75,civic_cart:.825,civic_lockers:.825,sink:.975,hospital_toilet:1.5,plant:.9}[it.itemId]??1.2)});}
 for(const p of layout.people)boxes.push({x:(p.cell%layout.cols+.5-layout.cols/2)*C,z:(Math.floor(p.cell/layout.cols)+.5-layout.rows/2)*C,w:1.45,d:1.45});
 const point=i=>({x:(i%cols+.5-cols/2)*step,z:(Math.floor(i/cols)+.5-rows/2)*step}),index=p=>Math.max(0,Math.min(rows-1,Math.floor(p.z/step+rows/2)))*cols+Math.max(0,Math.min(cols-1,Math.floor(p.x/step+cols/2)));
 for(let i=0;i<cols*rows;i++){const p=point(i);if(boxes.some(b=>Math.abs(p.x-b.x)<b.w/2+.32&&Math.abs(p.z-b.z)<b.d/2+.32))blocked.add(i);}
 const clear=(a,b)=>{const d=Math.hypot(b.x-a.x,b.z-a.z),steps=Math.max(1,Math.ceil(d/.3));for(let i=0;i<=steps;i++){const x=a.x+(b.x-a.x)*i/steps,z=a.z+(b.z-a.z)*i/steps;if(boxes.some(b=>Math.abs(x-b.x)<b.w/2+.32&&Math.abs(z-b.z)<b.d/2+.32))return false;}return true;};
 function path(from,to){const start=index(from),end=index(to);if(blocked.has(end))return[];const q=[start],prev=new Map([[start,-1]]);for(const i of q){if(i===end)break;for(const d of[-1,1,-cols,cols]){const n=i+d;if(n<0||n>=cols*rows||Math.abs(n%cols-i%cols)+Math.abs(Math.floor(n/cols)-Math.floor(i/cols))!==1||blocked.has(n)||prev.has(n)||!clear(point(i),point(n)))continue;prev.set(n,i);q.push(n);}}if(!prev.has(end))return[];const out=[];for(let i=end;i!==-1;i=prev.get(i))out.unshift(point(i));out.push({...to});return out.slice(1);}
 return{path,clear,boxes,blocked,point,index,cols,rows};
}
