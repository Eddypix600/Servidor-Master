/** A single ownership ledger prevents a resident being rendered in two interiors. */
export function createCityVisitLedger(){const leases=new Map(),cooldowns=new Map();return{
 claim(placeId,candidates,now=0){const candidate=candidates.find(n=>n&&n.alive!==false&&!leases.has(n.id)&&(cooldowns.get(n.id)??0)<=now);if(!candidate)return null;leases.set(candidate.id,placeId);return candidate;},
 has(id){return leases.has(id);},place(id){return leases.get(id);},
 release(id,placeId,now=0){if(leases.get(id)!==placeId)return false;leases.delete(id);cooldowns.set(id,now+60000);return true;},
 ids(placeId){return [...leases].filter(([,p])=>p===placeId).map(([id])=>id);}
};}
