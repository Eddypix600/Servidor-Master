export type PhoneState={model:string;voice:number;data:number;wifiUntil:number;contacts:{id:string;name:string}[];notes:string;theme:string;history:{text:string;at:number}[];/** 9.2.2 — telefones comprados (o modelo em uso é sempre um deles). */owned?:string[];};
export const PHONES:{id:string;name:string;price:number;tier:number;description:string}[];
export const PACKS:{id:string;name:string;price:number;voice:number;data:number}[];
export function newPhone():PhoneState;
export function phoneOf(v:unknown):PhoneState;
export function modelOf(p:PhoneState):typeof PHONES[number];
export function purchase(p:PhoneState,kind:string,id:string,funds:number,atShop:boolean,now?:number):{phone:PhoneState;cost:number};
export function useData(p:PhoneState,n:number,home:boolean,now?:number):void;
/** 9.2.2 — passar a usar um telefone que já é teu. */
export function useDevice(p:PhoneState,id:string):PhoneState;
