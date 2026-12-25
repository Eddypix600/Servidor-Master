export type SoundSettings={master:number;music:number;ambience:number;effects:number;crowd:number;voices:number;muted:boolean;footsteps:boolean};
export const SOUND_DEFAULTS:Readonly<SoundSettings>;
export const CITY_SOUND:Readonly<Record<string,{title:string;description:string}>>;
export function normalizeSound(raw?:unknown):SoundSettings;
export function soundMix(p:unknown,state?:{call?:boolean;scene?:string;night?:number;active?:boolean}):{master:number;music:number;ambience:number;effects:number;crowd:number;voices:number};
