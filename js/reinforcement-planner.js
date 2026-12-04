// IV.2.7b: compare bounded additional investment, not the total value of an operation.
// Only reinforcement allocation. No mutation, random draws, combat, or goal changes.
import {interpretationEvidence,interpretEvidence} from './personality-interpretation.js';
import {investmentReturns} from './regional-investment.js';
import {fundedObjectives,overlapFor} from './operational-intent.js';
import {functionalDefense} from './defensive-value.js';
const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
const max=xs=>Math.max(0,...xs);
const order=(a,b)=>b.priority-a.priority||(a.id<b.id?-1:a.id>b.id?1:0);
export function reinforcementPlan(map,state,c,budget=state.reinforcements){
 if(state.phase!=='reinforce'||!state.turnStarted||!Number.isSafeInteger(budget)||budget<1||budget>state.reinforcements)return null;
 const personality=state.players[c.p].personality;
 const evidence=interpretationEvidence(map,state,c.p);
 const interpreted=interpretEvidence(evidence,personality);
 const hold=interpreted.evaluations.find(e=>e.kind==='hold').score;
 const scale=Math.max(3,evidence.context.income);
 const readiness=e=>{
  const d=c.t[e.to].troops,source=c.t[e.from].troops;
  const attackFloor=Math.max(3,Math.ceil(d*c.w.attack)+1)+1;
  const independent=e.prospect?.independent??e.evidence.otherThreat??0;
  const home=c.held[c.byId[e.from].region]===c.p;
  const guard=home&&independent>0?c.reserve(e.from):1;
  return Math.max(0,attackFloor-source,Math.ceil(d*.9)+guard-source,e.feasibility.estimatedAdditionalTroops??0);
 };
 const funded=fundedObjectives(interpreted.evaluations.filter(e=>e.prospect),readiness);
 const defenseById=new Map(functionalDefense(map,state,c.p).map(f=>[f.territory,f]));
 const options=[];
 // The actual legacy reserve remains a compatibility constraint: the next
 // phases still use it. Protect existing economic gateways, but do not
 // force every projected threat deficit to be fully funded.
 for(const e of interpreted.evaluations){
  const x=e.evidence;
  if(e.kind==='hold'||!e.from||state.territories[e.from]?.owner!==c.p)continue;
  if(e.kind==='defend'){
   const need=Math.max(0,c.reserve(e.from)-c.t[e.from].troops);
   if(!need)continue;
   const n=Math.min(budget,need);
   const protectedIncome=x.protectedIncome??0;
   // A share of the reserve gap closed buys a share of defensive benefit.
   // Normalize by the amount invested; do not reward an indefinitely growing gap.
   const protection=(.45+protectedIncome/scale)*interpreted.weights.security;
   const benefit=protection*n/Math.max(1,need);
   const priority=benefit*scale/n;
   const f=defenseById.get(e.from);
   options.push({id:e.id,i:e.from,n,kind:'defend',need,priority,score:e.score,protectedIncome,
    protectedRegions:[...new Set([...(f?.directRegions??[]),...(f?.bufferedRegions??[])])],threats:c.enemies(e.from)});
   continue;
  }
  const overlap=overlapFor(e,funded,hold);
  if(overlap.duplicateRegion)continue;
  // Covered captures may still offer independent strategic benefit. Strip
  // regional progress credit and require that non-economic merit pays for them.
  const candidate=overlap.coveredTarget?{...e,evidence:{...x,economicGain:0,progress:0}}:e;
  const need=readiness(e);
  if(!need)continue;
  const n=Math.min(budget,need);
  let projected={...candidate.evidence};
  if(e.prospect){
   const r=e.prospect,returns=investmentReturns({bonus:r.bonus,income:evidence.context.income,captureCost:r.captureCost,defenseProxy:r.defenseProxy,additional:Math.max(0,r.additional-n),missingCount:r.missing.length});
   projected.economicGain=returns.benefit;projected.cost=returns.cost;
  }else{
   projected.cost=Math.max(0,x.cost-(clamp(x.preparation/scale,0,4)-clamp(Math.max(0,x.preparation-n)/scale,0,4)));
  }
  const post=interpretEvidence({context:evidence.context,candidates:[{...e,evidence:projected}]},personality).evaluations[0].score;
  const baseline=overlap.coveredTarget?interpretEvidence({context:evidence.context,candidates:[candidate]},personality).evaluations[0].score:e.score;
  const gain=Math.max(0,post-baseline);
  // Credit readiness gained toward a worthwhile operation, even when no
  // discrete income-delay boundary is crossed this deployment.
  const merit=Math.max(0,post-hold);
  if(merit<=0)continue;
  const progress=n/need;
  const priority=(gain+merit*progress)*scale/n;
  options.push({id:e.id,i:e.from,j:e.to,n,kind:e.kind,need,priority,score:baseline,projectedScore:post,region:e.prospect?.region??c.byId[e.to].region});
 }
 options.sort(order);
 const best=options[0];
 if(best&&best.priority>0)return {...best,alternatives:options.length};
 // Reinforcements must be deployed. A hold preference is not permission to
 // discard income. Preserve a useful existing army or reinforce a frontier;
 // do not invent a forced attack or fund a rejected regional operation.
 const fronts=c.land.filter(i=>c.enemies(i).length);
 const destinations=fronts.length?fronts:c.land;
 const ranked=destinations.map(i=>{
  const f=evidence.candidates.find(e=>e.kind==='defend'&&e.from===i);
  const protectedIncome=f?.evidence.protectedIncome??0;
  const need=Math.max(0,c.reserve(i)-c.t[i].troops);
  const value=protectedIncome/scale+Math.min(1,need/scale)+.35*c.t[i].troops/Math.max(1,max(c.land.map(j=>c.t[j].troops)));
  return {i,value};
 }).sort((a,b)=>b.value-a.value||(a.i<b.i?-1:a.i>b.i?1:0));
 const i=ranked[0].i,f=defenseById.get(i);
 return {id:'preserve:'+i,i,n:budget,kind:'preserve',need:budget,priority:0,score:hold,alternatives:options.length,
  protectedRegions:[...new Set([...(f?.directRegions??[]),...(f?.bufferedRegions??[])])],threats:c.enemies(i)};
}
