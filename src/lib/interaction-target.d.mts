export function pickInteractionTarget<T extends {kind:string}>(candidates:Array<{target:T;distance:number;area?:number}>):T|null;
