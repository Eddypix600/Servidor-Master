import {emitSportSound} from './sports-sound-events.mjs';
// Arbitragem partilhada entre solo e servidor. Coordenadas normalizadas 100 × 60.
export const RULEBOOK = {
 football:{name:'Futsal',players:5,periods:2,periodSeconds:1200,restartSeconds:4,timeoutSeconds:60,timeouts:1,penaltySeconds:120,extraSeconds:300},
 volleyball:{name:'Voleibol',players:6,setsToWin:3,setPoints:25,decidingPoints:15,restartSeconds:8,timeoutSeconds:30,timeouts:2,substitutions:6},
 handball:{name:'Andebol',players:7,periods:2,periodSeconds:1800,restartSeconds:3,timeoutSeconds:60,timeouts:3,penaltySeconds:120,extraSeconds:300},
 basketball5:{name:'Basquetebol 5×5',players:5,periods:4,periodSeconds:600,extraSeconds:300,shotSeconds:24,timeoutSeconds:60,timeouts:5},
 basketball:{name:'Basquetebol 3×3',players:3,periods:1,periodSeconds:600,target:21,shotSeconds:12,timeoutSeconds:30,timeouts:1}
};
const cap=(v,a,b)=>Math.max(a,Math.min(b,v));
export function goalX(m,team){return m.attackEnds?.[team]??(team===0?96:4);}
export function leftTeam(m){return goalX(m,0)>50?0:1;}
const random=m=>{m.seed=(Math.imul(m.seed,1664525)+1013904223)>>>0;return m.seed/4294967296;};
export function notice(m,text){m.events.unshift({at:m.time,text});m.events=m.events.slice(0,12);}
export function attachRules(m,profile='quick',knockout=false){
 const official=profile==='official',book=RULEBOOK[m.sport];
 m.attackEnds=m.sport==='basketball'?[96,96]:[96,4];
 const periodSeconds=official?book.periodSeconds:(m.sport==='basketball'?180:90);
 m.rules={profile:official?'official':'quick',label:official?'Formato regulamentar':'Formato curto',knockout:!!knockout,periodSeconds,periods:book.periods??0,period:1,periodStart:0,phase:'live',restart:null,penalty:null,timeout:null,extra:0,extraRound:0,wallTime:0,stoppedClock:true,fouls:[0,0],totalFouls:[0,0],warnings:[0,0],timeoutsUsed:[0,0],halfTimeouts:[0,0],substitutions:[0,0],pairs:{},exclusions:[],report:[],rally:0,setsToWin:official?3:2,setPoints:official?25:7,decidingPoints:official?15:5,setScores:[],setNumber:1,positionRotation:[0,0],servePlayer:null,volleyLastTouch:null,volleyBlock:false,lastLiberoRally:[-2,-2],possessionTeam:null,cleared:true,shotReleased:false,passive:false,passivePasses:0,attackAge:0,keeperPlayed:[false,false],restartRelease:null,overtimeBase:null,winningTeam:null};
 if(m.mode!=='training')m.duration=m.sport==='volleyball'?null:periodSeconds*(book.periods??1);
 for(const p of m.players){p.yellow=0;p.red=false;p.suspensions=0;p.dribbling=m.sport.startsWith('basketball');p.dribbleUsed=m.sport.startsWith('basketball');p.gathered=false;p.steps=0;p.paintTime=0;p.subIns=p.active?1:0;p.subOuts=0;p.starting=p.active;p.originalIndex=p.index;p.libero=!!p.libero;}
 return m;
}
export function addBench(m){
 if(m.mode==='training')return;
 const count=m.sport==='basketball'?1:m.sport==='volleyball'?7:4;
 for(let team=0;team<2;team++)for(let i=0;i<count;i++){
  const template=m.players.find(p=>p.team===team&&!p.human);if(!template)continue;
  m.players.push({...template,id:`${m.id}:bench:${team}:${i}`,name:['Nuno','Lara','Bia','Zeca','Eva','Ivo','Líbero'][i],human:false,active:false,bench:true,index:m.sport==='volleyball'?i%6:i%(RULEBOOK[m.sport].players),skill:28+random(m)*25,stamina:100,red:false,yellow:0,suspensions:0,subIns:0,subOuts:0,starting:false,libero:m.sport==='volleyball'&&i===6,stats:{attempts:0,success:0,passes:0,completedPasses:0,turnovers:0,ownGoals:0,steals:0,assists:0,distance:0,played:0}});
 }
 // O suplente humano não deixa a equipa a jogar com menos um na primeira metade.
 const h=m.players.find(p=>p.human&&!p.active);if(h){const replacement=m.players.find(p=>p.team===h.team&&p.bench&&!p.libero);if(replacement){replacement.active=true;replacement.bench=false;replacement.index=h.index;replacement.originalIndex=h.index;replacement.homeX=h.homeX;replacement.homeY=h.homeY;replacement.x=h.x;replacement.y=h.y;replacement.subIns=1;replacement.starting=true;m.benchReplacement=replacement.id;}}
}
function eligible(m,team){return m.players.filter(p=>p.team===team&&p.active&&!p.red);}
export function turnEnds(m){if(m.sport==='basketball')return;m.attackEnds=m.attackEnds.map(x=>100-x);for(const p of m.players){p.x=100-p.x;p.homeX=100-p.homeX;p.angle=Math.PI-p.angle;}m.ball.x=100-m.ball.x;m.ball.vx=-m.ball.vx;notice(m,'Mudança de campo. Confere a direção da tua mira.');}
export function setupRestart(m,team,kind='kickoff',spot={x:50,y:30}){
 if(m.mode==='training'||!m.rules)return;
 const r=m.rules;if(m.status!=='playing')return;for(const p of m.players)p.paintTime=0;
 const side=goalX(m,team)>50?1:-1;
 let x=cap(spot.x,2,98),y=cap(spot.y,2,58);
 if(kind==='kickoff'){x=50;y=30;}
 if(kind==='check'){if(m.sport==='basketball5'){kind='throwin';y=1;}else{x=62;y=30;}}
 if(kind==='goalkeeper'){x=side===1?5:95;y=30;}
 if(kind==='corner'){x=side===1?99:1;y=spot.y<30?1:59;}
 if(m.sport==='volleyball'){kind='serve';x=side===1?1.5:98.5;y=48;}
 let candidates=eligible(m,team);
 if(kind==='goalkeeper')candidates.sort((a,b)=>(a.index===0?-1:0)-(b.index===0?-1:0));
 else if(kind==='serve'){const server=(m.rotation?.[team]??0)%6;candidates.sort((a,b)=>(a.index===server?-1:0)-(b.index===server?-1:0));}
 else candidates.sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y));
 const taker=candidates[0];if(!taker){m.status='finished';m.winner=1-team;notice(m,'Sem atletas elegíveis para continuar.');return;}
 const limit=kind==='serve'?8:m.sport==='football'?4:m.sport==='handball'?3:5;
 r.phase='restart';r.restart={kind,team,taker:taker.id,x,y,elapsed:0,limit};r.penalty=null;r.possessionTeam=team;r.cleared=kind==='check';m.possTime=0;r.attackAge=0;r.shotReleased=false;m.pause=.35;
 taker.x=x;taker.y=y;taker.vx=taker.vy=0;taker.held=0;taker.steps=0;taker.gathered=false;taker.dribbling=m.sport.startsWith('basketball');taker.dribbleUsed=m.sport.startsWith('basketball');
 Object.assign(m.ball,{owner:taker.id,x,y,z:m.sport==='football'?.2:1.5,vx:0,vy:0,vz:0,lastTeam:team,lastPlayer:taker.id,shot:false,touches:0});
 for(const p of eligible(m,1-team)){const d=Math.hypot(p.x-x,p.y-y);if(d<6){p.x=cap(x+(p.x>=x?1:-1)*6,2,98);p.y=cap(y+(p.y>=y?1:-1)*3,2,58);}}
 notice(m,`${({kickoff:'Saída de centro',kickin:'Reposição lateral com o pé',corner:'Canto',goalkeeper:'Reposição do guarda-redes',indirect:'Livre indireto',free:'Livre',throwin:'Lançamento lateral',check:'Check-ball fora do arco',serve:'Serviço'})[kind]??kind} · equipa ${team===0?'azul':'vermelha'} · ${limit}s.`);
}
export function afterRelease(m,p,action){const r=m.rules;if(!r||m.mode==='training')return true;
 if(r.phase==='restart'&&r.restart?.taker===p.id){
  const restart=r.restart;if(restart.kind==='serve'&&p.libero){awardRally(m,1-p.team,'O líbero não pode servir.');return false;}
  if(restart.kind==='serve'&&((leftTeam(m)===p.team&&p.x>2)||(leftTeam(m)!==p.team&&p.x<98))){awardRally(m,1-p.team,'Falta de pé no serviço.');return false;}
  r.restartRelease={kind:restart.kind,taker:p.id,contacts:0};r.phase='live';r.restart=null;m.pause=0;
 }
 if(m.sport.startsWith('basketball')){
  if(action==='shoot'&&m.sport==='basketball'&&!r.cleared){setupRestart(m,1-p.team,'check');notice(m,'Cesto inválido: é obrigatório limpar a bola para fora do arco.');return false;}
  if(action==='shoot')r.shotReleased=true;
 }
 if(m.sport==='handball'){
  if(action==='shoot'){r.passive=false;r.passivePasses=0;r.attackAge=0;}
  else if(action==='pass'&&r.passive)r.passivePasses++;
 }
 return true;
}
export function touchBall(m,p,{block=false}={}){
 const r=m.rules;if(!r||m.mode==='training')return true;
 const previous=r.possessionTeam;
 if(m.sport==='volleyball'){
  const front=[1,2,3].includes((p.index-(m.rotation?.[p.team]??0)+6)%6);
  if(block){if(p.libero||!front){awardRally(m,1-p.team,p.libero?'Bloco ilegal do líbero.':'Jogador de trás não pode completar bloco.');return false;}
   if(r.restartRelease?.kind==='serve'&&r.restartRelease.contacts===0){awardRally(m,1-p.team,'Não é permitido bloquear o serviço adversário.');return false;}r.volleyBlock=true;r.volleyLastTouch=p.id;m.ball.touches=0;return true;}
  if(r.volleyLastTouch===p.id&&!r.volleyBlock){awardRally(m,1-p.team,'Dois toques consecutivos.');return false;}
  if(m.ball.touches>=3){awardRally(m,1-p.team,'Quatro toques: ponto adversário.');return false;}
  r.volleyLastTouch=p.id;r.volleyBlock=false;
 }
 if(r.restartRelease&&p.id!==r.restartRelease.taker)r.restartRelease.contacts++;
 else if(r.restartRelease&&p.id===r.restartRelease.taker&&r.restartRelease.contacts===0&&m.ball.owner!==p.id){
  if(m.sport==='football'||m.sport==='handball'){setupRestart(m,1-p.team,'indirect',{x:p.x,y:p.y});notice(m,'Segundo toque do executante antes de outro atleta.');return false;}
 }
 if(previous!==p.team){r.keeperPlayed=[false,false];r.possessionTeam=p.team;r.attackAge=0;r.passive=false;r.passivePasses=0;m.possTime=0;if(m.sport==='basketball')r.cleared=false;}
 else if(m.sport.startsWith('basketball')&&r.shotReleased){m.possTime=0;r.shotReleased=false;}
 if(m.sport==='football'&&p.index===0){const ownHalf=goalX(m,p.team)>50?p.x<50:p.x>50;if(ownHalf&&r.keeperPlayed[p.team]&&previous===p.team){setupRestart(m,1-p.team,'indirect',{x:p.x,y:p.y});notice(m,'Segundo controlo do guarda-redes no próprio meio-campo sem toque adversário.');return false;}r.keeperPlayed[p.team]=true;}
 p.held=0;p.steps=0;p.gathered=false;p.dribbling=m.sport.startsWith('basketball');p.dribbleUsed=m.sport.startsWith('basketball');p.paintTime=0;
 return true;
}
export function dribble(m,p){if(!['basketball','basketball5','handball'].includes(m.sport))return false;if(p.dribbling){p.dribbling=false;p.gathered=true;p.held=0;p.steps=0;notice(m,'Bola recolhida: passa ou finaliza.');return true;}if(p.dribbleUsed&&p.gathered){setupRestart(m,1-p.team,m.sport==='basketball'?'check':'free',{x:p.x,y:p.y});notice(m,'Duplo drible.');return false;}p.dribbling=true;p.dribbleUsed=true;p.steps=0;p.held=0;return true;}
export function checkHeld(m,p,dt){const r=m.rules;if(!r||m.mode==='training')return true;
 if(m.sport==='football'&&p.index===0&&p.held>4&&(goalX(m,p.team)>50?p.x<50:p.x>50)){setupRestart(m,1-p.team,'indirect',{x:p.x,y:p.y});notice(m,'Guarda-redes: limite de quatro segundos.');return false;}
 if(m.sport==='handball'){
  if(p.dribbling){p.held=0;p.steps=0;}else if(p.held>3||p.steps>6){setupRestart(m,1-p.team,'free',{x:p.x,y:p.y});notice(m,p.held>3?'Andebol: três segundos com a bola.':'Andebol: mais de três passos sem driblar.');return false;}
  if(r.passivePasses>4){setupRestart(m,1-p.team,'free',{x:p.x,y:p.y});notice(m,'Jogo passivo: quinto passe recebido sem remate.');return false;}
 }
 if(m.sport.startsWith('basketball')){
  if(Math.hypot(p.x-96,p.y-30)>24)r.cleared=true;
  if(!p.dribbling&&p.steps>4){setupRestart(m,1-p.team,'check');notice(m,'Passos após recolher a bola.');return false;}
  if(m.possTime>RULEBOOK[m.sport].shotSeconds&&!r.shotReleased){setupRestart(m,1-p.team,'check');notice(m,'Fim dos 12 segundos de ataque.');return false;}
 }
 return true;
}
export function canVolleyAttack(m,p){if(m.mode==='training'||m.sport!=='volleyball')return true;const r=m.rules;const front=[1,2,3].includes((p.index-(m.rotation?.[p.team]??0)+6)%6);const inFront=leftTeam(m)===p.team?p.x>35:p.x<65;
 if(m.ball.z>2.43&&(p.libero||(!front&&inFront))){awardRally(m,1-p.team,p.libero?'Ataque ilegal do líbero acima da rede.':'Ataque de jogador de trás a partir da zona da frente.');return false;}return true;}
