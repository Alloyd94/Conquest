import {expedition,seeded} from './lifecycle-fixture.mjs';
import {createLifecycle,lifecycleStep,resolveLifecycle} from './reused-lifecycle.mjs';
import {createOutcomeContext,describeOutcome,holdOutcome} from './unified-outcomes.mjs';
import {certain,risky} from './comparative-fixture.mjs';
// Equal total strength and enemy strength; move a remote hostile stack adjacent to home or elsewhere.
export function affordabilityTrial({committed=false,isolated=false,reserve=150}={}){
 const f=expedition({isolated});f.state.territories.home.troops+=reserve;
 f.map.territories.push({id:'remote',region:'other'});f.state.territories.remote={owner:1,troops:150};f.map.edges.push([committed?'home':'y','remote']);
 if(isolated){f.state.territories.home.troops-=reserve;f.state.territories.isolated.troops+=reserve;}
 const ctx=createOutcomeContext(f.map,f.state),hold=holdOutcome(ctx),life=createLifecycle(f.map,f.state,f.a),rng=seeded(17);let steps=0;
 while(life.op.status==='active'&&steps++<100)lifecycleStep(life,f.state,rng);if(steps>=100)throw Error('timeout');
 resolveLifecycle(life,f.state,{destination:'base',moved:11},seeded(2));
 const recover=describeOutcome(ctx,f.state,{label:'Recover',kind:'recovery',evidence:'observed'});
 return {ctx,hold,recover};
}
export const alternatives=(f,p)=>[certain('Hold',f.hold),{...risky(f,p),source:'base'}];
