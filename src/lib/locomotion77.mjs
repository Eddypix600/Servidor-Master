export function turnTowards(current,target,dt,rate=8){const d=Math.atan2(Math.sin(target-current),Math.cos(target-current));return current+Math.max(-rate*Math.max(0,dt),Math.min(rate*Math.max(0,dt),d));}
/** Local right-hand passing with a held side, swept static checks and dynamic clearance.
 * Mutates only a tiny caller-owned memory, never another body or the requested goal. */
export function steerStep({id,x,z,gx,gz,speed,dt,bodies=[],free=()=>true,memory={}}){
 dt=Math.max(0,Math.min(.1,dt));const dx=gx-x,dz=gz-z,d=Math.hypot(dx,dz),step=Math.min(d,speed*dt);
 if(d<.001||!step)return{x,z,moving:false};const ux=dx/d,uz=dz/d;
 const near=bodies.filter(b=>b.id!==id&&Math.hypot(b.x-x,b.z-z)<3.5);
 const swept=(nx,nz)=>{const n=Math.max(1,Math.ceil(Math.hypot(nx-x,nz-z)/.12));for(let i=1;i<=n;i++)if(!free(x+(nx-x)*i/n,z+(nz-z)*i/n))return false;return true;};
 const clearance=(nx,nz)=>near.every(b=>{const old=Math.hypot(x-b.x,z-b.z),next=Math.hypot(nx-b.x,nz-b.z);return next>=.98||next>old+.00001;});
 const ahead=near.some(b=>{const bx=b.x-x,bz=b.z-z,along=bx*ux+bz*uz,side=Math.abs(bx*uz-bz*ux);return along>-.15&&along<Math.min(1.8,d+.15)&&side<1.1;});
 memory.hold=Math.max(0,(memory.hold??0)-dt);
 if(ahead&&memory.hold===0){memory.side=1;memory.hold=1.1;}
 const side=memory.side??1;
 const angles=memory.hold>0&&d>.45?[side*Math.PI/3,side*Math.PI/2,side*Math.PI/6,0,-side*Math.PI/3,-side*Math.PI/2]:[0,Math.PI/6,-Math.PI/6,Math.PI/3,-Math.PI/3,Math.PI/2,-Math.PI/2];
 for(const a of angles){const c=Math.cos(a),s=Math.sin(a),vx=ux*c+uz*s,vz=uz*c-ux*s,nx=x+vx*step,nz=z+vz*step;if(!swept(nx,nz)||!clearance(nx,nz))continue;
 // Look ahead when walking directly forward, rather than waiting for physical overlap.
 if(a===0&&ahead&&near.some(b=>Math.hypot(x+vx*Math.min(.65,d)-b.x,z+vz*Math.min(.65,d)-b.z)<.98))continue;
 return{x:nx,z:nz,moving:true};}
 return{x,z,moving:false};
}