function suspend(m,p,red=false){const r=m.rules;const until=m.time+(r.profile==='official'?120:20);p.active=false;p.red=red;p.suspendedUntil=until;r.exclusions.push({id:p.id,team:p.team,until,red,index:p.index,homeX:p.homeX,homeY:p.homeY});if(m.ball.owner===p.id)m.ball.owner=null;}
export function startPenalty(m,team,kind,count=1,retain=false){const r=m.rules;const x=kind==='free-throw'?(goalX(m,team)>50?84:16):goalX(m,team)>50?(kind==='10m'?75:83):(kind==='10m'?25:17);let pool=eligible(m,team);if(m.shootout){m.shootout.used??=[[],[]];let unused=pool.filter(p=>!m.shootout.used[team].includes(p.id));if(!unused.length){m.shootout.used[team]=[];unused=pool;}pool=unused;}const taker=pool.find(p=>p.human)??pool.sort((a,b)=>b.skill-a.skill)[0];if(!taker)return;
 r.phase='penalty';r.restart=null;m.passFrom=null;r.penalty={kind,team,taker:taker.id,left:count,total:count,retain,stage:'aim',elapsed:0,x,y:30,scored:0};m.pause=0;Object.assign(m.ball,{owner:taker.id,x,y:30,z:1.3,vx:0,vy:0,vz:0,lastTeam:team,lastPlayer:taker.id,shot:false});taker.x=x;taker.y=30;taker.held=0;notice(m,`${kind==='free-throw'?'Lances livres':kind==='7m'?'Livre de sete metros':kind==='10m'?'Livre direto de dez metros':'Penálti de seis metros'} · ${count} tentativa(s). Aponta e finaliza.`);
}
export function commitFoul(m,offender,victim,{severity='normal',shooting=false}={}){const r=m.rules;if(!r||m.mode==='training')return;
 {const protests=['Era falta, árbitro! Chegou só ao meu pé.','Como assim? Isto é dureza, não é bola.','Árritmo! Ele nem tocou na bola!'];notice(m,`${victim?.name??'Adversário'}: «${protests[Math.floor((m.time*13+(offender?.index??0)*7))%3]}»`);}
 offender.stats.fouls=(offender.stats.fouls??0)+1;r.totalFouls[offender.team]++;const attacking=1-offender.team;
 if(m.sport==='volleyball'){if(severity==='dangerous'){offender.red=true;offender.active=false;}awardRally(m,attacking,'Conduta irregular: ponto e serviço adversário.');return;}
 if(m.sport==='football'){
  if(severity!=='normal'){offender.yellow++;notice(m,`Cartão amarelo: ${offender.name}.`);}if(severity==='dangerous'||offender.yellow>=2){suspend(m,offender,true);notice(m,`Cartão vermelho: ${offender.name}. Redução numérica temporária.`);}
  const ownGoal=100-goalX(m,offender.team);const penalty=Math.abs(offender.x-ownGoal)<15&&Math.abs(offender.y-30)<11;
  if(penalty)startPenalty(m,attacking,'6m');else{r.fouls[offender.team]++;if(r.fouls[offender.team]>=6)startPenalty(m,attacking,'10m');else setupRestart(m,attacking,'free',{x:victim.x,y:victim.y});}
 }else if(m.sport==='handball'){
  if(severity==='dangerous'){offender.suspensions++;suspend(m,offender,true);notice(m,'Desqualificação direta por ação perigosa.');}
  else if(severity==='reckless'||offender.yellow||r.warnings[offender.team]>=3){offender.suspensions++;suspend(m,offender,offender.suspensions>=3);notice(m,`${offender.name}: ${offender.red?'terceira exclusão, cartão vermelho':'exclusão de dois minutos'}.`);}
  else{offender.yellow=1;r.warnings[offender.team]++;notice(m,`Advertência: ${offender.name}.`);}
  const ownGoal=100-goalX(m,offender.team);if(shooting||Math.abs(victim.x-ownGoal)<22)startPenalty(m,attacking,'7m');else setupRestart(m,attacking,'free',{x:victim.x,y:victim.y});
 }else{
  if(m.sport==='basketball5'){r.fouls[offender.team]++;if(offender.stats.fouls>=5){offender.red=true;offender.active=false;notice(m,`${offender.name}: quinta falta pessoal.`);}const shots=Math.hypot(victim.x-goalX(m,attacking),victim.y-30)>24?3:2;if(shooting||r.fouls[offender.team]>=5)startPenalty(m,attacking,'free-throw',shooting?shots:2);else setupRestart(m,attacking,'throwin',victim);return;}
  const unsporting=severity==='reckless'||severity==='dangerous';if(unsporting){r.totalFouls[offender.team]++;offender.unsporting=(offender.unsporting??0)+1;if(severity==='dangerous'||offender.unsporting>=2){offender.red=true;offender.active=false;notice(m,`${offender.name} desqualificado.`);}}
  if(r.possessionTeam===offender.team&&!unsporting){setupRestart(m,attacking,'check');notice(m,'Falta ofensiva: sem lances livres.');return;}const total=r.totalFouls[offender.team];if(unsporting||total>=7||shooting)startPenalty(m,attacking,'free-throw',total>=7||unsporting?2:(Math.hypot(victim.x-96,victim.y-30)>24?2:1),total>=10||(unsporting&&offender.unsporting>=2));else setupRestart(m,attacking,'check');
 }
 r.report.push({at:m.time,type:'foul',player:offender.id,team:offender.team,severity});r.report=r.report.slice(-100);
}
export function requestTimeout(m,actorId,{coachTeam}={}){const r=m.rules,p=[0,1].includes(coachTeam)?{team:coachTeam}:m.players.find(p=>p.id===actorId&&p.human);if(!p)throw Error('Só um atleta pode pedir tempo.');if(m.status!=='playing'||['timeout','penalty','shootout'].includes(r.phase))throw Error('Não podes pedir tempo nesta fase.');const team=p.team,book=RULEBOOK[m.sport];
 if(m.sport==='handball'){if(r.timeoutsUsed[team]>=3||r.halfTimeouts[team]>=2)throw Error('Limite de tempos de equipa atingido.');if(r.possessionTeam!==team)throw Error('Só podes pedir tempo com posse da tua equipa.');}
 else{const max=book.timeouts;if(r.timeoutsUsed[team]>=max)throw Error('Não há tempos de equipa disponíveis.');if(r.phase!=='restart')throw Error('Pede tempo com a bola parada.');if(m.sport==='football'&&r.possessionTeam!==team)throw Error('A reposição tem de pertencer à tua equipa.');}
 r.timeoutsUsed[team]++;r.halfTimeouts[team]++;r.timeout={left:r.profile==='official'?book.timeoutSeconds:5,resume:r.restart,team};r.phase='timeout';notice(m,`Tempo pedido pela equipa ${team===0?'azul':'vermelha'}. Cronómetro parado.`);
}
export function requestSubstitution(m,actorId,outId,inId,{coachTeam}={}){const r=m.rules,actor=[0,1].includes(coachTeam)?{team:coachTeam,id:actorId}:m.players.find(p=>p.id===actorId&&p.human),out=m.players.find(p=>p.id===outId),incoming=m.players.find(p=>p.id===inId);if(!actor||!out||!incoming||out.team!==actor.team||incoming.team!==actor.team)throw Error('Substituição de equipa inválida.');if(!out.active||incoming.active||incoming.red||incoming.suspendedUntil>m.time)throw Error('Atleta indisponível para a troca.');if(out.human&&out.id!==actor.id&&coachTeam===undefined)throw Error('Não podes retirar outro jogador humano.');if(m.ball.owner===out.id&&!(m.sport==='volleyball'&&out.libero&&r.restart?.kind==='serve'))throw Error('Solta a bola antes de sair.');
 if(['basketball','basketball5','volleyball'].includes(m.sport)&&r.phase!=='restart')throw Error('Espera pela próxima bola parada.');
 if(m.sport==='volleyball'){
  const libero=out.libero||incoming.libero;
  if(libero){const pos=(out.index-(m.rotation?.[out.team]??0)+6)%6;if([1,2,3].includes(pos))throw Error('O líbero só substitui jogadores de trás.');if(r.lastLiberoRally[out.team]===r.rally)throw Error('É preciso uma jogada entre trocas de líbero.');r.lastLiberoRally[out.team]=r.rally;}
  else{if(r.substitutions[out.team]>=6)throw Error('Seis substituições por set: limite atingido.');if((incoming.starting&&incoming.subIns>=2)||(!incoming.starting&&incoming.subIns>=1)||out.subOuts>=1)throw Error('Reentrada não permitida neste set.');const paired=r.pairs[out.id];if(paired&&paired!==incoming.id)throw Error('A reentrada deve ocorrer no mesmo par de substituição.');r.pairs[out.id]=incoming.id;r.pairs[incoming.id]=out.id;r.substitutions[out.team]++;}
 }
 if(m.sport!=='volleyball')r.substitutions[out.team]++;if(r.restart?.taker===out.id){r.restart.taker=incoming.id;m.ball.owner=incoming.id;}incoming.active=true;incoming.bench=false;incoming.index=out.index;incoming.positionRole=out.positionRole;incoming.homeX=out.homeX;incoming.homeY=out.homeY;incoming.x=out.x;incoming.y=out.y;incoming.subIns=(incoming.subIns??0)+1;out.active=false;out.bench=true;out.subOuts=(out.subOuts??0)+1;notice(m,`Substituição: sai ${out.name}, entra ${incoming.name}.`);return true;
}
export function awardRally(m,team,reason=''){emitSportSound(m,'score');const r=m.rules;if(!r)return;const lastServe=m.serve;
 if(lastServe!==team){m.rotation[team]=(m.rotation[team]+1)%6;const side=eligible(m,team);const homes=side.map(p=>[p.homeX,p.homeY]);side.forEach((p,i)=>{const at=homes[(i+1)%homes.length];p.homeX=at[0];p.homeY=at[1];});notice(m,'Mudança de serviço e rotação.');}
 m.score[team]++;r.rally++;const scorer=m.players.find(p=>p.id===m.ball.lastPlayer);if(scorer?.team===team)scorer.stats.success++;
 if(reason)notice(m,reason);else notice(m,`Ponto ${team===0?'azul':'vermelho'}.`);
 const deciding=m.sets[0]+m.sets[1]===(r.setsToWin-1)*2,target=deciding?r.decidingPoints:r.setPoints;
 if(m.score[team]>=target&&m.score[team]-m.score[1-team]>=2){r.setScores.push([...m.score]);m.sets[team]++;if(m.sets[team]>=r.setsToWin){m.status='finished';m.winner=team;r.phase='finished';notice(m,`Fim: sets ${m.sets.join('–')}.`);return;}m.score=[0,0];r.setNumber++;r.timeoutsUsed=[0,0];r.substitutions=[0,0];r.pairs={};for(const p of m.players){p.starting=p.active;p.subIns=p.active?1:0;p.subOuts=0;}turnEnds(m);notice(m,`Início do set ${r.setNumber}.`);}
 if(deciding&&!r.decidingChanged&&Math.max(...m.score)>=(r.profile==='official'?8:3)){r.decidingChanged=true;turnEnds(m);}
 m.serve=team;r.volleyLastTouch=null;r.volleyBlock=false;m.ball.touches=0;setupRestart(m,team,'serve');
}
export function handleOut(m,oldBall){const b=m.ball,r=m.rules;if(m.mode==='training')return false;
 if(m.sport==='volleyball'){awardRally(m,1-b.lastTeam,'Bola fora.');return true;}
 const defending=(b.x>100?m.attackEnds.findIndex(x=>x<50):m.attackEnds.findIndex(x=>x>50));
 if(m.sport.startsWith('basketball')){setupRestart(m,1-b.lastTeam,m.sport==='basketball5'?'throwin':'check',b);return true;}
 if(b.y<0||b.y>60){setupRestart(m,1-b.lastTeam,m.sport==='football'?'kickin':'throwin',{x:b.x,y:b.y<0?1:59});return true;}
 if(m.sport==='football'&&b.lastTeam===defending)setupRestart(m,1-defending,'corner',{x:b.x,y:b.y});else setupRestart(m,defending,'goalkeeper');return true;
}
export function goalAllowed(m,team){const r=m.rules;if(m.mode==='training')return true;const release=r.restartRelease;if(m.sport==='football'&&release&&release.contacts===0&&['kickin','indirect','goalkeeper'].includes(release.kind)){notice(m,'Golo direto não permitido nesta reposição.');setupRestart(m,1-team,'goalkeeper');return false;}if(m.sport==='basketball'&&!r.cleared){notice(m,'Cesto inválido: a bola não saiu do arco.');setupRestart(m,1-team,'check');return false;}return true;}
function restoreExclusions(m){const r=m.rules;for(const ex of r.exclusions){if(ex.restored||m.time<ex.until)continue;const original=m.players.find(p=>p.id===ex.id);let replacement=ex.red?m.players.find(p=>p.team===ex.team&&!p.active&&!p.red&&!p.human&&!(p.suspendedUntil>m.time)):original;if(!replacement)continue;replacement.active=true;replacement.bench=false;replacement.index=ex.index;replacement.homeX=ex.homeX;replacement.homeY=ex.homeY;replacement.x=ex.homeX;replacement.y=ex.homeY;replacement.suspendedUntil=0;ex.restored=true;notice(m,`${replacement.name} repõe o número de atletas.`);}}
export function onGoal(m,team){const r=m.rules;if(!r)return;if(m.sport==='football'){const more=eligible(m,team).length>eligible(m,1-team).length;if(more){const ex=r.exclusions.find(x=>x.team!==team&&!x.restored);if(ex){ex.until=m.time;restoreExclusions(m);}}}if(m.sport==='basketball'&&r.overtimeBase){if(m.score[team]-r.overtimeBase[team]>=2){m.winner=team;m.status='finished';r.phase='finished';}}}
function nextPeriod(m){const r=m.rules;const limit=r.extra?(r.profile==='official'?RULEBOOK[m.sport].extraSeconds:15):r.periodSeconds;
 if(m.time-r.periodStart<limit)return false;
 const maxPeriods=r.extra?2:r.periods;if(r.period<maxPeriods){r.period++;m.period=r.period;r.periodStart=m.time;if(!r.extra)r.fouls=[0,0];r.halfTimeouts=[0,0];if(m.sport==='football')r.timeoutsUsed=[0,0];if(m.sport!=='basketball5'||r.period===3)turnEnds(m);setupRestart(m,r.period%2,m.sport==='basketball'?'check':'kickoff');notice(m,r.extra?'Segunda parte do prolongamento.':'Intervalo: início da segunda parte.');return true;}
 const tied=m.score[0]===m.score[1];if(m.sport==='basketball5'&&tied){r.period++;r.periodStart=m.time;r.periods=r.period;r.periodSeconds=r.profile==='official'?300:45;m.duration=null;setupRestart(m,r.period%2,'kickoff');notice(m,'Prolongamento de cinco minutos (45s no formato curto).');return true;}if(m.sport==='basketball'&&tied){r.overtimeBase=[...m.score];r.periodStart=m.time;r.phase='live';m.period=2;m.duration=null;setupRestart(m,1,'check');notice(m,'Prolongamento: vence quem marcar primeiro dois pontos adicionais.');return true;}
 if(tied&&r.knockout&&['football','handball'].includes(m.sport)){
  const maxExtra=m.sport==='handball'?2:1;if(r.extraRound<maxExtra){r.extraRound++;r.extra=1;r.period=1;r.periodStart=m.time;m.period=r.periods+r.extraRound*2-1;m.duration=null;setupRestart(m,0,'kickoff');notice(m,'Empate: prolongamento em duas partes.');return true;}
  m.shootout={score:[0,0],attempts:[0,0],next:0};r.phase='shootout';startPenalty(m,0,m.sport==='football'?'6m':'7m');r.penalty.shootout=true;notice(m,'Desempate por lançamentos: cinco por equipa e morte súbita se necessário.');return true;
 }
 m.status='finished';m.winner=tied?null:m.score[0]>m.score[1]?0:1;r.phase='finished';notice(m,'Fim do tempo regulamentar.');return true;
}
function penaltyTick(m,dt,callbacks){const r=m.rules,k=r.penalty,p=m.players.find(p=>p.id===k.taker),i=m.inputs[p?.id];if(!p){r.penalty=null;setupRestart(m,1-k.team,m.sport==='basketball'?'check':'goalkeeper');return;}
 k.elapsed+=dt;
 if(k.stage==='aim'){
  if((p.human&&i?.action==='shoot')||(!p.human&&k.elapsed>.8)||k.elapsed>8){if(i)i.action=null;const aim=i?.aimY??30,power=i?.power??.6;const spread=(random(m)-.5)*(1-p.skill/130)*5;k.aimY=cap(aim+spread,0,60);k.power=power;k.stage='flight';k.elapsed=0;p.stats.attempts++;m.ball.owner=null;m.ball.lastPlayer=p.id;m.ball.lastTeam=p.team;}
  return;
 }
 const t=Math.min(1,k.elapsed/.85),gx=goalX(m,k.team);m.ball.x=k.x+(gx-k.x)*t;m.ball.y=30+(k.aimY-30)*t;m.ball.z=Math.sin(t*Math.PI)*(k.kind==='free-throw'?5:1.3);
 if(t<1)return;
 const keeper=eligible(m,1-k.team).find(q=>q.index===0),inside=k.aimY>23&&k.aimY<37;const saved=keeper&&k.kind!=='free-throw'&&Math.abs(k.aimY-(30+(random(m)-.5)*10))<1.4+keeper.skill*.012;
 const scored=k.kind==='free-throw'?Math.abs(k.aimY-30)<3.1&&k.power>=.3&&k.power<=.9:inside&&!saved&&k.power>.25;
 if(k.shootout){const s=m.shootout;s.used??=[[],[]];s.used[k.team].push(p.id);s.attempts[k.team]++;if(scored){s.score[k.team]++;emitSportSound(m,'score');emitSportSound(m,'net');}notice(m,`${scored?'Convertido':'Falhado'} · desempate ${s.score.join('–')}.`);const remaining=[Math.max(0,5-s.attempts[0]),Math.max(0,5-s.attempts[1])];const decided=s.score[0]>s.score[1]+remaining[1]||s.score[1]>s.score[0]+remaining[0]||(s.attempts[0]>=5&&s.attempts[0]===s.attempts[1]&&s.score[0]!==s.score[1]);if(decided){m.winner=s.score[0]>s.score[1]?0:1;m.status='finished';r.phase='finished';r.penalty=null;return;}const team=1-k.team;startPenalty(m,team,m.sport==='football'?'6m':'7m');r.penalty.shootout=true;return;}
 if(scored){callbacks.award(k.team,1,true);k.scored++;notice(m,'Tentativa convertida.');}else notice(m,saved?'Defesa do guarda-redes.':'Tentativa falhada.');
 if(m.status!=='playing'){r.penalty=null;return;}k.left--;if(k.left>0){k.stage='aim';k.elapsed=0;m.ball.owner=p.id;m.ball.x=k.x;m.ball.y=30;return;}
 const retain=k.retain,team=k.team;r.penalty=null;r.phase='live';if(m.sport.startsWith('basketball')&&!scored&&!retain){Object.assign(m.ball,{owner:null,x:gx+(gx>50?-3:3),y:k.aimY,z:2,vx:gx>50?-4:4,vy:0,vz:1,shot:false});m.possTime=0;r.shotReleased=false;return;}setupRestart(m,retain?team:1-team,m.sport==='basketball5'?'throwin':m.sport==='basketball'?'check':scored?'kickoff':'goalkeeper');
}
// Devolve false quando apenas a arbitragem deve avançar (bola parada / lances livres).
export function rulesTick(m,dt,callbacks){const r=m.rules;if(!r||m.mode==='training')return true;r.wallTime+=dt;restoreExclusions(m);if(m.sport==='football'){for(const team of [0,1])if(eligible(m,team).length<3){m.status='finished';m.winner=1-team;r.phase='finished';notice(m,'Jogo terminado: menos de três atletas elegíveis.');return false;}}
 if(r.phase==='timeout'){r.timeout.left-=dt;if(r.timeout.left<=0){const resume=r.timeout.resume;const team=r.timeout.team;r.timeout=null;if(resume)setupRestart(m,resume.team,resume.kind,resume);else setupRestart(m,team,m.sport==='basketball'?'check':'free',m.ball);}return false;}
 if(r.phase==='penalty'||r.penalty){penaltyTick(m,dt,callbacks);return false;}
 if(r.phase==='restart'){
  if(m.pause>0){m.pause=Math.max(0,m.pause-dt);return false;}const k=r.restart,p=m.players.find(p=>p.id===k.taker),i=m.inputs[k.taker];k.elapsed+=dt;
  if(!p||!p.active){setupRestart(m,k.team,k.kind,k);return false;}
  p.x=k.x;p.y=k.y;m.ball.x=k.x;m.ball.y=k.y;m.ball.owner=p.id;
  const action=i?.action;if((p.human&&['pass','shoot'].includes(action))||(!p.human&&k.elapsed>.65)){
   const selected=p.human?action:k.kind==='serve'?'shoot':'pass';if(i)i.action=null;callbacks.launch(p,selected,i);return false;
  }
  if(k.elapsed>k.limit){if(m.sport==='volleyball')awardRally(m,1-k.team,'Serviço não executado em oito segundos.');else{setupRestart(m,1-k.team,m.sport==='basketball'?'check':m.sport==='football'?'indirect':'free',k);notice(m,'Tempo de reposição excedido.');}}return false;
 }
 if(m.sport!=='volleyball'&&!r.overtimeBase&&nextPeriod(m))return false;
 if(m.sport.startsWith('basketball')){for(const p of eligible(m,r.possessionTeam)){if(Math.abs(p.x-goalX(m,p.team))<11&&Math.abs(p.y-30)<10)p.paintTime=(p.paintTime??0)+dt;else p.paintTime=0;if(p.paintTime>3){setupRestart(m,1-p.team,'check');notice(m,'Três segundos ofensivos na área restrita.');return false;}}if(m.possTime>RULEBOOK[m.sport].shotSeconds&&(!r.shotReleased||m.ball.z<=.1)){setupRestart(m,1-(r.possessionTeam??0),'check');notice(m,`Violação dos ${RULEBOOK[m.sport].shotSeconds} segundos.`);return false;}}
 if(m.sport==='handball'){r.attackAge+=dt;if(r.attackAge>18&&!r.passive){r.passive=true;r.passivePasses=0;notice(m,'Braço levantado: aviso de jogo passivo, quatro passes para rematar.');}}
 return true;
}
export function ruleSummary(m){const r=m.rules;if(!r)return null;return {profile:r.profile,label:r.label,phase:r.phase,period:r.period,extra:r.extra,periodSeconds:r.periodSeconds,periodElapsed:m.time-r.periodStart,fouls:r.fouls,totalFouls:r.totalFouls,timeoutsUsed:r.timeoutsUsed,substitutions:r.substitutions,setNumber:r.setNumber,setScores:r.setScores,setsToWin:r.setsToWin,setTarget:(m.sets[0]+m.sets[1]===(r.setsToWin-1)*2)?r.decidingPoints:r.setPoints,restart:r.restart,penalty:r.penalty,timeout:r.timeout,exclusions:r.exclusions.filter(e=>!e.restored),passive:r.passive,passivePasses:r.passivePasses,cleared:r.cleared,shotClock:Math.max(0,(RULEBOOK[m.sport].shotSeconds??12)-m.possTime),overtime:!!r.overtimeBase,attackEnds:m.attackEnds};}

export function forfeitMatch(m,team,reason='Abandono da partida oficial'){if(m.status!=='playing')return;m.status='finished';m.winner=1-team;m.forfeit={team,reason};if(m.sport==='volleyball'){m.sets[team]=0;m.sets[1-team]=m.rules.setsToWin;}else{m.score[team]=0;m.score[1-team]=Math.max(m.score[1-team],m.sport==='basketball'?21:3);}m.rules.phase='finished';notice(m,reason+' · derrota administrativa.');}
