import {readFileSync} from 'node:fs';
import {createGame,validateState,PERSONALITIES} from '../js/engine.js';
import {aiStep} from '../js/ai.js';
const map=JSON.parse(readFileSync(new URL('../maps/world-classic.json',import.meta.url)));
const scenarios=[
 {name:'South America operation',own:['central-america','venezuela','peru'],stacks:{'central-america':12,'western-us':15,peru:8,brazil:4,argentina:3},budget:11},
 {name:'Australia offensive defense',region:'F',own:['siam'],stacks:{siam:25,india:12,china:1},budget:5},
 {name:'Australia containment',region:'F',own:['siam'],stacks:{siam:22,india:33},budget:5},
 {name:'Interior mobilization',region:'F',own:['siam'],stacks:{'eastern-australia':20,siam:2,india:14,china:5},budget:5}
];
for(const spec of scenarios){
 const results=[];
 for(const personality of PERSONALITIES){
  const s=createGame(map,{factions:[{type:'ai',personality},{type:'ai',personality:'Balanced'},{type:'ai',personality:'Balanced'}],startingTroops:35,cards:false});
  const own=new Set([...spec.own,...map.territories.filter(t=>t.region===spec.region).map(t=>t.id)]);
  for(const t of map.territories)s.territories[t.id]={owner:own.has(t.id)?0:t.region==='A'?2:1,troops:spec.stacks[t.id]??1};
  Object.assign(s,{phase:'reinforce',round:9,turnStarted:true,reinforcements:spec.budget});
  let seed=41025,actions=0;
  const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  while(s.turn===0&&s.phase!=='finished'&&actions++<3000){aiStep(map,s,rng);validateState(map,s);}
  if(actions>=3000)throw Error('Turn action limit');
  results.push({personality,actions,deployments:s.events.filter(e=>e.type==='deploy'),captures:s.events.filter(e=>e.type==='battle'&&e.captured).map(e=>({from:e.from,to:e.to,intent:e.intent})),movements:s.events.filter(e=>e.type==='advance'||e.type==='fortify'),final:Object.entries(s.territories).filter(([i,t])=>t.owner===0).map(([i,t])=>[i,t.troops])});
 }
 console.log('MOVEMENT_SCENARIO '+JSON.stringify({name:spec.name,results}));
}
