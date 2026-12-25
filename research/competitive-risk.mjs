// Conditional recovery proxy, not calibrated win probability.
export function competitiveUtility(s,player,rivals,cycles=12,power=4){
 if(!Number.isSafeInteger(cycles)||cycles<0||cycles>30||!Number.isFinite(power)||power<1||power>12||!rivals.length)throw Error('invalid recovery parameters');
 const strength=i=>s.factions[i].troops+cycles*s.factions[i].income;
 const own=strength(player),other=Math.max(...rivals.map(strength));
 if(!own)return 0;if(!other)return 1;
 const ratio=own/other;return ratio**power/(1+ratio**power);
}
export function recoveryValue(c,b,a,cycles,power){
 const rivals=c.rivals.map(x=>x.id);return competitiveUtility(a,c.player,rivals,cycles,power)-competitiveUtility(b,c.player,rivals,cycles,power);
}
