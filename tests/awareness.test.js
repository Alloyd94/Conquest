import test from 'node:test';import assert from 'node:assert/strict';import {assessWorld,intervention,preparation,awarenessValue} from '../js/awareness.js';
function fixture(){
 const t={a:{owner:0,troops:4},b:{owner:1,troops:3},c:{owner:1,troops:20},d:{owner:2,troops:4},e:{owner:0,troops:2}};
 const regions=[{id:'A',ids:['a','e'],bonus:2},{id:'B',ids:['b','c'],bonus:5},{id:'C',ids:['d'],bonus:2}];
 const adj={a:['b','e'],b:['a','c'],c:['b','d'],d:['c','e'],e:['a','d']};
 const x={p:0,t,regions,held:{A:0,B:1,C:2},byRegion:Object.fromEntries(regions.map(r=>[r.id,r])),byId:Object.fromEntries(regions.flatMap(r=>r.ids.map(i=>[i,{region:r.id}]))),land:['a','e'],powers:[19.7,44.2,17.1],state:{phase:'reinforce',players:[{type:'ai'},{type:'ai'},{type:'ai'}]},reserve:()=>1,enemies:i=>adj[i].filter(j=>t[j].owner!==0)};
 x.world=assessWorld(x);return x;
}
test('shared awareness identifies a dominant rival and projects affordable deployment without mutating state',()=>{const c=fixture();assert.equal(c.world.leader,1);assert.equal(intervention(c,'a','b'),null);const old=JSON.stringify(c.t);assert.equal(preparation(c,4).need,4);assert.equal(JSON.stringify(c.t),old);c.t.a.troops+=4;assert.ok(awarenessValue(c,'a','b')>0);assert.equal(preparation(c,4),null);});
test('no intervention when source is vulnerable, target too expensive, rival not dominant, or only two players remain',()=>{const c=fixture();c.reserve=()=>5;assert.equal(preparation(c,10),null);c.reserve=()=>1;c.t.b.troops=30;assert.equal(intervention(c,'a','b',100),null);c.t.d.owner=1;assert.equal(assessWorld(c),null);});
test('draft and human identity do not change threat evaluation',()=>{const c=fixture();const before=assessWorld(c);c.state.players[1].type='human';assert.deepEqual(assessWorld(c),before);c.state.phase='draft';assert.equal(assessWorld(c),null);});
