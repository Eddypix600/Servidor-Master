const clamp=(n,min,max)=>Math.max(min,Math.min(max,Number.isFinite(Number(n))?Number(n):0));

/** Rate modifier for real stocked sales; no goods or no active attendants means zero. */
export function shopSalesMultiplier995({stock=0,workers=0,skill=0,capacityBonus=0,appeal=0,condition=100,issues=0,reputation=50}={}){
 const units=Math.max(0,Number(stock)||0),staff=Math.max(0,Math.floor(Number(workers)||0));
 if(units<=0||staff<=0)return 0;
 const stockF=Math.min(1,units/5);
 const staffF=.55+staff*.16+Math.max(0,Number(skill)||0)*.02;
 const capF=1+Math.min(.6,Math.max(0,Number(capacityBonus)||0)*.03);
 const ambienceF=1+Math.min(.3,Math.max(0,Number(appeal)||0)*.005);
 const conditionF=.4+.6*(clamp(condition,0,100)/100);
 const issuesF=Math.max(.3,1-Math.max(0,Number(issues)||0)*.18);
 const reputationF=.8+clamp(reputation,0,100)/500;
 return stockF*staffF*capF*ambienceF*conditionF*issuesF*reputationF;
}
