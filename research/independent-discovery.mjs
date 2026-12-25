// Stage 2F.1: bounded candidate discovery, not an action policy.
import {adjacency} from '../js/combat.js';
import {screenRoute} from './hybrid-feasibility.mjs';
const cmp=(a,b)=>a.label.localeCompare(b.label);
export function discoverIndependent(ctx,{maxDepth=6,beamWidth=24,maxExpanded=1500,maxCandidates=12}={}){
 if(![[maxDepth,1,30],[beamWidth,1,128],[maxExpanded,1,10000],[maxCandidates,1,12]].every(([v,l,h])=>Number.isSafeInteger(v)&&v>=l&&v<=h))throw Error('invalid discovery budget');
 const {map,before,player}=ctx,t=before.territories,g=adjacency(map),ids=Object.keys(t).sort(),regions=map.regions.map(r=>({...r,members:map.territories.filter(i=>i.region===r.id).map(i=>i.id)}));
 const sources=ids.filter(i=>t[i].owner===player&&g[i].some(j=>t[j].owner!==player));
 const owners=new Map();for(const i of ids){const p=t[i].owner;if(!owners.has(p))owners.set(p,[]);owners.get(p).push(i);}
 // Cheap structural evidence: removing a hostile vertex disconnects its owner's graph locally.
 const cuts=new Set();for(const i of ids){if(t[i].owner===player)continue;const ns=g[i].filter(j=>t[j].owner===t[i].owner);if(ns.length<2)continue;const seen=new Set([i,ns[0]]),q=[ns[0]];for(let k=0;k<q.length;k++)for(const j of g[q[k]])if(t[j].owner===t[i].owner&&!seen.has(j)){seen.add(j);q.push(j);}if(ns.some(j=>!seen.has(j)))cuts.add(i);}
 const all=[];let expanded=0,truncated=false;
 function build(source,path){const captured=new Set(path),last=path.at(-1),screen=screenRoute(t[source].troops,path.map(i=>t[i].troops));const denied=regions.filter(r=>r.bonus>0&&t[r.members[0]].owner!==player&&r.members.every(i=>t[i].owner===t[r.members[0]].owner)&&r.members.some(i=>captured.has(i))).reduce((s,r)=>s+r.bonus,0);const gained=regions.filter(r=>r.bonus>0&&r.members.some(i=>captured.has(i))&&r.members.every(i=>t[i].owner===player||captured.has(i))).reduce((s,r)=>s+r.bonus,0);const eliminated=[...owners].filter(([p,m])=>p!==player&&m.every(i=>captured.has(i))).map(([p])=>p);const cut=path.filter(i=>cuts.has(i)).length;const removed=path.filter(i=>g[i].some(j=>t[j].owner===player)).reduce((s,i)=>s+t[i].troops,0);const frontier=g[last].filter(i=>t[i].owner!==player&&!captured.has(i)).length;const metrics={denied,gained,eliminated,cut,removed,frontier,margin:screen.expectedMargin,loss:screen.expectedUnrestrictedLoss};return {label:JSON.stringify([source,...path]),source,path,metrics,screen,preparationOnly:t[source].troops===1};}
 // Different lenses compete for shortlist slots; no single feasibility cutoff.
 const lenses=[a=>a.metrics.denied,a=>a.metrics.gained,a=>a.metrics.eliminated.length,a=>a.metrics.cut,a=>a.metrics.removed,a=>a.path.length,a=>a.metrics.margin,a=>-a.metrics.loss,a=>-a.metrics.frontier];
 function diverse(pool,n){const chosen=[],seen=new Set();const ranked=lenses.map(f=>[...pool].sort((a,b)=>f(b)-f(a)||b.metrics.margin-a.metrics.margin||cmp(a,b)));for(let k=0;chosen.length<n&&k<pool.length;k++)for(const r of ranked){const a=r[k];if(a&&!seen.has(a.label)&&chosen.length<n){seen.add(a.label);chosen.push(a);}}return chosen;}
 let layer=[]; // round-robin sources so a high-degree border cannot monopolize initial search
 const edges=sources.map(source=>({source,targets:g[source].filter(j=>t[j].owner!==player).sort()}));
 outer:for(let k=0;k<Math.max(0,...edges.map(e=>e.targets.length));k++)for(const e of edges){if(!e.targets[k])continue;if(expanded>=maxExpanded){truncated=true;break outer;}layer.push(build(e.source,[e.targets[k]]));expanded++;}
 all.push(...layer);
 for(let depth=2;depth<=maxDepth&&layer.length;depth++){const beam=diverse(layer,beamWidth);if(beam.length<layer.length)truncated=true;const next=[];outer:for(const a of beam)for(const j of [...g[a.path.at(-1)]].sort()){if(t[j].owner===player||a.path.includes(j))continue;if(expanded>=maxExpanded){truncated=true;break outer;}next.push(build(a.source,[...a.path,j]));expanded++;}all.push(...next);layer=next;if(expanded>=maxExpanded)break;}
 // Keep preparation-only routes separately visible; no false claim of immediate legality.
 const immediate=all.filter(a=>!a.preparationOnly),prep=all.filter(a=>a.preparationOnly),shortlist=diverse(immediate,maxCandidates),preparation=diverse(prep,maxCandidates);
 return {shortlist,preparation,discovered:all.length,expanded,sources:sources.length,omitted:all.length-shortlist.length-preparation.length,truncated,limits:{maxDepth,beamWidth,maxExpanded,maxCandidates},method:'diverse bounded route discovery; no strategic ranking or guarantee of completeness'};
}
