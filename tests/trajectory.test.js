import test from 'node:test';
import assert from 'node:assert/strict';
import {strategicTrajectory} from '../tools/trajectory.mjs';
function state(lands,troops,regional=0){
 return {round:lands.length+1,checkpoints:lands.map((land,i)=>({kind:'round',round:i+1,factions:[{id:0,territories:land,troops:troops[i],baseIncome:Math.max(3,Math.floor(land/3)),regionalIncome:regional},{id:1,territories:40-land,troops:50,baseIncome:Math.floor((40-land)/3),regionalIncome:4}]})),events:[]};
}
test('repeated exchanges without growth signal stagnation',()=>{
 const s=state([5,5,5,5,5],[20,20,20,20,20]);
 for(let round=2;round<=5;round++)for(const player of [0,1])s.events.push({type:'battle',round,player,defender:1-player,captured:true,attackerLoss:1,defenderLoss:1});
 const before=JSON.stringify(s),a=strategicTrajectory(s,0);
 assert.equal(a.status,'stagnating');assert.equal(a.turnover,8);assert.equal(a.netEfficiency,0);assert.equal(JSON.stringify(s),before);
});
test('army accumulation is distinct from stagnation',()=>{
 assert.equal(strategicTrajectory(state([5,5,5,5],[10,12,14,17]),0).status,'accumulating');
});
test('stable productive heartland is not stagnation by default',()=>{
 assert.equal(strategicTrajectory(state([6,6,6,6],[20,20,20,20],5),0).status,'stable');
});
test('growth and decline distinguished',()=>{
 assert.equal(strategicTrajectory(state([5,6,7,8],[20,20,20,20]),0).status,'progressing');
 assert.equal(strategicTrajectory(state([8,7,6,5],[20,20,20,20]),0).status,'declining');
});
test('insufficient history and incomplete checkpoint sequences are safe',()=>{
 assert.equal(strategicTrajectory(state([5,5],[20,20]),0).status,'insufficient-history');
 const s=state([5,5,5,5,5],[20,20,20,20,20]);s.checkpoints.splice(2,1);
 assert.equal(strategicTrajectory(s,0).status,'insufficient-history');
});
test('current-round events cannot leak into completed history',()=>{
 const s=state([5,5,5,5],[20,20,20,20]);s.events.push({type:'battle',round:5,player:0,defender:1,captured:true,attackerLoss:2,defenderLoss:1});
 assert.equal(strategicTrajectory(s,0).captures,0);
});

test('initial checkpoint is not a completed round',()=>{const s=state([5,5,5],[20,20,20]);s.checkpoints.unshift({...s.checkpoints[0],kind:'initial',round:0});assert.equal(strategicTrajectory(s,0).status,'insufficient-history');});

test('independent dimensions preserve productive economy during churn',()=>{
 const s=state(Array(8).fill(6),Array(8).fill(20),5);
 for(let round=2;round<=8;round++)for(const player of [0,1])s.events.push({type:'battle',round,player,defender:1-player,captured:true});
 const a=strategicTrajectory(s,0);
 assert.equal(a.dimensions.territorial,'exchanging');assert.equal(a.dimensions.economic,'sustaining-regional-income');assert.equal(a.reassessmentSignal,false);
});
test('sustained unproductive turnover is a separate reassessment signal',()=>{
 const s=state(Array(8).fill(5),Array(8).fill(20));
 for(let round=2;round<=8;round++)for(const player of [0,1])s.events.push({type:'battle',round,player,defender:1-player,captured:true});
 assert.equal(strategicTrajectory(s,0).reassessmentSignal,true);
 s.checkpoints.at(-1).factions[0].troops=30;
 assert.equal(strategicTrajectory(s,0).reassessmentSignal,false);
});
