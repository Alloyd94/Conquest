// Research-only, unweighted strategic consequences on a common settled-board baseline.
import {validateState,income} from '../js/engine.js';
import {compileTopology} from './force-responsibility.mjs';
import {coverage} from './responsibility-transformation.mjs';
const sum=(xs,f)=>xs.reduce((n,x)=>n+f(x),0);
const diff=(a,b)=>a.filter(x=>!b.includes(x));
const signature=(top,s)=>JSON.stringify(top.ids.map(i=>[s.territories[i].owner,s.territories[i].troops]));
export function createOutcomeContext(map,state,player=state.turn){
 validateState(map,state);if(state.pendingAdvance||state.phase!=='attack'||state.turn!==player||state.reinforcements!==0||state.winner!==null)throw Error('settled attack baseline required');
 const top=compileTopology(map),before=structuredClone(state),ids=state.players.map(p=>p.id);
 const ctx={map,top,before,player,ids};ctx.baseline=measure(ctx,before);return ctx;
}
function measure(ctx,state){
 const {map,top,player,ids}=ctx,t=state.territories;
 const factions=ids.map(id=>{const land=top.ids.filter(i=>t[i].owner===id);return {id,territories:land.length,troops:sum(land,i=>t[i].troops),income:income(map,state,id),regions:top.regions.filter(r=>r.bonus>0&&r.members.every(i=>t[i].owner===id)).map(r=>r.id)};});
 const own=top.ids.filter(i=>t[i].owner===player);if(!own.length)throw Error('acting faction eliminated in single-turn outcome');
 const c=coverage(top,state,player,own[0]);const targets=new Set(),launches=[];
 for(const b of c.assessment.borders){const neighbors=b.threats.map(h=>h.id);neighbors.forEach(i=>targets.add(i));launches.push({id:b.id,mobile:b.stationed-1,targets:neighbors});}
 return {factions,fronts:c.assessment.borders.map(b=>b.id),demand:c.frontierDemand,shortfall:sum(c.assessment.borders,b=>b.shortfall),hostileStrength:c.uniqueHostileTroops,hostileLaunchSites:c.threats.map(h=>h.id),targets:[...targets],launches,winner:state.winner};
}
export function describeOutcome(ctx,state,{label,kind,evidence='conditional',feasibility=null}={}){
 if(!['hold','offensive','recovery','relocation'].includes(kind)||!label||!['conditional','observed','unchanged'].includes(evidence))throw Error('invalid outcome metadata');
 validateState(ctx.map,state);if(state.pendingAdvance)throw Error('unsettled outcome');
 const {top,before,player,ids,baseline:a}=ctx;
 if(state.players.length!==ids.length||state.players.some((p,i)=>p.id!==ids[i]))throw Error('faction mismatch');
 if(kind==='hold'&&signature(top,state)!==signature(top,before))throw Error('hold must preserve board');
 if(kind!=='hold'&&evidence==='unchanged')throw Error('invalid evidence');
 for(const i of top.ids){const x=before.territories[i],y=state.territories[i];if(x.owner!==y.owner&&(x.owner===player||y.owner!==player))throw Error('not an own-turn outcome');}
 const b=measure(ctx,state);
 const factions=b.factions.map((f,i)=>{const old=a.factions[i];if(f.troops>old.troops)throw Error('unexpected troop creation');return {id:f.id,troopsLost:old.troops-f.troops,territoryDelta:f.territories-old.territories,incomeBefore:old.income,incomeAfter:f.income,incomeDelta:f.income-old.income,regionsGained:diff(f.regions,old.regions),regionsLost:diff(old.regions,f.regions)};});
 return {label,kind,evidence,player,feasibility:feasibility?structuredClone(feasibility):null,factions,defense:{frontsBefore:a.fronts.length,frontsAfter:b.fronts.length,demandBefore:a.demand,demandAfter:b.demand,shortfallBefore:a.shortfall,shortfallAfter:b.shortfall,uniqueHostileBefore:a.hostileStrength,uniqueHostileAfter:b.hostileStrength,removedLaunchSites:diff(a.hostileLaunchSites,b.hostileLaunchSites),addedLaunchSites:diff(b.hostileLaunchSites,a.hostileLaunchSites)},access:{newTargets:diff(b.targets,a.targets),lostTargets:diff(a.targets,b.targets),launches:b.launches},remainingPressure:{adjacentHostileTroops:b.hostileStrength,defensiveShortfall:b.shortfall,opponentIncome:b.factions.filter(f=>f.id!==player).map(f=>({id:f.id,income:f.income}))},terminalVictory:b.winner===player,forecast:null};
}
export function holdOutcome(ctx){return describeOutcome(ctx,ctx.before,{label:'Hold',kind:'hold',evidence:'unchanged'});}
// Explicit exhaustive scenario weights only; missing outcomes may not be silently treated as zero.
export function summarizeScenarios(ctx,scenarios){
 if(!Array.isArray(scenarios)||!scenarios.length||scenarios.some(s=>!Number.isFinite(s.weight)||s.weight<0||s.weight>1)||Math.abs(sum(scenarios,s=>s.weight)-1)>1e-8)throw Error('complete scenario probabilities required');
 const rows=scenarios.map(s=>({weight:s.weight,outcome:describeOutcome(ctx,s.state,s.metadata)}));
 const mean=f=>sum(rows,r=>r.weight*f(r.outcome));
 return {rows,expected:{factions:ctx.ids.map((id,i)=>({id,troopsLost:mean(o=>o.factions[i].troopsLost),incomeDelta:mean(o=>o.factions[i].incomeDelta),territoryDelta:mean(o=>o.factions[i].territoryDelta)})),defensiveDemand:mean(o=>o.defense.demandAfter),defensiveShortfall:mean(o=>o.defense.shortfallAfter),victoryProbability:mean(o=>Number(o.terminalVictory))},method:'caller-supplied scenario weights; no automatic forecast or ranking'};
}
