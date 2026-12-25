// v7.1: programa arquitetónico em grelha, independente do renderizador.
export const HOSPITAL_PROFILES={
 hospital:{name:'Hospital Municipal do Caos',accent:'#318f89',bands:5,corridor:2,rooms:['Internamento 01','Utilidades sujas e limpeza','Laboratório e colheitas','Farmácia interna','Consultório A','Utilidades sujas e limpeza','Urgência · observação e tratamentos','Material limpo e esterilização','Triagem','WC acessível e higiene']},
 p_hospital:{name:'Hospital do Porto',accent:'#387ca1',bands:5,corridor:3,rooms:['Internamento 01','Utilidades sujas e limpeza','Exames de imagem','Laboratório e colheitas','Consultório','Farmácia interna','Urgência · observação e tratamentos','Material limpo e esterilização','Triagem','WC acessível e higiene']},
 s_hospital:{name:'Posto de Saúde da Serra',accent:'#638d59',bands:4,corridor:2,rooms:['Observação e repouso','Material limpo e esterilização','Consultório','Farmácia e colheitas','Tratamentos e enfermagem','Utilidades sujas e limpeza','Triagem','WC acessível e higiene']},
 n_hospital:{name:'Hospital Central',accent:'#546eb4',bands:6,corridor:3,rooms:['Internamento 01','Internamento 02','Cuidados monitorizados','Preparação cirúrgica e bloco','Exames de imagem','Laboratório e colheitas','Consultório A','Utilidades sujas e limpeza','Urgência · observação e tratamentos','Material limpo e esterilização','Triagem','WC acessível e higiene']}
};
// Todos os hospitais adicionais da expansão recebem um programa explícito.
Object.assign(HOSPITAL_PROFILES,{
 c3_saude:{...HOSPITAL_PROFILES.s_hospital,name:'Posto de Saúde Sul',accent:'#4d9b91',rooms:[...HOSPITAL_PROFILES.s_hospital.rooms].map(t=>t==='Consultório'?'Consultório de saúde comunitária':t)},
 c4_hospital:{...HOSPITAL_PROFILES.hospital,name:'Clínica Santa Luzia',accent:'#9a7a91',corridor:3,rooms:[...HOSPITAL_PROFILES.hospital.rooms].map(t=>t==='Consultório A'?'Consulta de especialidade':t)},
 p2_clinica:{...HOSPITAL_PROFILES.s_hospital,name:'Posto Médico da Colina',accent:'#9a9364',corridor:3,rooms:[...HOSPITAL_PROFILES.s_hospital.rooms].map(t=>t==='Consultório'?'Consultório da Colina':t)},
 p4_hospital:{...HOSPITAL_PROFILES.p_hospital,name:'Clínica Marítima',accent:'#438e9c',corridor:2,rooms:[...HOSPITAL_PROFILES.p_hospital.rooms].map(t=>t==='Consultório'?'Consulta de medicina marítima':t)},
 s4_hospital:{...HOSPITAL_PROFILES.hospital,name:'Hospital da Serra',accent:'#8e9770',rooms:[...HOSPITAL_PROFILES.hospital.rooms].map(t=>t==='Consultório A'?'Consulta de medicina rural':t)},
 n4_hospital:{...HOSPITAL_PROFILES.n_hospital,name:'Hospital Quantum',accent:'#826ba8',corridor:2,rooms:[...HOSPITAL_PROFILES.n_hospital.rooms].map(t=>t==='Consultório A'?'Consulta de diagnóstico':t)}
});
for(const profile of Object.values(HOSPITAL_PROFILES)){profile.rooms=['Sala da equipa e vestiário','Instalações técnicas e arquivo',...profile.rooms];profile.bands++;}
export function hospitalLayout(id='hospital'){
 const profile=HOSPITAL_PROFILES[id]??HOSPITAL_PROFILES.hospital,cols=12+profile.corridor,rows=profile.bands*4+5,doorCol=6,items=[],people=[],edges=[],rooms=[],signs=[],points=[],decor=[];const cell=(x,y)=>y*cols+x;
 const item=(key,x,y,name,rot=0)=>items.push({key:`hospital_${id}_${x}_${y}_${key}`,itemId:key,cell:cell(x,y),rot,e:'',name,fixed:true});
 const edge=(x,z,w,d)=>edges.push({x,z,w,d});
 const actor=(name,role,x,y,text,color='#78a7b3')=>people.push({id:`${id}_${people.length}`,name,role,cell:cell(x,y),text,color,rot:Math.PI,activity:role});
 for(let b=0;b<profile.bands;b++)for(let side=0;side<2;side++){
  const x=side?6+profile.corridor:0,y=b*4,title=profile.rooms[b*2+side],doorX=side?x:6,doorY=y+2.5;
  // Paredes de contorno, com vão de 1 célula e acesso ao corredor central.
  edge(x,y,6,.045);if(b===profile.bands-1)edge(x,y+4,6,.045);
  edge(doorX,y,.045,2);edge(doorX,y+3,.045,1);
  const r={id:`room_${b}_${side}`,title,x,y,w:6,d:4,door:{x:doorX,z:doorY},color:side?'#e6efef':'#edf1e8'};rooms.push(r);
  signs.push({cell:cell(x+3,y),text:title});decor.push({kind:'door',x:doorX,z:doorY,w:1,d:1,text:title});
  const a=x+1,c=x+4;
  item('sink',a,y,title);if(!/Material limpo/.test(title))item('hospital_bin',x+5,y,title);
  if(/Internamento|repouso|monitorizados|Observação/.test(title)){
   item('hospital_bed',a,y+2,title);item('hospital_monitor',x+2,y+1,title);item('hospital_iv',x+2,y+2,title);item('medical_cart',c,y+1,title);item('hospital_chair',c,y+3,title,2);
   if(/Internamento/.test(title)){item('hospital_bed',x+3,y+2,title);item('medical_screen',x+2,y+3,title);}
  }else if(/WC/.test(title)){item('hospital_toilet',a,y+2,title);item('hospital_grab',x+2,y+2,title);item('hospital_shower',c,y+1,title);item('hospital_change',c,y+3,title);
  }else if(/imagem/.test(title)){item('hospital_scanner',x+2,y+2,title);item('desk',c,y+1,title);item('hospital_monitor',c,y+2,title);
  }else if(/cirúrgic/.test(title)){item('hospital_bed',x+2,y+2,title);item('hospital_surgical',x+2,y+1,title);item('hospital_monitor',c,y+1,title);item('medical_cart',c,y+2,title);
  }else if(/Farmácia/.test(title)){item('hospital_cabinet',a,y+2,title);item('hospital_cabinet',x+2,y,title);item('hospital_fridge',c,y,title);item('medical_counter',c,y+2,title);
  }else if(/Laboratório|colheitas/.test(title)){item('hospital_lab',a,y+2,title);item('hospital_fridge',c,y,title);item('exam_bed',x+3,y+2,title);item('medical_cart',c,y+3,title);
  }else if(/Material limpo/.test(title)){item('hospital_cabinet',a,y+2,title);item('hospital_linen',x+3,y,title);item('hospital_sterilizer',c,y+2,title);
  }else if(/Utilidades sujas/.test(title)){item('hospital_cleaning',a,y+2,title);item('hospital_bin',x+3,y+2,title);item('hospital_linen',c,y,title);
  }else if(/técnicas e arquivo/.test(title)){item('rack',a,y+2,title);item('hospital_cabinet',c,y,title);item('desk',c,y+2,title);
  }else if(/equipa/.test(title)){item('table',x+2,y+2,title);item('hospital_chair',a,y+2,title,1);item('wardrobe',c,y,title);item('hospital_chair',x+3,y+2,title,3);
  }else{item('desk',a,y+2,title);item('hospital_chair',a,y+3,title,2);item('exam_bed',c,y+2,title);item('medical_screen',x+3,y+1,title);item('hospital_scale',x+2,y,title);}
  // Postos informativos: não inventam novos tratamentos ou exames jogáveis.
  points.push({id:r.id,cell:cell(side?x:5,y+2),label:title+' · informação'});
  decor.push({kind:'window',x:side?cols-.08:.08,z:y+1.8,w:1,d:1,text:''});
 }
 const lobby=profile.bands*4;
 item('medical_counter',2,lobby+1,'Receção');item('medical_counter',3,lobby+1,'Receção');item('desk',4,lobby,'Registos');actor('Lina','Rececionista',3,lobby,'A triagem é junto da entrada. Segue as cores no corredor; o atendimento mantém os tratamentos habituais.');
 for(const x of [1,2,3,4,cols-5,cols-4,cols-3,cols-2])for(const y of [lobby+3,lobby+4])item('hospital_chair',x,y,'Sala de espera',2);
 item('plant',0,lobby+1,'Jardim interior');item('plant',cols-1,lobby+1,'Jardim interior');item('rug',doorCol,rows-1,'Tapete lavável de entrada');item('hospital_water',cols-2,lobby+1,'Água');item('hospital_wheelchair',cols-4,lobby+1,'Cadeira de rodas');
 actor('Dra. Eva','Médica',2,lobby-1,'Sou a médica de atendimento. Usa o posto de tratamento no átrio para receber os cuidados disponíveis.');
 actor('Dário','Enfermeiro',cols-4,lobby-1,'Organizamos os cuidados por setor. As salas de apoio são de uso da equipa.');
 actor('Ana','Visitante',cols-3,lobby+2,'Estou à espera de notícias da minha família.','#bf9b87');
 actor('Joel','Limpeza',7,5,'Os materiais limpos e os resíduos ficam separados e fora da circulação pública.','#7ca29c');
 signs.push({cell:cell(3,lobby),text:'RECEÇÃO · informação e registos'},{cell:cell(cols-3,lobby),text:'ESPERA · prioridade clínica'},{cell:cell(doorCol,lobby-1),text:'↑ Serviços clínicos · Saída ↓'});
 points.unshift({id:'service',cell:cell(doorCol,lobby+1),label:'Receber tratamento'});
 for(let y=1;y<lobby;y+=4){decor.push({kind:'wayfinding',x:6+profile.corridor/2,z:y,w:profile.corridor,d:.07,text:'↑ Atendimento · Saída ↓'});}
 return {cols,rows,doorCol,floor:'#dce7e5',wall:'#eef3ef',items,walls:[],people,concept:'Hospital setorizado com corredor público contínuo, salas clínicas individualizadas e apoios separados.',zones:profile.rooms,points,signs,architecture:{edges,rooms,decor,accent:profile.accent,profile:profile.name}};
}
