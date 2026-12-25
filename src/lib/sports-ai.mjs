// Decisões partilhadas, deterministas; não altera a bola nem concede pontos à IA.
// 9.9.9k · IA mais inteligente em TODAS as modalidades:
//  · os colegas SOBEM em bloco quando a equipa ataca (alas abertos, pivô a cortar, apoio curto)
//  · o portador contorna a pressão em vez de correr sempre em linha reta para a baliza
//  · os passes antecipam corridas e o ping-pong A→B→A deixou de ser o padrão
//  · voleibol: a frente sobe à rede, a traseira cobre o fundo; o ataque procura o espaço vazio
//  · tudo escala com o nível (movement/creativity em sports-difficulty85.mjs)
import {profileFor,roll} from './sports-difficulty85.mjs';
const DEFAULT_AI={react:.4,noise:.3,freeze:.06,badDecision:.1,speed:1,mark:1,chase:1,stamina:1,movement:.6,creativity:.5};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const goal=(m,t)=>m.attackEnds?.[t]??(t===0?96:4);
const isKeeper=(m,p)=>['football','handball'].includes(m.sport)&&p.index===0;
export function passValue(m,p,q){
 const forward=goal(m,p.team)>50?1:-1,d=dist(p,q);let danger=0;
 for(const r of m.players){if(!r.active||r.team===p.team)continue;const dx=q.x-p.x,dy=q.y-p.y,len=dx*dx+dy*dy,u=clamp(((r.x-p.x)*dx+(r.y-p.y)*dy)/Math.max(1,len),0,1);const gap=Math.hypot(r.x-(p.x+u*dx),r.y-(p.y+u*dy));if(u>.08&&u<.98)danger+=Math.max(0,5-gap)*3;}
 const space=Math.min(12,...m.players.filter(r=>r.active&&r.team!==p.team).map(r=>dist(r,q)));
 const trust=q.human?(q.teamTrust??15):55;
 const prof=profileFor(m,p)??DEFAULT_AI,cre=prof.creativity??.5;
 let value=forward*(q.x-p.x)*.65+space*1.5-Math.abs(d-17)*.45-danger+(trust-50)*.14-(d<5?18:0)-(d>45?20:0);
 // 9.9.9k · prémio a quem corre para o espaço; castiga devolver a bola sem abertura nova
 value+=(q.vx*forward+Math.abs(q.vy)*.2)*.9*(.5+cre);
 const chain=m.passChain??[];
 if(chain[1]===q.id){const moved=q.lastPassSpot?dist(q,q.lastPassSpot):9;value-=moved>7?2:14*(1.15-cre);}
 else if(m.passFrom===q.id)value-=3+(1-cre)*5;
 value+=(roll(m)-.5)*5*(1-cre); // níveis baixos avaliam com mais ruído
 return value;
}
export function passTarget(m,p){let best,score=-Infinity;for(const q of m.players){if(!q.active||q.team!==p.team||q.id===p.id)continue;const value=passValue(m,p,q);if(value>score){score=value;best=q;}}return best;}
function nearest82(m,team,target,keeperAllowed=false){let best,d=Infinity;for(const q of m.players){if(!q.active||q.team!==team||!keeperAllowed&&isKeeper(m,q))continue;const n=(q.x-target.x)**2+(q.y-target.y)**2;if(n<d){d=n;best=q;}}return best;}
export function volleyLanding(m,height=1.8){const b=m.ball;const t=Math.max(0,(b.vz+Math.sqrt(Math.max(0,b.vz*b.vz+19.6*Math.max(0,b.z-height))))/9.8);return {x:b.x+b.vx*t,y:b.y+b.vy*t,t};}
// 9.9.9k · onde atacar? procura o espaço vazio no campo adversário (antes: sempre o mesmo canto por índice).
export function volleyAttackSpot(m,p){
 const left=goal(m,p.team)>50,lo=left?55:3,hi=left?97:45;
 const opps=m.players.filter(q=>q.active&&q.team!==p.team);
 const prof=profileFor(m,p)??DEFAULT_AI,cre=prof.creativity??.5;
 const spots=[[lo+7,10],[hi-7,10],[lo+7,50],[hi-7,50],[(lo+hi)/2,30],[(lo+hi)/2,8]];
 let best={x:left?76:24,y:30},bs=-Infinity;
 for(const [sx,sy] of spots){let s=1e9;for(const q of opps)s=Math.min(s,Math.hypot(q.x-sx,q.y-sy));s+=(roll(m)-.5)*10*(1-cre);if(s>bs){bs=s;best={x:clamp(sx,lo,hi),y:clamp(sy,3,57)};}}
 return best;
}
export function volleyPlan(m,p,owner){const b=m.ball,left=goal(m,p.team)>50,lo=left?3:52,hi=left?48:97,landing=volleyLanding(m);const inHalf=landing.x>lo-3&&landing.x<hi+3;let x=p.homeX,y=p.homeY,action=null;
 if(!owner&&inHalf){const candidates=m.players.filter(q=>q.active&&q.team===p.team&&q.id!==m.rules?.volleyLastTouch);const target={x:clamp(landing.x,lo,hi),y:clamp(landing.y,3,57)};const nearest=candidates.sort((a,b2)=>dist(a,target)-dist(b2,target))[0];if(nearest?.id===p.id){x=target.x;y=target.y;}
  else{x=clamp(p.homeX+(b.x-50)*.12,lo,hi);y=clamp(p.homeY+(target.y-30)*.15,3,57);}}
 if(owner===p){const D=profileFor(m,p)??DEFAULT_AI;const front=[1,2,3].includes((p.index-(m.rotation?.[p.team]??0)+6)%6),inFront=left?p.x>35:p.x<65;
  // 8.5 · o nível decide a coragem no ataque: um iniciante continua a passar em vez de arriscar
  // o terceiro toque; equipas de elite atacam quase sempre (e com melhor pontaria).
  const brave=clamp(.6+(D.accuracy??0)*1.4+(D.badDecision??0)*-.5,.45,1);
  const attack=b.touches>=3||b.touches>=2&&front;
  action=attack?(roll(m)<brave?'shoot':'pass'):'pass';
  if(p.libero||!front&&inFront)action=b.touches>=3?(roll(m)<brave?'shoot':'pass'):'pass';
  x=p.x;y=p.y;}
 return {x,y,action};}
