import {expedition,seeded} from './lifecycle-fixture.mjs';
import {createLifecycle,lifecycleStep,resolveLifecycle} from './reused-lifecycle.mjs';
import {createOutcomeContext,describeOutcome,holdOutcome} from './unified-outcomes.mjs';
export function trial({reserve=0,bonus=2}={}){
 const f=expedition();f.map.regions.find(r=>r.id==='home').bonus=bonus;f.state.territories.home.troops+=reserve;
 const ctx=createOutcomeContext(f.map,f.state),hold=holdOutcome(ctx);
 // Same assigned attack, same dice, different remote resources.
 const life=createLifecycle(f.map,f.state,f.a),rng=seeded(17);let steps=0;while(life.op.status==='active'&&steps++<100)lifecycleStep(life,f.state,rng);if(steps>=100)throw Error('unexpected timeout');
 const raid=describeOutcome(ctx,f.state,{label:'Raid',kind:'offensive',evidence:'observed'});
 resolveLifecycle(life,f.state,{destination:'base',moved:11},seeded(2));
 const recover=describeOutcome(ctx,f.state,{label:'Recover',kind:'recovery',evidence:'observed'});
 return {ctx,hold,raid,recover};
}
export const certain=(label,outcome)=>({label,rows:[{weight:1,outcome}]});
// Explicit hypothetical downside branch for sensitivity experiments, not an estimated forecast.
export function risky(f,p){const state=structuredClone(f.ctx.before);state.territories.base.troops=4;const failed=describeOutcome(f.ctx,state,{label:'Severe failure',kind:'offensive',evidence:'conditional'});return {label:'Risky raid',rows:[{weight:p,outcome:f.recover},{weight:1-p,outcome:failed}]};}
