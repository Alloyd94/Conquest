// Research-only single-turn execution. Conditional agreement is not a production decision policy.
import {rankIndependent} from './independent-ranking.mjs';
import {createOutcomeContext,describeOutcome} from './unified-outcomes.mjs';
import {attack,advanceTroops,fortify} from '../js/combat.js';
import {beginFortify,endTurn,validateState} from '../js/engine.js';
import {coverage} from './responsibility-transformation.mjs';
import {transferFromCoverage} from './reuse-transfer.mjs';
export function autonomousTurn(map,state,{forecast={},rng,maxExecutionRolls=20000}={}){
 if(typeof rng!=='function'||!Number.isSafeInteger(maxExecutionRolls)||maxExecutionRolls<1)throw Error('explicit execution RNG and valid budget required');
 const ctx=createOutcomeContext(map,state),ranking=rankIndependent(ctx,forecast),intent=ranking.preferred;
 if(!intent)return {status:ranking.status,intent:null,ranking,rolls:0,captured:[]};
 const actor=state.turn,trace=[],captured=[];let rolls=0,loss=0,kills=0,resolution=null,reason=intent.action;
 let route=null,from=null;
 if(intent.action==='attack-now'){
  route=[...ranking.found.shortlist,...ranking.found.preparation].find(r=>r.label===intent.label);
  if(!route)throw Error('selected route missing');from=route.source;
  const bound=state.territories[from].troops+route.path.reduce((s,id)=>s+state.territories[id].troops,0);
  if(bound>maxExecutionRolls)return {status:'execution-budget-limited',intent,ranking,rolls:0,captured:[]};
  reason='completed';
  for(const to of route.path){
   while(state.territories[from].troops>1){
    const b=attack(map,state,from,to,{dice:3,blitz:false,rng});rolls+=b.rolls;loss+=b.attackerLoss;kills+=b.defenderLoss;
    if(b.captured){captured.push(to);if(state.pendingAdvance)advanceTroops(state,state.territories[from].troops-1);from=to;}
    validateState(map,state);trace.push({to,at:from,remaining:state.territories[from].troops,captured:b.captured,loss,kills});
    if(b.captured)break;
   }
   if(state.winner!==null){reason='victory';break;}
   if(state.territories[to].owner!==actor){reason='exhausted';break;}
  }
 }
 if(state.winner===null){
  if(from){resolution=transferFromCoverage(coverage(ctx.top,state,actor,from),state,from,{maxOptions:8}).options.sort((a,b)=>a.connectedShortfall-b.connectedShortfall||a.moved-b.moved||a.destination.localeCompare(b.destination))[0];}
  beginFortify(state);if(resolution?.moved)fortify(map,state,from,resolution.destination,resolution.moved,rng);else endTurn(map,state,rng);
 }
 validateState(map,state);
 const outcome=describeOutcome(ctx,state,{label:intent.label??'Hold',kind:intent.action==='attack-now'?'offensive':'hold',evidence:'observed'});
 return {status:'executed',intent,ranking,rolls,captured,loss,kills,trace,resolution,reason,outcome,nextPlayer:state.turn,pendingPreparation:intent.action==='prepare'?intent.label:null};
}