export function fieldPlan(m,p,owner){
 const D=profileFor(m,p)??DEFAULT_AI;const MARK=D.mark??1,CHASE=D.chase??1,MV=D.movement??.6,CRE=D.creativity??.5;
 const gx=goal(m,p.team),f=gx>50?1:-1,own=100-gx,keeper=isKeeper(m,p),b=m.ball;let x=p.homeX,y=p.homeY,action=null;
 if(keeper){
  if(owner===p){x=own+f*4;y=30;if(p.held>((m.coaches?.[p.team]?.identity==='protect')?.35:.55))action='pass';}
  else {const dx=Math.abs(b.x-own),danger=dx<22,projection=b.vx*f<-.1?clamp((own+f*3-b.x)/b.vx,0,1):0;x=own+f*(danger?3.5:1.8);y=clamp(b.y+b.vy*projection,24,36);if(!owner&&danger&&dist(p,b)<5*MARK&&b.z<3.2)action='defend';}
  return {x:clamp(x,2,98),y,action};
 }
 const tactic=m.coaches?.[p.team]?.tactic??'balanced';
 if(owner===p){const d=dist(p,{x:gx,y:30});let pressure=false,nearDef=null,nd=1e9;
  for(const q of m.players)if(q.active&&q.team!==p.team){const dd=dist(q,p);if(dd<5.5)pressure=true;if(dd<nd){nd=dd;nearDef=q;}}
  if(m.sport==='basketball'&&!m.rules.cleared){x=65;y=p.y<30?12:48;}
  else{
   // 9.9.9k · condução inteligente: desvia do defensor MAS mantendo-se na zona rematável (|y−30|<20)
   const hold=m.sport==='handball'?10:6;
   x=gx-f*hold;
   let yT=clamp(p.homeY+(30-p.homeY)*.35,7,53);
   if(nearDef&&nd<6.5)yT=clamp(p.y+(p.y>=nearDef.y?1:-1)*6*(.4+CRE*.4),14,46);
   // só recua quem está MUITO pressionado e longe da finalização (perto, remata sempre que pode)
   if(pressure&&nd<2.5&&CRE>.5&&d>26){x=clamp(p.x-f*3,8,92);yT=clamp(p.y+(p.y>=nearDef.y?4:-4),14,46);}
   y=yT;
  }
  {const gapm=m.score[p.team]-m.score[1-p.team],late=m.time>m.duration*.75,risk=clamp((p.risk??.5)*.5+(gapm<0?.25:gapm>0?-.15:0)+(late&&gapm<0?.25:late&&gapm>0?-.2:0)+(D.badDecision??0)*.2,0,1);const range=((m.sport.startsWith('basketball')?25:m.sport==='football'?26:23)+(D.shootRange??0))*(.8+risk*.55);if(d<range&&Math.abs(p.y-30)<20&&p.held>.25)action='shoot';else{const buildUp=(tactic==='protect'||(tactic==='balanced'&&(p.risk??.5)<.5))&&d>15;
   // 9.9.9k · perto da baliza (d≤18) prefere rematar/conduzir: só passa de fora ou quando preso há muito
   if(d>18&&p.held>(buildUp?.45:.6)&&(pressure||p.held>2||(buildUp&&p.held>.45))){const mate=passTarget(m,p);if(mate)action='pass';}}}
 }else{
  const target=owner??{x:clamp(b.x+b.vx*.25,3,97),y:clamp(b.y+b.vy*.25,3,57)};
  const defending=!owner||owner.team!==p.team;
  // 9.9.9k · o mais próximo persegue a bola em TODOS os níveis (antes, nível baixo nem perseguia)
  if(defending&&nearest82(m,p.team,target)===p&&CHASE>.35){x=target.x;y=target.y;if(owner&&dist(p,owner)<3.3*MARK)action='defend';}
  else if(defending){const homeDepth=(p.homeX-own)*f;
   const depth=clamp(homeDepth+(b.x-50)*f*.22*CHASE-4+(tactic==='press'?5:tactic==='protect'?-5:0),12,67);
   x=own+f*depth;y=clamp(p.homeY+(b.y-30)*.16,5,55);
   if(owner&&dist(p,owner)<8*MARK){y=clamp(y+(p.homeY<30?-7:7)*MARK,4,56);}
   let markT=null,md=1e9;for(const q of m.players){if(!q.active||q.team===p.team)continue;const dd=dist(p,q);if(dd<md){md=dd;markT=q;}}if(markT&&md<16){x=clamp(x+(markT.x-x)*.45*MARK,3,97);y=clamp(y+(markT.y-y)*.55*MARK,3,57);}
  }else{
   // 9.9.9k · SUBIR EM BLOCO no ataque: apoio curto ao portador, alas a abrir, pivô a cortar.
   const TEAM_SIZE={football:5,volleyball:6,handball:7,basketball5:5,basketball:3};
   const striker=p.index===(TEAM_SIZE[m.sport]??5)-1;
   const wide=Math.abs(p.homeY-30)>=12;
   const db=(b.x-own)*f,homeDepth=(p.homeX-own)*f;
   let dT,yT;
   let best=null,bd=1e9;
   if(owner)for(const q of m.players){if(!q.active||q.team!==p.team||q.id===owner.id||isKeeper(m,q))continue;const dd=dist(q,owner);if(dd<bd){bd=dd;best=q;}}
   const support=owner&&best?.id===p.id;
   if(support){dT=(owner.x-own)*f-6;yT=clamp(owner.y+(p.y>=owner.y?6:-6),6,54);}
   else if(striker){dT=clamp(db+12+16*MV,26+18*MV,88);yT=db>68?clamp(30+Math.sin(m.time*.45+p.personality*6.28)*6,20,40):clamp(30+Math.sin(m.time*.45+p.personality*6.28)*10*(.35+MV*.65),14,46);}
   else if(wide){dT=clamp(db+8+(tactic==='press'?6:tactic==='protect'?-5:0),homeDepth,84);yT=p.homeY<30?clamp(12+(b.y-30)*.12,9,27):clamp(48+(b.y-30)*.12,33,51);
    if(db>68){yT=clamp(30+(yT-30)*.55,12,48);dT=clamp(db+6,homeDepth,86);}} // 9.9.9k · no último quarto os alas cortam para o centro
   else{dT=clamp(db+6+10*MV+(tactic==='press'?8:0),homeDepth,80);yT=clamp(p.homeY*.55+(b.y-30)*.32,7,53);}
   // abre-se quando o adversário está em cima; não amontoa com colegas nem com o portador
   let nearDef=null,nd=1e9;
   for(const q of m.players){if(!q.active||q.team===p.team)continue;const dd=dist(q,p);if(dd<nd){nd=dd;nearDef=q;}}
   if(nearDef&&nd<4.5)yT=clamp(yT+(p.y>=nearDef.y?1:-1)*7*(.5+CRE*.5),5,55);
   let nearMate=null,md=1e9;
   for(const q of m.players){if(!q.active||q.team!==p.team||q.id===p.id||(owner&&q.id===owner.id))continue;const dd=dist(q,p);if(dd<md){md=dd;nearMate=q;}}
   if(nearMate&&md<6){yT=clamp(yT+(p.y>=nearMate.y?1:-1)*6,5,55);dT-=5;}
   if(owner&&dist(p,owner)<7)yT=clamp(yT+(p.y>=owner.y?6:-6),5,55);
   x=own+f*dT;y=yT;
  }
 }
 return {x:clamp(x,3,97),y:clamp(y,3,57),action};
}
export function updateCoaches(m,dt,{event,substitute,timeout}){if(m.mode==='training')return;if(m._coachAt!==undefined&&m.time<m._coachAt)return;m._coachAt=m.time+.5;m.coaches??=[0,1].map(()=>({tactic:'balanced',identity:'balanced',captain:null,mood:'calm',message:'Ocupem os espaços e procurem passes seguros.',nextReview:12,lastScore:0,changes:0,timeoutAt:-999}));
 if(!m._captainSet){m._captainSet=true;for(const team of [0,1]){const squad=m.players.filter(p=>p.team===team&&p.active&&!p.human);const cap=[...squad].sort((a,b)=>b.skill-a.skill)[0];const ident=['balanced','press','protect'][cap?((cap.index*17+team*7+(m.seed>>>4))%3):0];m.coaches[team].identity=ident;m.coaches[team].tactic=ident;m.coaches[team].captain=cap?.name??null;}}
 for(const team of [0,1]){const c=m.coaches[team];const review=m.time>=c.nextReview;if(review)c.nextReview=m.time+12;const gap=m.score[1-team]-m.score[team],own=m.players.filter(p=>p.team===team&&p.active),human=own.find(p=>p.human);c.tactic=gap>=2?'press':gap<=-2?'protect':(c.identity??'balanced');c.mood=gap>=3?'demanding':gap>0?'concerned':'calm';if(review)c.message=gap>=3?'Estamos a perder: encurtem linhas, pressionem e deixem de forçar jogadas.':gap>0?'Calma com a bola. Apoiemos quem recebe e procuremos espaço.':gap<=-2?'Não facilitem. Protejam o centro e escolham passes seguros.':'Boa organização. Continuem a dar linhas de passe.';
 if(review&&human&&human.stats.attempts>=4&&human.stats.success===0&&(human.stats.completedPasses??human.stats.passes)<2){human.teamTrust=clamp((human.teamTrust??15)-2,0,100);c.message='Estás a forçar finalizações. Quero passes e melhor decisão, ou entra outro atleta.';}
 if(gap>=3&&m.time-c.timeoutAt>45){try{const actor=own[0];if(actor){timeout(m,actor.id);c.timeoutAt=m.time;event(m,'Mister: pede tempo para reorganizar a equipa.');}}catch{}}
 const tired=own.filter(p=>p.stamina<28||p.human&&gap>=3&&p.stats.attempts>=6&&p.stats.success===0&&(p.stats.completedPasses??p.stats.passes)<2).sort((a,b)=>a.stamina-b.stamina)[0];const reserve=m.players.find(p=>p.team===team&&!p.active&&!p.red&&!p.suspendedUntil&&!p.human&&p.stamina>55&&(!tired||p.libero===tired.libero));if(tired&&reserve&&c.changes<2){try{substitute(m,(human??own[0]).id,tired.id,reserve.id);c.changes++;c.message='Vou mexer na equipa: precisamos de outra resposta em campo.';}catch{}}
 if(review)event(m,`Mister ${team===0?'azul':'vermelho'}: ${c.message}`);
}}

