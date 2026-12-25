import test from 'node:test';
import assert from 'node:assert/strict';
import {fixtures,replayFixture,auditCase} from './playtest-defense-audit.mjs';
import {adjacency} from '../js/combat.js';
import {income} from '../js/engine.js';
test('real playtest fixtures preserve legal cardless attack-phase boards and routes',()=>{
 assert.equal(fixtures.cases.length,5);
 for(const f of fixtures.cases){
  const {map,state}=replayFixture(f),g=adjacency(map);
  assert.equal(state.turn,f.actor);assert.equal(state.round,f.round);assert.equal(state.phase,'attack');assert.equal(state.cards,false);
  for(const [source,...path] of f.routes){
   assert.equal(state.territories[source].owner,f.actor);
   for(let i=0;i<path.length;i++){assert.notEqual(state.territories[path[i]].owner,f.actor);assert.ok(g[i?path[i-1]:source].includes(path[i]));}
  }
 }
 const africa=replayFixture(fixtures.cases.find(x=>x.id==='jade-round24'));
 assert.equal(africa.state.territories.egypt.troops,1);assert.equal(income(africa.map,africa.state,0),10);
 const ontario=replayFixture(fixtures.cases.find(x=>x.id==='crimson-round6'));
 assert.equal(ontario.state.territories.ontario.troops,20);
});
test('historical R24 baseline hold is reproducible; diagnostic decomposes the omitted Egypt raid',()=>{
 const f=fixtures.cases.find(x=>x.id==='jade-round24'),{map,state}=replayFixture(f),original=structuredClone(state);
 const r=auditCase({...f,map,state});
 assert.equal(r.baseline.action,'hold');
 const raid=r.items.find(x=>x.action==='attack-now'&&x.label==='["southern-europe","egypt"]');
 assert.ok(raid.discovered);assert.ok(!raid.liveFinalist);assert.ok(raid.completion>.99);
 assert.ok(Math.abs(raid.scoreByScale[1]+32.052)<1e-8);
 assert.ok(raid.scoreByScale[0]>0);
 assert.deepEqual(state,original);
});
