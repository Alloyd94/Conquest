import {readFileSync} from 'node:fs';
import {createGame,validateState,PERSONALITIES} from '../js/engine.js';
import {aiStep} from '../js/ai.js';
import {aiStep as controlStep} from './alpha18-control/ai.js';
const scenarios=[
 {name:'South America',map:'world-classic',own:['central-america','venezuela','peru'],stacks:{'central-america':12,'western-us':15,peru:8,brazil:4,argentina:3},budget:3},
 {name:'South America card-funded',map:'world-classic',own:['central-america','venezuela','peru'],stacks:{'central-america':12,'western-us':15,peru:8,brazil:4,argentina:3},budget:11},
 {name:'Productive Australia',map:'world-classic',region:'F',own:['siam'],stacks:{siam:22,india:33},budget:5},
 {name:'Azure-inspired containment',map:'europe-balance-iii',own:['eu-54','eu-59','eu-53','eu-58'],stacks:{'eu-54':10,'eu-59':12,'eu-55':33,'eu-53':4,'eu-58':3,'eu-52':4},budget:3}
];
function deployOnly(map,s,step){
 const view=structuredClone(s);let actions=0;
 while(view.phase==='reinforce'&&actions++<s.reinforcements+3){if(!step(map,view,()=>.5))throw Error('No action');validateState(map,view);}
 if(view.phase!=='attack'||view.reinforcements!==0)throw Error('Incomplete allocation');
 return view.events.filter(e=>e.type==='deploy');
}
for(const spec of scenarios){
 const map=JSON.parse(readFileSync(new URL('../maps/'+spec.map+'.json',import.meta.url)));
 const own=new Set([...spec.own,...map.territories.filter(t=>t.region===spec.region).map(t=>t.id)]);
 const results=[];
 for(const personality of PERSONALITIES){
  const s=createGame(map,{factions:[{type:'ai',personality},{type:'ai',personality:'Balanced'}],startingTroops:Math.max(35,Math.ceil(map.territories.length/2)),cards:false});
  for(const t of map.territories)s.territories[t.id]={owner:own.has(t.id)?0:1,troops:spec.stacks[t.id]??1};
  Object.assign(s,{phase:'reinforce',round:9,turnStarted:true,reinforcements:spec.budget});
  results.push({personality,control:deployOnly(map,s,controlStep),experimental:deployOnly(map,s,aiStep)});
 }
 console.log('REINFORCEMENT_SCENARIO '+JSON.stringify({name:spec.name,budget:spec.budget,results}));
}
