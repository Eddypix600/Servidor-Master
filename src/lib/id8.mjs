/** Operation/receipt IDs, not authentication secrets. Works on LAN HTTP too. */
let count=0;
export function gameId8(){
 const c=globalThis.crypto;
 try{if(typeof c?.randomUUID==='function')return c.randomUUID();}catch{}
 const bytes=new Uint8Array(16);let strong=false;
 try{if(typeof c?.getRandomValues==='function'){c.getRandomValues(bytes);strong=true;}}catch{}
 if(!strong){for(let i=0;i<16;i++)bytes[i]=Math.floor(Math.random()*256);let n=BigInt(Date.now())*1048576n+BigInt((++count)%1048576);for(let i=15;i>=8;i--){bytes[i]=Number(n&255n);n>>=8n;}}
 bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
 const h=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');return`${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
}
