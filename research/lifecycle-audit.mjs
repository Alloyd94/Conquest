import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {beginFortify,endTurn} from '../js/engine.js';
import {fortify} from '../js/combat.js';
import {createExecution} from './operation-execution.mjs';
import {run,seeded} from './execution-fixture.mjs';
import {expedition,runLife} from './lifecycle-fixture.mjs';
import {createLifecycle,resolveLifecycle} from './operational-lifecycle.mjs';
const stats=arr=>{const a=[...arr].sort((x,y)=>x-y);return {meanMs:a.reduce((n,x)=>n+x,0)/a.length,medianMs:a[Math.floor(a.length*.5)],p95Ms:a[Math.floor(a.length*.95)],maxMs:a.at(-1)};};
function pair(size,seed,reverse=false){
 const a=expedition({size}),b=expedition({size}),rngA=seeded(seed),rngB=seeded(seed);let op,life,plainMs,lifeMs;
 const plain=()=>{const t=performance.now();op=run(a,createExecution(a.a),rngA);plainMs=performance.now()-t;};
 const integrated=()=>{const t=performance.now();life=createLifecycle(b.map,b.state,b.a);runLife(b,life,rngB);lifeMs=performance.now()-t;};
 if(reverse){integrated();plain();}else{plain();integrated();}
 assert.deepEqual(a.state,b.state);assert.equal(op.status,life.op.status);
 // Explicit test policy for recovery, not a research recommendation or production policy.
 const source=life.spearhead,moved=source==='base'?0:Math.min(11,life.report.mobile),destination=moved?'base':source;
 let plainResolutionMs,lifeResolutionMs;
 const resolvePlain=()=>{const t=performance.now();beginFortify(a.state);if(moved)fortify(a.map,a.state,source,destination,moved,rngA);else endTurn(a.map,a.state,rngA);plainResolutionMs=performance.now()-t;};
 const resolveIntegrated=()=>{const t=performance.now();resolveLifecycle(life,b.state,{destination,moved},rngB);lifeResolutionMs=performance.now()-t;};
 if(reverse){resolveIntegrated();resolvePlain();}else{resolvePlain();resolveIntegrated();}
 assert.deepEqual(a.state,b.state);
 return {plainMs,lifeMs,plainResolutionMs,lifeResolutionMs,rolls:life.rolls,assessments:life.work.assessments,steps:life.work.steps,incomeRecalculations:life.work.incomeRecalculations,completed:op.status==='completed'};
}
const results=[];
for(const size of [42,181,480]){
 for(let i=0;i<25;i++)pair(size,i+1000,!!(i%2));
 const trials=[];for(let i=0;i<200;i++)trials.push(pair(size,i+1,!!(i%2)));
 const sum=key=>trials.reduce((n,r)=>n+r[key],0);
 results.push({size,trials:trials.length,identicalCombatOutcomes:trials.length,identicalResolvedStates:trials.length,completed:trials.filter(t=>t.completed).length,rolls:sum('rolls'),steps:sum('steps'),assessments:sum('assessments'),incomeRecalculations:sum('incomeRecalculations'),plainCombat:stats(trials.map(x=>x.plainMs)),integratedCombat:stats(trials.map(x=>x.lifeMs)),plainResolution:stats(trials.map(x=>x.plainResolutionMs)),integratedResolution:stats(trials.map(x=>x.lifeResolutionMs))});
}
const scenario=(()=>{const f=expedition(),life=createLifecycle(f.map,f.state,f.a);runLife(f,life,seeded(17));const report=life.report;const resolution=resolveLifecycle(life,f.state,{destination:'base',moved:11});return {report,resolution,rolls:life.rolls,work:life.work,finalTerritories:f.state.territories};})();
console.log(JSON.stringify({node:process.version,notes:'Actual frozen engine; synthetic maps. 200 paired seeds per size, 25 warmup pairs excluded. Initialization plus combat measured separately from end-turn resolution; order alternates; full state equality outside timed regions. Fixed externally assigned recovery policy. Not integrated production AI or browser performance.',results,scenario},null,2));
