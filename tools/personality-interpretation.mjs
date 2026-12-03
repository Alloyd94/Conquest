// IV.2.6: observational comparative evaluation, never an engine action.
import {PERSONALITIES} from '../js/personalities.js';
import {adjacency} from '../js/combat.js';
import {strategicAssessment} from './strategic-assessment.mjs';
import {regionalInvestments,investmentReturns} from './regional-investment.mjs';
const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
const sum=a=>a.reduce((s,x)=>s+x,0);
const max=a=>Math.max(0,...a);
// All personalities see the same evidence and retain nonzero preferences.
// Initial hypotheses, not fitted to win rates. Balanced is the neutral reference.
export const INTERPRETATION=Object.freeze(Object.fromEntries(Object.entries({
 Consolidator:{economy:1.0,denial:.8,access:1.1,cohesion:1.8,security:1.3,exposure:1.2,cost:1.1,interaction:.65},
 Disruptor:{economy:1.0,denial:1.9,access:1.2,cohesion:.8,security:.9,exposure:.8,cost:1.0,interaction:.65},
 Geographer:{economy:.9,denial:1.0,access:1.8,cohesion:1.2,security:1.1,exposure:1.1,cost:1.0,interaction:.65},
 Economist:{economy:1.8,denial:1.1,access:.9,cohesion:.9,security:1.0,exposure:1.0,cost:1.2,interaction:.65},
 Strategist:{economy:1.0,denial:1.0,access:1.0,cohesion:1.0,security:1.0,exposure:1.0,cost:1.0,interaction:.65},
 Balanced:{economy:1.0,denial:1.0,access:1.0,cohesion:1.0,security:1.0,exposure:1.0,cost:1.0,interaction:.65},
 Architect:{economy:1.3,denial:.8,access:1.0,cohesion:1.1,security:1.8,exposure:1.5,cost:1.1,interaction:.65}
}).map(([k,v])=>[k,Object.freeze(v)])));
// Inputs are public evidence. No inference of hidden cards or enemy intentions.
// Local captures and bounded regional investments are not combat forecasts.
export function interpretationEvidence(map,state,p){
 const a=strategicAssessment(map,state,p),t=state.territories,adj=adjacency(map);
 const income=a.economy.income,scale=Math.max(3,income);
 const own=a.board.find(f=>f.id===p),rivals=a.board.filter(f=>f.id!==p);
 const strongest=max(rivals.map(f=>f.income));
 const economicPressure=clamp((strongest-income)/(2*scale));
 const relativeDecline=clamp(-(a.relativeContext.incomeShareDelta??0)*5);
 const pressure=clamp(.7*economicPressure+.3*relativeDecline);
 const fragmentation=clamp((a.geography.components.length-1)/Math.max(1,own.territories/3));
 const weakEconomicGates=new Set(own.exposedRegions.flatMap(r=>r.weakGates));
 const economicExposure=clamp(sum(own.exposedRegions.filter(r=>r.weakGates.length).map(r=>r.bonus))/scale);
 const regional=regionalInvestments(map,state,p,a);
 const candidates=a.opportunities.map(o=>{
  const linked=a.geography.components.filter(c=>adj[o.to].some(i=>c.territories.includes(i)));
  const otherThreat=max(o.independentThreats.map(h=>Math.max(0,h.troops-1)));
  const newThreat=max(o.nextEnemyTerritories.map(i=>Math.max(0,t[i].troops-1)));
  const ownSurplus=o.attackableTroops;
  // A consistent illustrative garrison and cost proxy, not dice odds or actual troop demand.
  const captureCost=o.defenderTroops+1;
  const preparation=Math.max(0,captureCost+otherThreat-ownSurplus);
  const targetRival=rivals.find(f=>f.id===o.defender);
  const rivalLead=clamp((targetRival.income-income)/(2*scale));
  const completion=regional.find(r=>r.from===o.from&&r.to===o.to&&r.missing.length===1);
  const economicGain=completion?completion.returns.benefit:0;
  const progress=clamp(1/Math.max(1,o.regionMissing))/(1+o.regionMissingTroops/scale);
  const denial=clamp(o.immediateDenialIncome/scale,0,3);
  const access=clamp(o.newlyExposedRivalTerritories.length/3)+clamp(o.nextEconomicAccess/scale);
  const cohesion=clamp(linked.length-1,0,3);
  const relief=clamp(-o.frontierCountDelta,0,3);
  const exposure=clamp(o.frontierCountDelta,0,3)*.35+clamp(newThreat/scale)+clamp(otherThreat/scale)*clamp(o.sourceProtectedIncome/scale);
  const security=relief*.65+clamp((o.relievedFronts??[]).filter(i=>weakEconomicGates.has(i)).length/2);
  const cost=completion?completion.returns.cost:clamp(captureCost/scale,0,4)+clamp(preparation/scale,0,4);
  const defendability=1/(1+exposure);
  return {id:'capture:'+o.from+'>'+o.to,kind:'capture',from:o.from,to:o.to,defender:o.defender,
   ...(completion?{prospect:completion}:{}),
   evidence:{economicGain,progress:completion?0:progress,denial,access,cohesion,security,exposure,cost,defendability,rivalLead,preparation,captureCost,
    ownSurplus,otherThreat,newThreat,completionIncome:o.potentialCompletionIncome,deniedIncome:o.immediateDenialIncome,frontierDelta:o.frontierCountDelta,linkedComponents:linked.length},
   feasibility:{canRoll:ownSurplus>=1,estimatedAdditionalTroops:preparation,conditionalOnCapture:true}};
 });
 // A regional operation is a separate alternative, not extra credit added to
 // every local capture. Only multi-capture connected pockets qualify.
 for(const r of regional){
  if(!r.completePocket||r.missing.length<2)continue;
  const local=candidates.find(c=>c.from===r.from&&c.to===r.to),x=local.evidence;
  const exposure=clamp(r.defenseProxy/scale,0,3)*.45+clamp(r.independent/scale)*clamp(a.geography.commitments.find(f=>f.territory===r.from).protectedIncome/scale);
  // Count operation costs once, amortized against expected recurring benefit.
  // No predicted gains in other regions, denial or connectivity after later captures.
  candidates.push({id:'region:'+r.region+':'+r.from+'>'+r.to,kind:'region',from:r.from,to:r.to,defender:local.defender,region:r.region,prospect:r,
   evidence:{...x,economicGain:r.potential,progress:0,denial:0,access:0,cohesion:0,security:0,
    exposure,cost:r.returns.cost,
    defendability:1/(1+exposure),preparation:r.additional,captureCost:r.captureCost,completionIncome:r.bonus,deniedIncome:0},
   feasibility:{canRoll:local.feasibility.canRoll,estimatedAdditionalTroops:r.additional,conditionalOnCapture:true,conditionalOnRegionalCompletion:true}});
 }
 // Reinforcement alternatives include defensive investment and waiting, not only attacks.
 for(const f of a.geography.commitments){
  const deficit=Math.max(0,f.maxThreat-1-f.troops);
  const protectedValue=clamp(f.protectedIncome/scale,0,3);
  const shelteredValue=clamp(f.shelteredTerritories.length/Math.max(1,own.territories));
  const security=clamp(deficit/scale,0,2)*(.35+protectedValue+shelteredValue);
  candidates.push({id:'defend:'+f.territory,kind:'defend',from:f.territory,
   evidence:{economicGain:0,progress:0,denial:0,access:0,cohesion:0,security,exposure:0,cost:clamp(deficit/scale,0,4),
    defendability:1,rivalLead:0,preparation:deficit,captureCost:0,protectedIncome:f.protectedIncome,deficit,armyShare:f.armyShare},
   feasibility:{estimatedAdditionalTroops:deficit,conditionalOnCapture:false}});
 }
 candidates.push({id:'hold',kind:'hold',evidence:{economicGain:0,progress:0,denial:0,access:0,cohesion:0,security:0,exposure:0,cost:0,defendability:1,rivalLead:0,preparation:0,captureCost:0},feasibility:{estimatedAdditionalTroops:0,conditionalOnCapture:false}});
 return {player:p,round:state.round,context:{income,pressure,economicPressure,relativeDecline,fragmentation,economicExposure,historyKnown:a.continuity.historyKnown,
  regionalIncome:a.economy.regional,continuousIncome:a.continuity.uninterruptedRegionalIncome,
  historicalRegionalIncome:a.continuity.averageRegionalIncome,regionalRounds:a.continuity.regionalRounds,sampleRounds:a.continuity.sampleRounds},candidates};
}
export function interpretEvidence(evidence,personality){
 const base=INTERPRETATION[personality];if(!base)throw Error('Unknown personality');
 const c=evidence.context,weights={...base};
 // Everyone responds to the same context; Strategist changes emphasis more,
 // with bounded adjustments rather than superior information or a hard mode.
 const adaptation=personality==='Strategist'?.65:.25;
 weights.economy*=1+adaptation*c.pressure;
 weights.cohesion*=1+adaptation*c.fragmentation;
 weights.security*=1+adaptation*c.economicExposure;
 const evaluations=evidence.candidates.map(o=>{
  const x=o.evidence;
  const terms={
   economy:weights.economy*(x.economicGain+.55*x.progress),
   denial:weights.denial*x.denial*(1+.55*x.rivalLead+.25*c.pressure),
   access:weights.access*x.access,
   cohesion:weights.cohesion*x.cohesion,
   security:weights.security*x.security,
   exposure:-weights.exposure*x.exposure,
   cost:-weights.cost*x.cost*.55,
   context: (o.kind==='capture'||o.kind==='region')?.25*c.pressure*(x.economicGain+x.progress+x.denial):0,
   interaction:0
  };
  // Interactions express philosophy, not exclusive capabilities. Common terms
  // above already account for all dimensions for every personality.
  const common=x.economicGain*x.defendability+x.denial*clamp(x.access+x.economicGain)+x.cohesion*x.defendability;
  const specific={
   Architect:x.economicGain*x.defendability+x.security*clamp(x.economicGain+x.progress),
   Economist:x.economicGain/(1+x.cost),
   Disruptor:x.denial*clamp(x.access+x.economicGain)*(1+x.rivalLead),
   Geographer:x.access*clamp(x.progress+x.denial+x.cohesion+x.economicGain),
   Consolidator:x.cohesion*x.defendability,
   Strategist:c.pressure*(x.economicGain+x.denial)+c.fragmentation*x.cohesion+c.economicExposure*x.security,
   Balanced:0
  }[personality];
  terms.interaction=weights.interaction*(.25*common+.75*specific);
  // Holding is a real comparison, not a forced attack. Economic continuity
  // informs its value; increasing pressure discounts waiting, never bans it.
  if(o.kind==='hold'){
   const recurring=clamp(c.regionalIncome/Math.max(3,c.income));
   const reliability=c.historyKnown&&c.sampleRounds>0?clamp(c.regionalRounds/c.sampleRounds):null;
   // Existing income is common to every alternative, not counted as a new
   // bonus from waiting. Reward preservation only, with observed reliability.
   terms.security=.35*(1-c.pressure)*(1+recurring*(1+(reliability??0)*.5))*(1-.5*c.economicExposure);
   // A one-round delay sacrifices a feasible incremental economic return,
   // not the full value of a region. Only positive six-round net prospects
   // that require at most one income round of preparation are considered.
   const forgone=max(evidence.candidates.filter(a=>a.prospect&&a.prospect.completePocket&&a.prospect.returns.delay<=1&&a.prospect.returns.horizons.find(h=>h.rounds===6).net>0).map(a=>Math.max(0,a.prospect.bonus-a.prospect.returns.upkeepPerRound)));
   terms.context=-.25*c.pressure*clamp(forgone/Math.max(3,c.income));
  }
  return {...o,terms,score:sum(Object.values(terms))};
 });
 evaluations.sort((a,b)=>b.score-a.score||(a.id<b.id?-1:a.id>b.id?1:0));
 return {personality,weights,context:c,evaluations};
}
export function comparePersonalities(map,state,p){
 const evidence=interpretationEvidence(map,state,p);
 return {evidence,interpretations:PERSONALITIES.map(personality=>interpretEvidence(evidence,personality))};
}
