// Diagnostic only: rescore fixed, cardless 2G.4 forecast outcomes; never changes production policy.
import {readFileSync,writeFileSync} from 'node:fs';
import {createGame,validateState} from '../js/engine.js';
import {createOutcomeContext} from './unified-outcomes.mjs';
import {forceBudget,affordabilityContext} from './force-affordability.mjs';
import {rankPositioning} from './committed-positioning.mjs';
import {compareContextualTemporal} from './contextual-temporal.mjs';
import {assessHybridRoute} from './hybrid-feasibility.mjs';
import {expedition} from './lifecycle-fixture.mjs';
import {deadlock} from './urgency-deadlock-fixture.mjs';
import {pathToFileURL} from 'node:url';
export const fixtures=JSON.parse(readFileSync(new URL('./playtest-regression-fixtures.json',import.meta.url)));
export const scales=[1,.75,.5,.25,0];
export function replayFixture(f){
 const map=JSON.parse(readFileSync(new URL('../maps/world-classic.json',import.meta.url)));
 const state=createGame(map,{factions:['human','Economist','Disruptor','Geographer','Architect'].map(x=>x==='human'?{type:x}:{type:'ai',personality:x}),startingTroops:35,first:1,cards:false});
 Object.assign(state,{phase:'attack',turn:f.actor,round:f.round,turnStarted:true,reinforcements:0});
 state.players.forEach(p=>p.pool=0);
 state.territories=Object.fromEntries(Object.entries(f.board).map(([id,[owner,troops]])=>[id,{owner,troops}]));
 validateState(map,state);return {map,state};
}
export function decompose(ctx,result,hold){
 if(result.status!=='sampled'||hold.status!=='sampled'||result.rows.length!==hold.rows.length||!result.rows.length)return null;
 const c=affordabilityContext(ctx,forceBudget(ctx)),w=c.weights,actor=ctx.player;
 const mean=(r,f)=>r.rows.reduce((s,z)=>s+f(z.after),0)/r.rows.length;
 const pressure=(a,k)=>{const v=c.rivals.map(x=>a.factions[x.id][k]);return .7*Math.max(...v)+.3*v.reduce((s,x)=>s+x,0)/v.length;};
 const d=f=>mean(result,f)-mean(hold,f);
 const parts={ownTroops:w.casualty*d(x=>x.factions[actor].troops),rivalTroops:-w.enemyCasualty*d(x=>pressure(x,'troops')),income:w.income*d(x=>x.factions[actor].income-pressure(x,'income')),shortfall:-w.shortfall*d(x=>x.shortfall),demand:-w.demand*d(x=>x.demand),territory:w.territory*d(x=>x.factions[actor].land)};
 const other=parts.ownTroops+parts.rivalTroops+parts.income+parts.territory,defense=parts.shortfall+parts.demand;
 if(Math.abs(other+defense-result.relativeValue)>1e-7)throw Error('Decomposition mismatch');
 return {parts,other,defense,scoreByScale:Object.fromEntries(scales.map(s=>[s,other+s*defense])),meanCaptures:result.meanCaptures,terminal:result.winRate>0||result.eliminationRate>0};
}
function routeOf([source,...path]){return {source,path,label:JSON.stringify([source,...path])};}
export function auditCase({id,map,state,seed,routes=[],actual=null}){
 const ctx=createOutcomeContext(map,state);
 const rank=rankPositioning(ctx,{initial:8,maximum:8,samples:8,seed,maxRoutes:3,maxDefense:2,maxMobilize:2});
 const chosenPaths=rank.selectedRoutes??[],fixedRoutes=new Map([...chosenPaths.map(x=>routeOf(JSON.parse(x))),...routes.map(routeOf)].map(x=>[x.label,x]));
 const items=[{action:'hold',label:'Hold',scoreByScale:Object.fromEntries(scales.map(s=>[s,0])),liveFinalist:true,terminal:false}];
 for(const route of fixedRoutes.values()){
  const q=compareContextualTemporal(ctx,route,{samples:8,seed,policies:['contextual'],maxRolls:240000}).reports[0],h=q.results.find(x=>x.action==='hold');
  const odds=assessHybridRoute(state.territories[route.source].troops,route.path.map(x=>state.territories[x].troops));
  for(const r of q.results.filter(x=>x.action!=='hold'&&!(x.action==='attack-now'&&state.territories[route.source].troops===1))){
   const d=decompose(ctx,r,h);if(d)items.push({action:r.action,label:route.label,liveFinalist:chosenPaths.includes(route.label),discovered:rank.found.shortlist.some(x=>x.label===route.label),targeted:routes.some(x=>JSON.stringify(x)===route.label),completion:odds.completion,...d,terminal:q.terminal});
  }
 }
 for(const e of rank.positioning?.evaluations??[]){
  const q=e.forecast.reports[0],h=q.results.find(x=>x.action==='hold'),r=q.results.find(x=>x.action===e.candidate.action),d=decompose(ctx,r,h);
  if(d)items.push({action:r.action,label:e.candidate.label,liveFinalist:true,move:e.candidate.move,...d,terminal:q.terminal});
 }
 const winners=scales.map(s=>({scale:s,top:items.filter(x=>!x.terminal).sort((a,b)=>b.scoreByScale[s]-a.scoreByScale[s]||Number(b.action==='hold')-Number(a.action==='hold')||a.label.localeCompare(b.label))[0]}));
 return {id,seed,actual,baseline:rank.preferred,rankStatus:rank.status,items,winners,warning:'Fixed candidate/outcome rescoring only. Forecasted rival/recovery policies stay unchanged. Excludes terminal comparisons, not a policy selection or full reranking.'};
}
function run(){
 const cases=fixtures.cases.map(f=>({...f,...replayFixture(f)}));
 const heavy=expedition({army:4});heavy.state.territories.home.troops=80;for(const id of ['a','b','c','d','x','y'])heavy.state.territories[id].troops=50;
 const control=deadlock('inferior');
 cases.push({id:'control-heavy-front',...heavy,seed:17,routes:[['base','a']]},{id:'control-economically-inferior-deadlock',...control,seed:17,routes:[['base','v']]});
 const outputs=cases.map(c=>{const r=auditCase(c);console.log(c.id,JSON.stringify({baseline:r.baseline?.action,winners:r.winners.map(({scale,top})=>[scale,top.action,top.label,Number(top.scoreByScale[scale].toFixed(2))]),targets:r.items.filter(x=>x.targeted&&x.action==='attack-now').map(x=>[x.label,x.scoreByScale])}));return r;});
 writeFileSync(new URL('./playtest-defense-audit.json',import.meta.url),JSON.stringify(outputs,null,2));
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)run();
