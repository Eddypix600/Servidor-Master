export function taxiStop(city:string,p:{x:number;z:number}):any;export function taxiRoute(city:string,from:any,to:any):any;export function createTaxiTrip(city:string,p:{x:number;z:number},destination:{x:number;z:number},id:string):any;export function boardTaxi(t:any,p:{x:number;z:number},money:number):number;export function stepTaxiTrip(t:any,dt:number,seconds:number,obstacles?:{x:number;z:number}[]):void;
export function cancelTaxi(t:any):any;
export function exitTaxi(t:any,at?:{x:number;z:number}):any;
export function taxiProgress(t:any):number;
export function taxiEta(t:any):number;
export function taxiStatus(t:any):any;
export function isActive(t:any):boolean;
