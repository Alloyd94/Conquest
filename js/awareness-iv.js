// Stage 2G.4 bridge. Forecasts never mutate the live campaign or use its RNG.
import {deploy,beginAttack,beginFortify,endTurn} from './engine.js';
import {attack,advanceTroops,adjacency,connected,fortify} from './combat.js';
import {committedResponse} from '../research/committed-response.mjs';
import {rankPositioning} from '../research/committed-positioning.mjs';
import {rememberedRoute,updateCommitment} from '../research/commitment-memory.mjs';
import {marginalDecision} from '../research/adaptive-continuation.mjs';
import {createOutcomeContext} from '../research/unified-outcomes.mjs';
import {discoverIndependent} from '../research/independent-discovery.mjs';
import {progressiveForecast} from '../research/progressive-forecast.mjs';
import {coverage} from '../research/responsibility-transformation.mjs';
import {transferFromCoverage} from '../research/reuse-transfer.mjs';

export const AWARENESS_IV='awareness-iv';
export const awarenessEnabled=s=>s.aiMode===AWARENESS_IV;
const routeCopy=r=>r?{source:r.source,path:[...r.path],label:r.label}:null;
const current=s=>s.awarenessIV?.turn?.actor===s.turn&&s.awarenessIV.turn.round===s.round?s.awarenessIV.turn:null;
const seedFor=s=>(17+Math.imul(s.round,131)+Math.imul(s.turn,997))>>>0;
// Cards in the real campaign are untouched. The temporal model cannot yet forecast cards.
// Omit historical events/checkpoints to prevent forecast cost growing with campaign duration.
export function forecastState(s){
 const copy=structuredClone({...s,events:[],checkpoints:[],awarenessIV:undefined,aiTurn:undefined});
 copy.cards=false;for(const p of copy.players)p.hand=[];return copy;
}
export function awarenessPlanKind(s){
 if(!awarenessEnabled(s)||s.players[s.turn]?.type!=='ai'||s.winner!==null)return null;
 const t=current(s);
 if(s.phase==='reinforce'&&s.turnStarted&&s.reinforcements>0&&s.aiTurn?.player===s.turn&&s.aiTurn.round===s.round&&s.aiTurn.cardChecked)return 'deploy';
 if(s.phase==='attack'&&!s.pendingAdvance){if(!t||!t.stage)return 'rank';if(t.stage==='continue')return 'continue';}
 return null;
}
export function awarenessRequest(s,kind){
 return {kind,state:forecastState(s),prior:s.awarenessIV?.memory?.[s.turn]??null,turn:current(s),seed:seedFor(s)};
}
export function planAwareness(map,{kind,state:s,prior,turn,seed}){
 const remembered=rememberedRoute(map,s,prior);
 if(kind==='deploy'){
  const rival=s.players.find(p=>p.id!==s.turn&&Object.values(s.territories).some(t=>t.owner===p.id));
  const r=committedResponse(map,s,rival.id,{seed,samples:4,limit:3,maxRolls:4000,remembered});
  return {kind,target:r.preferred?.choice?.from??r.defensive,complete:r.complete,rolls:r.rolls};
 }
 if(kind==='continue'){
  const r=marginalDecision(map,s,turn.source,turn.path,{samples:8,seed:(seed+turn.captures.length)>>>0,maxRolls:12000});
  return {kind,action:r.action,path:r.path??[],reason:r.reason,rolls:r.rolls};
 }
 if(kind!=='rank')throw Error('Unknown Awareness IV request');
 const ctx=createOutcomeContext(map,s),r=rankPositioning(ctx,{initial:8,maximum:8,samples:8,seed,maxRoutes:3,maxDefense:2,maxMobilize:2,remembered});
 let intent=r.preferred,fallback=null;
 if(!intent){
  const found=r.found??discoverIndependent(ctx),p=r.ownTurn??(found.shortlist.length?progressiveForecast(ctx,found.shortlist,{seed,initial:8,maximum:8,maxRolls:12000}):null);
  const best=p?.complete?[...p.ranking].sort((a,b)=>b.victoryRate-a.victoryRate||b.score-a.score||a.label.localeCompare(b.label))[0]:null;
  const route=best&&(best.victoryRate>0||best.score>0)?found.shortlist.find(x=>x.label===best.label):null;
  intent=route?{action:'attack-now',label:route.label}:{action:'hold'};fallback=route?'own-turn-ranking':p&&!p.complete?'incomplete-own-turn-hold':'own-turn-hold';
 }
 const selected=intent.route??[...(r.found?.shortlist??[]),...(r.found?.preparation??[])].find(x=>x.label===intent.label);
 return {kind,action:intent.action,reviewed:routeCopy(remembered),route:routeCopy(selected),move:intent.move?{...intent.move}:null,fallback,rolls:r.rolls,status:r.status};
}
function memory(s){
 if(!s.awarenessIV)s.awarenessIV={memory:{},turn:null};
 for(const id of Object.keys(s.awarenessIV.memory))if(!Object.values(s.territories).some(t=>t.owner===Number(id)))delete s.awarenessIV.memory[id];
 return s.awarenessIV;
}
function turnRecord(s){const a=memory(s);if(!current(s))a.turn={actor:s.turn,round:s.round,stage:null,captures:[],rolls:0,forecastRolls:0};return a.turn;}
function finish(s,map,t,rng){
 const a=memory(s),actor=s.turn,prior=a.memory[actor]??null,reviewed=t.reviewed??null;
 const record={action:t.action,captures:t.captures,round:t.round,pendingPreparation:['prepare','mobilize'].includes(t.action)?t.selected:null};
 const result=updateCommitment(map,s,actor,prior,reviewed,record,t.selected);
 if(result.next)a.memory[actor]=result.next;else delete a.memory[actor];
 const i=s.events.length;
 let move=t.move;
 if(!move&&t.source&&s.territories[t.source]?.owner===actor&&t.action==='attack-now'){
  const clone=forecastState(s);clone.phase='attack';const ctx=createOutcomeContext(map,clone);
  const best=transferFromCoverage(coverage(ctx.top,clone,actor,t.source),clone,t.source,{maxOptions:8}).options.sort((a,b)=>a.connectedShortfall-b.connectedShortfall||a.moved-b.moved||a.destination.localeCompare(b.destination))[0];
  if(best?.moved)move={from:t.source,to:best.destination,amount:best.moved};
 }
 if(move&&s.territories[move.from]?.owner===actor&&s.territories[move.to]?.owner===actor&&Number.isSafeInteger(move.amount)&&move.amount>0&&move.amount<s.territories[move.from].troops&&connected(map,s,move.from,move.to))fortify(map,s,move.from,move.to,move.amount,rng);else endTurn(map,s,rng);
 const e=s.events.slice(i).find(e=>e.type==='turn-end');if(e)e.awarenessIV={action:t.action??'hold',fallback:t.fallback??null,reason:t.reason??null,commitment:result.status,forecastRolls:t.forecastRolls};
 a.turn=null;return true;
}
export function awarenessStep(map,s,rng,decision){
 const t=turnRecord(s),kind=awarenessPlanKind(s);
 const plan=kind?(decision??planAwareness(map,awarenessRequest(s,kind))):null;
 if(plan&&plan.kind!==kind)throw Error('Stale Awareness IV decision');
 if(s.phase==='reinforce'){
  if(s.reinforcements){if(!plan||s.territories[plan.target]?.owner!==s.turn)throw Error('Invalid Awareness IV deployment');deploy(s,plan.target,s.reinforcements);s.events.at(-1).awarenessIV={action:'deploy',complete:plan.complete,forecastRolls:plan.rolls};return true;}
  beginAttack(s);return true;
 }
 if(s.phase==='fortify')return finish(s,map,t,rng);
 if(s.pendingAdvance){const {from}=s.pendingAdvance;advanceTroops(s,s.territories[from].troops-1);s.events.at(-1).awarenessIV={action:'advance'};return true;}
 if(kind==='rank'){
  Object.assign(t,{stage:plan.action==='attack-now'?'fight':'finish',action:plan.action,selected:plan.route,reviewed:plan.reviewed,source:plan.route?.source??null,path:plan.route?.path??[],move:plan.move,fallback:plan.fallback,forecastRolls:plan.rolls});
 }else if(kind==='continue'){
  t.forecastRolls+=plan.rolls;t.reason=plan.reason;t.path=plan.path;t.stage=plan.action==='continue'?'fight':'finish';
 }
 if(t.stage==='fight'){
  const from=t.source,to=t.path?.[0];
  if(t.rolls>=map.territories.length*12||t.captures.length>=30||t.forecastRolls>=60000||s.territories[from]?.owner!==s.turn||s.territories[from].troops<2||!to||s.territories[to]?.owner===s.turn||!adjacency(map)[from]?.includes(to)){t.stage='finish';t.reason='execution-limit-or-exhausted';}
  else{
   const b=attack(map,s,from,to,{rng,dice:3,blitz:false});t.rolls++;b.intent={mode:AWARENESS_IV,action:'attack-now',fallback:t.fallback,route:t.selected?.label};
   if(b.captured){t.captures.push(to);t.source=to;t.path=t.path.slice(1);t.stage='continue';}
   if(s.winner!==null){s.awarenessIV.turn=null;s.awarenessIV.memory={};}
   return true;
  }
 }
 beginFortify(s);return true;
}
