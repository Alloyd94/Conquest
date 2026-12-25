import {readFileSync,writeFileSync} from 'node:fs';
import {fixtures,replayFixture} from './playtest-defense-audit.mjs';
import {createOutcomeContext} from './unified-outcomes.mjs';
import {rankPositioning} from './objective-positioning.mjs';
import {expedition} from './lifecycle-fixture.mjs';
import {deadlock} from './urgency-deadlock-fixture.mjs';
import {committedTurn} from './objective-turns.mjs';
import {seeded} from './execution-fixture.mjs';
import {snapshot} from './committed-turns.mjs';
const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url)));
const old=read('./strategic-assets-audit.json');
const heavy=expedition({army:4});heavy.state.territories.home.troops=80;for(const id of ['a','b','c','d','x','y'])heavy.state.territories[id].troops=50;
const cases=[...fixtures.cases.map(f=>({...f,...replayFixture(f)})),{id:'control-heavy-front',...heavy,seed:17,routes:[['base','a']]},{id:'control-economically-inferior-deadlock',...deadlock('inferior'),seed:17,routes:[['base','v']]}];
const rows=cases.map(c=>{
 const prior=old.find(x=>x.id===c.id),ctx=createOutcomeContext(c.map,c.state),r=rankPositioning(ctx,{initial:8,maximum:8,samples:8,seed:c.seed,maxRoutes:9,maxDefense:2,maxMobilize:2,maxRolls:480000});
 const selected=r.selectedRoutes??[],target=c.routes.map(path=>{const label=JSON.stringify(path);return {label,priorSelected:prior.targets.find(x=>x.label===label)?.selected??false,discovered:r.found.shortlist.some(x=>x.label===label),selected:selected.includes(label),score:r.policies[0]?.ranking.find(x=>x.label===label&&x.action==='attack-now')?.score??null};});
 const out={id:c.id,baseline:prior.old,ab:prior.new,abc:r.preferred,status:r.status,rolls:r.rolls,goals:r.found.objectiveGoals,objectiveExpanded:r.found.objectiveExpanded,selected,targets:target,ranking:r.policies[0]?.ranking.map(x=>({action:x.action,label:x.label,score:x.score})),positioning:r.positioning?.candidates};
 console.log(c.id,JSON.stringify({action:out.abc?.action,label:out.abc?.label,score:out.abc?.score,status:out.status,targets:target}));return out;
});
writeFileSync(new URL('./objective-audit.json',import.meta.url),JSON.stringify(rows));
if(process.argv.includes('--campaign')){
 const f=fixtures.cases[0],{map,state}=replayFixture(f);state.players.forEach(p=>{p.type='ai';if(!p.personality)p.personality='Balanced';});
 const rng=seeded(3142),memory={},records=[],actions={};
 for(let i=0;i<15&&state.winner===null;i++){
  const r=committedTurn(map,state,{memory,rng,seed:2142+i});records.push(r);actions[r.action]=(actions[r.action]??0)+1;console.log('turn',i+1,r.action,r.captures.length,Math.round(r.ms),r.fallback);
 }
 const out={name:'objectives',turns:records.length,stop:state.winner===null?'turn-limit':'victory',winner:state.winner,actions,captures:records.reduce((n,r)=>n+r.captures.length,0),fallbacks:records.filter(r=>r.fallback).length,final:snapshot(map,state),records:records.map(r=>({actor:r.actor,round:r.round,action:r.action,captures:r.captures,fallback:r.fallback,after:r.after}))};
 writeFileSync(new URL('./objective-campaign.json',import.meta.url),JSON.stringify(out,null,2));console.log('campaign',JSON.stringify({...out,records:undefined}));
}
