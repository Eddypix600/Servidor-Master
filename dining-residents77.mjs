import{bindDiningResidents}from'./src/lib/restaurant-service.mjs';
// The public authority owns the single lease. Dining borrows it; no second urban identity.
export function createDiningResidentBridge(interiors){
 function key(id,owned){return owned?'lot:'+id:id;}
 function sync(world,state,id,owned){const room=state.restaurants[id];if(!room)return;const venue=key(id,owned),actors=[...(interiors.npcs.worlds.get(world)?.actors.values()??[])].filter(a=>a.interiorId===venue);const liveIds=new Set(actors.map(a=>a.id));if(room.realResidents){room.guests=room.guests.filter(a=>liveIds.has(a.id));room.queue=room.queue.filter(a=>liveIds.has(a.id));room.waiters=room.waiters.filter(a=>liveIds.has(a.id));if(room.chef&&!liveIds.has(room.chef.id))room.chef=null;for(const o of room.orders){if(o.guest&&!liveIds.has(o.guest)&&!['done','cancelled','abandoned'].includes(o.phase))o.phase='abandoned';if(o.waiter&&!liveIds.has(o.waiter)){o.waiter=null;if(['delivering','awaiting_waiter'].includes(o.phase))o.phase='ready';}}}const fresh=[];
  for(const a of actors)if(!a.diningBorrowed){a.diningBorrowed=true;a.managed=true;a.path=[];fresh.push({...a});}
  bindDiningResidents(state,id,fresh);
 }
 function settle(world,state,id,owned){const r=state.restaurants[id],venue=key(id,owned);if(!r)return;const actors=[...(interiors.npcs.worlds.get(world)?.actors.values()??[])].filter(a=>a.interiorId===venue&&a.diningBorrowed),drawn=[...r.guests,...r.queue,...r.waiters,...(r.chef?[r.chef]:[])];
  for(const a of actors){const live=drawn.find(n=>n.id===a.id);if(!live){interiors.npcs.finish(world,a.id);continue;}Object.assign(a,{x:live.x,z:live.z,ry:live.ry??a.ry,phase:live.phase});}
 }
 return{sync,settle};
}
