import {readFileSync,writeFileSync} from 'node:fs';
import {fixtures,replayFixture} from './playtest-defense-audit.mjs';
import {createOutcomeContext} from './unified-outcomes.mjs';
import {rankPositioning} from './asset-positioning.mjs';
import {compareContextualTemporal} from './asset-temporal.mjs';
import {assessStrategicAssets} from './strategic-assets.mjs';
import {expedition} from './lifecycle-fixture.mjs';
import {deadlock} from './urgency-deadlock-fixture.mjs';
import {committedTurn as baselineTurn} from './committed-turns.mjs';
import {committedTurn as assetTurn} from './asset-turns.mjs';
const baseline=JSON.parse(readFileSync(new URL('./playtest-defense-audit.json',import.meta.url)));
const heavy=expedition({army:4});heavy.state.territories.home.troops=80;for(const id of ['a','b','c','d','x','y'])heavy.state.territories[id].troops=50;
const cases=[...fixtures.cases.map(f=>({...f,...replayFixture(f)})),{id:'control-heavy-front',...heavy,seed:17,routes:[['base','a']]},{id:'control-economically-inferior-deadlock',...deadlock('inferior'),seed:17,routes:[['base','v']]}];
const rows=cases.map(c=>{
 const ctx=createOutcomeContext(c.map,c.state), old=baseline.find(x=>x.id===c.id);
 const rank=rankPositioning(ctx,{initial:8,maximum:8,samples:8,seed:c.seed,maxRoutes:3,maxDefense:2,maxMobilize:2});
 const targets=c.routes.map(([source,...path])=>{
  const label=JSON.stringify([source,...path]),r=compareContextualTemporal(ctx,{source,path,label},{samples:8,seed:c.seed,policies:['contextual'],maxRolls:240000}).reports[0];
  return {label,discovered:rank.found.shortlist.some(x=>x.label===label),selected:rank.selectedRoutes.includes(label),terminal:r.terminal,results:r.results.filter(x=>x.action!=='hold').map(x=>({action:x.action,old:old.items.find(z=>z.label===label&&z.action===x.action)?.scoreByScale['1']??null,new:x.relativeValue,captures:x.meanCaptures}))};
 });
 const out={id:c.id,actual:c.actual??null,old:old.baseline,new:rank.preferred,status:rank.status,assets:assessStrategicAssets(c.map,ctx.top,c.state,c.state.turn),targets,finalists:rank.policies[0]?.ranking.map(x=>({label:x.label,action:x.action,score:x.score}))};
 console.log(c.id,JSON.stringify({old:out.old,new:out.new,targets:targets.map(t=>[t.label,t.selected,t.results[0].old,t.results[0].new])}));return out;
});
writeFileSync(new URL('./strategic-assets-audit.json',import.meta.url),JSON.stringify(rows,null,2));
if(process.argv.includes('--campaign')){
 // Same actual post-deployment R1 snapshot, all factions controlled by research driver.
 const f=fixtures.cases[0], output=[];
 const {seeded}=await import('./execution-fixture.mjs');
 const {snapshot}=await import('./committed-turns.mjs');
 for(const [name,run] of [['baseline',baselineTurn],['assets',assetTurn]]){
  const {map,state}=replayFixture(f);state.players.forEach(p=>{p.type='ai';if(!p.personality)p.personality='Balanced';});
  const start=performance.now(),records=[],memory={},rng=seeded(3142);
  for(let i=0;i<15&&state.winner===null;i++){const r=run(map,state,{memory,rng,seed:2142+i});records.push(r);console.log('turn',name,i+1,r.action,r.captures.length,Math.round(r.ms));}
  const result={records,stop:state.winner===null?'turn-limit':'victory',winner:state.winner,final:snapshot(map,state)};
  const actions={};for(const r of result.records)actions[r.action]=(actions[r.action]??0)+1;
  const o={name,turns:result.records.length,stop:result.stop,winner:result.winner,actions,captures:result.records.reduce((n,r)=>n+r.captures.length,0),fallbacks:result.records.filter(r=>r.fallback).length,final:result.final,records:result.records.map(r=>({actor:r.actor,round:r.round,action:r.action,captures:r.captures,fallback:r.fallback,after:r.after}))};
  console.log('campaign',name,JSON.stringify({...o,records:undefined,seconds:(performance.now()-start)/1000}));output.push(o);
  writeFileSync(new URL('./strategic-assets-campaign.json',import.meta.url),JSON.stringify(output,null,2));
 }
}
