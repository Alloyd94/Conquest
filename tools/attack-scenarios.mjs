import {readFileSync} from 'node:fs';
import {createGame,validateState,PERSONALITIES} from '../js/engine.js';
import {aiStep} from '../js/ai.js';
const scenarios=[
 {name:'South America — prepared operation',own:['central-america','venezuela','peru'],stacks:{'central-america':12,'western-us':15,peru:8,brazil:4,argentina:3},budget:11},
 {name:'Australia — strong containment',region:'F',own:['siam'],stacks:{siam:22,india:33},budget:5},
 {name:'Australia — potential offensive defense',region:'F',own:['siam'],stacks:{siam:25,india:12,china:1},budget:5},
 {name:'Australia — dangerous new exposure',region:'F',own:['siam'],stacks:{siam:25,india:12,china:1,'middle-east':55},budget:5}
];
const map=JSON.parse(readFileSync(new URL('../maps/world-classic.json',import.meta.url)));
for(const spec of scenarios){
 const results=[];
 for(const personality of PERSONALITIES){
  const s=createGame(map,{factions:[{type:'ai',personality},{type:'ai',personality:'Balanced'},{type:'ai',personality:'Balanced'}],startingTroops:35,cards:false});
  const own=new Set([...spec.own,...map.territories.filter(t=>t.region===spec.region).map(t=>t.id)]);
  for(const t of map.territories)s.territories[t.id]={owner:own.has(t.id)?0:t.region==='A'?2:1,troops:spec.stacks[t.id]??1};
  Object.assign(s,{phase:'reinforce',round:9,turnStarted:true,reinforcements:spec.budget});
  let actions=0;
  while(s.phase==='reinforce'&&actions++<spec.budget+3){aiStep(map,s,()=>.5);validateState(map,s);}
  const deployments=s.events.filter(e=>e.type==='deploy');
  if(s.phase==='attack'){aiStep(map,s,()=>.5);validateState(map,s);}
  const battle=s.events.find(e=>e.type==='battle');
  results.push({personality,deployments,firstAttack:battle?{from:battle.from,to:battle.to,intent:battle.intent}:null,phase:s.phase});
 }
 console.log('ATTACK_SCENARIO '+JSON.stringify({name:spec.name,results}));
}
