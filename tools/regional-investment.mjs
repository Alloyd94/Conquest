// IV.2.7a: bounded, single-source regional investment prospects.
// Public board only. No actual combat, deployment, or multi-army coordination.
import {adjacency} from '../js/combat.js';
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const max=xs=>Math.max(0,...xs);
// Conditional troop-equivalent accounting, not a probability or a combat forecast.
export const INVESTMENT_HORIZONS=Object.freeze([3,6,10]);
export function investmentReturns({bonus,income,captureCost,defenseProxy,additional,missingCount=1}){
 const scale=Math.max(3,income);
 // Optimistic preparation using regular income only; never promise a route.
 // An operation with enough resources now can earn its first bonus next turn.
 const delay=Math.ceil(additional/scale);
 const establishmentCost=captureCost+defenseProxy;
 // Illustrative upkeep stress case, not a game rule or predicted losses.
 const upkeepPerRound=defenseProxy*.10;
 const horizons=INVESTMENT_HORIZONS.map(rounds=>{
  const paidRounds=Math.max(0,rounds-delay);
  const grossIncome=bonus*paidRounds;
  const upkeep=upkeepPerRound*paidRounds;
  const net=grossIncome-establishmentCost-upkeep;
  return {rounds,paidRounds,grossIncome,upkeep,net,netWithoutUpkeep:grossIncome-establishmentCost,
   delayedIncome:bonus*Math.min(rounds,delay)};
 });
 return {delay,establishmentCost,upkeepPerRound,missingCount,horizons,
  // All personalities receive the same horizons. Use mean cumulative return
  // and mean upkeep, normalized by three turns of current regular income.
  // Acquisition and upkeep enter the cost term only once; delay reduces yield.
  benefit:sum(horizons.map(h=>h.grossIncome))/horizons.length/(3*scale),
  cost:(establishmentCost+sum(horizons.map(h=>h.upkeep))/horizons.length)/(3*scale)};
}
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
   // Hostiles within the planned region are already in acquisition cost.
   const independent=max(o.independentThreats.filter(h=>!members.has(h.territory)).map(h=>Math.max(0,h.troops-1)));
   const surplus=Math.max(0,o.attackableTroops-independent);
   const additional=Math.max(0,Math.ceil(captureCost+defenseProxy-surplus));
   const incomeTurns=additional/Math.max(3,income);
   // Discount total investment by both cost and number of missing territories.
   // A connected pocket is necessary, not sufficient, for a single-army sweep.
   const effort=(captureCost+defenseProxy)/Math.max(3,surplus+income);
   const returnRatio=region.bonus/Math.max(1,captureCost+defenseProxy);
   const returns=investmentReturns({bonus:region.bonus,income,captureCost,defenseProxy,additional,missingCount:missing.length});
   const potential=completePocket?returns.benefit:0;
   results.push({from:o.from,to:o.to,region:region.id,bonus:region.bonus,missing,reachable,completePocket,
    captureCost,defenseProxy,exterior,outside,independent,surplus,additional,incomeTurns,effort,returnRatio,potential,returns});
  }
 }
 return results;
}
