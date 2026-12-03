// Awareness IV.2.1: observational, deterministic, public history only.
// No scoring, RNG, state mutation, or changes to AI decisions.
export function strategicTrajectory(state,p,{window=8}={}){
 const end=state.round-1;
 const snapshots=(state.checkpoints??[]).filter(s=>s.kind==='round'&&s.round<=end&&s.round>end-window).sort((a,b)=>a.round-b.round);
 const samples=snapshots.map(s=>{
  const f=s.factions?.find(f=>f.id===p);
  if(!f)return null;
  const total=s.factions.reduce((n,x)=>n+x.territories,0);
  const income=s.factions.reduce((n,x)=>n+x.baseIncome+x.regionalIncome,0);
  return {round:s.round,land:f.territories,troops:f.troops,regional:f.regionalIncome,income:f.baseIncome+f.regionalIncome,landShare:f.territories/Math.max(1,total),incomeShare:(f.baseIncome+f.regionalIncome)/Math.max(1,income)};
 }).filter(Boolean);
 if(samples.length<4||samples.some((s,i)=>i&&s.round!==samples[i-1].round+1)||samples.at(-1).round!==end)return {status:'insufficient-history',samples};
 const first=samples[0],last=samples.at(-1);
 let captures=0,losses=0,attackLosses=0,defenseLosses=0,breaks=0;
 for(const e of state.events??[]){
  if(e.type!=='battle'||e.round<=first.round||e.round>last.round)continue;
  if(e.player===p){attackLosses+=e.attackerLoss??0;if(e.captured){captures++;if(e.bonusBroken)breaks++;}}
  if(e.defender===p){defenseLosses+=e.defenderLoss??0;if(e.captured)losses++;}
 }
 const delta=Object.fromEntries(['land','troops','regional','income','landShare','incomeShare'].map(k=>[k,last[k]-first[k]]));
 const turnover=captures+losses, netEfficiency=turnover?delta.land/turnover:0;
 const regionalTurns=samples.filter(s=>s.regional>0).length;
 // A descriptive signal, never a mandate to attack or abandon a goal.
 // Army accumulation is preparation evidence, not proof of intent.
 const landTolerance=Math.max(1,Math.floor(first.land*.10));
 const armyGrowth=Math.max(3,Math.ceil(first.troops*.15));
 const progress=delta.land>landTolerance||delta.regional>0||delta.income>1;
 const preparing=delta.troops>=armyGrowth;
 const declining=delta.land< -landTolerance||delta.regional<0||delta.incomeShare< -.025;
 const churn=turnover>=Math.max(4,samples.length-1)&&Math.abs(netEfficiency)<=.2;
 const status=last.land===0?'eliminated':progress?'progressing':preparing?'accumulating':declining?'declining':churn?'stagnating':'stable';
 const direction=(v,t,up,down,flat)=>v>=t?up:v<=-t?down:flat;
 const dimensions={
  territorial:direction(delta.land,landTolerance+1,'expanding','contracting',churn?'exchanging':'maintaining'),
  military:direction(delta.troops,armyGrowth,'accumulating','depleting','maintaining'),
  economic:delta.regional>0||delta.income>1?'improving':delta.regional<0||delta.income< -1?'weakening':regionalTurns===samples.length?'sustaining-regional-income':regionalTurns===0?'no-regional-income':'intermittent-regional-income',
  relative:direction(delta.incomeShare,.025,'improving','weakening','maintaining')
 };
 // Sustained evidence, not a timer or a directive. Productive defense and disruption remain distinct.
 const midpoint=samples[Math.floor(samples.length/2)];
 const weakEconomy=regionalTurns===0&&delta.income<=0;
 const persistentChurn=samples.length>=8&&churn&&Math.abs(midpoint.land-first.land)<=landTolerance&&Math.abs(last.land-midpoint.land)<=landTolerance;
 const reassessmentSignal=persistentChurn&&weakEconomy&&!preparing&&delta.incomeShare<=0;
 return {dimensions,persistentChurn,reassessmentSignal,status,samples,delta,captures,losses,turnover,netEfficiency,attackLosses,defenseLosses,breaks,regionalTurns,preparing,declining,churn};
}
