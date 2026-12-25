import test from 'node:test';import assert from 'node:assert/strict';
import {expedition,seeded} from './lifecycle-fixture.mjs';
import {createLifecycle,lifecycleStep,resolveLifecycle} from './reused-lifecycle.mjs';
import {createOutcomeContext,describeOutcome,holdOutcome,summarizeScenarios} from './unified-outcomes.mjs';
function fixture(){const f=expedition();return {...f,ctx:createOutcomeContext(f.map,f.state)};}
function raid(f){const l=createLifecycle(f.map,f.state,f.a);const rng=seeded(17);let n=0;while(l.op.status==='active'&&n++<100)lifecycleStep(l,f.state,rng);assert.ok(n<100);return l;}
const meta={label:'Raid',kind:'offensive',evidence:'observed'};
test('hold records ongoing pressure rather than zero risk',()=>{const f=fixture(),o=holdOutcome(f.ctx);assert.equal(o.factions[0].incomeDelta,0);assert.equal(o.defense.uniqueHostileAfter,18);assert.equal(o.remainingPressure.opponentIncome[0].income,17);assert.equal(o.forecast,null);});
test('baseline is frozen independently of live state',()=>{const f=fixture();raid(f);assert.equal(holdOutcome(f.ctx).factions[0].territoryDelta,0);});
test('real engine raid reports economy and casualties',()=>{const f=fixture(),l=raid(f),o=describeOutcome(f.ctx,f.state,meta);assert.equal(o.factions[0].troopsLost,l.attackerLoss);assert.equal(o.factions[1].troopsLost,l.defenderLoss);assert.equal(o.factions[0].incomeDelta,13);assert.equal(o.factions[1].incomeDelta,-13);assert.equal(o.factions[0].territoryDelta,4);});
test('partial fortification changes defensive shortfall not income or casualties',()=>{const f=fixture(),l=raid(f),o=describeOutcome(f.ctx,f.state,meta);resolveLifecycle(l,f.state,{destination:'base',moved:11},seeded(2));const r=describeOutcome(f.ctx,f.state,{label:'Recover',kind:'recovery',evidence:'observed'});assert.deepEqual(r.factions,o.factions);assert.equal(r.defense.shortfallAfter,0);assert.equal(o.defense.shortfallAfter,11);});
test('full return records new frontier shortfall',()=>{const f=fixture(),l=raid(f);resolveLifecycle(l,f.state,{destination:'base',moved:f.state.territories.d.troops-1},seeded(2));assert.equal(describeOutcome(f.ctx,f.state,meta).defense.shortfallAfter,9);});
test('new targets and removed launch sites recorded',()=>{const f=fixture();raid(f);const o=describeOutcome(f.ctx,f.state,meta);assert.ok(o.access.newTargets.includes('y'));assert.ok(o.defense.removedLaunchSites.includes('a'));});
test('reject incomplete scenario probability mass',()=>{const f=fixture();assert.throws(()=>summarizeScenarios(f.ctx,[{weight:.4,state:f.state,metadata:meta}]),/complete/);});
test('weighted outcomes retain failure or hold branch',()=>{const f=fixture(),hold=structuredClone(f.state);raid(f);const r=summarizeScenarios(f.ctx,[{weight:.5,state:hold,metadata:{label:'Hold',kind:'hold'}},{weight:.5,state:f.state,metadata:meta}]);assert.equal(r.expected.factions[0].incomeDelta,6.5);assert.equal(r.expected.factions[0].territoryDelta,2);});
test('hold rejects changed board',()=>{const f=fixture();raid(f);assert.throws(()=>describeOutcome(f.ctx,f.state,{label:'Hold',kind:'hold'}),/hold/);});
test('reject troop creation',()=>{const f=fixture();f.state.territories.base.troops++;assert.throws(()=>describeOutcome(f.ctx,f.state,meta),/creation/);});
test('reject enemy turn capture',()=>{const f=fixture();f.state.territories.base.owner=1;assert.throws(()=>describeOutcome(f.ctx,f.state,meta),/own-turn/);});
test('no automatic ranking or invented probability',()=>{const f=fixture(),o=holdOutcome(f.ctx);assert.equal(o.feasibility,null);assert.equal(o.score,undefined);assert.equal(o.forecast,null);});
test('reject unresolved advancement',()=>{const f=fixture();f.state.pendingAdvance={from:'base',to:'a'};assert.throws(()=>describeOutcome(f.ctx,f.state,meta),/unsettled/);});
