import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createGame,validateState,income} from '../js/engine.js';
import {aiStep} from '../js/ai.js';
import {aiStep as controlStep} from './alpha19-control/ai.js';
import {strategicTrajectory} from './trajectory.mjs';
import {prepareOpening} from '../js/opening.js';
import {RANDOM_PERSONALITIES} from '../js/personalities.js';
import {seeded} from './simulation.mjs';
const [kind,opening]=process.argv.slice(2),offset=Number(process.argv[4]),games=Number(process.argv[5]??20);
assert(['world','europe'].includes(kind)&&['strategic','random'].includes(opening)&&Number.isInteger(offset)&&offset>=0&&Number.isInteger(games)&&games>0);
const map=JSON.parse(readFileSync(new URL('../maps/'+(kind==='world'?'world-classic':'europe-balance-iii')+'.json',import.meta.url))),n=kind==='world'?5:8,N=map.territories.length,startingTroops=kind==='world'?35:65;
assert.equal(RANDOM_PERSONALITIES.length,7,'Seven-personality study requires complete roster');
const pairs=[];
function counts(s){const land=Array(n).fill(0),troops=Array(n).fill(0);for(const t of Object.values(s.territories)){if(t.owner!=null){land[t.owner]++;troops[t.owner]+=t.troops;}}return {land,troops};}
function run(initial,seed,step){
 const s=structuredClone(initial),rng=seeded(seed),turns=[],eliminations=[],dominance={},hits={};let actions=0,previous=null,current=null,survivalRolls=0,seen=0;const objectives=[];let objectiveKey=null;
 while(s.phase!=='finished'&&s.round<=150&&actions<250000){
  if(!step(map,s,rng))throw Error('AI stopped');actions++;validateState(map,s);
  for(;seen<s.events.length;seen++){
   const e=s.events[seen];
   if(e.type==='income'){
    const {land,troops}=counts(s),incomes=land.map((l,i)=>l?income(map,s,i):0),leader=incomes.indexOf(Math.max(...incomes));
    // income events occur at the end of the engine action that begins a turn.
    current={round:e.round,p:e.player,land:land[e.player],troops:troops[e.player],income:e.value,leader,leaderIncome:incomes[leader],leaderLand:land[leader],leaderTroops:troops[leader],severe:leader!==e.player&&incomes[leader]>=e.value*3&&incomes[leader]-e.value>=10&&land[leader]>=N*.35,captures:0,breaks:0,leaderBreaks:0,rolls:0,attackerLoss:0,defenderLoss:0,deploy:0,maxStack:Math.max(0,...Object.values(s.territories).filter(t=>t.owner===e.player).map(t=>t.troops))};turns.push(current);
    for(let i=0;i<n;i++)for(const threshold of [40,50,60,75])if(land[i]*100>=N*threshold&&hits[i+'/'+threshold]===undefined)hits[i+'/'+threshold]=e.round;
    if(land[leader]>=N*.5&&dominance.first===undefined)Object.assign(dominance,{first:e.round,leader});
   }
   if(e.type==='battle'&&current){current.rolls+=e.rolls;current.attackerLoss+=e.attackerLoss;current.defenderLoss+=e.defenderLoss;current.captures+=Number(e.captured);current.breaks+=Number(e.bonusBroken);current.leaderBreaks+=Number(e.bonusBroken&&e.defender===current.leader);}
   if(e.type==='deploy'&&current)current.deploy+=e.value;
   if(e.type==='elimination')eliminations.push({round:e.round,player:e.player,defender:e.defender});
  }
  if(s.aiTurn?.objectiveChecked){const k=s.aiTurn.player+'/'+s.aiTurn.round;if(k!==objectiveKey){objectiveKey=k;objectives.push({p:s.aiTurn.player,round:s.aiTurn.round,region:s.aiTurn.objectiveRegion??null,signal:!!strategicTrajectory(s,s.aiTurn.player).reassessmentSignal});}}
  if(s.aiTurn?.investment&&current&&current.p===s.aiTurn.player&&current.round===s.aiTurn.round)current.investment=s.aiTurn.investment;
  const key=s.aiTurn?.player+'/'+s.aiTurn?.round;if(key!==previous){previous=key;current&&(current.survivalRolls=0);}const v=s.aiTurn?.survivalRolls??0;if(current&&s.aiTurn?.player===current.p&&s.aiTurn?.round===current.round){survivalRolls+=Math.max(0,v-(current.survivalRolls??0));current.survivalRolls=v;}
 }
 return {winner:s.winner,finished:s.phase==='finished',round:s.round,actions,dominance,hits,eliminations,turns,objectives,survivalRolls,checkpoints:s.checkpoints,final:counts(s)};
}
for(let i=offset;i<offset+games;i++){
 const seed=710000+(kind==='europe'?10000:0)+(opening==='random'?1000:0)+i,rng=seeded(seed),order=Array.from({length:n},(_,j)=>RANDOM_PERSONALITIES[(j+i)%RANDOM_PERSONALITIES.length]);
 for(let j=n-1;j>0;j--){const k=Math.floor(rng()*(j+1));[order[j],order[k]]=[order[k],order[j]];}
 assert.equal(new Set(order).size,Math.min(n,7));
 const first=Math.floor(rng()*n),s=createGame(map,{factions:order.map(personality=>({type:'ai',personality})),startingTroops,first,cards:true});
 prepareOpening(map,s,{allocation:opening,deployment:opening,rng});assert.equal(s.phase,'reinforce');const combatSeed=Math.floor(rng()*2147483647);
 const control=run(s,combatSeed,controlStep),experimental=run(s,combatSeed,aiStep);
 pairs.push({seed,combatSeed,first,order,initial:s.territories,control,experimental});console.log(kind,opening,i,control.round,experimental.round,experimental.survivalRolls);
}
mkdirSync('investment-results',{recursive:true});writeFileSync('investment-results/'+kind+'-'+opening+'-'+offset+'.json',JSON.stringify({kind,opening,n,N,startingTroops,offset,games,roster:[...RANDOM_PERSONALITIES],pairs}));
