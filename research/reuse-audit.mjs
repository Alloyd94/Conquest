import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import * as original from './operational-lifecycle.mjs';
import * as optimized from './reused-lifecycle.mjs';
import {expedition} from './lifecycle-fixture.mjs';
import {fixture,seeded} from './execution-fixture.mjs';
function pair(make,seed,settings={},reverse=false,redirect=false){
 const f=[make(),make()],api=[original,optimized],rng=[seeded(seed),seeded(seed)],ms=[0,0],life=[];let reports=0,steps=0;
 const timed=(i,fn)=>{const start=performance.now();const r=fn();ms[i]+=performance.now()-start;return r;};
 const order=reverse?[1,0]:[0,1];
 for(const i of order)life[i]=timed(i,()=>api[i].createLifecycle(f[i].map,f[i].state,f[i].a,settings));
 assert.deepEqual(life[0].report,life[1].report);reports++;
 const run=()=>{while(life[0].op.status==='active'){
  assert.ok(++steps<2000);const r=[];for(const i of order)r[i]=timed(i,()=>api[i].lifecycleStep(life[i],f[i].state,rng[i]));
  assert.deepEqual(r[0],r[1]);assert.deepEqual(f[0].state,f[1].state);assert.deepEqual(life[0].op,life[1].op);if(r[0].settled)reports++;
 }};
 run();if(redirect&&life[0].op.status==='completed'){for(const i of order)timed(i,()=>api[i].redirectLifecycle(life[i],f[i].state,['c','d']));assert.deepEqual(life[0].report,life[1].report);reports++;run();}
 const status=life[0].op.status,combatMs=[...ms];
 if(status!=='victory'){
 const source=life[0].spearhead,origin=life[0].source,moved=source===origin?0:Math.min(11,life[0].report.mobile),destination=moved?origin:source;
 const r=[];for(const i of order)r[i]=timed(i,()=>api[i].resolveLifecycle(life[i],f[i].state,{destination,moved},rng[i]));assert.deepEqual(r[0],r[1]);assert.deepEqual(f[0].state,f[1].state);
 }
 return {combatMs,ms,reports,steps,status,nonterminal:life[0].work.assessments-Number(status==='victory'),rolls:life[0].rolls};
}
const stats=a=>{a.sort((x,y)=>x-y);return {mean:a.reduce((n,x)=>n+x,0)/a.length,p95:a[Math.floor(a.length*.95)],median:a[Math.floor(a.length*.5)],max:a.at(-1)};};
const results=[];
for(const size of [42,181,480]){
 const make=()=>expedition({size});for(let s=0;s<3;s++)pair(make,s+1000,{},!!(s%2));const trials=[];for(let s=1;s<=10;s++)trials.push(pair(make,s,{},!!(s%2)));
 const n=trials.reduce((a,b)=>a+b.nonterminal,0);
 results.push({size,trials:trials.length,reports:trials.reduce((a,b)=>a+b.reports,0),baselineCoverageCalls:3*n,optimizedCoverageCalls:n+trials.length,combat: [0,1].map(i=>stats(trials.map(t=>t.combatMs[i]))),includingResolution:[0,1].map(i=>stats(trials.map(t=>t.ms[i])))});
}
const edge=[];for(let s=1;s<=3;s++){edge.push(pair(()=>fixture(25),s,{continuationFloor:.25,arrivalReserve:3}));edge.push(pair(()=>fixture(5,[6]),s));edge.push(pair(()=>{const f=fixture(40,[1]);f.a.path.push('extra');return f;},s));edge.push(pair(()=>{const f=expedition({cards:true});f.a.path=['a','b'];return f;},s,{},false,true));}
console.log(JSON.stringify({node:process.version,notes:'Paired exact deep equality of each step result, report, operation and state, plus resolution; timing excludes assertions and fixture setup; includes initialization, excludes resolution in combat timing. Coverage call counts derived from call sites, excluding resolution. Synthetic fixtures only.',results,edge:{trials:edge.length,reports:edge.reduce((a,b)=>a+b.reports,0),statuses:Object.fromEntries([...new Set(edge.map(t=>t.status))].map(s=>[s,edge.filter(t=>t.status===s).length]))}},null,2));
