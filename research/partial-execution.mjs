// D: focal execution and own-turn marginal reassessment using A/B asset valuation.
import {adjacency} from '../js/combat.js';
import {validateState} from '../js/engine.js';
import {createOutcomeContext,describeOutcome} from './unified-outcomes.mjs';
import {assetSnapshot,assetEndpointValue} from './strategic-assets.mjs';
import {forceBudget,affordabilityContext} from './force-affordability.mjs';
import {seeded} from './execution-fixture.mjs';
import {engage,lossBudgets,resolveAssets} from './partial-operations.mjs';
export function marginalDecision(map,state,from,remaining,{samples=8,seed=17,maxRolls=12000,allowExtension=true}={}){
 const ctx=createOutcomeContext(map,state),g=adjacency(map),t=state.territories;
 const before=assetSnapshot(ctx,state),c=affordabilityContext(ctx,forceBudget(ctx));
 const stop=structuredClone(state);resolveAssets(map,ctx.top,stop,from,seeded(seed));const base=assetEndpointValue(c,before,assetSnapshot(ctx,stop));
 const paths=[];if(remaining.length)paths.push(remaining);if(remaining.length>1)paths.push(remaining.slice(0,1));
 if(allowExtension&&!remaining.length)for(const id of [...g[from]].sort())if(t[id].owner!==ctx.player)paths.push([id]);
 const candidates=paths.slice(0,8).map(path=>({path,lossBudget:Infinity}));
 for(const path of paths.filter(p=>p.length===1).slice(0,4))for(const lossBudget of lossBudgets(map,state,from))candidates.push({path,lossBudget});
 if(!candidates.length||t[from].troops<=1)return {action:'stop',reason:'no-legal-continuation',rolls:0,options:[]};
 const quota=Math.floor(maxRolls/candidates.length),options=[];let rolls=0;
 for(const candidate of candidates){
  let used=0,score=0,wins=0,complete=true;
  for(let i=0;i<samples;i++){
   if(used>=quota){complete=false;break;}
   const s=structuredClone(state),rng=seeded((seed+Math.imul(i+1,2654435761))>>>0);
   const r=engage(map,s,from,candidate.path,{rng,lossBudget:candidate.lossBudget,maxRolls:quota-used});
   used+=r.rolls;rolls+=r.rolls;if(r.reason==='execution-budget-limited'){complete=false;break;}
   if(s.winner===null)resolveAssets(map,ctx.top,s,r.from,rng);
   const delta=assetEndpointValue(c,before,assetSnapshot(ctx,s))-base;
   score+=delta-c.weights.downside*Math.max(0,-delta);wins+=Number(s.winner===ctx.player);
  }
  options.push({...candidate,score:complete?score/samples:null,winRate:complete?wins/samples:null,complete});
 }
 if(options.some(o=>!o.complete))return {action:'stop',reason:'forecast-budget-limited',rolls,options};
 options.sort((a,b)=>b.winRate-a.winRate||b.score-a.score||JSON.stringify(a.path).localeCompare(JSON.stringify(b.path))||a.lossBudget-b.lossBudget);
 const best=options[0],go=best.winRate>0||best.score>0;
 return {action:go?'continue':'stop',reason:go?'positive-marginal-asset-value':'resolve-preferred',path:best.path,lossBudget:best.lossBudget,score:best.score,rolls,options};
}
export function executeAdaptive(map,state,route,{rng,seed=17,samples=8,maxForecastRolls=12000,maxExecutionRolls=20000,maxCaptures=30,allowExtension=true}={}){
 if(typeof rng!=='function'||![maxForecastRolls,maxExecutionRolls,maxCaptures].every(x=>Number.isSafeInteger(x)&&x>0)||!Number.isInteger(samples)||samples<8||samples>512)throw Error('invalid execution budget');
 const ctx=createOutcomeContext(map,state),actor=state.turn,g=adjacency(map);let from=route.source,remaining=[...route.path],lossBudget=route.lossBudget??Infinity;
 if(state.territories[from]?.owner!==actor||!remaining.length||new Set([from,...remaining]).size!==remaining.length+1||remaining.some((id,i)=>state.territories[id]?.owner===actor||!g[i?remaining[i-1]:from]?.includes(id))||lossBudget!==Infinity&&remaining.length!==1)throw Error('invalid route');
 let rolls=0,forecastRolls=0,loss=0,kills=0,reason='completed',resolution=null;const captured=[],checks=[];
 while(remaining.length&&captured.length<maxCaptures&&rolls<maxExecutionRolls){
  const to=remaining.shift(),r=engage(map,state,from,[to],{rng,lossBudget,maxRolls:maxExecutionRolls-rolls});
  rolls+=r.rolls;loss+=r.loss;kills+=r.kills;captured.push(...r.captures);from=r.from;reason=r.reason;
  if(state.winner!==null||lossBudget!==Infinity||!r.captures.length)break;
  if(captured.length>=maxCaptures){reason='capture-budget-limited';break;}
  if(!remaining.length&&!allowExtension)break;
  if(forecastRolls>=maxForecastRolls){reason='forecast-budget-limited';break;}
  const d=marginalDecision(map,state,from,remaining,{samples,seed:(seed+captured.length)>>>0,maxRolls:Math.min(12000,maxForecastRolls-forecastRolls),allowExtension});forecastRolls+=d.rolls;checks.push({from,...d});
  if(d.action==='stop'){reason=d.reason;break;}remaining=d.path;lossBudget=d.lossBudget;
 }
 if(state.winner===null)resolution=resolveAssets(map,ctx.top,state,from,rng);
 validateState(map,state);
 return {status:'executed',captured,rolls,forecastRolls,loss,kills,reason,checks,resolution,outcome:describeOutcome(ctx,state,{label:route.label??'partial',kind:'offensive',evidence:'observed'})};
}
