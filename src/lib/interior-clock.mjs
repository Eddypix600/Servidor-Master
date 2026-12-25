/** No catch-up after hidden tabs or paused menus; low FPS still advances needs. */
export function createNeedClock(){return{elapsed:0,blocked:false};}
export function stepNeedClock(clock,dt,blocked){
 const changed=clock.blocked!==blocked;clock.blocked=blocked;
 if(blocked||changed||!Number.isFinite(dt)||dt<0||dt>5){clock.elapsed=0;return false;}
 clock.elapsed+=Math.min(1,dt);if(clock.elapsed<1)return false;
 clock.elapsed=Math.max(0,clock.elapsed-1);return true;
}
