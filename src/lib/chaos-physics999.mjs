const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const smooth=(t)=>{const x=((t%1)+1)%1;return x*x*(3-2*x);};
/** Deterministic, NPC-independent world-event motion/effect step. Time is in in-game minutes. */
export function chaosPhysics999(logic,gameMinute,x,z,inputX,inputZ,surface,strength=1,period=24){
 const t=Math.max(0,Number(gameMinute)||0),s=clamp(Number(strength)||0,0,1.25),p=Math.max(4,Number(period)||24),phase=t/p,beat=Math.sin(phase*Math.PI*2),slow=smooth(phase);
 let ix=inputX,iz=inputZ,speed=1,driftX=0,driftZ=0,dark=0,fog=0,energyDrain=0,trafficOffset=0,roll=0;
 switch(logic){
  case 'relay': speed=1+(beat>0?.08:-.03)*s;break;
  case 'signals': trafficOffset=Math.floor(phase*2)*p*.5;speed=beat>-.2?1:.78;break;
  case 'crosswind': driftX=beat*.55*s;driftZ=Math.cos(phase*Math.PI*2)*.14*s;break;
  case 'ice': speed=.84;driftX=ix*.18*s;driftZ=iz*.18*s;break;
  case 'magnet': {const d=Math.max(8,Math.hypot(x,z));const sign=beat>=0?1:-1;driftX=(-x/d)*.45*s*sign;driftZ=(-z/d)*.45*s*sign;break;}
  case 'lightGravity': speed=1+.27*s;driftX=ix*.14*s;driftZ=iz*.14*s;break;
  case 'conveyor': driftX=.38*s;speed=1+.08*s;break;
  case 'mirror': {const quarter=Math.floor(phase)%4;[ix,iz]=quarter===1?[-iz,ix]:quarter===2?[-ix,-iz]:quarter===3?[iz,-ix]:[ix,iz];break;}
  case 'elastic': speed=1+.35*Math.max(0,beat)*s;driftX=ix*.12*s;driftZ=iz*.12*s;break;
  case 'pressure': {const pulse=Math.max(0,Math.cos(phase*Math.PI*2));driftX=pulse*.58*s;driftZ=-pulse*.26*s;break;}
  case 'thermal': speed=surface===2?.8:1.04;energyDrain=surface===2?.16*s:0;dark=Math.max(0,beat)*.12;break;
  case 'cold': speed=surface===2?.76:1.02;driftX=Math.sin(phase*1.2)*.08*s;break;
  case 'windTunnel': {const corridor=Math.sin((x+z)*.035+phase*2);driftX=(.18+corridor*.45)*s;driftZ=-.08*s;speed=1.08;break;}
  case 'resonance': {const pulse=Math.max(0,Math.sin(phase*Math.PI*2));speed=1+pulse*.24*s;roll=pulse*.035*s;break;}
  case 'compass': {const a=Math.sin(phase*.48)*.78*s,c=Math.cos(a),sn=Math.sin(a);[ix,iz]=[ix*c-iz*sn,ix*sn+iz*c];break;}
  case 'pendulum': driftX=Math.sin(phase*Math.PI*2)*.48*s;driftZ=Math.cos(phase*Math.PI*2)*.12*s;break;
  case 'roadFlow': {const dominant=Math.abs(ix)>Math.abs(iz);if(dominant)driftX=Math.sign(ix||1)*.25*s;else driftZ=Math.sign(iz||1)*.25*s;speed=1.06;break;}
  case 'blackout': dark=(.12+.58*Math.max(0,beat))*s;speed=beat<-.65?.82:1;break;
  case 'layeredFog': fog=(.08+.52*(.5+.5*Math.sin(phase*1.3)))*s;break;
  case 'pressureWave': {const d=Math.max(7,Math.hypot(x,z));const pulse=Math.max(0,Math.cos(phase*Math.PI*2));driftX=x/d*pulse*.64*s;driftZ=z/d*pulse*.64*s;break;}
  case 'vibration': {const pulse=Math.sin(phase*Math.PI*2);speed=1+pulse*.2*s;driftX=pulse*.1*s;roll=pulse*.022*s;break;}
  case 'magnetGrid': {const d=Math.max(7,Math.hypot(x,z));const sign=slow>.5?1:-1;driftX=x/d*.37*s*sign;driftZ=-z/d*.37*s*sign;trafficOffset=slow*p;break;}
  case 'drag': speed=1-.38*s;energyDrain=.05*s;break;
  case 'rotatingAxes': {const q=Math.floor(phase)%4;[ix,iz]=q===1?[-iz,ix]:q===2?[-ix,-iz]:q===3?[iz,-ix]:[ix,iz];break;}
 }
 const length=Math.hypot(ix,iz);if(length>1){ix/=length;iz/=length;}
 return {inputX:ix,inputZ:iz,speedScale:clamp(speed,.35,1),driftX,driftZ,darkDelta:clamp(dark,0,.7),fogDelta:clamp(fog,0,.65),energyDrain:clamp(energyDrain,0,.5),trafficOffset,roll};
}
