import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {createGame,PERSONALITIES,validateState,income} from '../js/engine.js';
import {aiStep} from '../js/ai.js';
import {seeded} from './simulation.mjs';
import {chronicles} from '../js/chronicles.js';
// Global Awareness I comparison: same diagnostics and seeds as baseline.
const cohort=process.argv[2],mirror=['Architect','Balanced','Disruptor','Strategist'];
if(!mirror.includes(cohort)&&cohort!=='Mixed')throw Error('Unknown cohort');
const roster=cohort==='Mixed'?PERSONALITIES:Array(5).fill(cohort),games=cohort==='Mixed'?250:100,seed=cohort==='Mixed'?27000:31000;
const map=JSON.parse(readFileSync(new URL('../maps/world-classic.json',import.meta.url)));
const adj=Object.fromEntries(map.territories.map(t=>[t.id,[]]));
for(const [a,b] of map.edges){adj[a].push(b);adj[b].push(a);}
const regions=map.regions.map(r=>({...r,ids:map.territories.filter(t=>t.region===r.id).map(t=>t.id)}));
const regionOf=Object.fromEntries(regions.flatMap(r=>r.ids.map(i=>[i,r])));
const sum=(a,k)=>a.reduce((v,s)=>v+s[k],0);
const matches=[];
for(let i=0;i<games;i++){
 const rng=seeded(seed+i),order=[...roster],n=order.length;
 for(let j=n-1;j>0;j--){const k=Math.floor(rng()*(j+1));[order[j],order[k]]=[order[k],order[j]];}
 const first=Math.floor(rng()*n),s=createGame(map,{factions:order.map(personality=>({type:'ai',personality})),startingTroops:35,first,cards:true});
 const stats=order.map(personality=>({personality,turns:0,inactive:0,conquests:0,breaks:0,threatTurns:0,threatAttackTurns:0,threatBreakTurns:0,affordableTurns:0,affordableAttemptTurns:0,affordableSuccessTurns:0,affordableCost:0,affordableBonus:0,otherTargetTurns:0,otherTargetRolls:0,threatTargetRolls:0,breakLosses:0,bonusValueBroken:0,exposedBreaks:0,regionalIncome:0,dominantIncomeTurns:0,maxDominantStreak:0}));
 const streak=Array(n).fill(0),exposures=[],plans=Array(n).fill(null);
 for(const a of stats)Object.assign(a,{urgentRolls:0,urgentCaptures:0,urgentBonusBreaks:0,urgentLosses:0,urgentEngagements:0,urgentInitiated:0,urgentResumed:0,urgentEngagementCaptures:0,urgentEngagementBonusBreaks:0,urgentEngagementRegions:0,urgentEngagementAbandoned:0,urgentEngagementRolls:0,urgentEngagementLosses:0,urgentEngagementDefenderLosses:0,urgentEngagementBonusValue:0,plansStarted:0,plansRetained:0,plansAbandoned:0,plansTargetCaptured:0,plansRegionCompleted:0,plansPending:0,plansAttempted:0,preparationTroops:0,preparationTurns:0,preparationInactiveTurns:0,stagingChanges:0,planTurnTotal:0});
 function finishPlan(p,reason){const x=plans[p];if(!x)return;stats[p][reason]++;stats[p].planTurnTotal+=x.turns;plans[p]=null;}
 function observePlan(p){const a=stats[p],v=s.players[p].commitment,old=plans[p];
 if(old&&s.territories[old.j].owner===p)finishPlan(p,'plansTargetCaptured');
 if(!v||s.territories[v.j].owner===p){if(plans[p])finishPlan(p,'plansAbandoned');return;}
 const current=plans[p];
 if(current&&current.i===v.i&&current.j===v.j&&current.region===v.region){a.plansRetained++;current.turns++;return;}
 if(current){a.stagingChanges++;finishPlan(p,'plansAbandoned');}
 plans[p]={...v,turns:1,attempted:false};a.plansStarted++;
 }let turn=null,actions=0,seen=0,previousBattle=null;
 // An engagement is one directed edge within one player's turn, even if other attacks intervene.
 // Include ordinary rolls before and after urgency; separate urgency-opened from urgency-resumed battles.
 const engagements=new Map();
 function closeEngagements(){for(const x of engagements.values())if(x.urgent)stats[x.p].urgentEngagementAbandoned++;engagements.clear();}
 function observeEngagement(e,urgentRoll){
  const key=JSON.stringify([e.player,e.from,e.to]),a=stats[e.player];
  let x=engagements.get(key);
  if(!x){x={p:e.player,urgent:false,rolls:0,losses:0,defenderLosses:0};engagements.set(key,x);}
  if(urgentRoll&&!x.urgent){
   x.urgent=true;a.urgentEngagements++;if(x.rolls)a.urgentResumed++;else a.urgentInitiated++;
   a.urgentEngagementRolls+=x.rolls;a.urgentEngagementLosses+=x.losses;a.urgentEngagementDefenderLosses+=x.defenderLosses;
  }
  const rolls=e.rolls??1,loss=e.attackerLoss??0,defenderLoss=e.defenderLoss??0;
  x.rolls+=rolls;x.losses+=loss;x.defenderLosses+=defenderLoss;
  if(x.urgent){a.urgentEngagementRolls+=rolls;a.urgentEngagementLosses+=loss;a.urgentEngagementDefenderLosses+=defenderLoss;}
  if(e.captured){
   if(x.urgent){a.urgentEngagementCaptures++;
    if(e.bonusBroken){a.urgentEngagementBonusBreaks++;a.urgentEngagementBonusValue+=regionOf[e.to].bonus;}
    if(regionOf[e.to].ids.every(id=>s.territories[id].owner===e.player))a.urgentEngagementRegions++;
   }
   // A different source can capture this target: the original directed engagement did not succeed.
   for(const [k,v] of engagements)if(JSON.parse(k)[0]===e.player&&JSON.parse(k)[2]===e.to){if(k!==key&&v.urgent)stats[v.p].urgentEngagementAbandoned++;engagements.delete(k);}
  }
 }
 function assess(){
  const t=s.territories,land=Array.from({length:n},()=>[]),troops=Array(n).fill(0);
  for(const [id,v] of Object.entries(t))if(v.owner!==null){land[v.owner].push(id);troops[v.owner]+=v.troops;}
  const alive=land.map((v,p)=>v.length?p:null).filter(p=>p!==null),inc=land.map((v,p)=>v.length?income(map,s,p):0),held=Object.fromEntries(regions.map(r=>[r.id,r.ids.every(id=>t[id].owner===t[r.ids[0]].owner)?t[r.ids[0]].owner:null]));
  const power=land.map((v,p)=>troops[p]+inc[p]*2.5+v.length*.6),rank=[...alive].sort((a,b)=>power[b]-power[a]);
  // Dominance requires a material power lead over every other surviving faction, plus significant territory or income.
  const p=rank[0],q=rank[1],leader=alive.length>=3&&power[p]>=power[q]*1.25&&(land[p].length>=Math.ceil(map.territories.length*.4)||inc[p]>=inc[q]+5)?p:null;
  return {t,land,inc,held,leader,alive};
 }
 function close(){if(!turn)return;const a=stats[turn.p];a.turns++;if(!turn.rolls)a.inactive++;if(turn.prep){a.preparationTurns++;a.preparationTroops+=turn.prep;if(!turn.rolls)a.preparationInactiveTurns++;}if(turn.threat!==null){a.threatTurns++;if(turn.threatRolls)a.threatAttackTurns++;if(turn.threatBreaks)a.threatBreakTurns++;if(turn.otherRolls)a.otherTargetTurns++;a.otherTargetRolls+=turn.otherRolls;a.threatTargetRolls+=turn.threatRolls;}if(turn.options?.length){a.affordableTurns++;if(turn.attempt)a.affordableAttemptTurns++;if(turn.success)a.affordableSuccessTurns++;const cheapest=turn.options[0];a.affordableCost+=cheapest.cost;a.affordableBonus+=cheapest.bonus;}turn=null;}
 while(s.phase!=='finished'&&s.round<=150&&actions<100000){
  // Observe actual army allocation at the first attack decision, without modifying the state or RNG.
  if(turn&&s.phase==='attack'&&!s.pendingAdvance&&!turn.options){
   const {t,land,held}=assess(),p=turn.p,leader=turn.threat;
   const options=[];
   if(leader!==null)for(const a of land[p])for(const b of adj[a])if(t[b].owner===leader&&held[regionOf[b].id]===leader){
    const d=t[b].troops,other=Math.max(0,...adj[a].filter(j=>j!==b&&t[j].owner!==p).map(j=>t[j].troops));
    const reserve=Math.max(1,Math.ceil(other*.65)),cost=Math.ceil(d*.9)+1;
    // Conservative screening proxy: retain a reserve, field three dice and have 2:1 available strength;
    // limit projected losses relative to the bonus's value over three turns.
    const available=t[a].troops-reserve;
    if(available>=Math.max(3,2*d+1)&&cost<=regionOf[b].bonus*3)options.push({a,b,cost,bonus:regionOf[b].bonus});
   }
   turn.options=options.sort((a,b)=>a.cost/a.bonus-b.cost/b.bonus);
  }
  // Remember the pre-roll border situation to measure exposure after a successful capture.
  const before=s.phase==='attack'&&!s.pendingAdvance?Object.fromEntries(Object.entries(s.territories).map(([id,t])=>[id,{...t}])):null;
  const pBefore=s.turn, phaseBefore=s.phase, checkedBefore=s.aiTurn?.player===pBefore&&s.aiTurn?.round===s.round&&s.aiTurn?.commitmentChecked, spentBefore=checkedBefore?(s.aiTurn.commitmentSpent??0):0;
  const urgentBefore=s.aiTurn?.urgentRolls??0;
  if(!aiStep(map,s,rng))break;actions++;validateState(map,s);
  const urgentRoll=phaseBefore==='attack'&&(s.aiTurn?.urgentRolls??0)>urgentBefore;
  if(phaseBefore==='reinforce'&&s.aiTurn?.player===pBefore&&s.aiTurn?.commitmentChecked){
   if(!checkedBefore)observePlan(pBefore);
   if(turn&&turn.p===pBefore)turn.prep=(turn.prep??0)+Math.max(0,(s.aiTurn.commitmentSpent??0)-spentBefore);
  }
  for(;seen<s.events.length;seen++){
   const e=s.events[seen],a=stats[e.player];
   if(e.type==='income'){
    closeEngagements();close();const {leader,land,inc,held,t}=assess();
    const threat=leader!==null&&leader!==e.player&&land[e.player].some(i=>adj[i].some(j=>t[j].owner===leader))?leader:null;
    turn={p:e.player,threat,rolls:0,threatRolls:0,otherRolls:0,threatBreaks:0,options:null,attempt:false,success:false};
    a.regionalIncome+=e.regional??0;
    if(leader===e.player&&e.regional>0){a.dominantIncomeTurns++;streak[e.player]++;a.maxDominantStreak=Math.max(a.maxDominantStreak,streak[e.player]);}else streak[e.player]=0;
   }
   if(e.type==='battle'){
    observeEngagement(e,urgentRoll);
    if(urgentRoll){a.urgentRolls+=e.rolls??1;a.urgentLosses+=e.attackerLoss;if(e.captured)a.urgentCaptures++;if(e.captured&&e.bonusBroken)a.urgentBonusBreaks++;}
    const plan=plans[e.player];if(plan&&e.from===plan.i&&e.to===plan.j&&!plan.attempted){plan.attempted=true;a.plansAttempted++;}if(plan&&e.captured&&e.to===plan.j){if(regionOf[e.to].ids.every(id=>s.territories[id].owner===e.player))a.plansRegionCompleted++;finishPlan(e.player,'plansTargetCaptured');}
    if(turn){turn.rolls+=e.rolls??1;if(turn.threat!==null){if(e.defender===turn.threat)turn.threatRolls+=e.rolls??1;else turn.otherRolls+=e.rolls??1;}if(turn.options?.some(o=>o.a===e.from&&o.b===e.to)){turn.attempt=true;if(e.captured&&e.bonusBroken)turn.success=true;}}
    if(previousBattle?.player===e.player&&previousBattle.from===e.from&&previousBattle.to===e.to)previousBattle.losses+=e.attackerLoss;else previousBattle={player:e.player,from:e.from,to:e.to,losses:e.attackerLoss};
    if(e.captured){a.conquests++;if(e.bonusBroken){a.breaks++;a.breakLosses+=previousBattle.losses;a.bonusValueBroken+=regionOf[e.to].bonus;if(turn&&e.defender===turn.threat)turn.threatBreaks++;
      // Evaluate after required/optional advance, before subsequent attacks or fortification.
      exposures.push({p:e.player,from:e.from,to:e.to,ownHeld:before&&regionOf[e.from].ids.every(id=>before[id].owner===e.player),priorTroops:before?.[e.from]?.troops??0});
     }previousBattle=null;}
   }
   if(e.type==='turn-end'){closeEngagements();close();previousBattle=null;}
  }
  if(!s.pendingAdvance&&exposures.length){
   for(const x of exposures){const t=s.territories,hostile=Math.max(0,...adj[x.from].filter(j=>t[j].owner!==x.p).map(j=>t[j].troops));if(x.ownHeld&&x.priorTroops>=hostile*.65&&t[x.from].troops<Math.max(1,Math.ceil(hostile*.65)))stats[x.p].exposedBreaks++;}exposures.length=0;
  }
 }
 closeEngagements();close();for(let p=0;p<n;p++)if(plans[p])finishPlan(p,'plansPending');const finished=s.phase==='finished',c=chronicles(map,s);
 stats.forEach((a,p)=>{if(a.urgentEngagements!==a.urgentEngagementCaptures+a.urgentEngagementAbandoned||a.urgentEngagements!==a.urgentInitiated+a.urgentResumed||a.urgentEngagementRolls<a.urgentRolls||a.urgentEngagementLosses<a.urgentLosses)throw Error('Urgency engagement accounting mismatch');a.place=c.finishOrder?c.finishOrder.indexOf(p)+1:null;});
 matches.push({seed:seed+i,round:s.round,actions,finished,winner:finished?order[s.winner]:null,stats});
}
const profiles=Object.fromEntries([...new Set(roster)].map(p=>{const a=matches.flatMap(m=>m.stats.filter(s=>s.personality===p)),keys=Object.keys(a[0]).filter(k=>!['personality','place','maxDominantStreak'].includes(k));return [p,{entries:a.length,wins:matches.filter(m=>m.winner===p).length,...Object.fromEntries(keys.map(k=>[k,sum(a,k)])),meanMaxDominantStreak:sum(a,'maxDominantStreak')/a.length,longestDominantStreak:Math.max(...a.map(s=>s.maxDominantStreak))}];}));
const summary={cohort,games,seed,completed:matches.filter(m=>m.finished).length,meanRounds:sum(matches,'round')/games,profiles};
mkdirSync('awareness-results',{recursive:true});writeFileSync('awareness-results/'+cohort+'.json',JSON.stringify({summary,matches},null,2));console.log(JSON.stringify(summary));

// Awareness II: identical cohort and diagnostic comparison against Awareness I.

// Recheck after discounting completion proximity by acquisition effort and preserving prior goals.

// Awareness III stage 1: persistent local staging and reserve-preserving mobilization.
