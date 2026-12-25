// Stage 2B: conditional no-combat reinforcement projections. Not an attack policy.
import {assessHybridRoute} from './hybrid-feasibility.mjs';
const MAX_CYCLES=3,MAX_SCENARIOS=8;
export function assessUrgency(ctx,{source,path},scenarios,{arrivalReserve=3,samples=512,seed=1701,maxEstimates=12,maxWork=250_000}={}){
 if(!Number.isSafeInteger(maxEstimates)||maxEstimates<1||maxEstimates>25||!Number.isSafeInteger(maxWork)||maxWork<1||maxWork>2_000_000)throw Error('invalid projection budget');
 const {before,player,top,baseline}=ctx;
 if(!Array.isArray(path)||!path.length||path.length>30||new Set([source,...path]).size!==path.length+1||before.territories[source]?.owner!==player||path.some((id,i)=>!top.g.get(i?path[i-1]:source)?.has(id)||before.territories[id]?.owner===player))throw Error('invalid hostile route');
 if(!Array.isArray(scenarios)||!scenarios.length||scenarios.length>MAX_SCENARIOS||new Set(scenarios.map(s=>s.label)).size!==scenarios.length)throw Error('invalid scenarios');
 const factions=baseline.factions.filter(f=>f.territories>0),own=factions.find(f=>f.id===player),rivals=factions.filter(f=>f.id!==player);
 if(!own||!rivals.length)throw Error('contested board required');
 const initial=Object.fromEntries(top.ids.map(id=>[id,before.territories[id].troops]));
 const cache=new Map();let budgetSkipped=0;
 const estimate=units=>{const army=units[source],ds=path.map(id=>units[id]),key=JSON.stringify([army,ds]);if(!cache.has(key)){if(cache.size>=maxEstimates){budgetSkipped++;return {method:'unavailable',reason:'projection estimate budget exhausted',arrival:null,arrivalInterval:null};}cache.set(key,assessHybridRoute(army,ds,{arrivalReserve,samples,seed,maxWork}));}return cache.get(key);};
 const now=estimate(initial);
 const rows=scenarios.map(s=>{
  if(!s.label||!Array.isArray(s.cycles)||!s.cycles.length||s.cycles.length>MAX_CYCLES)throw Error('invalid projection horizon');
  const units={...initial};let closed=false;
  const steps=s.cycles.map((cycle,i)=>{
   if(!cycle||typeof cycle.allocations!=='object'||!cycle.allocations||Array.isArray(cycle.allocations)|| (cycle.routeClosed!==undefined&&typeof cycle.routeClosed!=='boolean'))throw Error('invalid cycle');
   const spent=new Map();
   for(const [id,n] of Object.entries(cycle.allocations)){
    if(!top.g.has(id)||!Number.isSafeInteger(n)||n<0)throw Error('invalid allocation');
    const owner=before.territories[id].owner;spent.set(owner,(spent.get(owner)??0)+n);units[id]+=n;
   }
   for(const f of factions)if((spent.get(f.id)??0)>f.income)throw Error('allocation exceeds income');
   // Unallocated income is elsewhere/unspecified, never invented on the route.
   closed ||= cycle.routeClosed===true;
   const later=closed?null:estimate(units),available=now.arrival!==null&&later?.arrival!=null;
   const delta=available?later.arrival-now.arrival:null;
   const interval=available&&later===now?[0,0]:available?[later.arrivalInterval[0]-now.arrivalInterval[1],later.arrivalInterval[1]-now.arrivalInterval[0]]:null;
   const trend=closed?'route-closed':!available?'unresolved':interval[0]>1e-10?'improving':interval[1]<-1e-10?'deteriorating':later===now||now.method==='exact'&&later.method==='exact'?'unchanged':'uncertain';
   return {cycles:i+1,army:units[source],defenders:path.map(id=>units[id]),estimate:later,arrivalDelta:delta,deltaInterval:interval,trend,relativeGrowth:rivals.map(f=>({id:f.id,troopGapNow:own.troops-f.troops,troopGapAfter:own.troops-f.troops+(i+1)*(own.income-f.income),incomeGap:own.income-f.income})),unallocated:factions.map(f=>({id:f.id,troops:f.income-(spent.get(f.id)??0)}))};
  });return {label:s.label,steps};
 });
 return {now,rows,uniqueEstimates:cache.size,budgetSkipped,method:'conditional reinforcement-only projection; no scenario probabilities, no attack recommendation'};
}
