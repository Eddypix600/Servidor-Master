export type SportSoundKind='hit'|'bounce'|'net'|'rim'|'post'|'floor'|'score'|'whistle';
export const SPORT_SOUND_KINDS:Set<string>;
export function emitSportSound(m:any,kind:SportSoundKind):void;
export function pendingSportSounds(events:any,cursor:number|null):{cursor:number;events:{seq:number;kind:SportSoundKind}[]};
export const CROWD_STYLES:Readonly<Record<string,{tone:number;claps:number[];length:number}>>;
