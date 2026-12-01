import test from 'node:test';import assert from 'node:assert/strict';import {regionProspects,strategicObjective,objectiveValue,strategicPreparation} from '../js/strategy.js';
function fixture(){
 const t={a:{owner:0,troops:9},b:{owner:1,troops:30},c:{owner:1,troops:20},d:{owner:2,troops:1},e:{owner:0,troops:6}};
 const regions=[{id:'A',ids:['a','b','c'],bonus:7},{id:'B',ids:['d','e'],bonus:3}];
 const adj={a:['b','e'],b:['a','c'],c:['b','d'],d:['c','e'],e:['a','d']};
 return {p:0,t,regions,held:{A:null,B:null},adj,byRegion:Object.fromEntries(regions.map(r=>[r.id,r])),byId:Object.fromEntries(regions.flatMap(r=>r.ids.map(i=>[i,{region:r.id}]))),land:['a','e'],state:{phase:'reinforce',players:[{personality:'Architect',goal:'A'},{},{ }]},reserve:()=>2,enemies:i=>adj[i].filter(j=>t[j].owner!==0)};
}
test('economic viability can outweigh a larger but heavily defended existing goal',()=>{const c=fixture(),old=JSON.stringify(c.t);assert.equal(regionProspects(c)[0].id,'B');assert.equal(strategicObjective(c).id,'B');assert.equal(JSON.stringify(c.t),old);});
test('objective scoring is bounded and requires sufficient troops',()=>{const c=fixture();c.objective=strategicObjective(c);assert.ok(objectiveValue(c,'e','d')>0);assert.ok(objectiveValue(c,'e','d')<=7);assert.equal(objectiveValue(c,'a','b'),0);c.t.e.troops=2;assert.equal(objectiveValue(c,'e','d'),0);assert.ok(strategicPreparation(c,5));});
test('initial deployment is unchanged and home defense prevents strategic redirection',()=>{const c=fixture();c.objective=strategicObjective(c);c.t.e.troops=2;c.held.A=0;c.reserve=()=>10;assert.equal(strategicPreparation(c,30),null);c.state.phase='deployment';assert.equal(strategicObjective(c),null);});

test('similar viable alternatives do not trigger needless switching',()=>{const c=fixture();c.t.b.troops=1;c.t.c.troops=1;c.state.players[0].goal='B';const p=regionProspects(c);assert.equal(p[0].id,'A');assert.ok(p[0].score>p[1].score); // use a symmetric position to exercise hysteresis
 c.regions=[{id:'A',ids:['a','b'],bonus:3},{id:'B',ids:['e','d'],bonus:3}];c.adj={a:['b','e'],b:['a','c'],c:['b','d'],d:['c','e'],e:['a','d']};c.t.a.troops=7;c.t.e.troops=6;const ranked=regionProspects(c);assert.equal(ranked[0].id,'A');assert.ok(ranked[0].score-ranked[1].score<2.5/1.15);assert.equal(strategicObjective(c).id,'B');});
test('an inaccessible previous objective does not block reassessment',()=>{const c=fixture();c.state.players[0].goal='missing';assert.equal(strategicObjective(c).id,'B');});
