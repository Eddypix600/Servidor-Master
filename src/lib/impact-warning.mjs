export const WARNING_SECONDS=1.2;
export function impactPhase(elapsed,fallSeconds=1){const progress=(elapsed-WARNING_SECONDS)/fallSeconds;return {progress,falling:progress>=0,impact:progress>=1,done:progress>=1.35,pulse:.5+.18*Math.sin(Math.max(0,elapsed)*10)};}
