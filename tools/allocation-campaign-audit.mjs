import {readFileSync} from 'node:fs';
import {createGame,validateState,PERSONALITIES} from '../js/engine.js';
import {aiStep} from '../js/ai.js';
import {seeded} from './simulation.mjs';
const map=JSON.parse(readFileSync(new URL('../maps/'+process.argv[2]+'.json',import.meta.url)));
const cards=process.argv[3]==='true';
for(let i=0;i<8;i++){
 const seed=341000+i,rng=seeded(seed),order=[...PERSONALITIES];
 for(let j=order.length-1;j>0;j--){const k=Math.floor(rng()*(j+1));[order[j],order[k]]=[order[k],order[j]];}
 const first=Math.floor(rng()*order.length),s=createGame(map,{factions:order.map(personality=>({type:'ai',personality})),startingTroops:map.territories.length>100?65:36,first,cards});
 let steps=0,peak=0,quiet=0,maxQuiet=0,lastRound=s.round,lastCaps=0,caps=0,turns=0,idle=0,turnCaps=0,advance=0,available=0,fort=0,loss=0,breaks=0,follow=0,previous=null;
 while(s.phase!=='finished'&&s.round<=150&&steps++<250000){
  const pending=s.pendingAdvance,source=pending?s.territories[pending.from].troops-1:0;
  const n=s.events.length;aiStep(map,s,rng);validateState(map,s);
  for(const e of s.events.slice(n)){
   if(e.type==='income'){if(turns&&turnCaps===0)idle++;turns++;turnCaps=0;previous=null;}
   if(e.type==='battle'){if(previous&&e.from===previous.to&&e.player===previous.player){follow++;previous=null;}loss+=e.attackerLoss;if(e.captured){caps++;turnCaps++;breaks+=Number(!!e.bonusBroken);previous=e;}}
   if(e.type==='advance'){advance+=e.value;available+=source;}
   if(e.type==='fortify')fort+=e.value;
  }
  if(s.round!==lastRound){quiet=caps===lastCaps?quiet+1:0;maxQuiet=Math.max(maxQuiet,quiet);lastCaps=caps;lastRound=s.round;peak=Math.max(peak,...Object.values(s.territories).map(t=>t.troops));}
 }
 console.log('CAMPAIGN '+JSON.stringify({seed,map:map.id,cards,order,first,finished:s.phase==='finished',winner:s.winner==null?null:order[s.winner],round:s.round,steps,peak,maxQuiet,caps,turns,idle,advance,available,fort,loss,breaks,follow}));
}
