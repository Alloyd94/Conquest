// Research-only: component-local reserve accounting and soft casualty valuation.
import {judgmentContext,valueOutcome} from './comparative-judgment.mjs';
const sum=(xs,f)=>xs.reduce((s,x)=>s+f(x),0);
export function forceBudget(ctx){
 const {top,before,player}=ctx,t=before.territories,seen=new Set(),components=[],bySource=new Map();
 for(const id of top.ids){if(t[id].owner!==player||seen.has(id))continue;
  const q=[id];seen.add(id);let mobile=0,required=0,committed=0,shortfall=0,expendable=0;const sites=[];
  for(const i of q){let demand=1;for(const j of top.g.get(i)){if(t[j].owner===player){if(!seen.has(j)){seen.add(j);q.push(j);}}else demand=Math.max(demand,t[j].troops);}
   const m=t[i].troops-1,r=demand-1,c=Math.min(m,r),d=Math.max(0,r-m),e=m-c;
   mobile+=m;required+=r;committed+=c;shortfall+=d;expendable+=e;sites.push({id:i,mobile:m,required:r,committed:c,shortfall:d,expendable:e});}
  const component={id,mobile,required,committed,shortfall,expendable,netReserve:Math.max(0,expendable-shortfall),sites};components.push(component);for(const s of sites)bySource.set(s.id,{site:s,component});
 }
 return {components,bySource,mobile:sum(components,c=>c.mobile),committed:sum(components,c=>c.committed),shortfall:sum(components,c=>c.shortfall),netReserve:sum(components,c=>c.netReserve)};
}
export function affordabilityContext(ctx,budget,source=null){
 const base=judgmentContext(ctx),local=source===null?null:budget.bySource.get(source);if(source!==null&&!local)throw Error('invalid source');
 // Source component capacity is an upper bound, not a legal transfer or guaranteed recovery.
 const reserve=local?local.component.netReserve:budget.netReserve;
 const rival=Math.max(1,...base.rivals.map(r=>r.troops));
 const surplus=reserve/(reserve+rival); // smooth, no threshold; replaces total-strength discount
 return {...base,affordability:{source,reserve,globalReserve:budget.netReserve,sourceExpendable:local?.site.expendable??null,sourceRequired:local?.site.required??null,discount:surplus},weights:{...base.weights,casualty:1-.55*surplus,shortfall:1.5+1.5*(1-surplus),downside:.3+.35*(1-surplus)}};
}
export function compareAffordable(ctx,decisions){
 if(!Array.isArray(decisions)||!decisions.length||new Set(decisions.map(d=>d.label)).size!==decisions.length)throw Error('unique decisions required');
 const budget=forceBudget(ctx),rows=decisions.map(d=>{
  if(!d.label||!Array.isArray(d.rows)||!d.rows.length||d.rows.some(r=>!Number.isFinite(r.weight)||r.weight<0||r.weight>1)||Math.abs(sum(d.rows,r=>r.weight)-1)>1e-8)throw Error('complete scenario probabilities required');
  if(d.source==null&&d.rows.some(r=>r.outcome.kind!=='hold'))throw Error('operation source required');
  const c=affordabilityContext(ctx,budget,d.source??null),branches=d.rows.map(r=>({...valueOutcome(c,r.outcome),weight:r.weight}));
  const expected=sum(branches,r=>r.weight*r.value),downside=sum(branches,r=>r.weight*Math.max(0,-r.value)),victoryProbability=sum(branches,r=>r.weight*Number(r.victory));
  return {label:d.label,expected,downside,victoryProbability,score:expected-c.weights.downside*downside,affordability:c.affordability,weights:c.weights,branches};
 });
 rows.sort((a,b)=>Number(b.victoryProbability>=1-1e-12)-Number(a.victoryProbability>=1-1e-12)||b.score-a.score||a.label.localeCompare(b.label));
 return {budget,ranking:rows,method:'experimental component reserve discount; supplied outcomes only'};
}
