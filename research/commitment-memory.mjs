import {adjacency} from '../js/combat.js';
// A plan is a candidate, never an obligation or a score bonus.
export function rememberedRoute(map,state,plan){
 if(!plan||plan.actor!==state.turn||!Array.isArray(plan.path)||!plan.path.length)return null;
 const t=state.territories,g=adjacency(map),actor=state.turn;
 let source=plan.source,path=[...plan.path];
 // Advance over already acquired prefix only when the original launch is still ours.
 if(t[source]?.owner!==actor)return null;
 while(path.length&&t[path[0]]?.owner===actor){if(!g[source]?.includes(path[0]))return null;source=path.shift();}
 if(!path.length||path.length>30||new Set([source,...path]).size!==path.length+1||path.some((id,i)=>!t[id]||t[id].owner===actor||!g[i?path[i-1]:source]?.includes(id)))return null;
 return {source,path,label:JSON.stringify([source,...path]),preparationOnly:t[source].troops===1};
}
export function retainCandidate(found,route){if(!route)return found;const key=route.preparationOnly?'preparation':'shortlist';const old=found[key];return {...found,[key]:[route,...old.filter(r=>r.label!==route.label)].slice(0,found.limits.maxCandidates)};}
export function updateCommitment(map,state,actor,prior,reviewed,record,selected){
 const pending=record.pendingPreparation;let next=null;
 if(state.winner===null&&pending?.path?.length)next={actor,source:pending.source,path:[...pending.path],createdRound:record.round,age:0};
 // Preserve an unfinished selected objective for explicit reconsideration, not automatic continuation.
 if(state.winner===null&&!next&&record.action==='attack-now'&&selected){const n=record.captures.length; if(n<selected.path.length&&record.captures.every((x,i)=>x===selected.path[i]))next={actor,source:n?record.captures.at(-1):selected.source,path:selected.path.slice(n),createdRound:record.round,age:0};}
 const same=reviewed&&selected?.label===reviewed.label;const maintained=reviewed&&next&&((next.source===reviewed.source&&JSON.stringify(next.path)===JSON.stringify(reviewed.path))||same);
 if(maintained){next.createdRound=prior.createdRound;next.age=prior.age+1;}
 const status=!prior?(next?'formed':'none'):!reviewed?(next?'closed-replaced':'closed'):same&&record.action==='attack-now'?(next?'partial':'executed'):maintained?'continued':next||record.action==='attack-now'?'redirected':'abandoned';
 return {next,status,previous:prior??null,reviewed:reviewed??null};
}
