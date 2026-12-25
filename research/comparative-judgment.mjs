// Experimental value model, not a production policy. Scores are heuristic troop-equivalent units.
// Compare complete conditional outcome distributions on a shared board baseline.
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const sum=(xs,f)=>xs.reduce((n,x)=>n+f(x),0);
export function judgmentContext(ctx){
 const own=ctx.baseline.factions.find(f=>f.id===ctx.player), rivals=ctx.baseline.factions.filter(f=>f.id!==ctx.player&&f.territories>0);
 if(!own||!rivals.length)throw Error('contested baseline required');
 const strongest=Math.max(...rivals.map(f=>f.troops)), highestIncome=Math.max(...rivals.map(f=>f.income));
 const strengthRatio=own.troops/Math.max(1,strongest),incomeRatio=own.income/Math.max(1,highestIncome);
 const pressure=clamp(1-incomeRatio,0,1), surplus=clamp((strengthRatio-1)/2,0,1);
 // Deliberately continuous, not a threshold or veto. Horizon is a valuation proxy, not a forecast.
 return {player:ctx.player,own,rivals,strengthRatio,incomeRatio,pressure,surplus,
  weights:{casualty:1-.55*surplus,income: .8+1.8*pressure,enemyCasualty:.45+.35*pressure,shortfall:1.5+1.5*(1-surplus),demand:.2,territory:.15,downside:.3+.35*(1-surplus)}};
}
export function valueOutcome(c,o){
 if(o.player!==c.player)throw Error('wrong acting faction');
 const own=o.factions.find(f=>f.id===c.player);if(!own)throw Error('missing faction');
 const w=c.weights;
 const rivalValue=f=>{const base=c.rivals.find(r=>r.id===f.id);return base?clamp(Math.max(base.troops/Math.max(1,...c.rivals.map(r=>r.troops)),base.income/Math.max(1,...c.rivals.map(r=>r.income))),0,1):0;};
 const rivals=o.factions.filter(f=>f.id!==c.player);
 const parts={friendlyLoss:-w.casualty*own.troopsLost,enemyLoss:w.enemyCasualty*sum(rivals,f=>rivalValue(f)*f.troopsLost),income:w.income*(own.incomeDelta-sum(rivals,f=>rivalValue(f)*f.incomeDelta)),shortfall:-w.shortfall*(o.defense.shortfallAfter-o.defense.shortfallBefore),demand:-w.demand*(o.defense.demandAfter-o.defense.demandBefore),territory:w.territory*own.territoryDelta};
 if(Object.values(parts).some(v=>!Number.isFinite(v)))throw Error('invalid outcome metrics');
 return {parts,value:sum(Object.values(parts),x=>x),victory:Boolean(o.terminalVictory)};
}
export function compareDecisions(ctx,decisions){
 const c=judgmentContext(ctx);if(!Array.isArray(decisions)||!decisions.length||new Set(decisions.map(d=>d.label)).size!==decisions.length)throw Error('unique decisions required');
 const rows=decisions.map(d=>{
  if(!d.label||!Array.isArray(d.rows)||!d.rows.length||d.rows.some(r=>!Number.isFinite(r.weight)||r.weight<0||r.weight>1)||Math.abs(sum(d.rows,r=>r.weight)-1)>1e-8)throw Error('complete scenario probabilities required');
  const branches=d.rows.map(r=>({...valueOutcome(c,r.outcome),weight:r.weight}));
  const expected=sum(branches,r=>r.weight*r.value),downside=sum(branches,r=>r.weight*Math.max(0,-r.value)),victoryProbability=sum(branches,r=>r.weight*Number(r.victory));
  return {label:d.label,expected,downside,victoryProbability,score:expected-c.weights.downside*downside,branches};
 });
 // Guaranteed immediate victory dominates nonterminal options; uncertain victory stays explicit, not an automatic veto or bonus.
 rows.sort((a,b)=>Number(b.victoryProbability>=1-1e-12)-Number(a.victoryProbability>=1-1e-12)||b.score-a.score||a.label.localeCompare(b.label));
 return {context:c,ranking:rows,method:'experimental context-sensitive heuristic; supplied outcomes only'};
}
