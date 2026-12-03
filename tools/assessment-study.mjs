import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {createGame,validateState} from '../js/engine.js';
import {aiStep} from '../js/ai.js';
import {aiStep as controlStep} from './alpha18-control/ai.js';
import {prepareOpening} from '../js/opening.js';
import {RANDOM_PERSONALITIES} from '../js/personalities.js';
import {seeded} from './simulation.mjs';
import {strategicAssessment} from './strategic-assessment.mjs';
const [kind,opening,offsetArg='0',gamesArg='5']=process.argv.slice(2);
const offset=Number(offsetArg),games=Number(gamesArg);
assert(['world','europe'].includes(kind)&&['strategic','random'].includes(opening)&&Number.isInteger(offset)&&offset>=0&&Number.isInteger(games)&&games>0);
const map=JSON.parse(readFileSync(new URL('../maps/'+(kind==='world'?'world-classic':'europe-balance-iii')+'.json',import.meta.url)));
const n=kind==='world'?5:8,startingTroops=kind==='world'?35:65;
assert.equal(RANDOM_PERSONALITIES.length,7);
const counters=()=>({observations:0,historyKnown:0,absoluteGainRelativeDecline:0,sharedThreat:0,concentratedNetwork:0,concentratedWithoutBonus:0,concentratedWithBonus:0,concentratedWithoutBonusAlternative:0,productivePatience:0,productivePatienceKnown:0,heldEconomy:0,heldEconomyWeakGate:0,opportunities:0,immediateEconomicOpportunity:0,frontierIncreasingOpportunity:0,newRivalExposureOpportunity:0,interiorSurplus:0,disconnected:0,assessmentMs:0,maxAssessmentMs:0});
const totals=counters(),personas=Object.fromEntries(RANDOM_PERSONALITIES.map(p=>[p,counters()]));
const matches=[];
let finished=0,equivalent=0,rounds=0;
function observe(s,snap,seen,order,local){
 const view={round:snap.round+1,territories:Object.fromEntries(map.territories.map((t,i)=>[t.id,{owner:snap.board[i][0],troops:snap.board[i][1]}])),checkpoints:s.checkpoints.slice(0,seen),events:s.events};
 for(const f of snap.factions){
  if(!f.territories)continue;
  const start=performance.now(),a=strategicAssessment(map,view,f.id),elapsed=performance.now()-start;
  assert.equal(a.military.total,f.troops);assert.equal(a.economy.regional,f.regionalIncome);assert.equal(a.economy.base,f.baseIncome);
  assert.equal(a.geography.threatNetworks.reduce((v,x)=>v+x.troops,0),a.military.frontier);
  for(const x of a.geography.threatNetworks)assert.equal(new Set(x.hostiles.map(h=>h.territory)).size,x.hostiles.length);
  const shared=a.geography.threatNetworks.some(x=>x.sharedThreats.length>0);
  const large=a.geography.threatNetworks.filter(x=>x.armyShare>=.3&&x.hostileTroops>=x.troops);
  const blocked=new Set(large.flatMap(x=>x.fronts));
  const alternative=a.opportunities.some(x=>!blocked.has(x.from)&&x.attackableTroops>=x.defenderTroops&&x.attackableTroops>0);
  const known=a.trajectory.status!=='insufficient-history';
  const held=a.economy.regional>0;
  const b=a.board.find(x=>x.id===f.id);
  const delta={observations:1,historyKnown:Number(known),absoluteGainRelativeDecline:Number(a.relativeContext.absoluteGainRelativeDecline===true),sharedThreat:Number(shared),concentratedNetwork:Number(large.length>0),
   concentratedWithoutBonus:Number(large.length>0&&!held),concentratedWithBonus:Number(large.length>0&&held),concentratedWithoutBonusAlternative:Number(large.length>0&&!held&&alternative),
   productivePatienceKnown:Number(known&&held),productivePatience:Number(known&&held&&a.trajectory.dimensions.territorial==='maintaining'&&a.trajectory.dimensions.economic==='sustaining-regional-income'),
   heldEconomy:Number(held),heldEconomyWeakGate:Number(held&&b.exposedRegions.some(r=>r.weakGates.length)),
   opportunities:a.opportunities.length,immediateEconomicOpportunity:a.opportunities.filter(x=>x.potentialCompletionIncome>0||x.immediateDenialIncome>0).length,
   frontierIncreasingOpportunity:a.opportunities.filter(x=>x.frontierCountDelta>0).length,newRivalExposureOpportunity:a.opportunities.filter(x=>x.newlyExposedRivalTerritories.length>0).length,
   interiorSurplus:Number(a.availability.interiorAboveGarrison>0),disconnected:Number(a.geography.components.length>1),assessmentMs:elapsed};
  for(const dest of [totals,local,personas[order[f.id]]]){for(const [k,v] of Object.entries(delta))dest[k]+=v;dest.maxAssessmentMs=Math.max(dest.maxAssessmentMs,elapsed);}
 }
}
function run(initial,seed,step,order,local){
 const s=structuredClone(initial),rng=seeded(seed);let actions=0,seen=0;
 while(s.phase!=='finished'&&s.round<=150&&actions<250000){
  assert(step(map,s,rng));actions++;validateState(map,s);
  if(local)while(seen<(s.checkpoints??[]).length){
   const snap=s.checkpoints[seen++];
   if(snap.kind==='round'&&(snap.round===1||snap.round%5===0))observe(s,snap,seen,order,local);
  }
 }
 return {s,actions};
}
for(let i=offset;i<offset+games;i++){
 const seed=910000+(kind==='europe'?10000:0)+(opening==='random'?1000:0)+i,rng=seeded(seed);
 const order=Array.from({length:n},(_,j)=>RANDOM_PERSONALITIES[(i+j)%7]);
 for(let j=n-1;j>0;j--){const k=Math.floor(rng()*(j+1));[order[j],order[k]]=[order[k],order[j]];}
 const first=Math.floor(rng()*n),s=createGame(map,{factions:order.map(personality=>({type:'ai',personality})),startingTroops,first,cards:true});
 prepareOpening(map,s,{allocation:opening,deployment:opening,rng});assert.equal(s.phase,'reinforce');
 const combatSeed=Math.floor(rng()*2147483647),local=counters();
 const a=run(s,combatSeed,aiStep,order,local),b=run(s,combatSeed,controlStep,order,null);
 const same=a.actions===b.actions&&JSON.stringify(a.s)===JSON.stringify(b.s);
 equivalent+=Number(same);finished+=Number(a.s.phase==='finished');rounds+=a.s.round;
 matches.push({seed,combatSeed,first,order,finished:a.s.phase==='finished',round:a.s.round,actions:a.actions,winner:a.s.winner,equivalent:same,metrics:local});
 console.log('MATCH',kind,opening,i,a.s.round,same,local.observations);
}
const result={kind,opening,offset,games,finished,equivalent,rounds,totals,personas,matches};
mkdirSync('assessment-results',{recursive:true});writeFileSync('assessment-results/'+kind+'-'+opening+'-'+offset+'.json',JSON.stringify(result));
console.log('ASSESSMENT_SUMMARY '+JSON.stringify({kind,opening,offset,games,finished,equivalent,rounds,totals,personas}));
assert.equal(equivalent,games,'Observer or reset changed baseline behavior');
