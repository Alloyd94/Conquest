// Diagnose the exact failing campaigns without changing the acceptance tests.
import {readFileSync} from 'node:fs';
import {createGame,validateState} from '../js/engine.js';
import {simulate} from '../js/ai.js';
import {seeded} from './simulation.mjs';
const cases=[{map:'crown-isles',seed:2001,personalities:Array(6).fill('Architect')},{map:'six-realms',seed:2201,personalities:['Disruptor','Architect','Consolidator']}];
for(const spec of cases){
 const map=JSON.parse(readFileSync(new URL('../maps/'+spec.map+'.json',import.meta.url)));
 const s=createGame(map,{factions:spec.personalities.map(personality=>({type:'ai',personality})),startingTroops:36});
 const result=simulate(map,s,{rng:seeded(spec.seed),maxRounds:150});
 validateState(map,s);
 const snapshots=(s.checkpoints??[]).filter(c=>c.kind==='round'&&(c.round%10===0||c.round===result.round-1)).map(c=>({round:c.round,factions:c.factions.map(f=>({id:f.id,land:f.territories,troops:f.troops,regional:f.regionalIncome})),largest:c.board.map(([owner,troops],i)=>({owner,troops,id:map.territories[i].id})).sort((a,b)=>b.troops-a.troops).slice(0,6)}));
 const battles=s.events.filter(e=>e.type==='battle'),lastRound=result.round-1;
 const windows=Array.from({length:Math.ceil(lastRound/10)},(_,i)=>{const from=i*10+1,to=Math.min(lastRound,from+9),b=battles.filter(e=>e.round>=from&&e.round<=to);return {from,to,rolls:b.length,captures:b.filter(e=>e.captured).length,casualties:b.reduce((n,e)=>n+e.attackerLoss+e.defenderLoss,0)};});
 const turns=[];let current=null;
 for(const e of s.events){
  if(e.type==='income'){current={round:e.round,player:e.player,deploy:[],attack:0,captures:0,advance:[],fortify:[]};turns.push(current);}
  if(!current||e.player!==current.player)continue;
  if(e.type==='deploy')current.deploy.push({id:e.territory,n:e.value,kind:e.investment?.kind,target:e.investment?.target});
  if(e.type==='battle'){current.attack++;current.captures+=Number(e.captured);}
  if(e.type==='advance'||e.type==='fortify')current[e.type].push({from:e.from,to:e.to,n:e.value,mode:e.movement?.mode});
 }
 const final=map.territories.map(t=>({id:t.id,region:t.region,...s.territories[t.id]}));
 console.log('MOVEMENT_REGRESSION '+JSON.stringify({variant:process.env.VARIANT??'current',spec,result,snapshots,windows,turns:turns.slice(-30),final}));
}
