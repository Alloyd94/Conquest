// Mathematical Foundations III: descriptive strategic return, research only.
import {income} from '../js/engine.js';
import {bestSet,SYMBOLS,HAND_LIMIT} from '../js/cards.js';
import {adjacency} from '../js/combat.js';
import {routeCapacity} from './resource-valuation.mjs';
// Expected immediate redeemable value at next exchange, not total lifetime card value.
export function cardOpportunity(hand,{enabled=true,captured=false}={}){
 if(!enabled||captured||hand.length>=HAND_LIMIT)return 0;
 const before=bestSet(hand).value;
 return SYMBOLS.reduce((n,s)=>n+bestSet([...hand,s]).value-before,0)/SYMBOLS.length;
}
function snapshot(map,state,p){
 const adj=adjacency(map),t=state.territories,own=Object.keys(t).filter(i=>t[i].owner===p);
 const fronts=own.filter(i=>adj[i].some(j=>t[j].owner!==null&&t[j].owner!==p));
 const reached=new Set(),components=[];
 for(const i of own){if(reached.has(i))continue;const q=[i],component=[];reached.add(i);while(q.length){const x=q.pop();component.push(x);for(const y of adj[x])if(t[y].owner===p&&!reached.has(y)){reached.add(y);q.push(y);}}components.push(component);}
 const access=new Set(fronts.flatMap(i=>adj[i].filter(j=>t[j].owner!==null&&t[j].owner!==p)));
 return {land:own.length,income:income(map,state,p),fronts:fronts.length,components:components.length,access:access.size};
}
// Ownership-only hypothetical. No combat forecast, troop positioning or enemy response.
export function ownershipReturn(map,state,p,targets){
 const t=state.territories,adj=adjacency(map);
 const next={...state,territories:{...t}};
 const before=snapshot(map,state,p),rivals=state.players.filter(x=>x.id!==p);
 const oldIncome=rivals.map(r=>income(map,state,r.id));
 const seen=new Set();
 for(const id of targets){
  if(!t[id]||t[id].owner===null||t[id].owner===p||seen.has(id)||!adj[id].some(j=>next.territories[j].owner===p))throw Error('Invalid hypothetical capture sequence');
  next.territories[id]={...t[id],owner:p};seen.add(id);
 }
 const after=snapshot(map,next,p);
 return {territories:after.land-before.land,ownIncome:after.income-before.income,
  deniedIncome:rivals.map((r,i)=>({player:r.id,delta:oldIncome[i]-income(map,next,r.id)})),
  frontierDelta:after.fronts-before.fronts,componentDelta:after.components-before.components,
  accessDelta:after.access-before.access,victory:after.land===map.territories.length};
}
// Every achieved prefix has its own value. No full-route readiness gate.
// Probability-weighted ownership deltas, assuming static board and full commitment.
export function routeReturn(map,state,p,source,targets){
 const t=state.territories,adj=adjacency(map);
 if(t[source]?.owner!==p||!targets.length||!targets.every((id,i)=>t[id]&&adj[i?targets[i-1]:source].includes(id)))throw Error('Invalid route');
 const prefixes=targets.map((_,i)=>ownershipReturn(map,state,p,targets.slice(0,i+1)));
 const forecast=routeCapacity(t[source].troops-1,targets.map(id=>t[id].troops));
 const outcomes=prefixes.map((value,i)=>({captures:i+1,probability:Math.max(0,forecast.steps[i].captureProbability-(forecast.steps[i+1]?.captureProbability??0)),value}));
 const none=1-forecast.steps[0].captureProbability;
 const expected=key=>outcomes.reduce((n,x)=>n+x.probability*x.value[key],0);
 const card=cardOpportunity(state.players.find(x=>x.id===p).hand,{enabled:state.cards,captured:state.captured});
 return {none,outcomes,expectedCaptures:forecast.expectedCaptures,expectedIncomeDelta:expected('ownIncome'),expectedDeniedIncome:state.players.filter(x=>x.id!==p).map(r=>({player:r.id,delta:outcomes.reduce((n,x)=>n+x.probability*x.value.deniedIncome.find(y=>y.player===r.id).delta,0)})),expectedImmediateCardOption:outcomes.reduce((n,x)=>n+x.probability*(x.value.victory?0:card),0),victoryProbability:outcomes.reduce((n,x)=>n+(x.value.victory?x.probability:0),0)};
}
