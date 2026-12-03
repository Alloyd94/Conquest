import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createGame,validateState} from '../js/engine.js';
import {aiStep} from '../js/ai.js';
import {prepareOpening} from '../js/opening.js';
import {RANDOM_PERSONALITIES} from '../js/personalities.js';
import {seeded} from './simulation.mjs';
import {strategicTrajectory} from './trajectory.mjs';
const [kind,opening,offsetArg='0',gamesArg='10']=process.argv.slice(2);
const offset=Number(offsetArg),games=Number(gamesArg);
assert(['world','europe'].includes(kind)&&['strategic','random'].includes(opening)&&Number.isInteger(offset)&&offset>=0&&Number.isInteger(games)&&games>0);
const map=JSON.parse(readFileSync(new URL('../maps/'+(kind==='world'?'world-classic':'europe-balance-iii')+'.json',import.meta.url)));
const n=kind==='world'?5:8,startingTroops=kind==='world'?35:65;
assert.equal(RANDOM_PERSONALITIES.length,7);
const matches=[];
for(let i=offset;i<offset+games;i++){
 const seed=810000+(kind==='europe'?10000:0)+(opening==='random'?1000:0)+i,rng=seeded(seed);
 const order=Array.from({length:n},(_,j)=>RANDOM_PERSONALITIES[(i+j)%7]);
 for(let j=n-1;j>0;j--){const k=Math.floor(rng()*(j+1));[order[j],order[k]]=[order[k],order[j]];}
 const first=Math.floor(rng()*n),s=createGame(map,{factions:order.map(personality=>({type:'ai',personality})),startingTroops,first,cards:true});
 prepareOpening(map,s,{allocation:opening,deployment:opening,rng});
 const combatSeed=Math.floor(rng()*2147483647),combatRng=seeded(combatSeed);
 const observations=[];let actions=0,seen=0;
 while(s.phase!=='finished'&&s.round<=150&&actions<250000){
  assert(aiStep(map,s,combatRng));actions++;validateState(map,s);
  while(seen<(s.checkpoints??[]).length){
   const snap=s.checkpoints[seen++];if(snap.kind!=='round')continue;
   const view={round:snap.round+1,checkpoints:s.checkpoints.slice(0,seen),events:s.events};
   for(const f of snap.factions){
    if(!f.territories)continue;
    const {samples,...assessment}=strategicTrajectory(view,f.id);
    if(snap.round>=4)assert.notEqual(assessment.status,'insufficient-history');
    observations.push({round:snap.round,p:f.id,land:f.territories,troops:f.troops,regional:f.regionalIncome,income:f.baseIncome+f.regionalIncome,...assessment});
   }
  }
 }
 matches.push({seed,combatSeed,first,order,winner:s.winner,finished:s.phase==='finished',round:s.round,actions,observations});
 console.log(kind,opening,i,s.round,observations.length);
}
mkdirSync('trajectory-results',{recursive:true});writeFileSync('trajectory-results/'+kind+'-'+opening+'-'+offset+'.json',JSON.stringify({kind,opening,offset,games,matches}));
