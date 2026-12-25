import {readFileSync,writeFileSync} from 'node:fs';
import {fixtures,replayFixture} from './playtest-defense-audit.mjs';
import {createOutcomeContext} from './unified-outcomes.mjs';
import {assetSnapshot} from './strategic-assets.mjs';
import {forceBudget,affordabilityContext} from './force-affordability.mjs';
import {replacementEndpointValue} from './replacement-value.mjs';
import {lossBudgets,attritionCandidates} from './partial-operations.mjs';
import {compareContextualTemporal} from './partial-temporal.mjs';
import {rankPositioning} from './partial-positioning.mjs';
import {committedTurn} from './partial-turns.mjs';
import {seeded} from './execution-fixture.mjs';
import {snapshot} from './committed-turns.mjs';
import {expedition} from './lifecycle-fixture.mjs';
import {deadlock} from './urgency-deadlock-fixture.mjs';
const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url)));
const human=read('./partial-playtest-fixtures.json'),prior=read('./objective-audit.json'),opts={initial:8,maximum:8,samples:8,maxRoutes:9,maxRolls:720000,maxDefense:2,maxMobilize:2};
const paired=(f,ctx)=>{
 const {map,before:state}=ctx,[source,...path]=f.routes[0],c=affordabilityContext(ctx,forceBudget(ctx)),b=assetSnapshot(ctx,state);
 const r=compareContextualTemporal(ctx,{source,path},{samples:8,seed:f.seed,policies:['contextual'],maxRolls:240000,lossBudgets:lossBudgets(map,state,source)}).reports[0];
 const val=r=>r.rows.length?r.rows.reduce((n,x)=>n+replacementEndpointValue(c,b,x.after),0)/r.rows.length:null;
 const hold=val(r.results.find(x=>x.action==='hold'));
 const rows=r.results.map(x=>({action:x.action,score:x.relativeValue,replacement:x.status==='sampled'&&hold!==null?val(x)-hold:null,captures:x.meanCaptures,loss:x.meanOwnLoss,kills:x.meanEnemyLoss,samples:x.samples}));
 return {id:f.id,actual:f.actual,source,path,sourceArmy:state.territories[source].troops,targetArmy:state.territories[path[0]].troops,raidCandidate:attritionCandidates(ctx).some(x=>x.label===JSON.stringify([source,...path])),terminal:r.terminal,rows};
};
const humanRows=human.cases.map(f=>{const {map,state}=replayFixture(f),r=paired(f,createOutcomeContext(map,state));console.log('human',r.id,JSON.stringify(r.rows));return r;});
const h=expedition({army:4});h.state.territories.home.troops=80;for(const id of ['a','b','c','d','x','y'])h.state.territories[id].troops=50;
const cases=[...fixtures.cases.map(f=>({...f,...replayFixture(f)})),{id:'control-heavy-front',...h,seed:17},{id:'control-economically-inferior-deadlock',...deadlock('inferior'),seed:17}];
const boards=cases.map(f=>{
 const r=rankPositioning(createOutcomeContext(f.map,f.state),{...opts,seed:f.seed});
 const out={id:f.id,abc:prior.find(x=>x.id===f.id)?.abc,abcd:r.preferred,status:r.status,raids:r.raidRoutes,top:r.policies[0]?.ranking.slice(0,8),attrit:r.policies[0]?.ranking.filter(x=>x.action==='attrit'),rolls:r.rolls};
 console.log('board',out.id,JSON.stringify({action:out.abcd?.action,label:out.abcd?.label,status:out.status,attrit:out.attrit?.map(x=>[x.label,x.lossBudget,x.score])}));return out;
});
writeFileSync(new URL('./partial-audit.json',import.meta.url),JSON.stringify({human:humanRows,boards}));
if(process.argv.includes('--campaign')){
 const f=fixtures.cases[0],{map,state}=replayFixture(f);state.players.forEach(p=>{p.type='ai';if(!p.personality)p.personality='Balanced';});
 const rng=seeded(3142),memory={},records=[],actions={};
 for(let i=0;i<15&&state.winner===null;i++){
  const r=committedTurn(map,state,{memory,rng,seed:2142+i});records.push(r);actions[r.action]=(actions[r.action]??0)+1;console.log('turn',i+1,r.action,r.captures.length,r.loss,r.kills,Math.round(r.ms),r.fallback);
 }
 const out={name:'partial',turns:records.length,stop:state.winner===null?'turn-limit':'victory',winner:state.winner,actions,captures:records.reduce((n,r)=>n+r.captures.length,0),fallbacks:records.filter(r=>r.fallback).length,final:snapshot(map,state),records:records.map(r=>({actor:r.actor,round:r.round,action:r.action,captures:r.captures,loss:r.loss,kills:r.kills,reason:r.reason,fallback:r.fallback,after:r.after}))};
 writeFileSync(new URL('./partial-campaign.json',import.meta.url),JSON.stringify(out,null,2));console.log('campaign',JSON.stringify({...out,records:undefined}));
}
