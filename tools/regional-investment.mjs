// IV.2.7a: bounded, single-source regional investment prospects.
// Public board only. No actual combat, deployment, or multi-army coordination.
import {adjacency} from '../js/combat.js';
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const max=xs=>Math.max(0,...xs);
export function regionalInvestments(map,state,p,assessment){
 const adj=adjacency(map),t=state.territories,income=assessment.economy.income;
 const results=[];
 for(const region of map.regions){
  const ids=map.territories.filter(x=>x.region===region.id).map(x=>x.id),members=new Set(ids);
  const missing=ids.filter(i=>t[i].owner!==p),remaining=new Set(missing);
  if(!missing.length||region.bonus<=0)continue;
  // Assess only contiguous missing pockets reachable from a proposed first step.
  // Already-owned territories are not assumed to permit free army movement.
  const exterior=ids.filter(i=>adj[i].some(j=>!members.has(j)&&t[j].owner!==p));
  const outside=[...new Set(exterior.flatMap(i=>adj[i].filter(j=>!members.has(j)&&t[j].owner!==p)))];
  const exteriorPressure=sum(exterior.map(i=>Math.sqrt(max(adj[i].filter(j=>!members.has(j)&&t[j].owner!==p).map(j=>t[j].troops)))));
  const defenseProxy=exterior.length+.7*exteriorPressure;
  const captureCost=sum(missing.map(i=>t[i].troops+1));
  for(const o of assessment.opportunities.filter(o=>o.region===region.id)){
   const seen=new Set([o.to]),queue=[o.to];
   while(queue.length)for(const j of adj[queue.pop()])if(remaining.has(j)&&!seen.has(j)){seen.add(j);queue.push(j);}
   const reachable=[...seen],completePocket=seen.size===missing.length;
   const independent=max(o.independentThreats.map(h=>Math.max(0,h.troops-1)));
   const surplus=Math.max(0,o.attackableTroops-independent);
   const additional=Math.max(0,Math.ceil(captureCost+defenseProxy-surplus));
   const incomeTurns=additional/Math.max(3,income);
   // Discount total investment by both cost and number of missing territories.
   // A connected pocket is necessary, not sufficient, for a single-army sweep.
   const effort=(captureCost+defenseProxy)/Math.max(3,surplus+income);
   const returnRatio=region.bonus/Math.max(1,captureCost+defenseProxy);
   const potential=completePocket?region.bonus/Math.max(3,income)/(1+.45*effort+.25*(missing.length-1)):0;
   results.push({from:o.from,to:o.to,region:region.id,bonus:region.bonus,missing,reachable,completePocket,
    captureCost,defenseProxy,exterior,outside,independent,surplus,additional,incomeTurns,effort,returnRatio,potential});
  }
 }
 return results;
}
