// Research-only opponent incentive policy. No claim of calibrated intentions.
import {responseOptions} from './opponent-response.mjs';
import {deploy,beginAttack,beginFortify,validateState} from '../js/engine.js';
import {attack,advanceTroops,fortify} from '../js/combat.js';
import {createOutcomeContext,describeOutcome} from './unified-outcomes.mjs';
import {forceBudget,affordabilityContext} from './force-affordability.mjs';
import {competitiveValue} from './multifaction-judgment.mjs';
import {seeded} from './execution-fixture.mjs';
import {transferFromCoverage} from './reuse-transfer.mjs';
import {coverage} from './responsibility-transformation.mjs';
// Common actor-wide weights, compare deployment+attack vs defensive deployment.
export function committedResponse(map,state,focal,{remembered=null,samples=4,limit=2,maxRolls=2000,seed=17}={}){
 if(!Number.isSafeInteger(samples)||samples<1||samples>32||!Number.isSafeInteger(limit)||limit<1||limit>8||!Number.isSafeInteger(maxRolls)||maxRolls<0||!Number.isSafeInteger(seed))throw Error('invalid response budget');
 const o=responseOptions(map,state,focal,{limit}),actor=state.turn,t=state.territories;
 const adj=new Map(map.territories.map(x=>[x.id,[]]));for(const [a,b] of map.edges){adj.get(a).push(b);adj.get(b).push(a);}
 const threat=id=>Math.max(0,...adj.get(id).filter(j=>t[j].owner!==actor).map(j=>t[j].troops))-t[id].troops;
 const owned=Object.keys(t).filter(id=>t[id].owner===actor),front=owned.filter(id=>adj.get(id).some(j=>t[j].owner!==actor));
 const defensive=(front.length?front:owned).sort((a,b)=>threat(b)-threat(a)||a.localeCompare(b))[0];
 function deployed(id){const s=structuredClone(state);if(s.reinforcements)deploy(s,id,s.reinforcements);beginAttack(s);return s;}
 const hold=deployed(defensive),base=createOutcomeContext(map,hold),common=affordabilityContext(base,forceBudget(base));
 const extra=remembered?[{from:remembered.source,to:remembered.path[0],target:t[remembered.path[0]].owner}]:[];
 const candidates=[...new Map([...o.focal,...o.thirdParty,...o.options,...extra].map(c=>[JSON.stringify([c.from,c.to]),c])).values()].sort((a,b)=>a.from.localeCompare(b.from)||a.to.localeCompare(b.to));
 const rows=[{mode:'hold',choice:null,score:0,samples:0}],quota=Math.floor(maxRolls/Math.max(1,candidates.length));let rolls=0;
 for(const choice of candidates){let used=0,values=[],wins=0,captures=0;const start=deployed(choice.from);
  // Board is compared against the defensive deployment, with the same total reinforcement income.
  for(let i=0;i<samples;i++){const s=structuredClone(start),rng=seeded((seed+Math.imul(i+1,2654435761))>>>0);let captured=false;
   while(s.territories[choice.from].troops>1){if(used>=quota)break;used++;rolls++;const b=attack(map,s,choice.from,choice.to,{rng,dice:3,blitz:false});if(b.captured){captured=true;if(s.pendingAdvance)advanceTroops(s,s.territories[choice.from].troops-1);break;}}
   if(!captured&&s.territories[choice.from].troops>1)break;
   if(s.winner===null){const from=captured?choice.to:choice.from;const best=transferFromCoverage(coverage(base.top,s,actor,from),s,from,{maxOptions:8}).options.sort((a,b)=>a.connectedShortfall-b.connectedShortfall||a.moved-b.moved||a.destination.localeCompare(b.destination))[0];if(best.moved){beginFortify(s);fortify(map,s,from,best.destination,best.moved,rng);}}
   validateState(map,s);const out=describeOutcome(base,s,{label:'rival',kind:'offensive'});const v=competitiveValue(common,out);
   // Do not reward the same casualties as both rival damage and reduced adjacent demand.
   // Evaluate geometry and own allocation against the pre-battle strength of still-hostile sites.
   const fixed=structuredClone(s);for(const id of base.top.ids)if(fixed.territories[id].owner!==actor&&fixed.territories[id].owner===base.before.territories[id].owner)fixed.territories[id].troops=base.before.territories[id].troops;
   const own=base.top.ids.find(id=>fixed.territories[id].owner===actor),c=coverage(base.top,fixed,actor,own),short=c.assessment.borders.reduce((n,b)=>n+b.shortfall,0);
   const adjusted=v.value-v.parts.shortfall-v.parts.demand-common.weights.shortfall*(short-base.baseline.shortfall)-common.weights.demand*(c.frontierDemand-base.baseline.demand);
   values.push(adjusted);wins+=Number(v.victory);captures+=Number(captured);
  }
  const complete=values.length===samples;rows.push({mode:choice.target===focal?'focal':'third-party',choice,samples:values.length,score:complete?values.reduce((a,b)=>a+b,0)/samples-common.weights.downside*values.reduce((a,b)=>a+Math.max(0,-b),0)/samples:null,wins,captures,rolls:used});
 }
 const complete=rows.every(r=>r.score!==null);const ranking=rows.filter(r=>r.score!==null).sort((a,b)=>b.score-a.score||Number(b.mode==='hold')-Number(a.mode==='hold')||JSON.stringify(a.choice).localeCompare(JSON.stringify(b.choice)));
 // Terminal wins are evidence, not certainty; retain diagnostic rather than force policy.
 return {actor,defensive,rows,ranking,complete,rolls,preferred:complete?ranking[0]:null,method:'bounded single-battle actor-perspective simulations; deterministic incentive policy, not intent probabilities'};
}
