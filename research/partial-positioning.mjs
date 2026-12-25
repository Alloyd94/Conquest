// Research-only active defense and mobilization. Existing strategic weights unchanged.
import {connected,fortify} from '../js/combat.js';
import {beginFortify,validateState} from '../js/engine.js';
import {forceBudget} from './force-affordability.mjs';
import {createOutcomeContext} from './unified-outcomes.mjs';
import {rankCommitted} from './partial-ranking.mjs';
import {comparePositioningTemporal} from './partial-positioning-temporal.mjs';
import {executeAdaptive} from './partial-execution.mjs';
import {discoverObjectives as discoverIndependent} from './objective-discovery.mjs';
import {assessStrategicAssets} from './strategic-assets.mjs';
export function discoverPositioning(ctx,{maxDefense=3,maxMobilize=3,discovery={}}={}){
 if(![maxDefense,maxMobilize].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=12))throw Error('invalid positioning limit');
 const budget=forceBudget(ctx),t=ctx.before.territories,found=discoverIndependent(ctx,discovery),defense=[],mobilize=[];
 const assets=assessStrategicAssets(ctx.map,ctx.top,ctx.before,ctx.player),atRisk=new Map();
 for(const e of assets.matched)atRisk.set(e.site,(atRisk.get(e.site)??0)+e.value);
 for(const component of budget.components)for(const a of component.sites){if(!a.mobile)continue;for(const b of component.sites){if(a.id===b.id)continue;
 const routes=[...found.preparation,...found.shortlist].filter(r=>r.source===b.id);
 const amounts=new Set([Math.min(a.mobile,b.shortfall),Math.min(a.expendable,b.shortfall),a.expendable,a.mobile]);
 for(const amount of amounts){if(!amount)continue;const relief=a.shortfall+b.shortfall-Math.max(0,a.required-a.mobile+amount)-Math.max(0,b.required-b.mobile-amount);const move={from:a.id,to:b.id,amount,relief};
 if(b.shortfall>0)defense.push({action:'defend',move,label:JSON.stringify(['defend',a.id,b.id,amount]),priority:relief,assetPriority:(atRisk.get(b.id)??0)*Math.min(1,amount/b.shortfall)});
 for(const route of routes) mobilize.push({action:'mobilize',move,route,label:JSON.stringify(['mobilize',a.id,b.id,amount,route.label]),priority:Math.max(0,...(route.objectives??[]).map(o=>o.score))*amount/(1+amount+route.screen.expectedUnrestrictedLoss),legacyPriority:route.metrics.denied+route.metrics.gained+relief});
 }}}
 defense.sort((a,b)=>b.priority-a.priority||a.move.amount-b.move.amount||a.label.localeCompare(b.label));
 mobilize.sort((a,b)=>b.priority-a.priority||b.move.amount-a.move.amount||a.label.localeCompare(b.label));
 // Keep different source/destination pairs where possible, then fill remaining slots.
 function diverse(rows,n){const selected=[],seen=new Set();for(const r of rows){const k=JSON.stringify([r.move.from,r.move.to]);if(!seen.has(k)&&selected.length<n){selected.push(r);seen.add(k);}}for(const r of rows)if(selected.length<n&&!selected.includes(r))selected.push(r);return selected;}
 const unique=(rows,n)=>[...new Map(rows.map(r=>[r.label,r])).values()].slice(0,n);
 const directed=defense.filter(r=>r.assetPriority>0).sort((a,b)=>b.assetPriority-a.assetPriority||b.priority-a.priority||a.label.localeCompare(b.label)).slice(0,12).map(r=>{
  const s={...ctx.before,territories:{...t,[r.move.from]:{...t[r.move.from],troops:t[r.move.from].troops-r.move.amount},[r.move.to]:{...t[r.move.to],troops:t[r.move.to].troops+r.move.amount}}};
  return {...r,assetRelief:assets.exposure-assessStrategicAssets(ctx.map,ctx.top,s,ctx.player).exposure};
 }).sort((a,b)=>b.assetRelief-a.assetRelief||a.label.localeCompare(b.label));
 const chosenDefense=unique([...diverse(directed.filter(r=>r.assetRelief>0),Math.max(0,maxDefense-1)),...diverse(defense,maxDefense)],maxDefense);
 const legacyMob=[...mobilize].sort((a,b)=>b.legacyPriority-a.legacyPriority||a.label.localeCompare(b.label));
 const chosenMob=unique([...diverse(mobilize.filter(r=>r.priority>0),Math.max(0,maxMobilize-1)),...diverse(legacyMob,maxMobilize)],maxMobilize);
 return {candidates:[...chosenDefense,...chosenMob],discovered:defense.length+mobilize.length};
}
export function rankPositioning(ctx,{maxDefense=3,maxMobilize=3,...forecast}={}){
 const maxRolls=forecast.maxRolls??720000;if(!Number.isSafeInteger(maxRolls)||maxRolls<24||maxRolls>2000000)throw Error('invalid combined budget');
 const found=discoverPositioning(ctx,{maxDefense,maxMobilize,discovery:forecast.discovery}),base=rankCommitted(ctx,{...forecast,maxRolls:found.candidates.length?Math.floor(maxRolls/2):maxRolls});
 if(!found.candidates.length)return {...base,positioning:found};
 const per=Math.floor((maxRolls-base.rolls)/found.candidates.length),policies=forecast.policies??['contextual'];
 const evaluations=found.candidates.map(c=>({candidate:c,forecast:comparePositioningTemporal(ctx,c.move,c.route,{samples:forecast.samples??24,seed:forecast.seed??17,policies,maxRolls:per})}));
 const conditional=policies.map(policy=>{const old=base.policies.find(r=>r.policy===policy),rows=[...(old?.ranking??[{action:'hold',label:'Hold',score:0}])];let valid=old?.valid??base.status==='no-routes';
 for(const e of evaluations){const report=e.forecast.reports.find(r=>r.policy===policy),r=report.results.find(r=>r.action===e.candidate.action);if(report.terminal||!e.forecast.complete)valid=false;rows.push({...e.candidate,score:r.relativeValue,closureRate:r.closureRate});}
 rows.sort((a,b)=>(b.score??-Infinity)-(a.score??-Infinity)||Number(b.action==='hold')-Number(a.action==='hold')||a.label.localeCompare(b.label));return {policy,valid,ranking:rows,preferred:valid?rows[0]:null};});
 const complete=conditional.every(r=>r.valid)&&['conditional-agreement','policy-conflict','no-routes'].includes(base.status),agreement=complete&&conditional.every(r=>r.preferred.label===conditional[0].preferred.label&&r.preferred.action===conditional[0].preferred.action&&r.preferred.lossBudget===conditional[0].preferred.lossBudget);
 return {...base,status:!complete?'unresolved':agreement?'conditional-agreement':'policy-conflict',preferred:agreement?conditional[0].preferred:null,policies:conditional,positioning:{...found,evaluations},rolls:base.rolls+evaluations.reduce((n,e)=>n+e.forecast.rolls,0)};
}
export function executePositioning(map,state,move,rng){if(typeof rng!=='function'||state.phase!=='attack'||state.pendingAdvance||state.winner!==null||state.reinforcements!==0||!move||move.from===move.to||state.territories[move.from]?.owner!==state.turn||state.territories[move.to]?.owner!==state.turn||!Number.isSafeInteger(move.amount)||move.amount<1||move.amount>=state.territories[move.from].troops||!connected(map,state,move.from,move.to))throw Error('invalid positioning execution');beginFortify(state);fortify(map,state,move.from,move.to,move.amount,rng);validateState(map,state);}
export function positioningTurn(map,state,{forecast={},rng,...opts}={}){if(typeof rng!=='function')throw Error('explicit execution RNG required');const ctx=createOutcomeContext(map,state),ranking=rankPositioning(ctx,forecast),intent=ranking.preferred;if(!intent)return {status:ranking.status,ranking,intent};if(intent.move){executePositioning(map,state,intent.move,rng);return {status:'executed',ranking,intent,captured:[],pendingPreparation:intent.route??null};}if(intent.action==='attack-now'||intent.action==='attrit'){const route=intent.action==='attrit'?{...ranking.raidRoutes.find(r=>r.label===intent.label),lossBudget:intent.lossBudget}:ranking.found.shortlist.find(r=>r.label===intent.label);return {...executeAdaptive(map,state,route,{rng,...opts}),ranking,intent};} // resolve hold or legacy preparation without re-ranking
 beginFortify(state); // no transfer
 return finish(map,state,rng,ranking,intent);
}
import {endTurn} from '../js/engine.js';
function finish(map,state,rng,ranking,intent){endTurn(map,state,rng);validateState(map,state);return {status:'executed',ranking,intent,captured:[],pendingPreparation:intent.action==='prepare'?[...ranking.found.shortlist,...ranking.found.preparation].find(r=>r.label===intent.label):null};}
