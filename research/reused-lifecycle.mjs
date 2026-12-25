// Awareness IV research adapter. Assigned operations and resolutions only; no production policy.
import {validateState,income,beginFortify,endTurn} from '../js/engine.js';
import {adjacency,connected,fortify} from '../js/combat.js';
import {compileTopology} from './force-responsibility.mjs';
import {coverage} from './responsibility-transformation.mjs';
import {createExecution,executionStep} from './operation-execution.mjs';
import {observeReused} from './reuse-expenditure.mjs';

const board=(top,state)=>({territories:Object.fromEntries(top.ids.map(id=>[id,{...state.territories[id]}])),pendingAdvance:state.pendingAdvance?{...state.pendingAdvance}:null});
const sum=(xs,f)=>xs.reduce((n,x)=>n+f(x),0);
const ownedTroops=(top,state,p)=>sum(top.ids,id=>state.territories[id].owner===p?state.territories[id].troops:0);
const incomeByPlayer=(map,state,players)=>players.map(p=>({player:p.id,income:income(map,state,p.id)}));
function checkRoute(map,state,player,source,path){
 const g=adjacency(map);
 if(!Array.isArray(path)||!path.length||path.length>30||new Set([source,...path]).size!==path.length+1||state.territories[source]?.owner!==player||path.some((id,i)=>!state.territories[id]||state.territories[id].owner===player||state.territories[id].owner===null||!g[i?path[i-1]:source]?.includes(id)))throw Error('invalid assigned route');
}
function checkContext(life,state){
 if(state!==life.state||life.closed||state.turn!==life.player||state.round!==life.round||state.phase!=='attack'||!state.turnStarted||state.reinforcements!==0||state.winner!==null||state.events.length!==life.eventCursor)throw Error('operation context changed');
 const expected=life.expected;
 if(life.top.ids.some(id=>{const a=state.territories[id],b=expected.territories[id];return !a||a.owner!==b.owner||a.troops!==b.troops;})||JSON.stringify(state.pendingAdvance)!==JSON.stringify(expected.pendingAdvance))throw Error('unobserved board change');
}
function economy(life,state){
 // Ownership is unchanged by unsuccessful rolls or troop movement. Recalculate only on capture.
 if(life.incomeCaptureCount!==life.captured.length){life.currentIncome=incomeByPlayer(life.map,state,state.players);life.incomeCaptureCount=life.captured.length;life.work.incomeRecalculations++;}
 return life.baselineIncome.map((b,i)=>({player:b.player,before:b.income,after:life.currentIncome[i].income,delta:life.currentIncome[i].income-b.income}));
}
function victoryAccounting(life,state){
 // The engine finishes immediately on final capture, retaining legal minimum advance.
 // Do NOT invent full advancement or an end-turn fortification on a finished board.
 const {top,before,player,source,captured,attackerLoss,defenderLoss}=life;
 if(state.winner!==player||state.phase!=='finished'||state.pendingAdvance!==null||!captured.length||top.ids.some(id=>state.territories[id].owner!==player))throw Error('invalid terminal victory');
 const initialFriendly=top.ids.filter(id=>before.territories[id].owner===player);
 const initialEnemy=top.ids.filter(id=>before.territories[id].owner!==player);
 if(initialEnemy.length!==captured.length||new Set(captured).size!==captured.length||initialEnemy.some(id=>!captured.includes(id))||initialFriendly.some(id=>id!==source&&before.territories[id].troops!==state.territories[id].troops)||ownedTroops(top,before,player)-ownedTroops(top,state,player)!==attackerLoss||sum(initialEnemy,id=>before.territories[id].troops)!==defenderLoss)throw Error('terminal troop conservation failed');
 const route=[source,...captured],spearhead=route.at(-1),army=before.territories[source].troops,remaining=state.territories[spearhead].troops;
 if(route.slice(1).some((id,i)=>!top.g.get(route[i])?.has(id))||route.slice(0,-2).some(id=>state.territories[id].troops!==1))throw Error('invalid terminal route');
 const leftBehind=sum(route.slice(0,-1),id=>state.territories[id].troops);
 if(army!==attackerLoss+remaining+leftBehind||leftBehind<captured.length)throw Error('terminal army conservation failed');
 const brokenBonuses=top.regions.filter(r=>r.bonus>0&&r.members.length&&before.territories[r.members[0]].owner!==player&&r.members.every(id=>before.territories[id].owner===before.territories[r.members[0]].owner)).map(r=>({id:r.id,owner:before.territories[r.members[0]].owner,bonus:r.bonus}));
 return {army,remaining,mobile:null,attackerLoss,defenderLoss,immobilized:captured.length,unadvancedAtVictory:leftBehind-captured.length,captured:[...captured],brokenBonuses,nominalBonusDenied:sum(brokenBonuses,b=>b.bonus),resolutionOptions:null,terminalVictory:true};
}
function assess(life,state){
 const report=state.winner===life.player?victoryAccounting(life,state):observeReused(life.top,life.before,state,{player:life.player,source:life.source,spearhead:life.spearhead,captured:life.captured,attackerLoss:life.attackerLoss,defenderLoss:life.defenderLoss},life.baselineCoverage);
 life.work.assessments++;
 return {...report,spearhead:life.spearhead,actualIncomeDelta:economy(life,state),status:life.op.status,limitations:report.terminalVictory?'Terminal victory uses the actual engine minimum advance; no further movement.':'Assigned single-turn full-advance operation; local threat proxy; static engine income, not realized future income; recovery candidates hypothetical until resolved.'};
}
export function createLifecycle(map,state,assignment,settings={}){
 validateState(map,state);
 const op=createExecution(assignment,settings);
 if(state.phase!=='attack'||state.pendingAdvance||state.winner!==null||state.turn!==op.player||state.round!==op.round||!state.turnStarted||state.reinforcements!==0)throw Error('operation must start in settled attack phase');
 checkRoute(map,state,op.player,op.source,op.path);
 const top=compileTopology(map),before=board(top,state),baselineIncome=incomeByPlayer(map,state,state.players);
 const life={map,state,top,before,expected:board(top,state),player:op.player,round:op.round,source:op.source,spearhead:op.source,op,captured:[],attackerLoss:0,defenderLoss:0,rolls:0,eventCursor:state.events.length,closed:false,segments:[],baselineIncome,currentIncome:baselineIncome,incomeCaptureCount:0,work:{steps:0,assessments:0,incomeRecalculations:0,redirects:0},report:null,resolution:null};
 life.baselineCoverage=coverage(top,before,op.player,op.source);
 life.report=assess(life,state);return life;
}
export function lifecycleStep(life,state,rng=Math.random){
 if(life.closed)return {status:life.op.status,acted:false,settled:true,report:life.report};
 checkContext(life,state);
 if(life.op.status!=='active')return {status:life.op.status,acted:false,settled:true,report:life.report};
 const result=executionStep(life.map,state,life.op,rng);life.work.steps++;
 if(result.action==='battle'){
  const e=life.op.trace.at(-1);life.rolls++;life.attackerLoss+=e.attackerLoss;life.defenderLoss+=e.defenderLoss;if(e.captured){life.captured.push(e.to);life.spearhead=e.to;}
 }
 validateState(life.map,state);life.expected=board(life.top,state);life.eventCursor=state.events.length;
 // During a pending capture the previous assessment is stale. Return no settled report
 // until the engine's required advancement is completed.
 if(state.pendingAdvance)return {...result,settled:false,report:null};
 life.report=assess(life,state);
 if(life.op.status==='victory')life.closed=true;
 return {...result,settled:true,report:life.report};
}
export function stopLifecycle(life,state){
 checkContext(life,state);if(state.pendingAdvance||life.op.status!=='active')throw Error('cannot stop an unsettled or inactive operation');
 life.op.status='assigned-stop';life.report={...life.report,status:life.op.status};return life.report;
}
export function redirectLifecycle(life,state,path,settings={}){
 checkContext(life,state);
 if(state.pendingAdvance||life.op.status==='active'||life.op.status==='victory'||life.captured.length+path?.length>30||life.work.redirects>=8)throw Error('cannot redirect operation');
 checkRoute(life.map,state,life.player,life.spearhead,path);
 const next=createExecution({player:life.player,round:life.round,source:life.spearhead,path},{continuationFloor:life.op.continuationFloor,arrivalReserve:life.op.arrivalReserve,...settings});
 life.segments.push(life.op);life.op=next;life.work.redirects++;life.report={...life.report,status:'active'};return life.report;
}
export function resolveLifecycle(life,state,{destination=life.spearhead,moved=0}={},rng=Math.random){
 checkContext(life,state);
 if(state.pendingAdvance||life.op.status==='active')throw Error('finish or stop the operation first');
 const {map,top,player,spearhead}=life,from=state.territories[spearhead];
 if(!Number.isSafeInteger(moved)||moved<0||moved>=from.troops||(moved===0?destination!==spearhead:!connected(map,state,spearhead,destination)))throw Error('illegal assigned resolution');
 // A caller may choose any legal connected destination, including an interior base
 // not included in the border-focused recommendation shortlist.
 const before=coverage(top,state,player,spearhead),troopsBefore=ownedTroops(top,state,player),sourceBefore=from.troops;
 const targetBefore=state.territories[destination].troops,eventStart=state.events.length;
 beginFortify(state);if(moved)fortify(map,state,spearhead,destination,moved,rng);else endTurn(map,state,rng);
 validateState(map,state);
 if(ownedTroops(top,state,player)!==troopsBefore||state.territories[spearhead].troops!==sourceBefore-moved||(moved&&state.territories[destination].troops!==targetBefore+moved)||state.events.slice(eventStart).filter(e=>e.type==='turn-end'&&e.player===player).length!==1)throw Error('resolution conservation failed');
 const after=coverage(top,state,player,spearhead),shortfall=c=>sum(c.assessment.borders,b=>b.shortfall);
 life.resolution={kind:moved===0?'stay':moved===sourceBefore-1?'full-transfer':'partial-transfer',destination,moved,returnsToOrigin:destination===life.source,sourceRemaining:state.territories[spearhead].troops,destinationTroops:state.territories[destination].troops,shortfallBefore:shortfall(before),shortfallAfter:shortfall(after),nextPlayer:state.turn,nextRound:state.round};
 life.closed=true;life.eventCursor=state.events.length;life.expected=board(top,state);return life.resolution;
}
