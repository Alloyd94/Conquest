// Assigned single-turn operations, research only. Explicit continuation floor is not an AI policy.
import {adjacency,attack,advanceTroops} from '../js/combat.js';
import {assessRoute} from './operational-feasibility.mjs';
export function createExecution(assignment,{continuationFloor=0,arrivalReserve=1}={}){
 const {player,round,source,path}=assignment;
 if(!Array.isArray(path)||!path.length||path.length>30||new Set([source,...path]).size!==path.length+1||!Number.isInteger(player)||!Number.isInteger(round)||!Number.isFinite(continuationFloor)||continuationFloor<0||continuationFloor>1||!Number.isInteger(arrivalReserve)||arrivalReserve<1)throw Error('invalid execution assignment');
 return {player,round,source,path:[...path],index:0,continuationFloor,arrivalReserve,status:'active',pending:null,rolls:0,captures:0,losses:0,trace:[]};
}
export function executionStep(map,state,op,rng=Math.random){
 const stop=reason=>{op.status=reason;return {status:reason,acted:false};};
 if(op.status!=='active')return {status:op.status,acted:false};
 if(state.turn!==op.player||state.round!==op.round||state.phase!=='attack'||state.winner!==null)return stop('wrong-turn-or-phase');
 const t=state.territories,g=adjacency(map);
 if(op.pending){
  const p=state.pendingAdvance;
  if(!p||p.from!==op.pending.from||p.to!==op.pending.to||t[p.from]?.owner!==op.player||t[p.to]?.owner!==op.player)return stop('unexpected-advance');
  const n=t[p.from].troops-1;advanceTroops(state,n);op.pending=null;op.trace.push({action:'advance',from:p.from,to:p.to,value:n});
  if(op.index===op.path.length)op.status='completed';
  return {status:op.status,acted:true,action:'advance'};
 }
 if(state.pendingAdvance)return stop('unexpected-advance');
 if(op.index===op.path.length)return stop('completed');
 const from=op.index?op.path[op.index-1]:op.source,to=op.path[op.index],remaining=op.path.slice(op.index);
 if(t[from]?.owner!==op.player||remaining.some((id,i)=>!t[id]||t[id].owner===null||t[id].owner===op.player||!g[i?remaining[i-1]:from]?.includes(id)))return stop('invalidated-route');
 if(t[from].troops<2)return stop('exhausted');
 if(t[from].troops>256||remaining.some(id=>t[id].troops>256))return stop('outside-research-bounds');
 const odds=assessRoute(t[from].troops,remaining.map(id=>t[id].troops),{arrivalReserve:op.arrivalReserve});
 if(odds.arrival<op.continuationFloor)return stop('risk-stop');
 const b=attack(map,state,from,to,{rng,dice:3,blitz:false});op.rolls+=b.rolls;op.losses+=b.attackerLoss;op.trace.push({action:'battle',from,to,arrival:odds.arrival,attackerLoss:b.attackerLoss,defenderLoss:b.defenderLoss,captured:b.captured});
 if(b.captured){op.captures++;op.index++;if(state.winner!==null)op.status='victory';else if(state.pendingAdvance)op.pending={from,to};else if(op.index===op.path.length)op.status='completed';}
 return {status:op.status,acted:true,action:'battle'};
}
