import {affordabilityTrial,alternatives} from './affordability-fixture.mjs';
import {compareAffordable} from './force-affordability.mjs';
import {compareDecisions} from './comparative-judgment.mjs';
const rows=[];for(const [name,opts] of [['free',{}],['committed',{committed:true}],['isolated',{isolated:true}]]){const f=affordabilityTrial(opts);for(const p of [.05,.5,.6,.7,.8,.95]){const d=alternatives(f,p),r=compareAffordable(f.ctx,d),a=r.ranking.find(x=>x.label==='Risky raid');rows.push({name,p,own:f.ctx.baseline.factions[0],rival:f.ctx.baseline.factions[1],globalReserve:r.budget.netReserve,localReserve:a.affordability.reserve,sourceExpendable:a.affordability.sourceExpendable,casualtyWeight:a.weights.casualty,score:a.score,oldScore:compareDecisions(f.ctx,d).ranking.find(x=>x.label==='Risky raid').score,choice:r.ranking[0].label});}}
console.log(JSON.stringify(rows,null,2));
