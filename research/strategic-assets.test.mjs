import test from 'node:test';
import assert from 'node:assert/strict';
import {compileTopology} from './force-responsibility.mjs';
import {assessStrategicAssets,assetEndpointValue} from './strategic-assets.mjs';
import {fixtures,replayFixture} from './playtest-defense-audit.mjs';
import {createOutcomeContext} from './unified-outcomes.mjs';
import {rankPositioning as baseline} from './committed-positioning.mjs';
import {rankPositioning as experiment} from './asset-positioning.mjs';
function board(){
 const map={territories:[{id:'core',region:'core'},{id:'outpost',region:'none'},{id:'home',region:'none'},{id:'enemy',region:'none'},{id:'goal',region:'goal'}],regions:[{id:'core',bonus:5},{id:'none',bonus:0},{id:'goal',bonus:4}],edges:[['core','home'],['home','outpost'],['core','enemy'],['outpost','enemy'],['enemy','goal']]};
 const state={territories:{core:{owner:0,troops:1},outpost:{owner:0,troops:1},home:{owner:0,troops:20},enemy:{owner:1,troops:12},goal:{owner:1,troops:1}}};
 return {map,state,top:compileTopology(map)};
}
const assess=({map,state,top})=>assessStrategicAssets(map,top,state,0);
test('A: value next-region access; owned income not also an incomplete opportunity',()=>{
 const b=board(),a=assess(b);assert.deepEqual(a.opportunities.map(x=>x.id),['goal']);
 b.state.territories.enemy.troops=30;assert.ok(assess(b).opportunity<a.opportunity);
 b.state.territories.enemy={owner:0,troops:1};assert.ok(assess(b).opportunity>a.opportunity);
 b.state.territories.goal={owner:0,troops:1};assert.equal(assess(b).opportunity,0);
});
test('B: shared hostile launch charged once; protects the actual region rather than the exposed outpost',()=>{
 const b=board(),a=assess(b);assert.ok(a.matched.some(x=>x.asset==='region:core'&&x.site==='core'));
 assert.equal(new Set(a.matched.map(x=>x.launch)).size,a.matched.length);
 assert.equal(new Set(a.matched.map(x=>x.asset)).size,a.matched.length);
 b.state.territories.core.troops=12;
 assert.ok(assess(b).exposure<a.exposure);
});
test('B: a buffer opening access to an otherwise shielded income region has responsibility',()=>{
 const b=board();b.map.edges=b.map.edges.filter(([a,z])=>!(a==='core'&&z==='enemy'));b.top=compileTopology(b.map);
 // outpost becomes the buffer into core; home has no direct path from the attacker.
 b.map.edges.push(['outpost','core']);b.top=compileTopology(b.map);
 assert.ok(assess(b).matched.some(x=>x.asset==='region:core'&&x.site==='outpost'));
});
test('A/B read-only, deterministic, safe for eliminated faction',()=>{
 const b=board(),before=structuredClone(b.state);assert.deepEqual(assess(b),assess(b));assert.deepEqual(b.state,before);
 for(const t of Object.values(b.state.territories))t.owner=1;
 assert.equal(assess(b).opportunity,0);assert.equal(assess(b).exposure,0);
});
test('A/B endpoint uses income, net troops and assets, not frontier count or flat acres',()=>{
 const c={player:0,rivals:[{id:1}],weights:{casualty:1,enemyCasualty:1,income:2}};
 const b={factions:[{troops:20,income:5,land:3},{troops:20,income:5,land:3}],opportunity:1,exposure:3};
 const a=structuredClone(b);a.factions[0].land=4;a.demand=100;a.shortfall=100;
 assert.equal(assetEndpointValue(c,b,a),0);a.opportunity=2;a.exposure=1;
 assert.equal(assetEndpointValue(c,b,a),6);
});
test('experimental final comparison preserves existing shortlist and input state',()=>{
 const f=fixtures.cases[0],{map,state}=replayFixture(f),ctx=createOutcomeContext(map,state),before=structuredClone(state);
 const opts={initial:8,maximum:8,samples:8,seed:f.seed,maxRoutes:3,maxDefense:2,maxMobilize:2};
 const old=baseline(ctx,opts),next=experiment(ctx,opts);
 assert.deepEqual(next.selectedRoutes,old.selectedRoutes);
 assert.equal(next.status,'conditional-agreement');assert.deepEqual(state,before);
});
