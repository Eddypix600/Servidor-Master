export type Body={id:string;position:{x:number;z:number};fixed?:boolean};
/** Positional depenetration, separate from the directional movement blocker.
 * Hash-grid pairs avoid an all-population quadratic pass; fixed/remote bodies are not moved.
 * The caller validates static geometry. No damage or physics impulse is applied. */
export function separateBodies(bodies:Body[],dt:number,free:(body:Body,x:number,z:number)=>boolean,radius=.96){
 const maxStep=Math.min(.12,Math.max(0,dt)*3);if(!maxStep)return;
 for(let pass=0;pass<3;pass++){
  const grid=new Map<string,number[]>();for(let i=0;i<bodies.length;i++){const p=bodies[i].position,k=Math.floor(p.x/radius)+','+Math.floor(p.z/radius),a=grid.get(k)??[];a.push(i);grid.set(k,a);}
  for(let i=0;i<bodies.length;i++){const a=bodies[i],cx=Math.floor(a.position.x/radius),cz=Math.floor(a.position.z/radius);
   for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(const j of grid.get((cx+dx)+','+(cz+dz))??[]){if(j<=i)continue;const b=bodies[j];if(a.fixed&&b.fixed)continue;let x=b.position.x-a.position.x,z=b.position.z-a.position.z;const distance=Math.hypot(x,z);if(distance>=radius)continue;
    if(distance<1e-6){const key=a.id<b.id?a.id+'|'+b.id:b.id+'|'+a.id;let hash=0;for(const c of key)hash=(hash*31+c.charCodeAt(0))>>>0;const angle=hash/4294967296*Math.PI*2;x=Math.cos(angle)*(a.id<b.id?1:-1);z=Math.sin(angle)*(a.id<b.id?1:-1);}else{x/=distance;z/=distance;}
    const amount=Math.min(maxStep,(radius-distance+.002)/(a.fixed||b.fixed?1:2));
    const move=(body:Body,vx:number,vz:number)=>{if(body.fixed)return false;const p=body.position;for(const [sx,sz]of [[vx,vz],[vx,0],[0,vz]]){if(Math.hypot(sx,sz)<1e-8)continue;if(free(body,p.x+sx,p.z+sz)){p.x+=sx;p.z+=sz;return true;}}return false;};
    const am=move(a,-x*amount,-z*amount),bm=move(b,x*amount,z*amount);if(!am&&!a.fixed&&bm)move(b,x*amount,z*amount);if(!bm&&!b.fixed&&am)move(a,-x*amount,-z*amount);
   }
  }
 }
}
