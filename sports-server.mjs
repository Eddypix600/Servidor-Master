import {calendar82,tickCalendar82,calendarView82} from './sports-calendar82.mjs';
import {ensureLeague85,weeklyPayroll85,missedGames85,ensureCup85,cupNextFixture85,cupRecord85,CUP_DEFS,CUP_MIN_DIV,DIVISIONS,divisionName85,FRIENDLY_COST,SEASON_BREAK_DAYS} from './src/lib/sports-league85.mjs';
import {canLearn,learnTactic,setActiveTactic,ensureResearch} from './src/lib/sports-tactics85.mjs';
import {promises as fs,readFileSync} from 'node:fs';import path from 'node:path';import {randomUUID} from 'node:crypto';
import {SPORTS,CLUBS,sportsOf,careerOf,recoverCareer,trainingGate,finishTraining,tryout,selection,newTournament,finishCareerMatch,createMatch,setInput,stepMatch,publicMatch,clamp,requestTimeout,requestSubstitution,forfeitMatch} from './src/lib/sports-core.mjs';
import {startCareer85,transferFee85,doTransfer85,enrollCopa85} from './src/lib/sports-career9d.mjs';
const CLUB_POS=JSON.parse(readFileSync(new URL('./src/lib/sports-clubs.json',import.meta.url),'utf8'));
export function createSportsService({now=()=>Date.now(),getClock=null,publish=null}={}){
 const worlds=new Map(),rooms=new Map();let chain=Promise.resolve();
 async function world(ctx){let w=worlds.get(ctx.dir);if(w)return w;let data;try{data=JSON.parse(await fs.readFile(path.join(ctx.dir,'sports.json'),'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;data={accounts:{}};}w={data,dir:ctx.dir,world:ctx.me.world,clock:{day:ctx.day,minute:ctx.minute},dirty:false,lastWrite:now()};for(const c of Object.values(data.calendars82??{})){delete c.publishing;delete c.audience;}worlds.set(ctx.dir,w);return w;}
 const account=(w,id)=>w.data.accounts[id]??=( {careers:sportsOf(null),effects:[]} );
 const effect=(a,e)=>{a.effects.push({id:randomUUID(),...e});a.effects=a.effects.slice(-200);};
 function flush(w){const task=(w.chain??Promise.resolve()).catch(()=>{}).then(async()=>{if(!w.dirty)return;const text=JSON.stringify(w.data);w.dirty=false;try{await fs.mkdir(w.dir,{recursive:true});const file=path.join(w.dir,'sports.json');await fs.writeFile(file+'.tmp',text);await fs.rename(file+'.tmp',file);w.lastWrite=now();}catch(e){w.dirty=true;throw e;}});w.chain=task;return task;}

 function finish(room){if(room.applied)return;room.applied=true;room.finishedAt=now();for(const [id,meta] of Object.entries(room.participants)){const a=account(room.w,id),c=a.careers[room.match.sport],h=room.match.players.find(p=>p.id===id);if(!h)continue;if(room.match.tutorial){c.feedback=room.match.tutorial.completed?'Tutorial concluído. Podes avançar para os treinos avaliados.':'Tutorial interrompido.';room.w.dirty=true;continue;}if(room.match.mode==='training'){
    // Condições verificadas ao começar: concluir não pode ser recusado porque o relógio passou das 20h.
    const ctx={...meta.context,minute:12*60,energy:100,health:100};const savedCooldown=c.cooldownUntil;c.cooldownUntil=0;
    try{const result=finishTraining(c,h.stats,meta.focus,ctx,now());effect(a,{energy:-result.energyCost,health:0,money:0,text:c.feedback});}catch(e){c.cooldownUntil=savedCooldown;c.feedback=e.message;}
   }else{finishCareerMatch(c,room.match,room.city,id);if(room.match.forfeit)c.feedback='Derrota administrativa por abandono. A jornada fica registada.';const payout=Math.max(0,Math.floor(c.pendingPayout??0));c.pendingPayout=0;effect(a,{energy:-Math.max(5,13-c.endurance*.04),health:0,money:payout,text:c.feedback});}
   room.w.dirty=true;
  }}
 function tick(dt=.05){for(const w of worlds.values()){const clock=getClock?.(w.world)??w.clock;for(const city of Object.keys(w.data.calendars82??{}))tickCalendar82(w,city,clock.day,clock.minute,dt,{rooms,now});for(const c of Object.values(w.data.calendars82??{})){if(publish&&c.outbox.length&&!c.publishing){c.publishing=true;const post=c.outbox[0];Promise.resolve(publish(w.dir,post)).then(()=>{c.outbox.shift();w.dirty=true;}).catch(()=>{}).finally(()=>{delete c.publishing;});}}}
for(const [id,room] of rooms){if(room.scheduled&&!room.activated){const clk=getClock?.(room.world)??room.w.clock??{day:0,minute:0};const due=clk.day>room.day||(clk.day===room.day&&clk.minute>=room.minute);
    if(due){const present=Object.entries(room.participants).filter(([,mt])=>now()-mt.seen<=60000).map(([pid])=>pid);
     const hostIn=present.includes(room.host),oppIn=room.opponentId?present.includes(room.opponentId):present.length>=2;
     const award=(who,lose)=>{const acc=account(room.w,who),cc=acc.careers[room.match.sport];cc.popularity=Math.max(0,Math.min(100,(cc.popularity??0)+(lose?-3:2)));cc.elo=Math.max(100,(cc.elo??1000)+(lose?-15:15));if(!lose)cc.pendingPayout=(cc.pendingPayout??0)+150;cc.feedback=lose?'Falaste ao desafio marcado: -3 popularidade e -15 ELO.':'Vitória por W.O.: o adversário não apareceu ao desafio marcado.';room.w.dirty=true;};
     if(present.length>=2&&hostIn&&oppIn){room.activated=true;room.match.status='playing';}
     else if(room.opponentId&&hostIn&&!oppIn){award(room.host,false);try{award(room.opponentId,true);}catch{}rooms.delete(id);continue;}
     else if(room.opponentId&&!hostIn&&oppIn){award(room.opponentId,false);try{award(room.host,true);}catch{}rooms.delete(id);continue;}
     else if(!hostIn){rooms.delete(id);continue;}
     else{continue;}}
    if(room.finishedAt&&now()-room.finishedAt>180000)rooms.delete(id);continue;}
   if(room.finishedAt&&now()-room.finishedAt>180000){rooms.delete(id);continue;}
   if(room.match.status==='playing'){for(const [pid,meta] of Object.entries(room.participants)){if(now()-meta.seen>20000){const h=room.match.players.find(p=>p.id===pid);if(h&&room.match.official&&room.match.status==='playing'){forfeitMatch(room.match,h.team,'Desconexão prolongada');finish(room);}if(h){h.human=false;h.id='bot:'+pid;}meta.disconnected=true;}}
    if(Object.values(room.participants).every(p=>p.disconnected)&&(room.match.mode==='training'||room.match.tutorial)){room.match.status='abandoned';room.finishedAt=now();room.applied=true;continue;}
    stepMatch(room.match,dt);if(room.match.status==='finished')finish(room);}
   else if(room.finishedAt&&now()-room.finishedAt>180000){rooms.delete(id);}}
  for(const w of worlds.values())if(w.dirty&&now()-w.lastWrite>5000){void flush(w).catch(()=>{});}
 }
async function handle(ctx,b){const w=await world(ctx);const {me,day,minute}=ctx;w.clock={day,minute};calendar82(w,me.city??'caos',day);const a=account(w,me.id);a.careers=sportsOf(a.careers);const sport=SPORTS[b.sport]?b.sport:'football';const c=a.careers[sport];const context={day,minute,energy:Number(b.energy??100),health:Number(b.health??100)};recoverCareer(c,day,minute);ensureLeague85(c,sport,{city:me.city??'caos',day});
  // 9.9.9m — folha salarial semanal (q7/q18/q23) + faltas/W.O. (q49–q52) + lembretes (q55) em TODAS as carreiras
  for(const k of Object.keys(a.careers)){const cc=a.careers[k];weeklyPayroll85(cc,day);const missed=missedGames85(cc,k,{day,city:me.city??'caos',myName:CLUBS[me.city]?.name??'Teu clube'});if(missed.fines>0)effect(a,{energy:0,health:0,money:-missed.fines,text:missed.messages[0]??'Multa por falta à partida oficial.'});else if(missed.messages.length)cc.feedback=missed.messages[0];
   const league=cc.league;if(league&&!league.finished){const diff=(league.nextDay??day)-day;if(diff<=1){const nk=k+':l'+league.round;if(cc.notifyKey!==nk){cc.notifyKey=nk;const cal=calendar82(w,me.city??'caos',day);const nf=league.fixtures.find(f=>f.round===league.round&&(f.home==='mine'||f.away==='mine'));const opp=league.teams.find(t=>t.id===(nf?.home==='mine'?nf.away:nf.home))?.name??'o rival';cal.outbox.push({id:'notif:'+nk,text:diff===0?'⚽ PARTIDA HOJE · jornada '+(league.round+1)+' · '+divisionName85(league.division)+' · contra '+opp+' — vai ao clube antes do fim do dia ou tomas W.O. com multa!':'⚽ Partida AMANHÃ · jornada '+(league.round+1)+' · '+divisionName85(league.division)+' · contra '+opp+'. Marca no calendário!'});}}}
   const cups=cc.cups??{};for(const kind of Object.keys(CUP_DEFS)){const cup=cups[kind];if(!cup||cup.finished)continue;const f=cupNextFixture85(cup);if(f&&!f.isBye&&!f.played){const diff=f.day-day;if(diff<=1){const nk2=k+':'+kind+':'+cup.stage;if(cc.notifyKey!==nk2){cc.notifyKey=nk2;const cal=calendar82(w,me.city??'caos',day);cal.outbox.push({id:'notif:'+nk2,text:(diff===0?'🏆 HOJE: ':'🏆 Amanhã: ')+CUP_DEFS[kind].name+' · '+f.round.toUpperCase()+' · contra '+(f.opponent??'—')+' (dia '+f.day+').'});}}}}
   if(cc.supercup&&!cc.supercup.finished){const diff=cc.supercup.day-day;if(diff<=1){const nk3=k+':supercup';if(cc.notifyKey!==nk3){cc.notifyKey=nk3;const cal=calendar82(w,me.city??'caos',day);cal.outbox.push({id:'notif:'+nk3,text:(diff===0?'🏁 HOJE: Supertaça contra ':'🏁 Amanhã: Supertaça contra ')+cc.supercup.opponent+' (dia '+cc.supercup.day+').'});}}}
   w.dirty=true;}
  const action=String(b.type).slice(7);const atClub=CLUB_POS.some(pos=>pos.city===(me.city??'caos')&&Math.abs(me.x-pos.x)<pos.w/2+9&&Math.abs(me.z-pos.z)<pos.d/2+9);
  let room=b.room?rooms.get(b.room):null;if(room&&room.world!==me.world)throw Error('Esta partida pertence a outro servidor.');if(room&&room.city!==(me.city??'caos')&&!room.scheduled)throw Error('Esta partida pertence a outra cidade.');if((room?.match.mode==='training'||room?.match.tutorial)&&!room.participants[me.id])throw Error('Só o atleta tem acesso a este treino privado.');
  if(action!=='profile'&&!atClub)throw Error('Entra num clube ou estádio para usar os serviços desportivos.');
  me.lastSeen=now();
  let cost=0,costTx=null,challengeInfo=null;
  if(action==='tryout'){tryout(c,me.city,context);w.dirty=true;}
  if(action==='startcareer'){const r=startCareer85(c,{club:String(b.club??me.city??'caos'),division:Math.max(1,Math.min(DIVISIONS,Number(b.division??7)||7)),city:me.city??'caos'});if(!r.ok)throw Error(r.why);w.dirty=true;}
  if(action==='transfer'){const fee=transferFee85(c);const money=Number(b.money??-1);if(money>=0&&money<fee)throw Error('Dinheiro insuficiente para a taxa de transferência ($'+fee+').');const res=doTransfer85(c,{club:String(b.club??''),division:b.division==null?null:Number(b.division),city:me.city??'caos',day,fee});cost=res.fee;costTx=randomUUID();w.dirty=true;}
  if(action==='enrolCopa'){enrollCopa85(c,{city:me.city??'caos',day});w.dirty=true;}
  if(action==='enrolCup'){ensureCup85(c,String(b.kind??'tacaBairro'),{day,city:me.city??'caos'});w.dirty=true;}
  if(action==='selection'){const r=selection(c,me.city,context);c.selected=r.role;c.feedback=r.reason;w.dirty=true;}
  if(action==='tactic'){
   ensureResearch(c);
   if(b.op==='learn'){const check=canLearn(c,sport,String(b.id??''));if(!check.ok)throw Error(check.why??'Ainda não podes aprender esta tática.');learnTactic(c,sport,String(b.id));c.feedback=`Tática aprendida: ${b.id}.`;}
   else if(b.op==='set'){setActiveTactic(c,sport,b.id?String(b.id):null);c.feedback=b.id?'Tática aplicada ao próximo jogo.':'Voltaste ao plano base.';}
   else throw Error('Ação de tática inválida.');w.dirty=true;
  }
  if(action==='enrol'){const r=selection(c,me.city,context);if(!['bench','starter'].includes(r.role)||c.sessions<8)throw Error('A Taça exige convocatória e pelo menos 8 sessões. Pede a avaliação ao treinador.');if(c.tournament&&!c.tournament.finished)throw Error('Já estás inscrito numa Taça.');c.tournament=newTournament(day);c.feedback='Inscrito na Taça dos Bairros: três jornadas, classificação por pontos e diferença de marcador.';w.dirty=true;}
  if(action==='start'){
   if([...rooms.values()].some(r=>r.match.status==='playing'&&r.participants[me.id]&&!r.participants[me.id].disconnected))throw Error('Já estás numa atividade. Termina ou abandona primeiro.');
   const mode=['training','official','friendly'].includes(b.mode)?b.mode:'friendly';let role='starter',competition=null;
   if(mode==='training'){const occupied=[...rooms.values()].some(r=>r.world===me.world&&r.city===me.city&&r.match.sport===sport&&r.match.mode==='training'&&(r.match.status==='playing'||(r.finishedAt&&now()-r.finishedAt<10000)));if(occupied)throw Error('O treinador está com outro atleta ou a preparar a próxima sessão. Espera um pouco.');const why=b.tutorial?null:trainingGate(c,context,now());if(why)throw Error(why);}else if(mode==='official'){const r=selection(c,me.city,context);if(!['bench','starter'].includes(r.role))throw Error(r.reason);let comp=['league','playoff','supercup','tacaBairro','tacaRegional','copa','taca'].includes(b.competition)?b.competition:'league';if(comp==='taca')comp='tacaBairro';
   if(comp==='league'){if(!c.league||c.league.finished){const po=c.league?.playoff;throw Error(po?.pending&&!po.done?'A época fechou — tens um PLAYOFF de promoção para jogar (dia '+po.day+').':'A época está fechada. A próxima começa no dia '+(c.league?.nextSeasonDay??day)+' após a pausa de '+(SEASON_BREAK_DAYS??7)+' dias.');}if(day<(c.league.nextDay??day))throw Error('A próxima jornada é no dia '+c.league.nextDay);}
   else if(comp==='playoff'){const po=c.league?.playoff;if(!po||!po.pending||po.done)throw Error('Não tens playoff pendente.');if(day<po.day)throw Error('O playoff é no dia '+po.day+'.');if(day>po.day+2)throw Error('O prazo do playoff (dia '+(po.day+2)+') passou — perdeste a subida.');}
   else if(comp==='supercup'){if(!c.supercup||c.supercup.finished)throw Error('Não tens Supertaça pendente.');if(day<c.supercup.day)throw Error('A Supertaça é no dia '+c.supercup.day+'.');}
   else{const kind=comp;if(!CUP_DEFS[kind])throw Error('Competição inválida.');const cup=c.cups?.[kind];if(!cup||cup.finished)throw Error('Inscreve-te na '+CUP_DEFS[kind].name+' primeiro (só da '+divisionName85(CUP_MIN_DIV)+' para cima).');const f=cupNextFixture85(cup);if(!f||f.isBye)throw Error('Sem jogo teu nesta ronda da '+CUP_DEFS[kind].name+'.');if(day<f.day)throw Error('O jogo da '+CUP_DEFS[kind].name+' é no dia '+f.day+'.');if(day>f.day+1){const res=cupRecord85(cup,{score:[0,3],forfeit:true});w.dirty=true;throw Error('W.O.: não apareceu no dia '+f.day+' (0–3). '+(res.message??''));}}
   competition=comp;role=r.role;}
   if(mode!=='training'&&[...rooms.values()].some(r=>r.world===me.world&&r.city===me.city&&r.match.sport===sport&&r.match.status==='playing'&&r.match.mode!=='training'&&!r.scheduled))throw Error('Já há uma partida desta modalidade. Entra nela ou acompanha na bancada.');
   // 9.9.9m — amigável: custa $100 (q45) e a divisão do rival NPC define a dificuldade da IA (q43)
   let friendlyDiv=null;
   if(mode==='friendly'&&!b.pvp){const moneyAvail=Number(b.money??-1);if(moneyAvail>=0&&moneyAvail<FRIENDLY_COST)throw Error('Uma amigável custa $'+FRIENDLY_COST+' de organização (estádio, bolas, pessoal).');friendlyDiv=Math.max(1,Math.min(7,Number(b.oppDiv)||7));cost=FRIENDLY_COST;costTx=randomUUID();}
   const id=randomUUID();const match=createMatch(sport,{id,seed:Math.floor(now()%4294967295),mode,official:mode==='official',competition,humanId:me.id,name:me.name,career:c,role,focus:b.focus,ruleset:b.ruleset,knockout:!!b.knockout,tutorial:!!b.tutorial,difficulty:b.difficulty==null||b.difficulty===''?(friendlyDiv?[5,4,4,3,3,2,1][friendlyDiv-1]:null):Number(b.difficulty),tactic:b.tactic??null});match.gameDay=day;room={id,world:me.world,city:me.city,match,w,participants:{[me.id]:{seen:now(),context,focus:b.focus,hadFinished:!!c.tournament?.finished}},applied:false};rooms.set(id,room);
  }
  if(action==='challenge'){
   const opp=String(b.opponent??'');const whenDay=Math.max(day,Number(b.day??day));const whenMinute=Number(b.minute??1080);
   const id=randomUUID();const oppElo=opp?1000:null;cost=FRIENDLY_COST;costTx=randomUUID(); // 9.9.9m: desafio marcado também é amigável (q45)
   const m=createMatch(sport,{id,seed:Math.floor(now()%4294967295),mode:'friendly',humanId:me.id,name:me.name,career:c,role:'starter',pvp:true,pvpOpponentElo:oppElo});
   m.gameDay=whenDay;m.pvp=true;m.status='waiting';
   rooms.set(id,{id,world:me.world,city:me.city,match:m,w,participants:{[me.id]:{seen:now(),context,focus:null}},spectators:{},applied:false,scheduled:true,activated:false,day:whenDay,minute:whenMinute,host:me.id,opponentId:opp||null,pvp:true});
   w.dirty=true;room=rooms.get(id);challengeInfo={id,day:whenDay,minute:whenMinute};
  }
  if(action==='join'){
   if(!room||room.match.mode!=='friendly'||(room.match.status!=='playing'&&!room.scheduled))throw Error('Só podes entrar num jogo amigável em curso ou num desafio marcado.');
   if(room.scheduled&&room.opponentId&&room.opponentId!==me.id)throw Error('Este desafio é para outro jogador.');
   if(room.scheduled&&room.host===me.id)throw Error('Já és o anfitrião deste desafio.');if(room.participants[me.id])throw Error('Já participas nesta partida.');if([...rooms.values()].some(r=>r.match.status==='playing'&&r.participants[me.id]&&!r.participants[me.id].disconnected))throw Error('Termina a tua atividade anterior.');let wantTeam;if(room.scheduled){const hostP=room.match.players.find(p=>p.human&&p.id===room.host);const hostTeam=hostP?.team??0;wantTeam=b.team==='same'?hostTeam:1-hostTeam;}const blue=room.match.players.filter(p=>p.human&&p.team===0).length,red=room.match.players.filter(p=>p.human&&p.team===1).length;const slots=room.match.players.filter(p=>!p.human&&p.active&&!p.red&&p.team===(room.scheduled?wantTeam:(blue<=red?0:1)));const slot=slots.find(p=>!['football','handball'].includes(room.match.sport)||p.index!==0)??slots[0];if(!slot)throw Error('Equipa cheia.');Object.assign(slot,{id:me.id,human:true,name:me.name,skill:c.technique,endurance:c.endurance,speed:c.speed,teamTrust:c.teamTrust??12,stamina:clamp(100-c.fatigue*.5)});room.participants[me.id]={seen:now(),context,focus:null};
  }
  if(action==='timeout'||action==='substitute'){if(!room?.participants[me.id]||room.participants[me.id].disconnected)throw Error('Só um atleta da partida pode gerir a equipa.');if(action==='timeout')requestTimeout(room.match,me.id);else requestSubstitution(room.match,me.id,String(b.outId??''),String(b.inId??''));}
  if(action==='input'){if(!room||!room.participants[me.id]||room.participants[me.id].disconnected)throw Error('Não és atleta desta partida.');setInput(room.match,me.id,b.input??{});room.participants[me.id].seen=now();}
  if(action==='leave'){if(room?.spectators)delete room.spectators[me.id];if(room?.match.status==='playing'&&room?.participants[me.id]&&!room.participants[me.id].disconnected){const h=room.match.players.find(p=>p.id===me.id);if(h&&room.match.official){forfeitMatch(room.match,h.team);finish(room);}if(h){h.human=false;h.id='bot:'+me.id;}room.participants[me.id].disconnected=true;if(!room.match.official&&!room.match.tutorial){c.fatigue=clamp(c.fatigue+6);c.feedback='Saíste antes do fim: não ganhaste atributos nem prémio.';}w.dirty=true;}room=null;}
  if(room?.participants[me.id]&&!room.participants[me.id].disconnected)room.participants[me.id].seen=now();
  if(action==='watch'&&(!room||room.match.mode==='training'||room.match.tutorial))throw Error('Escolhe uma partida pública da bancada.');
  if(room?.scheduled&&room.match.status==='finished'&&action==='poll'){const next=[...rooms.values()].find(r=>r.scheduled&&r.world===room.world&&r.city===room.city&&r.match.status==='playing');if(next)room=next;}if(room?.scheduled&&['watch','poll'].includes(action)){room.spectators[me.id]=now();}
  const active=room??[...rooms.values()].find(r=>r.world===me.world&&(r.city===me.city||r.scheduled)&&r.participants[me.id]&&!r.participants[me.id].disconnected&&r.match.status==='playing');
  for(const k of Object.keys(a.careers)){const cc=a.careers[k];const pay=Math.floor(cc.pendingPayout??0);if(pay>0){cc.pendingPayout=0;effect(a,{energy:0,health:0,money:pay,text:'Salário e prémios de '+k+'.'});w.dirty=true;}}
  if(w.dirty&&action!=='input'&&action!=='poll')await flush(w);
  return {ok:true,cost,costTx,challenge:challengeInfo??undefined,calendar82:calendarView82(w,me.city??'caos'),careers:a.careers,effects:a.effects,coachOpen:minute>=480&&minute<1200,day,minute,match:active?publicMatch(active.match):null,room:active?.id??null,rooms:[...rooms.values()].filter(r=>r.world===me.world&&(r.city===me.city||r.scheduled)&&r.match.mode!=='training'&&!r.match.tutorial&&(r.match.status==='playing'||r.scheduled)).map(r=>({id:r.id,sport:r.match.sport,score:r.match.score,time:r.match.time,mode:r.match.mode,scheduled:!!r.scheduled,day:r.day??null,minute:r.minute??null,pvp:!!r.pvp,invite:!!(r.opponentId&&r.opponentId===me.id),humans:r.match.players.filter(p=>p.human).length})),rivals:(ctx.players??[]).filter((pl)=>pl.id!==me.id).map((pl)=>({id:pl.id,name:pl.name})),selection:selection(c,me.city,context)};
 }
 return {request(ctx,b){const run=chain.catch(()=>{}).then(()=>handle(ctx,b));chain=run;return run;},tick,removeWorld:async(dir)=>{await chain.catch(()=>{});const w=worlds.get(dir);for(const [id,r] of rooms)if(r.w===w)rooms.delete(id);if(w?.chain)await w.chain.catch(()=>{});worlds.delete(dir);},flush:async()=>{await chain.catch(()=>{});for(const w of worlds.values())await flush(w);},rooms};
}
