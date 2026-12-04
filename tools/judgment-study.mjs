import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {createGame,validateState} from '../js/engine.js';
import {aiStep} from '../js/ai.js';
import {prepareOpening} from '../js/opening.js';
import {seeded} from './simulation.mjs';
import {adjacency} from '../js/combat.js';
import {PERSONALITIES} from '../js/personalities.js';
import assert from 'node:assert/strict';
const [mapId,nArg,version,offsetArg='0',countArg='20']=process.argv.slice(2);
const n=Number(nArg),offset=Number(offsetArg),count=Number(countArg);
assert(Number.isInteger(n)&&n>=2&&Number.isInteger(offset)&&offset>=0&&Number.isInteger(count)&&count>0);
const map=JSON.parse(readFileSync(new URL('../maps/'+mapId+'.json',import.meta.url)));
const graph=adjacency(map),ids=map.territories.map(t=>t.id);
const startingTroops=Math.max(Math.ceil(ids.length/n),mapId==='europe-balance-iii'?65:mapId==='six-realms'?30:36);
const results=[];
for(let i=offset;i<offset+count;i++){
 const seed=260000+i,setup=seeded(seed),opening=i%2?'random':'strategic';
 const mirror=i%5===0;
 const order=Array.from({length:n},(_,j)=>PERSONALITIES[mirror?(Math.floor(i/5)%PERSONALITIES.length):(i+j)%PERSONALITIES.length]);
 for(let j=n-1;j>0;j--){const k=Math.floor(setup()*(j+1));[order[j],order[k]]=[order[k],order[j]];}
 const first=Math.floor(setup()*n);
 const s=createGame(map,{factions:order.map(personality=>({type:'ai',personality})),startingTroops,first,cards:true});
 prepareOpening(map,s,{allocation:opening,deployment:opening,rng:setup});
 const rng=seeded(Math.floor(setup()*2147483647));let actions=0,peakStack=0,peakRatio=0,readyIdleTurns=0,readyTurns=0,redeployed=0,rolls=0,captures=0,quiet=0,maxQuiet=0,roundCombat=false,lastRound=s.round,activeTurn=null;
 const incomeByPlayer=Array(n).fill(0),regionalTurns=Array(n).fill(0);
 function finishTurn(){if(activeTurn?.ready){readyTurns++;if(!activeTurn.combat)readyIdleTurns++;}activeTurn=null;}
 while(s.phase!=='finished'&&s.round<=150&&actions<250000){
  if(s.round!==lastRound){quiet=roundCombat?0:quiet+1;maxQuiet=Math.max(maxQuiet,quiet);roundCombat=false;lastRound=s.round;}
  if(!activeTurn||activeTurn.player!==s.turn||activeTurn.round!==s.round){finishTurn();activeTurn={player:s.turn,round:s.round,ready:false,combat:false};}
  if(s.phase==='attack'&&!s.pendingAdvance){
   for(const id of ids){const t=s.territories[id];if(t.owner!==s.turn||t.troops<2)continue;for(const j of graph[id]){const d=s.territories[j];if(d.owner===null||d.owner===t.owner)continue;const ratio=(t.troops-1)/d.troops;peakRatio=Math.max(peakRatio,ratio);if(t.troops>=10&&ratio>=2)activeTurn.ready=true;}}
  }
  const eventIndex=s.events.length;
  assert(aiStep(map,s,rng));actions++;validateState(map,s);
  for(const id of ids)peakStack=Math.max(peakStack,s.territories[id].troops);
  for(const e of s.events.slice(eventIndex)){
   if(e.type==='battle'){roundCombat=true;activeTurn.combat=true;rolls+=e.rolls;captures+=Number(e.captured);}
   if(e.type==='fortify')redeployed+=e.value;
  }
  // Round-end checkpoints record actual regional income capacity.
  if(s.round!==lastRound){const c=s.checkpoints?.filter(x=>x.kind==='round').at(-1);if(c?.round===lastRound)for(const f of c.factions){incomeByPlayer[f.id]+=f.regionalIncome;regionalTurns[f.id]+=Number(f.regionalIncome>0);}}
 }
 finishTurn();if(s.phase!=='finished'){maxQuiet=Math.max(maxQuiet,quiet+(roundCombat?0:1));}
 const result={version,map:mapId,n,seed,opening,mirror,order,first,startingTroops,finished:s.phase==='finished',round:s.round,winner:s.winner===null?null:order[s.winner],actions,peakStack,peakRatio,readyTurns,readyIdleTurns,redeployed,rolls,captures,maxQuiet,regionalIncomeSum:incomeByPlayer,regionalTurns};
 results.push(result);console.log('MATCH '+JSON.stringify(result));
}
mkdirSync('judgment-results',{recursive:true});writeFileSync('judgment-results/'+version+'-'+mapId+'-'+n+'-'+offset+'.json',JSON.stringify(results,null,2));
