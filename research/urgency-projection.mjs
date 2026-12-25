// Conditional continuation of endpoint economies, not a prediction of future combat.
export function projectedCompetition(snapshot,player,rivals,cycles){
 if(!Number.isSafeInteger(cycles)||cycles<0||cycles>30||!rivals.length)throw Error('invalid projection horizon');
 const strength=id=>snapshot.factions[id].troops+cycles*snapshot.factions[id].income;
 const opposing=rivals.map(strength),pressure=.7*Math.max(...opposing)+.3*opposing.reduce((a,b)=>a+b,0)/opposing.length;
 return strength(player)-pressure;
}
export function projectionIncrement(before,after,player,rivals,cycles){
 return (projectedCompetition(after,player,rivals,cycles)-projectedCompetition(after,player,rivals,0))-(projectedCompetition(before,player,rivals,cycles)-projectedCompetition(before,player,rivals,0));
}
