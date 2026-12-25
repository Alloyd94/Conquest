// Stage 1E.1: externally assigned operation and risk target, no strategic selection.
import {adjacency} from '../js/combat.js';
import {deploy} from '../js/engine.js';
import {assessRoute} from './operational-feasibility.mjs';
export function planPreparation(map,state,assignment){
 const {player,round,source,path,targetProbability,arrivalReserve=3,maxInvestment,allowPartial=false}=assignment;
 if(!Number.isSafeInteger(maxInvestment)||maxInvestment<0||!(targetProbability>0&&targetProbability<1)||!Number.isSafeInteger(arrivalReserve)||arrivalReserve<1)throw Error('invalid preparation constraints');
 const decline=reason=>({status:reason,spend:0});
 if(state.phase!=='reinforce'||!state.turnStarted||state.winner!==null||state.turn!==player||state.round!==round)return decline('wrong-turn-or-phase');
 const t=state.territories,g=adjacency(map);
 if(t[source]?.owner!==player||!Array.isArray(path)||!path.length||new Set([source,...path]).size!==path.length+1||path.some((id,i)=>!t[id]||t[id].owner===null||t[id].owner===player||!g[i?path[i-1]:source].includes(id)))return decline('invalidated-route');
 const army=t[source].troops,available=Math.min(maxInvestment,state.reinforcements),defenders=path.map(i=>t[i].troops);
 // Research guard: never silently truncate probability estimates for large armies.
 if(army+available>256||defenders.some(d=>d>256)||path.length>30)return decline('outside-research-bounds');
 const assess=n=>assessRoute(army+n,defenders,{arrivalReserve});
 const before=assess(0),ceiling=available?assess(available):before;
 let spend=0,status='already-ready';
 if(before.arrival<targetProbability){
  if(ceiling.arrival>=targetProbability){let lo=1,hi=available;while(lo<hi){const mid=Math.floor((lo+hi)/2);if(assess(mid).arrival>=targetProbability)hi=mid;else lo=mid+1;}spend=lo;status='target-funded';}
  else if(allowPartial&&ceiling.arrival>before.arrival+1e-12){spend=available;status='partial-funded';}
  else status='target-unaffordable';
 }
 const after=spend?assess(spend):before;
 return {status,spend,source,player,round,army,available,targetProbability,arrivalReserve,before:before.arrival,after:after.arrival,maximumArrival:ceiling.arrival,remainingBudget:state.reinforcements-spend};
}
// Recompute immediately before applying, use engine's legal deployment API.
export function prepareAssignedOperation(map,state,assignment){
 const plan=planPreparation(map,state,assignment);
 if(plan.spend){deploy(state,plan.source,plan.spend);state.events.at(-1).researchPreparation={...plan,path:[...assignment.path]};}
 return plan;
}
