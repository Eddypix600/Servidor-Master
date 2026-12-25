export type SignalColor='green'|'amber'|'red';
export function signalPhase(seconds:number):{h:SignalColor;v:SignalColor;pedestrian:boolean;remaining:number};
export function signalAxis(t:number):'h'|'v'|null;
export function stopOffset(car:any,cross:number):number;
export function trafficCenter(c:any):{x:number;z:number};
export function stepRoadCars(cars:any[],dt:number,obstacles?:{x:number;z:number;hx:number;hz:number;pedestrian?:boolean}[],seconds?:number):void;

export function trafficHeading(c:any):number;
export function feiraGap(cityId:string,dir:string,at:number):[number,number]|undefined;
