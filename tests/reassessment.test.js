import test from 'node:test';
import assert from 'node:assert/strict';
import {reconsiderObjective} from '../js/reassessment.js';
function fixture(){
 const t={a:{owner:0,troops:6},b:{owner:1,troops:9},c:{owner:0,troops:8},d:{owner:1,troops:2}};
 const events=[];
 for(let round=2;round<=8;round++)for(const player of [0,1])events.push({type:'battle',round,region:'A',player,defender:1-player,captured:true});
 const state={round:9,players:[{goal:'A',personality:'Architect'}],events,checkpoints:Array.from({length:8},(_,i)=>({kind:'round',round:i+1,factions:[{id:0,territories:5,troops:20,baseIncome:3,regionalIncome:0},{id:1,territories:10,troops:40,baseIncome:3,regionalIncome:4}]}))};
 const c={state,p:0,t,land:['a','c'],held:{A:null,B:null},byId:{a:{region:'A'},b:{region:'A'},c:{region:'B'},d:{region:'B'}},enemies:i=>i==='a'?['b']:['d'],reserve:()=>2};
 const prospects=[{id:'B',score:6,effort:1,missing:3,income:3},{id:'A',score:4.4,effort:3,missing:4,income:3}];
 return {c,prospects};
}
test('persistent local churn permits a modestly better affordable alternative',()=>{
 const {c,prospects}=fixture(),before=JSON.stringify(c.state);
 assert.equal(reconsiderObjective(c,prospects,2.5)?.id,'B');assert.equal(JSON.stringify(c.state),before);
});
test('productive economy, accumulation, and successful disruption preserve normal persistence',()=>{
 for(const change of [c=>c.state.checkpoints.forEach(s=>s.factions[0].regionalIncome=2),c=>c.state.checkpoints.at(-1).factions[0].troops=30,c=>c.state.events[0].bonusBroken=true]){
 const {c,prospects}=fixture();change(c);assert.equal(reconsiderObjective(c,prospects,2.5),null);}
});
test('do not switch on global churn in another theater',()=>{
 const {c,prospects}=fixture();c.state.events.forEach(e=>e.region='B');assert.equal(reconsiderObjective(c,prospects,2.5),null);
});
test('preserve near completion, reject unaffordable alternatives and small differences',()=>{
 for(const change of [({prospects})=>Object.assign(prospects[1],{missing:1,effort:1.8}),({c})=>c.t.d.troops=50,({prospects})=>prospects[0].score=5]){
 const f=fixture();change(f);assert.equal(reconsiderObjective(f.c,f.prospects,2.5),null);}
});
test('no history means no change',()=>{const {c,prospects}=fixture();c.state.checkpoints=[];assert.equal(reconsiderObjective(c,prospects,2.5),null);});
