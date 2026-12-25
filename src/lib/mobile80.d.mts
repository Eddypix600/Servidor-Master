export const APP80:any[];export const GOODS80:any[];export const CAPACITY80:Record<string,number>;export const NETWORK80:any[];export function used80(a:any):number;export function account80(db:any,id:string):any;export function command80(db:any,id:string,action:string,b:any,ctx?:any):any;export function view80(a:any):any;export function tick80(a:any,now:number):void;

export function mobileDataCost80(a:any,action:string,b:any):number;

export function coverage80(operator:string,x?:number,z?:number,indoors?:boolean):number;
export function depositWypress(db:any,id:string,amount:number,o?:{now?:number;atBank?:boolean}):any;
export function withdrawWypress(db:any,id:string,amount:number,o?:{now?:number;atBank?:boolean;model?:string}):{balance:number;fee:number;net:number};
export function wynpressPurchase(db:any,id:string,price:number,label?:string,o?:{now?:number}):{paid:number;saved:number;balance:number};
export function linkWypress(db:any,id:string,o:{code:string;tier:string;cardIssuedAt?:number;model?:string},now?:number):any;
export function resolveWypress(db:any,fromId:string,b?:any,peers?:string[]):any;
export function deliverWypress(db:any,toId:string,receipt:any,now?:number):any;
export function deliverQueued(db:any,id:string,a:any,now?:number):any;
export function ensureWypress(db:any,id:string,a?:any):any;
