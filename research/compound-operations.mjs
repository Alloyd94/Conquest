// Research-only bounded search. No policy ranking, no state mutation.
import {adjacency} from '../js/combat.js';
import {assessRoute} from './operational-feasibility.mjs';
export function evaluateOperation(map,state,player,source,path,army=state.territories[source].troops,{arrivalReserve=3}={}){
 const t=state.territories,g=adjacency(map);if(t[source]?.owner!==player||!path.length||new Set([source,...path]).size!==path.length+1||path.some((id,i)=>!t[id]||t[id].owner===player||!g[i?path[i-1]:source].includes(id)))throw Error('invalid expedition');
 const r=assessRoute(army,path.map(id=>t[id].troops),{arrivalReserve});
 const objectives=map.regions.flatMap(region=>{const members=map.territories.filter(x=>x.region===region.id).map(x=>x.id),owner=t[members[0]].owner;if(owner===player||!region.bonus||!members.every(id=>t[id].owner===owner))return [];const step=path.findIndex(id=>members.includes(id));return step<0?[]:[{region:region.id,owner,bonus:region.bonus,step:step+1,territory:path[step],probability:r.reach[step]}];}).sort((a,b)=>a.step-b.step);
 const byRival={};for(const o of objectives)byRival[o.owner]=(byRival[o.owner]??0)+o.bonus*o.probability;
 return {source,path:[...path],army,objectives,expectedBonusDisrupted:objectives.reduce((s,o)=>s+o.bonus*o.probability,0),byRival,thirdPartyOwners:[...new Set(path.map(id=>t[id].owner))],...r};
}
export function discoverCompound(map,state,player,source,{army=state.territories[source].troops,beamWidth=12,maxLegs=4,maxSteps=30,arrivalReserve=3}={}){
 const t=state.territories,g=adjacency(map);const assets=map.regions.flatMap(r=>{const members=map.territories.filter(x=>x.region===r.id).map(x=>x.id),owner=t[members[0]].owner;return r.bonus>0&&owner!==player&&members.every(id=>t[id].owner===owner)?[{region:r.id,members}]:[];});
 let beam=[{path:[],objectives:[]}];const all=[],seen=new Set();let evaluated=0;
 for(let leg=0;leg<maxLegs;leg++){
 const next=[];for(const op of beam){const start=op.path.at(-1)??source,blocked=new Set([source,...op.path]),dist=new Map([[start,0]]),paths=new Map([[start,[]]]),settled=new Set();while(true){let i=null;for(const [j,d] of dist)if(!settled.has(j)&&(i===null||d<dist.get(i)))i=j;if(i===null)break;settled.add(i);for(const j of g[i]){if(blocked.has(j)||t[j].owner===player||settled.has(j))continue;const d=dist.get(i)+1+Math.ceil(.85*t[j].troops);if(d<(dist.get(j)??Infinity)){dist.set(j,d);paths.set(j,[...paths.get(i),j]);}}}
 for(const asset of assets){if(op.objectives.some(o=>o.region===asset.region))continue;const target=asset.members.filter(i=>dist.has(i)).sort((a,b)=>dist.get(a)-dist.get(b)||a.localeCompare(b))[0];if(!target)continue;const path=[...op.path,...paths.get(target)],key=path.join('|');if(path.length>maxSteps||seen.has(key))continue;seen.add(key);const candidate=evaluateOperation(map,state,player,source,path,army,{arrivalReserve});evaluated++;all.push(candidate);if(candidate.completion>1e-8)next.push(candidate);}}
 // Search heuristic only, not strategic preference; retain single-leg options in output.
 next.sort((a,b)=>b.expectedBonusDisrupted-a.expectedBonusDisrupted||b.arrival-a.arrival||a.path.length-b.path.length);beam=next.slice(0,beamWidth);if(!beam.length)break;
 }return {operations:all,evaluated,limits:{beamWidth,maxLegs,maxSteps}};
}