/**
 * 8.5 · Uma decisão por janela de reação, com ruído e hesitação conforme o nível.
 * Nível baixo: reage devagar, escolhe mal, às vezes pára.
 * Nível alto: decide quase no instante e quase não falha.
 */
export function aiIntent(m,p,owner){
 const prof=profileFor(m,p)??DEFAULT_AI;
 const now=m.time, ownerId=owner?owner.id:null, cache=p.ai;
 if(cache&&now<cache.until&&cache.owner===ownerId)return cache;
 if(roll(m)<(prof.freeze??0)){
  p.ai={x:p.x,y:p.y,action:null,until:now+.35+roll(m)*.45,owner:ownerId,hesitate:true};
  return p.ai;
 }
 const plan=m.sport==='volleyball'?volleyPlan(m,p,owner):fieldPlan(m,p,owner);
 const jitter=(prof.noise??.3)*7;
 let action=plan.action??null;
 if(action==='pass'&&roll(m)<(prof.badDecision??0))action=null; // hesita no passe, mas remata sempre que pode
 p.ai={x:clamp(plan.x+(roll(m)-.5)*jitter,2,98),y:clamp(plan.y+(roll(m)-.5)*jitter,2,58),action,until:now+(action==='shoot'?.7:(prof.react??.4)*(.75+roll(m)*.5)),owner:ownerId,hesitate:false};
 return p.ai;
}
