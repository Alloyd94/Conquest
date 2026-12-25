// D diagnostic: compare net stocks in reinforcement-cycle equivalents, using fixed baseline income.
// Not a special reward for attacking: applied symmetrically to every endpoint/action.
// A rival can become the most difficult army to replace even if not the largest raw army.
export function replacementEndpointValue(c,b,a){
 const w=c.weights,r=c.rivals.map(x=>x.id),own=a.factions[c.player],old=b.factions[c.player];
 const ownIncome=Math.max(1,c.own.income),ratios=new Map(c.rivals.map(x=>[x.id,ownIncome/Math.max(1,x.income)]));
 const pressure=(s,k)=>{const v=r.map(i=>s.factions[i][k]*(k==='troops'?ratios.get(i):1));return .7*Math.max(...v)+.3*v.reduce((n,x)=>n+x,0)/v.length;};
 return w.casualty*(own.troops-old.troops)+w.enemyCasualty*(pressure(b,'troops')-pressure(a,'troops'))+
 w.income*(own.income-old.income+pressure(b,'income')-pressure(a,'income')+a.opportunity-b.opportunity-a.exposure+b.exposure);
}
