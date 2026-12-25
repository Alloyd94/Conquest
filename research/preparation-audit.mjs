import {createGame,validateState} from '../js/engine.js';
import {planPreparation,prepareAssignedOperation} from './operation-preparation.mjs';
import {assessRoute} from './operational-feasibility.mjs';
import assert from 'node:assert/strict';
const ids=['s',...Array.from({length:16},(_,i)=>`e${i}`),'extra'];
const map={id:'corridor',schemaVersion:1,territories:ids.map(id=>({id,region:id==='s'?'h':'r'})),regions:[{id:'h',bonus:0},{id:'r',bonus:8}],edges:ids.slice(1).map((id,i)=>[ids[i],id])};
function fixture(army,budget){const state=createGame(map,{factions:[{type:'ai',personality:'Balanced'},{type:'ai',personality:'Architect'}],startingTroops:10,cards:false});Object.assign(state,{phase:'reinforce',turn:0,round:1,turnStarted:true,reinforcements:budget});for(const p of state.players)p.pool=0;for(const id of ids)state.territories[id]={owner:id==='s'?0:1,troops:id==='s'?army:id==='e0'?6:1};return state;}
const rows=[];for(const army of [20,25,30,35,40])for(const budget of [3,6,10,15])for(const targetProbability of [.5,.8,.95])for(const allowPartial of [false,true]){
 const state=fixture(army,budget),a={player:0,round:1,source:'s',path:ids.slice(1,-1),maxInvestment:budget,targetProbability,allowPartial};
 const before=JSON.stringify(state),p=planPreparation(map,state,a);assert.equal(JSON.stringify(state),before);assert.deepEqual(prepareAssignedOperation(map,state,a),p);assert.ok(validateState(map,state));assert.equal(state.reinforcements,budget-p.spend);assert.equal(state.territories.s.troops,army+p.spend);if(p.status==='target-funded'){assert.ok(p.after>=targetProbability);assert.ok(assessRoute(army+p.spend-1,[6,...Array(15).fill(1)]).arrival<targetProbability);}if(p.status==='partial-funded')assert.ok(allowPartial&&p.after>p.before&&p.after<targetProbability);rows.push({army,budget,targetProbability,allowPartial,...p});
}
console.log(JSON.stringify({cases:rows.length,statusCounts:Object.fromEntries(Object.entries(Object.groupBy(rows,r=>r.status)).map(([k,v])=>[k,v.length])),rows},null,2));
