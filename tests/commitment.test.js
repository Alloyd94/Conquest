import test from 'node:test';import assert from 'node:assert/strict';import {commitment,committedDeployment,committedFortification} from '../js/commitment.js';
function fixture(){
 const t={a:{owner:0,troops:14},b:{owner:0,troops:11},c:{owner:0,troops:1},d:{owner:1,troops:23},e:{owner:1,troops:2}};
 const regions=[{id:'A',ids:['a','b','c','d'],bonus:3},{id:'B',ids:['e'],bonus:2}],adj={a:['b','c','d'],b:['a','c','d'],c:['a','b','e'],d:['a','b'],e:['c']};
 const reserve=i=>({a:13,b:6,c:1}[i]??1);
 return {p:0,t,regions,held:{A:null,B:1},adj,byRegion:Object.fromEntries(regions.map(r=>[r.id,r])),byId:Object.fromEntries(regions.flatMap(r=>r.ids.map(i=>[i,{region:r.id}]))),land:['a','b','c'],state:{players:[{personality:'Balanced',commitment:{region:'A',i:'a',j:'d'}}],aiTurn:{}},reserve,enemies:i=>adj[i].filter(j=>t[j].owner!==0),w:{attack:1,guard:.6},objective:{id:'A',effort:1}};
}
test('a persistent affordable plan receives partial reinforcement rather than requiring all troops immediately',()=>{const c=fixture();c.t.d.troops=20;const p=commitment(c);assert.equal(p.i,'a');assert.equal(committedDeployment(c,3).n,1);c.state.aiTurn={commitmentBudget:1,commitmentSpent:1};assert.equal(committedDeployment(c,2),null);});
test('mobilization retains full donor reserve, and cannot strip a defended choke point',()=>{const c=fixture();c.t.d.troops=20;assert.deepEqual(committedFortification(c),{a:'b',b:'a',n:5});c.reserve=i=>c.t[i].troops;assert.equal(committedFortification(c),null);});
test('a completed regional economy with a defensive deficit takes priority',()=>{const c=fixture();c.t.d.troops=20;c.held.A=0;c.reserve=i=>i==='c'?3:1;assert.equal(committedDeployment(c,5),null);assert.equal(committedFortification(c),null);});
test('a lost objective or an unreachable donor cannot sustain commitment',()=>{const c=fixture();c.t.d.troops=20;c.adj.a=['d'];c.adj.b=['c','d'];c.adj.c=['b','e'];assert.notEqual(commitment(c)?.i,'a');c.objective=null;assert.equal(commitment(c),null);});
test('personality preparation fractions remain distinct',()=>{const c=fixture();c.t.d.troops=20;c.state.players[0].personality='Architect';assert.equal(committedDeployment(c,5)?.n,2);c.state.players[0].personality='Economist';assert.equal(committedDeployment(c,5)?.n,3);});
