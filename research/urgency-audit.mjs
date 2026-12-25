import {expedition} from './lifecycle-fixture.mjs';import {createOutcomeContext} from './unified-outcomes.mjs';import {assessUrgency} from './strategic-urgency.mjs';
const repeat=(allocations)=>Array.from({length:3},()=>({allocations}));
const f=expedition({army:20}),ctx=createOutcomeContext(f.map,f.state);
const scenarios=[{label:'Friendly preparation',cycles:repeat({base:6,x:17})},{label:'Mutual concentration',cycles:repeat({base:6,a:17})},{label:'Enemy concentration',cycles:repeat({home:6,a:17})},{label:'Both reinforce elsewhere',cycles:repeat({home:6,x:17})},{label:'Conditional loss of launch opportunity',cycles:[{allocations:{},routeClosed:true}]}];
const t=performance.now();const result=assessUrgency(ctx,f.a,scenarios);const ms=performance.now()-t;
const summary={now:result.now.arrival,uniqueEstimates:result.uniqueEstimates,budgetSkipped:result.budgetSkipped,ms,rows:result.rows.map(r=>({label:r.label,steps:r.steps.map(s=>({cycle:s.cycles,army:s.army,defenders:s.defenders,arrival:s.estimate?.arrival??null,trend:s.trend,gap:s.relativeGrowth[0].troopGapAfter}))}))};
console.log(JSON.stringify(summary,null,2));
