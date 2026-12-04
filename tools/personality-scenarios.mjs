import {readFileSync} from 'node:fs';
import {comparePersonalities} from './personality-interpretation.mjs';
const scenarios=[
 {name:'Azure-inspired containment',map:'europe-balance-iii',own:['eu-54','eu-59','eu-53','eu-58'],stacks:{'eu-54':10,'eu-59':12,'eu-55':33,'eu-53':4,'eu-58':3,'eu-52':4}},
 {name:'Productive Australia fortress',map:'world-classic',region:'F',own:['siam'],stacks:{siam:22,india:33}},
 {name:'South American development',map:'world-classic',own:['central-america','venezuela','peru'],stacks:{'central-america':12,'western-us':15,peru:8,brazil:4,argentina:3}},
 {name:'South America — strong source',map:'world-classic',own:['central-america','venezuela','peru'],stacks:{'central-america':12,'western-us':15,peru:18,brazil:4,argentina:3}},
 {name:'South America — expensive development',map:'world-classic',own:['central-america','venezuela','peru'],stacks:{'central-america':12,'western-us':15,peru:8,brazil:4,argentina:40}},
 {name:'Fragmented European position',map:'europe-balance-iii',own:['eu-54','eu-59','eu-52','eu-45','eu-51'],stacks:{'eu-54':5,'eu-59':5,'eu-52':8,'eu-45':8,'eu-51':4,'eu-55':3}}
];
for(const spec of scenarios){
 const map=JSON.parse(readFileSync(new URL('../maps/'+spec.map+'.json',import.meta.url)));
 const own=new Set([...spec.own,...map.territories.filter(t=>t.region===spec.region).map(t=>t.id)]);
 const state={round:9,territories:Object.fromEntries(map.territories.map(t=>[t.id,{owner:own.has(t.id)?0:1,troops:spec.stacks[t.id]??1}]))};
 const r=comparePersonalities(map,state,0);
 console.log('PERSONALITY_SCENARIO '+JSON.stringify({name:spec.name,context:r.evidence.context,alternatives:r.evidence.candidates.length,regionalProspects:r.evidence.candidates.filter(e=>e.kind==='region').map(e=>({id:e.id,bonus:e.prospect.bonus,returns:e.prospect.returns,additional:e.prospect.additional})),interpretations:r.interpretations.map(i=>({personality:i.personality,top:i.evaluations.slice(0,3).map(e=>({id:e.id,score:e.score,terms:e.terms,feasibility:e.feasibility,prospect:e.prospect}))}))}));
}
