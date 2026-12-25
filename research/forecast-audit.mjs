import {expedition} from './lifecycle-fixture.mjs';
import {createOutcomeContext} from './unified-outcomes.mjs';
import {forecastOperations} from './outcome-forecast.mjs';
const results=[];
for(const army of [12,20,40,300])for(const seed of [17,1701,9001]){
 const f=expedition({army}),ctx=createOutcomeContext(f.map,f.state),routes=[{label:'Short',source:'base',path:['a']},{label:'Medium',source:'base',path:['a','b']},{label:'Long',source:'base',path:['a','b','c','d']}];
 const start=performance.now(),r=forecastOperations(ctx,routes,{samples:128,seed});results.push({army,seed,ms:performance.now()-start,rolls:r.rolls,reports:r.reports,ranking:r.ranking.map(({label,score,expected,downside})=>({label,score,expected,downside}))});
}
console.log(JSON.stringify(results,null,2));
