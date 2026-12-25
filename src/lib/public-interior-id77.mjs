import KEYS from'./public-interior-keys77.json'with{type:'json'};
export const publicInteriorId=(city,id)=>KEYS[`${city}:${id}`]??id;
