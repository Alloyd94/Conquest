import {readFileSync} from 'node:fs';
import {createGame,validateState} from '../js/engine.js';
import {aiStep} from '../js/ai.js';
import {seeded} from './simulation.mjs';
const variant=process.argv[2];
const cases=[{map:'crown-isles',seed:1901,p:['Architect','Balanced']},{map:'crown-isles',seed:2001,p:Array(6).fill('Architect')},{map:'six-realms',seed:2201,p:['Disruptor','Architect','Consolidator']}];
for(const map of ['six-realms','crown-isles','world-classic','united-states','europe-balance-iii'])for(const seed of [26101,26102,26103])cases.push({map,seed,p:map==='six-realms'?['Balanced','Economist','Geographer']:['Architect','Balanced','Disruptor','Economist','Geographer','Consolidator']});
for(const spec of cases){
 const map=JSON.parse(readFileSync(new URL('../maps/'+spec.map+'.json',import.meta.url)));
 const s=createGame(map,{factions:spec.p.map(personality=>({type:'ai',personality})),startingTroops:Math.max(36,Math.ceil(map.territories.length/spec.p.length)),cards:true});
 const rng=seeded(spec.seed);let actions=0,peak=0,quiet=0,maxQuiet=0,round=s.round,combat=false,rolls=0,captures=0;
 while(s.phase!=='finished'&&s.round<=150&&actions<250000){
  if(s.round!==round){quiet=combat?0:quiet+1;if(round>0)maxQuiet=Math.max(maxQuiet,quiet);else quiet=0;combat=false;round=s.round;}
  const n=s.events.length; if(!aiStep(map,s,rng))throw Error('Unexpected inactive AI');actions++;validateState(map,s);
  peak=Math.max(peak,...Object.values(s.territories).map(t=>t.troops));
  for(const e of s.events.slice(n))if(e.type==='battle'){combat=true;rolls+=e.rolls;captures+=Number(e.captured);}
 }
 if(round>0&&!combat&&s.phase!=='finished')maxQuiet=Math.max(maxQuiet,quiet+1);
 console.log('ATTACK_EXPERIMENT '+JSON.stringify({variant,...spec,finished:s.phase==='finished',round:s.round,winner:s.winner,actions,peak,maxQuiet,rolls,captures}));
}
