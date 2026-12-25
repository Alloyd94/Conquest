import {performance} from 'node:perf_hooks';
import {expedition,seeded} from './lifecycle-fixture.mjs';
import {createLifecycle,lifecycleStep,resolveLifecycle} from './reused-lifecycle.mjs';
import {createOutcomeContext,describeOutcome,holdOutcome} from './unified-outcomes.mjs';
const results=[];
for(const size of [8,42,181,480]){const f=expedition({size}),ctx=createOutcomeContext(f.map,f.state),hold=holdOutcome(ctx),l=createLifecycle(f.map,f.state,f.a),rng=seeded(17);while(l.op.status==='active')lifecycleStep(l,f.state,rng);const state=structuredClone(f.state),meta={label:'Raid',kind:'offensive',evidence:'observed'},raid=describeOutcome(ctx,state,meta);resolveLifecycle(l,f.state,{destination:'base',moved:11},rng);const recovery=describeOutcome(ctx,f.state,{label:'Partial return',kind:'recovery',evidence:'observed'});for(let i=0;i<20;i++)describeOutcome(ctx,state,meta);const times=[];for(let i=0;i<200;i++){const t=performance.now();describeOutcome(ctx,state,meta);times.push(performance.now()-t);}times.sort((a,b)=>a-b);results.push({size,meanMs:times.reduce((a,b)=>a+b,0)/times.length,p95Ms:times[189],hold,raid,recovery});}console.log(JSON.stringify(results,null,2));
