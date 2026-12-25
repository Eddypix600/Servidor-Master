/** One independent design per physical property. `home` is only the active compatibility alias. */
const clone=v=>JSON.parse(JSON.stringify(v));
export function initializePropertyHomes(save,{create,starterId,hasOwned=false}){
 if(save.propertyHomesVersion===1&&save.homes&&typeof save.homes==='object')return;
 save.homes=save.homes&&typeof save.homes==='object'&&!Array.isArray(save.homes)?save.homes:{};
 if(save.home){if(hasOwned){save.legacyHome??=clone(save.home);}else if(!save.homes[starterId])save.homes[starterId]=clone(save.home);}
 save.propertyHomesVersion=1;save.activeHomeId=null;
}
export function selectPropertyHome(save,id,create){if(typeof id!=='string'||!id)throw Error('Identifica a casa física antes de entrar.');save.homes??={};if(!save.homes[id])save.homes[id]=clone(create());save.activeHomeId=id;save.home=save.homes[id];return save.home;}
export function updatePropertyHome(save,id,home){if(!id||save.activeHomeId!==id||!save.homes?.[id])throw Error('Esta decoração não pertence à casa aberta.');save.homes[id]=home;save.home=home;}
export function recoverLegacyHome(save,id){if(!save.legacyHome||save.legacyHomeImportedTo)throw Error('Não há decoração antiga por recuperar.');if(save.activeHomeId!==id||!save.homes?.[id])throw Error('Entra primeiro na casa de destino.');save.homes[id]=clone(save.legacyHome);save.home=save.homes[id];save.legacyHomeImportedTo=id;return save.home;}
export function propertyEntryError(target,{city,x,z,ownedIds}){if(!target)return'Casa desconhecida.';if(target.city!==city)return'Esta casa fica noutra cidade.';if(target.owned&&!ownedIds.includes(target.id))return'Esta casa não te pertence.';if(!Number.isFinite(x)||!Number.isFinite(z)||Math.hypot(x-target.x,z-target.z)>(target.radius??7))return'Aproxima-te da entrada desta casa.';return null;}
