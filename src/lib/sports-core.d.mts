export type Career={club:string|null;sessions:number;endurance:number;technique:number;speed:number;positioning:number;teamwork:number;confidence:number;fatigue:number;form:number;trust:number;teamTrust:number;lossStreak:number;minutes:number;goals:number;assists:number;interceptions:number;lastRecovery:number;lastTrainingDay:number;dailySessions:number;cooldownUntil:number;selected:string|null;feedback:string;history:{at:number;text:string}[];trophy:number;tournament:any;age:number;season:number;division:number;popularity:number;elo:number;seasons:{season:number;division:number;position:number;champion:boolean;points:number}[];pendingPayout:number;clubFunds:number;transfers:number;copa:any;cups:any;suspendedRounds:number;trophies:any[];lastPayDay:number|null;ceremony:any;supercup:any;notifyKey:string|null;veterans:boolean;statsEx:any;league:any};
export type Match=any;
export const SPORTS:Record<string,{name:string;icon:string;team:number;length:number;periods:number;target:number;color:string}>;
export const CLUBS:Record<string,{name:string;coach:string;style:string}>;
export function clamp(v:number,a?:number,b?:number):number;
export function careerOf(v?:Partial<Career>):Career;
export function sportsOf(v:unknown):Record<string,Career>;
export function recoverCareer(c:Career,day:number,minute:number):Career;
export function coachOpen(minute:number):boolean;
export function trainingGate(c:Career,ctx:{day:number;minute:number;energy:number;health:number},now?:number):string|null;
export function finishTraining(c:Career,stats:any,kind:string,context:any,now?:number):{quality:number;energyCost:number};
export function selection(c:Career,city:string,context:any):{role:string;score?:number;reason:string};
export function tryout(c:Career,city:string,context:any):boolean;
export function enduranceFactor(all:unknown):number;
export function newTournament(day:number):any;
export function finishCareerMatch(c:Career,m:Match,city:string,athleteId?:string):void;
export function createMatch(sport:string,options?:any):Match;
export function setInput(m:Match,id:string,input:any):void;
export function stepMatch(m:Match,dt?:number):void;
export function publicMatch(m:Match):Match;

export function requestTimeout(m:Match,actorId:string):void;
export function requestSubstitution(m:Match,actorId:string,outId:string,inId:string):boolean;

export function forfeitMatch(m:Match,team:number,reason?:string):void;
