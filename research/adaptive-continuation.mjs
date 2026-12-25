// Research-only marginal own-turn reassessment. No changes to production or existing valuation weights.
import {attack,advanceTroops,adjacency,fortify} from '../js/combat.js';
import {beginFortify,endTurn,validateState} from '../js/engine.js';
import {createOutcomeContext,describeOutcome} from './unified-outcomes.mjs';
import {coverage} from './responsibility-transformation.mjs';
import {transferFromCoverage} from './reuse-transfer.mjs';
import {forecastOperations} from './outcome-forecast.mjs';
import {forceBudget,affordabilityContext} from './force-affordability.mjs';
import {competitiveValue} from './multifaction-judgment.mjs';
import {seeded} from './execution-fixture.mjs';
import {rankContextual} from './contextual-ranking.mjs';
function resolve(ctx,s,from,rng){const best=transferFromCoverage(coverage(ctx.top,s,ctx.player,from),s,from,{maxOptions:8}).options.sort((a,b)=>a.connectedShortfall-b.connectedShortfall||a.moved-b.moved||a.destination.localeCompare(b.destination))[0];beginFortify(s);if(best?.moved)fortify(ctx.map,s,from,best.destination,best.moved,rng);else endTurn(ctx.map,s,rng);return best;}
export function marginalDecision(map,state,from,remaining,{samples=24,seed=17,maxRolls=12000,allowExtension=true}={}){
 const ctx=createOutcomeContext(map,state),g=adjacency(map),t=state.territories;if(t[from]?.owner!==ctx.player)throw Error('invalid launch');
 const paths=[];if(remaining.length)paths.push(remaining);if(remaining.length>1)paths.push(remaining.slice(0,1));
 if(allowExtension&&!remaining.length)for(const id of [...g[from]].sort())if(t[id].owner!==ctx.player)paths.push([id]);
 const candidates=paths.slice(0,12).map(path=>({source:from,path,label:JSON.stringify(path)}));
 const c=affordabilityContext(ctx,forceBudget(ctx),from),stop=structuredClone(state);resolve(ctx,stop,from,seeded(seed));
 const value=o=>competitiveValue(c,o).value,base=value(describeOutcome(ctx,stop,{label:'stop',kind:'recovery'}));
 if(t[from].troops<=1||!candidates.length)return {action:'stop',reason:'no-legal-continuation',score:base,rolls:0,options:[]};
 const f=forecastOperations(ctx,candidates,{samples,seed,maxRolls});
 const options=f.decisions.filter(d=>d.source).map(d=>({path:JSON.parse(d.label),score:d.rows.reduce((n,r)=>{const delta=value(r.outcome)-base;return n+r.weight*(delta-c.weights.downside*Math.max(0,-delta));},0),victoryRate:d.rows.reduce((n,r)=>n+r.weight*Number(r.outcome.terminalVictory),0)})).sort((a,b)=>b.score-a.score||JSON.stringify(a.path).localeCompare(JSON.stringify(b.path)));
 if(!f.complete)return {action:'stop',reason:'forecast-budget-limited',rolls:f.rolls,options};
 const best=options[0];return {action:best.score>0?'continue':'stop',reason:best.score>0?'positive-marginal-value':'resolve-preferred',path:best.path,score:best.score,options,rolls:f.rolls};
}
export function executeAdaptive(map,state,route,{rng,seed=17,samples=24,maxForecastRolls=60000,maxExecutionRolls=20000,maxCaptures=30,allowExtension=true}={}){
 if(typeof rng!=='function'||![maxForecastRolls,maxExecutionRolls,maxCaptures].every(v=>Number.isSafeInteger(v)&&v>0)||!Number.isInteger(samples)||samples<8||samples>512)throw Error('invalid execution budget');
 const ctx=createOutcomeContext(map,state),actor=state.turn,g=adjacency(map);let from=route.source,remaining=[...route.path];if(state.territories[from]?.owner!==actor||!remaining.length||new Set([from,...remaining]).size!==remaining.length+1||remaining.some((id,i)=>state.territories[id]?.owner===actor||!g[i?remaining[i-1]:from]?.includes(id)))throw Error('invalid route');
 let rolls=0,forecastRolls=0,loss=0,kills=0,reason='completed',resolution=null;const captured=[],checks=[];
 while(remaining.length&&captured.length<maxCaptures){const to=remaining.shift();while(state.territories[from].troops>1&&rolls<maxExecutionRolls){const b=attack(map,state,from,to,{rng,dice:3,blitz:false});rolls+=b.rolls;loss+=b.attackerLoss;kills+=b.defenderLoss;if(b.captured){captured.push(to);if(state.pendingAdvance)advanceTroops(state,state.territories[from].troops-1);from=to;break;}}
 validateState(map,state);if(state.winner!==null){reason='victory';break;}if(state.territories[to].owner!==actor){reason=rolls>=maxExecutionRolls?'execution-budget-limited':'exhausted';break;}
 if(captured.length>=maxCaptures){reason='capture-budget-limited';break;}if(!remaining.length&&!allowExtension)break;
 if(forecastRolls>=maxForecastRolls){reason='forecast-budget-limited';break;}
 const decision=marginalDecision(map,state,from,remaining,{samples,seed:(seed+captured.length)>>>0,maxRolls:Math.min(12000,maxForecastRolls-forecastRolls),allowExtension});forecastRolls+=decision.rolls;checks.push({from,remaining:[...remaining],...decision});if(decision.action==='stop'){reason=decision.reason;break;}remaining=decision.path;
 }
 if(state.winner===null)resolution=resolve(ctx,state,from,rng);validateState(map,state);return {status:'executed',captured,rolls,forecastRolls,loss,kills,reason,checks,resolution,outcome:describeOutcome(ctx,state,{label:route.label??'adaptive',kind:'offensive',evidence:'observed'})};
}
export function adaptiveTurn(map,state,{forecast={},...opts}={}){const ctx=createOutcomeContext(map,state),ranking=rankContextual(ctx,forecast),intent=ranking.preferred;if(!intent)return {status:ranking.status,ranking,intent};if(intent.action!=='attack-now'){if(typeof opts.rng!=='function')throw Error('explicit execution RNG required');beginFortify(state);endTurn(map,state,opts.rng);return {status:'executed',intent,ranking,pendingPreparation:intent.action==='prepare'?intent.label:null,captured:[]};}const route=ranking.found.shortlist.find(r=>r.label===intent.label);return {...executeAdaptive(map,state,route,opts),intent,ranking};}
