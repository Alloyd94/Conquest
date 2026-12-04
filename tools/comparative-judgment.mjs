// Mathematical Foundations IV: experimental comparative judgment.
// Not imported by the production AI. No random draws or state mutations.
import {rollDistribution} from './math-foundation.mjs';
import {routeCapacity} from './resource-valuation.mjs';
// All supplied values are in a common illustrative troop-equivalent unit.
// Compare a single roll plus the option to reconsider with stopping now.
// Capture return is incremental; ownLossPrice includes alternative use of troops.
// Enemy loss credit must not duplicate benefits already in captureReturn.
// No forecast of opponent reactions, and no production thresholds or coefficients.
export function stoppingValue({attackers,defenders,captureReturn,ownLossPrice=1,enemyLossCredit=0}){
 for(const n of [attackers,defenders])if(!Number.isSafeInteger(n)||n<1||n>250)throw Error('Expected 1–250 troops');
 for(const n of [captureReturn,ownLossPrice,enemyLossCredit])if(!Number.isFinite(n)||n<0)throw Error('Expected nonnegative finite values');
 const dp=Array.from({length:attackers+1},()=>new Float64Array(defenders+1));
 for(let a=0;a<=attackers;a++)dp[a][0]=captureReturn;
 let attack=0;
 for(let a=1;a<=attackers;a++)for(let d=1;d<=defenders;d++){
  const roll=rollDistribution(Math.min(3,a),Math.min(2,d)).reduce((sum,o)=>sum+o.p*(dp[a-o.attackerLoss][d-o.defenderLoss]-ownLossPrice*o.attackerLoss+enemyLossCredit*o.defenderLoss),0);
  dp[a][d]=Math.max(0,roll);
  if(a===attackers&&d===defenders)attack=roll;
 }
 return {hold:0,attack,preferred:attack>1e-9?'attack':'hold',optionValue:dp[attackers][defenders]};
}
// Compare troop allocations with the same fixed budget, using partial captures.
// Not a production utility: values per incremental capture supplied by experimenter.
// No extra reward for merely funding a route or reaching a readiness threshold.
export function allocationReturn({attackers,defenders,stepReturns}){
 if(stepReturns.length!==defenders.length||stepReturns.some(v=>!Number.isFinite(v)))throw Error('Expected one finite incremental return per target');
 const f=routeCapacity(attackers,defenders);
 const gross=f.steps.reduce((n,s,i)=>n+s.captureProbability*stepReturns[i],0);
 const losses=f.steps.reduce((n,s)=>n+s.expectedAttackerLoss,0);
 return {gross,losses,expectedCaptures:f.expectedCaptures,completion:f.completionProbability};
}
export function compareAllocations({budget,options,ownLossPrice=1}){
 if(!Number.isSafeInteger(budget)||budget<0||!Number.isFinite(ownLossPrice)||ownLossPrice<0)throw Error('Invalid budget or cost');
 return options.map(o=>{
  if(!Number.isSafeInteger(o.additional)||o.additional<0||o.additional>budget)throw Error('Invalid allocation');
  const before=allocationReturn(o),after=allocationReturn({...o,attackers:o.attackers+o.additional});
  return {id:o.id,additional:o.additional,grossGain:after.gross-before.gross,lossDelta:after.losses-before.losses,netGain:after.gross-before.gross-ownLossPrice*(after.losses-before.losses)};
 }).sort((a,b)=>b.netGain-a.netGain||a.id.localeCompare(b.id));
}
