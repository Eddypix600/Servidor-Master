export function initializePropertyHomes(save:any,options:{create:()=>any;starterId:string;hasOwned?:boolean}):void;
export function selectPropertyHome(save:any,id:string,create:()=>any):any;
export function updatePropertyHome(save:any,id:string,home:any):void;
export function recoverLegacyHome(save:any,id:string):any;
export function propertyEntryError(target:any,context:{city:string;x:number;z:number;ownedIds:string[]}):string|null;
