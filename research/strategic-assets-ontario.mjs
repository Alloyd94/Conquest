// Larger paired sample sensitivity for the Ontario routes; same seed, no tuning.
import {fixtures,replayFixture} from './playtest-defense-audit.mjs';
import {createOutcomeContext} from './unified-outcomes.mjs';
import {compareContextualTemporal} from './asset-temporal.mjs';
import {forceBudget,affordabilityContext} from './force-affordability.mjs';
import {writeFileSync} from 'node:fs';
const f=fixtures.cases.find(f=>f.id==='crimson-round6'),{map,state}=replayFixture(f);
const ctx=createOutcomeContext(map,state),c=affordabilityContext(ctx,forceBudget(ctx)),w=c.weights,result=[];
for(const [source,...path] of f.routes)for(const samples of [8,32]){
 const q=compareContextualTemporal(ctx,{source,path},{samples,seed:f.seed,policies:['contextual'],maxRolls:500000}).reports[0],a=q.results[0],h=q.results[2];
 const mean=(r,fn)=>r.rows.reduce((s,x)=>s+fn(x.after),0)/r.rows.length,d=fn=>mean(a,fn)-mean(h,fn);
 const pressure=(s,k)=>{const vals=c.rivals.map(x=>s.factions[x.id][k]);return .7*Math.max(...vals)+.3*vals.reduce((n,v)=>n+v,0)/vals.length};
 const parts={ownTroops:w.casualty*d(s=>s.factions[c.player].troops),rivalTroops:-w.enemyCasualty*d(s=>pressure(s,'troops')),income:w.income*d(s=>s.factions[c.player].income-pressure(s,'income')),opportunity:w.income*d(s=>s.opportunity),exposure:-w.income*d(s=>s.exposure)};
 const out={route:[source,...path],samples,score:a.relativeValue,parts,attackIncome:a.meanIncome,holdIncome:h.meanIncome,captures:a.meanCaptures,complete:a.status==='sampled'&&h.status==='sampled'};result.push(out);
}
writeFileSync(new URL('./strategic-assets-ontario.json',import.meta.url),JSON.stringify(result,null,2));
