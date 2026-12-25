// Research-only cardless campaign driver. No production AI or engine changes.
import {startTurn,deploy,beginAttack,beginFortify,endTurn,validateState,income} from '../js/engine.js';
import {committedResponse} from './committed-response.mjs';
import {rememberedRoute,updateCommitment} from './commitment-memory.mjs';
import {positioningTurn} from './objective-positioning.mjs';
import {executeAdaptive} from './adaptive-continuation.mjs';
import {createOutcomeContext} from './unified-outcomes.mjs';
import {discoverIndependent} from './independent-discovery.mjs';
import {progressiveForecast} from './progressive-forecast.mjs';
import {seeded} from './execution-fixture.mjs';
export function snapshot(map,s){return s.players.map(p=>{const land=Object.values(s.territories).filter(t=>t.owner===p.id);return {id:p.id,territories:land.length,troops:land.reduce((n,t)=>n+t.troops,0),income:income(map,s,p.id)};});}
export function deployTurn(map,s,{seed=17,samples=4,maxRolls=4000,remembered=null}={}){
 if(s.phase!=='reinforce'||s.winner!==null)throw Error('reinforcement phase required');if(!s.turnStarted)startTurn(map,s);
 const report=committedResponse(map,s,s.players.find(p=>p.id!==s.turn&&Object.values(s.territories).some(t=>t.owner===p.id)).id,{seed,samples,limit:3,maxRolls,remembered});
 const target=report.preferred?.choice?.from??report.defensive,amount=s.reinforcements;
 if(amount)deploy(s,target,amount);beginAttack(s);return {target,amount,rolls:report.rolls,complete:report.complete,method:report.preferred?.choice?'offensive-source':'defensive-source',fallback:!report.complete};
}
function fallback(map,s,ranking,{rng,seed,samples,maxFallbackRolls,maxForecastRolls,maxExecutionRolls}){
 // Terminal samples deliberately invalidate the temporal ranking. Use bounded own-turn evidence, explicitly labeled.
 const ctx=createOutcomeContext(map,s),found=ranking.found??discoverIndependent(ctx),p=ranking.ownTurn??(found.shortlist.length?progressiveForecast(ctx,found.shortlist,{seed,initial:8,maximum:8,maxRolls:maxFallbackRolls}):null);
 const best=p?.complete?[...p.ranking].sort((a,b)=>b.victoryRate-a.victoryRate||b.score-a.score||a.label.localeCompare(b.label))[0]:null;
 const route=best&&(best.victoryRate>0||best.score>0)?found.shortlist.find(r=>r.label===best.label):null;
 if(route)return {...executeAdaptive(map,s,route,{rng,seed,samples,maxForecastRolls,maxExecutionRolls}),intent:{action:'attack-now',label:route.label},fallback:'own-turn-ranking',fallbackRolls:ranking.ownTurn?0:p.rolls};
 beginFortify(s);endTurn(map,s,rng);return {status:'executed',intent:{action:'hold'},captured:[],fallback:p&&!p.complete?'incomplete-own-turn-hold':'own-turn-hold',fallbackRolls:ranking.ownTurn?0:p?.rolls??0};
}
export function committedTurn(map,state,{memory={},rng,seed=17,samples=8,forecast={},maxDeploymentRolls=4000,maxFallbackRolls=12000,maxForecastRolls=12000,maxExecutionRolls=20000}={}){
 if(typeof rng!=='function'||state.cards||state.winner!==null||!['reinforce','attack'].includes(state.phase)||state.pendingAdvance)throw Error('cardless settled turn and explicit RNG required');
 const started=performance.now(),s=structuredClone(state),actor=s.turn,round=s.round,before=snapshot(map,s),eventStart=s.events.length;
 const prior=memory[actor]??null,reviewBefore=rememberedRoute(map,s,prior);
 const deployment=s.phase==='reinforce'?deployTurn(map,s,{seed,maxRolls:maxDeploymentRolls,remembered:reviewBefore}):null;
 const reviewed=rememberedRoute(map,s,prior);
 const options={rng,seed,samples,maxForecastRolls,maxExecutionRolls,forecast:{initial:8,maximum:8,samples:8,seed,maxRoutes:9,maxRolls:480000,maxDefense:2,maxMobilize:2,...forecast,remembered:reviewed}};
 let r=positioningTurn(map,s,options),ranking=r.ranking,originalStatus=r.status;
 if(r.status!=='executed')r=fallback(map,s,ranking,{...options,maxFallbackRolls});
 validateState(map,s);if(s.winner===null&&(s.turn===actor||s.phase!=='reinforce'||!s.turnStarted))throw Error('turn did not advance');
 const after=snapshot(map,s),events=s.events.slice(eventStart);
 const record={actor,round,deployment,action:r.intent?.action,captures:r.captured??[],loss:r.loss??0,kills:r.kills??0,reason:r.reason??null,move:r.intent?.move??null,pendingPreparation:r.pendingPreparation??null,originalStatus,fallback:r.fallback??null,rolls:{deployment:deployment?.rolls??0,ranking:ranking.rolls??0,continuation:r.forecastRolls??0,fallback:r.fallbackRolls??0,execution:r.rolls??0},before,after,winner:s.winner,events:events.length,rankingEvidence:ranking.policies?.map(p=>({policy:p.policy,valid:p.valid,top:p.ranking.slice(0,5).map(x=>({action:x.action,label:x.label,score:x.score,winRate:x.winRate??null,eliminationRate:x.eliminationRate??null}))})),ownTurnComplete:ranking.ownTurn?.complete??null,ms:performance.now()-started};
 const selected=r.intent?.route??[...(ranking.found?.shortlist??[]),...(ranking.found?.preparation??[])].find(x=>x.label===r.intent?.label);
 record.commitment=updateCommitment(map,s,actor,prior,reviewed,record,selected);record.rememberedEvaluated=!!reviewed&&ranking.selectedRoutes?.includes(reviewed.label);
 Object.assign(state,s);if(record.commitment.next)memory[actor]=record.commitment.next;else delete memory[actor];for(const p of s.players)if(!Object.values(s.territories).some(t=>t.owner===p.id))delete memory[p.id];return record;
}
export function runCommittedCampaign(map,state,{memory={},seed=17,executionSeed=1017,maxTurns=30,...options}={}){
 if(!Number.isSafeInteger(maxTurns)||maxTurns<1||maxTurns>1000)throw Error('invalid turn limit');const rng=seeded(executionSeed),records=[];while(state.winner===null&&records.length<maxTurns)records.push(committedTurn(map,state,{...options,memory,rng,seed:(seed+records.length)>>>0}));
 return {records,winner:state.winner,stop:state.winner!==null?'victory':'turn-limit',final:snapshot(map,state),memory:structuredClone(memory)};
}
