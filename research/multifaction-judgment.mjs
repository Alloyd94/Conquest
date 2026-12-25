// Research-only: replace additive rival damage credit with change in competitive pressure.
import {forceBudget,affordabilityContext} from './force-affordability.mjs';
import {valueOutcome} from './comparative-judgment.mjs';
const sum=(xs,f)=>xs.reduce((n,x)=>n+f(x),0);
// Fixed baseline rival set, including eliminated rivals as zero. No identity-specific preferences.
function pressure(xs,leaderWeight){return leaderWeight*Math.max(0,...xs)+(1-leaderWeight)*sum(xs,x=>x)/xs.length;}
export function competitiveEffects(c,o,{leaderWeight=.7}={}){
 if(!Number.isFinite(leaderWeight)||leaderWeight<0||leaderWeight>1)throw Error('invalid leader weight');
 if(!c.rivals.length||o.player!==c.player)throw Error('contested acting faction required');
 const own=o.factions.find(f=>f.id===c.player);if(!own)throw Error('missing actor');
 const rivals=c.rivals.map(r=>{const f=o.factions.find(x=>x.id===r.id);if(!f||!Number.isFinite(f.troopsLost)||f.troopsLost<0||f.troopsLost>r.troops||f.incomeBefore!==r.income||!Number.isFinite(f.incomeAfter)||f.incomeAfter<0||f.incomeAfter-r.income!==f.incomeDelta)throw Error('invalid rival outcome');return {id:r.id,beforeTroops:r.troops,afterTroops:r.troops-f.troopsLost,beforeIncome:r.income,afterIncome:f.incomeAfter,territoryDelta:f.territoryDelta};});
 const totalBefore=c.own.troops+sum(rivals,r=>r.beforeTroops),totalAfter=c.own.troops-own.troopsLost+sum(rivals,r=>r.afterTroops);
 const troopRelief=pressure(rivals.map(r=>r.beforeTroops),leaderWeight)-pressure(rivals.map(r=>r.afterTroops),leaderWeight);
 const incomeRelief=pressure(rivals.map(r=>r.beforeIncome),leaderWeight)-pressure(rivals.map(r=>r.afterIncome),leaderWeight);
 return {troopRelief,incomeRelief,leaderWeight,leaderBefore:Math.max(...rivals.map(r=>r.beforeTroops)),leaderAfter:Math.max(...rivals.map(r=>r.afterTroops)),rivals:rivals.map(r=>({...r,shareBefore:r.beforeTroops/totalBefore,shareAfter:r.afterTroops/totalAfter,shareDelta:r.afterTroops/totalAfter-r.beforeTroops/totalBefore,untouched:r.beforeTroops===r.afterTroops&&r.beforeIncome===r.afterIncome&&r.territoryDelta===0})),ownShareBefore:c.own.troops/totalBefore,ownShareAfter:(c.own.troops-own.troopsLost)/totalAfter};
}
export function competitiveValue(c,o,opts){
 const v=valueOutcome(c,o),effects=competitiveEffects(c,o,opts),own=o.factions.find(f=>f.id===c.player),w=c.weights;
 // Replace, do not add a second penalty for a third party's share gain.
 const parts={...v.parts,enemyLoss:w.enemyCasualty*effects.troopRelief,income:w.income*(own.incomeDelta+effects.incomeRelief)};
 return {parts,value:sum(Object.values(parts),x=>x),victory:v.victory,effects};
}
export function compareCompetitive(ctx,decisions,opts){
 if(!Array.isArray(decisions)||!decisions.length||new Set(decisions.map(d=>d.label)).size!==decisions.length)throw Error('unique decisions required');
 const budget=forceBudget(ctx),ranking=decisions.map(d=>{
 if(!d.label||!Array.isArray(d.rows)||!d.rows.length||d.rows.some(r=>!Number.isFinite(r.weight)||r.weight<0||r.weight>1)||Math.abs(sum(d.rows,r=>r.weight)-1)>1e-8)throw Error('complete scenario probabilities required');
 if(d.source==null&&d.rows.some(r=>r.outcome.kind!=='hold'))throw Error('operation source required');
 const c=affordabilityContext(ctx,budget,d.source??null),branches=d.rows.map(r=>({...competitiveValue(c,r.outcome,opts),weight:r.weight}));
 const expected=sum(branches,r=>r.weight*r.value),downside=sum(branches,r=>r.weight*Math.max(0,-r.value)),victoryProbability=sum(branches,r=>r.weight*Number(r.victory));
 return {label:d.label,expected,downside,victoryProbability,score:expected-c.weights.downside*downside,branches,affordability:c.affordability};});
 ranking.sort((a,b)=>Number(b.victoryProbability>=1-1e-12)-Number(a.victoryProbability>=1-1e-12)||b.score-a.score||a.label.localeCompare(b.label));
 return {budget,ranking,method:'experimental leader/mean competitive pressure; supplied outcomes only'};
}
