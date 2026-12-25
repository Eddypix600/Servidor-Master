export const HOME_CELL:number;export const HOME_EXTRAS:{id:string;name:string;icon:string;price:number;category:string;comfort:number}[];
export function homeSpec(id:string):{w:number;d:number;h:number;layer:string};export function homeDims(expansion?:number):{cols:number;rows:number};export function homePosition(p:any,expansion?:number):{x:number;z:number};export function homeEdges(design:any):any[];export function wallBoxes(design:any):any[];export function sanitizePlan(raw:any,expansion?:number):any;export function planReachable(plan:any,expansion?:number):boolean;export const HOME_PLANS:{id:string;name:string;price:number;description:string}[];export function presetPlan(id:string,expansion?:number):any;export function placementError(design:any,p:any):string|null;export function placeFromInventory(home:any,itemId:string,position:any):any;export function storeHomeItem(home:any,uid:string):any;export function renderHomeItems(home:any):any[];
export function sanitizeSpatialPlacement(p:any,expansion?:number):any;
export function homeBounds(p:any,design:any):{x:number;z:number;w:number;d:number};
export function snapRotation(deg:number,step?:number):number;
export const ROTATION_STEP:number;
export function moveHomeItem(design:any,uid:string,x:number,z:number,rotation?:number):{home:any;error:string|null};
export function rotateHomeItem(design:any,uid:string,rotation:number):{home:any;error:string|null};
export function homeLayoutValue(design:any,priceOf:(id:string)=>number):{placed:number;stored:number};
export function autoArrange(design:any,itemIds?:string[]):{home:any;left:string[]};
export function placeItemAnywhere(home:any,itemId:string,x:number,z:number,rotation?:number):any;
export function storeAllHomeItems(design:any):{home:any;stored:number};

export function homeModelKey(id:string):string;
export function upgradeLegacyHome(home:any):any;
