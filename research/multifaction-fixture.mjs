import {createGame,validateState} from '../js/engine.js';
import {checkpoint} from '../js/chronicles.js';
import {createOutcomeContext,describeOutcome,holdOutcome} from './unified-outcomes.mjs';
import {createLifecycle,lifecycleStep,resolveLifecycle} from './reused-lifecycle.mjs';
import {seeded} from './execution-fixture.mjs';
import {certain} from './comparative-fixture.mjs';
export function multiplayer({violet=95,jade=115,army=65,bonus=0}={}){
 const ids=['home','base','v','vr','j','jr','vv','jj'];
 const map={id:'multifaction-test',schemaVersion:1,economy:'diminishing-k',territories:ids.map((id,i)=>({id,region:i<2?'home':i===2?'v':i===4?'j':'other'})),regions:[{id:'home',bonus:0},{id:'v',bonus},{id:'j',bonus},{id:'other',bonus:0}],edges:[['home','base'],['base','v'],['base','j'],['v','vr'],['j','jr'],['vr','jr'],['vr','vv'],['jr','jj']]};
 const state=createGame(map,{factions:Array.from({length:3},()=>({type:'ai',personality:'Balanced'})),startingTroops:3,cards:false});
 Object.assign(state,{phase:'attack',turn:0,round:1,turnStarted:true,reinforcements:0,territories:{home:{owner:0,troops:101-army},base:{owner:0,troops:army-1},v:{owner:1,troops:20},vr:{owner:1,troops:20},j:{owner:2,troops:20},jr:{owner:2,troops:20},vv:{owner:1,troops:violet-40},jj:{owner:2,troops:jade-40}}});for(const p of state.players)p.pool=0;
 checkpoint(map,state,'initial',0);validateState(map,state);
 const ctx=createOutcomeContext(map,state),hold=holdOutcome(ctx);
 const choices=['v','j'].map(target=>{const s=structuredClone(state),l=createLifecycle(map,s,{player:0,round:1,source:'base',path:[target]}),rng=seeded(17);let n=0;while(l.op.status==='active'&&n++<200)lifecycleStep(l,s,rng);if(n>=200||s.territories[target].owner!==0)throw Error('fixture must capture');resolveLifecycle(l,s,{destination:'base',moved:19},seeded(2));return {...certain(target,describeOutcome(ctx,s,{label:target,kind:'recovery',evidence:'observed'})),source:'base'};});
 return {ctx,decisions:[certain('Hold',hold),...choices]};
}
