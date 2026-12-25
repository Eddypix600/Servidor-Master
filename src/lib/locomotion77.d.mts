export function turnTowards(current:number,target:number,dt:number,rate?:number):number;
export function steerStep(input:{id:string;x:number;z:number;gx:number;gz:number;speed:number;dt:number;bodies?:{id?:string;x:number;z:number}[];free?:(x:number,z:number)=>boolean;memory?:{hold?:number;side?:number}}):{x:number;z:number;moving:boolean};
