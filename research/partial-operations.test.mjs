import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {replayFixture,fixtures} from './playtest-defense-audit.mjs';
import {createOutcomeContext} from './unified-outcomes.mjs';
import {expedition} from './lifecycle-fixture.mjs';
import {seeded} from './execution-fixture.mjs';
import {engage,lossBudgets,attritionCandidates,assetRecovery} from './partial-operations.mjs';
import {executeAdaptive} from './partial-execution.mjs';
import {compareContextualTemporal} from './partial-temporal.mjs';
import {replacementEndpointValue} from './replacement-value.mjs';
import {assetSnapshot} from './strategic-assets.mjs';
import {affordabilityContext,forceBudget} from './force-affordability.mjs';
const human=JSON.parse(readFileSync(new URL('./partial-playtest-fixtures.json',import.meta.url)));
test('bounded attrition uses legal dice and stops without capturing, retaining troops',()=>{
 const {map,state}=expedition({army:18});state.territories.a.troops=27;
 const r=engage(map,state,'base',['a'],{rng:seeded(17),lossBudget:3,maxRolls:100});
 assert.equal(r.captures.length,0);assert.equal(r.reason,'loss-budget-reached');
 assert.ok(r.loss>=3&&r.loss<=4);assert.ok(r.kills>0);assert.equal(state.territories.base.troops,18-r.loss);assert.equal(state.territories.a.troops,27-r.kills);
});
test('early capture resolves legal advance even during attrition',()=>{
 const {map,state}=expedition({army:20});state.territories.a.troops=1;
 let i=0;const r=engage(map,state,'base',['a'],{rng:()=>[.98,.98,.98,0][i++%4],lossBudget:3,maxRolls:100});
 assert.deepEqual(r.captures,['a']);assert.equal(state.pendingAdvance,null);assert.equal(state.territories.a.owner,0);
});
test('attrition execution ends turn, does not automatically extend into next enemy territory',()=>{
 const {map,state}=expedition({army:20});state.territories.a.troops=1;
 let i=0;const r=executeAdaptive(map,state,{source:'base',path:['a'],lossBudget:3},{rng:()=>[.98,.98,.98,0][i++%4],samples:8});
 assert.deepEqual(r.captured,['a']);assert.equal(state.pendingAdvance,null);assert.notEqual(state.turn,0);assert.equal(state.territories.b.owner,1);
});
test('damage candidates are independent of capture-route selection, deterministic and bounded',()=>{
 const f=human.cases[0],{map,state}=replayFixture(f),ctx=createOutcomeContext(map,state),old=structuredClone(state),r=attritionCandidates(ctx);
 assert.deepEqual(r,attritionCandidates(ctx));assert.deepEqual(state,old);assert.ok(r.length<=2);
 assert.ok(r.every(x=>x.path.length===1&&x.budgets.length<=2&&x.budgets.every(n=>n<state.territories[x.source].troops-1)));
 assert.ok(lossBudgets(map,state,'central-america').length>0);
});
test('actual R2 no-capture alternative is separately scored and less costly than all-in',()=>{
 const f=human.cases[0],{map,state}=replayFixture(f),ctx=createOutcomeContext(map,state),[source,...path]=f.routes[0],before=structuredClone(state);
 const q=compareContextualTemporal(ctx,{source,path},{samples:8,seed:f.seed,policies:['contextual'],maxRolls:240000,lossBudgets:lossBudgets(map,state,source)});
 assert.ok(q.complete);const r=q.reports[0].results,full=r.find(x=>x.action==='attack-now'),raid=r.find(x=>x.action==='attrit:5');
 assert.equal(raid.meanCaptures,0);assert.ok(raid.meanEnemyLoss>0&&raid.meanOwnLoss<full.meanOwnLoss);assert.ok(raid.relativeValue>full.relativeValue);assert.deepEqual(state,before);
});
test('replacement-cycle diagnostic can value large late-game damage without a capture bonus',()=>{
 const f=human.cases.find(x=>x.round===37),{map,state}=replayFixture(f),ctx=createOutcomeContext(map,state),c=affordabilityContext(ctx,forceBudget(ctx)),b=assetSnapshot(ctx,state),a=structuredClone(b);
 a.factions[0].troops-=25;a.factions[4].troops-=25;
 assert.ok(replacementEndpointValue(c,b,a)>0);
 assert.equal(replacementEndpointValue(c,b,b),0);
});
test('asset recovery respects legal immobility and does not mutate state',()=>{
 const {map,state}=expedition({army:1}),ctx=createOutcomeContext(map,state),before=structuredClone(state);
 assert.equal(assetRecovery(map,ctx.top,state,'base').moved,0);assert.deepEqual(state,before);
});
