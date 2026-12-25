// C: bounded region-directed route discovery. No action preference or new endpoint reward.
import {discoverIndependent} from './independent-discovery.mjs';
import {screenRoute} from './hybrid-feasibility.mjs';
import {assessStrategicAssets} from './strategic-assets.mjs';
import {income} from '../js/engine.js';
const cmp=(a,b)=>a.label.localeCompare(b.label);
const kinds=['consolidate','disrupt','protect','access'];
export function discoverObjectives(ctx,{maxDepth=6,beamWidth=24,maxExpanded=1500,maxCandidates=12}={}){
 const legacy=discoverIndependent(ctx,{maxDepth,beamWidth,maxExpanded,maxCandidates});
 const {map,top,before,player}=ctx,t=before.territories,ids=[...top.ids].sort(),g=top.g;
 const regions=top.regions.filter(r=>r.bonus>0&&r.members.length);
 const assets=assessStrategicAssets(map,top,before,player);
 const reinforcement=income(map,before,player),goals=[];
 for(const r of regions){
  const missing=r.members.filter(x=>t[x].owner!==player);if(!missing.length)continue;
  goals.push({id:'consolidate:'+r.id,kind:'consolidate',region:r.id,targets:missing,value:r.bonus});
  if(r.members.every(x=>t[x].owner===t[missing[0]].owner))goals.push({id:'disrupt:'+r.id,kind:'disrupt',region:r.id,targets:missing,value:r.bonus});
  // Access is distinct from capturing arbitrary land: advance toward this region's entry.
  goals.push({id:'access:'+r.id,kind:'access',region:r.id,targets:missing,value:r.bonus});
 }
 for(const a of assets.matched)goals.push({id:'protect:'+a.asset+':'+a.launch,kind:'protect',targets:[a.launch],value:a.value});
 // Stable interleaving of goal families for bounded coverage even on many-region maps.
 const goalGroups=kinds.map(k=>goals.filter(x=>x.kind===k).sort((a,b)=>b.value-a.value||a.id.localeCompare(b.id)));
 const scheduled=[];for(let i=0;i<Math.max(0,...goalGroups.map(x=>x.length));i++)for(const q of goalGroups)if(q[i])scheduled.push(q[i]);
 // Separate goal-specific search budget; not silently unbounded per region.
 const quota=Math.floor(maxExpanded/Math.max(1,scheduled.length));
 const sources=ids.filter(x=>t[x].owner===player&&[...g.get(x)].some(y=>t[y].owner!==player));
 const starts=sources.flatMap(source=>[...g.get(source)].filter(y=>t[y].owner!==player).sort().map(y=>({source,path:[y]})));
 const candidates=new Map(), summaries=[];let expanded=0;
 function makeRoute(source,path){
  const label=JSON.stringify([source,...path]),screen=screenRoute(t[source].troops,path.map(x=>t[x].troops));
  const captured=new Set(path),denied=regions.filter(r=>r.members.every(x=>t[x].owner===t[r.members[0]].owner)&&t[r.members[0]].owner!==player&&r.members.some(x=>captured.has(x))).reduce((n,r)=>n+r.bonus,0);
  const gained=regions.filter(r=>r.members.some(x=>captured.has(x))&&r.members.every(x=>t[x].owner===player||captured.has(x))).reduce((n,r)=>n+r.bonus,0);
  return {source,path,label,preparationOnly:t[source].troops===1,screen,metrics:{denied,gained,margin:screen.expectedMargin,loss:screen.expectedUnrestrictedLoss},objectives:[]};
 }
 function distances(targets){
  // Hop distance through nonfriendly vertices: a lower bound, not a claim of route feasibility.
  const d=new Map(targets.map(x=>[x,0])),q=[...targets];
  for(const x of q)for(const y of g.get(x))if(!d.has(y)){d.set(y,d.get(x)+1);if(t[y].owner!==player)q.push(y);}
  return d;
 }
 for(const goal of scheduled){
  const target=new Set(goal.targets),dist=distances(goal.targets);
  const capacity=(r,prep)=>Math.max(0,t[r.source].troops-1)+(prep?reinforcement:0);
  function evaluate(r,prep){
   const cap=capacity(r,prep),cost=r.path.length+r.screen.expectedUnrestrictedLoss,afford=cap/(cap+cost);
   const hit=r.path.filter(x=>target.has(x)).length, progress=hit/target.size;
   const last=r.path.at(-1),start=dist.get(r.source)??Infinity,end=dist.get(last)??Infinity;
   const access=Number.isFinite(start)&&start>1&&end<start&&!hit?(start-end)/start:0;
   const effect=goal.kind==='consolidate'?progress:goal.kind==='access'?access:Number(hit>0);
   return {score:goal.value*effect*afford,progress,hit,access,cost,afford};
  }
  // Search retains routes with actual objective progress and promising approaching prefixes.
  // Prefer feasible concentrations; no hard rejection of difficult routes.
  const heuristic=(r,prep)=>{const e=evaluate(r,prep),d=dist.get(r.path.at(-1))??Infinity;
   return e.score+goal.value*e.afford/(2+Math.max(0,d));};
  let used=0,layer=[],bestNow=null,bestPrep=null,seen=new Set();
  const rank=(r,prep)=>heuristic(r,prep);
  function add(r){
   if(used>=quota||seen.has(r.label))return false;used++;expanded++;seen.add(r.label);layer.push(r);
   for(const prep of [false,true]){
    if(!prep&&r.preparationOnly)continue;
    const e=evaluate(r,prep);if(!(e.score>0))continue;
    const old=prep?bestPrep:bestNow;
    if(!old||e.score>old.score+1e-12||Math.abs(e.score-old.score)<1e-12&&cmp(r,old.route)<0){
     const v={route:r,...e};if(prep)bestPrep=v;else bestNow=v;
    }
   }return true;
  }
  // Round-robin by actual launch source via sorting by objective proximity and available army.
  // Reserve at least half quota for extensions, rather than consuming all on initial edges.
  const seeds=starts.map(({source,path})=>makeRoute(source,path)).sort((a,b)=>Math.max(rank(b,false),rank(b,true))-Math.max(rank(a,false),rank(a,true))||cmp(a,b));
  for(const r of seeds.slice(0,Math.max(1,Math.floor(quota/2))))add(r);
  for(let depth=2;depth<=maxDepth&&layer.length&&used<quota;depth++){
   const beam=[],labels=new Set(),lists=[false,true].map(prep=>layer.filter(r=>prep||!r.preparationOnly).sort((a,b)=>rank(b,prep)-rank(a,prep)||cmp(a,b)));
   for(let i=0;beam.length<beamWidth&&i<layer.length;i++)for(const l of lists){const r=l[i];if(r&&!labels.has(r.label)&&beam.length<beamWidth){beam.push(r);labels.add(r.label);}}
   layer=[];const next=[];
   for(const r of beam)for(const x of [...g.get(r.path.at(-1))].sort())if(t[x].owner!==player&&!r.path.includes(x))next.push(makeRoute(r.source,[...r.path,x]));
   next.sort((a,b)=>Math.max(rank(b,false),rank(b,true))-Math.max(rank(a,false),rank(a,true))||cmp(a,b));
   // Allocate remaining expansions across remaining depths.
   const n=Math.max(1,Math.floor((quota-used)/(maxDepth-depth+1)));
   for(const r of next.slice(0,n))add(r);
  }
  const register=(v,prep)=>{if(!v)return null;const r=candidates.get(v.route.label)??{...v.route,objectives:[]};r.objectives.push({id:goal.id,kind:goal.kind,region:goal.region??null,mode:prep?'prepare':'attack',score:v.score,progress:v.progress,hit:v.hit,access:v.access});candidates.set(r.label,r);return {label:r.label,score:v.score};};
  summaries.push({...goal,expanded:used,now:register(bestNow,false),prepare:register(bestPrep,true)});
 }
 // Portfolio: alternate between objective families and then between distinct goals.
 // Legacy routes remain available as alternatives, but their old score cannot veto a goal finalist.
 function portfolio(mode){
  const lists=kinds.map(k=>summaries.filter(s=>s.kind===k&&s[mode]).sort((a,b)=>b[mode].score-a[mode].score||a.id.localeCompare(b.id)));
  const out=[],seen=new Set(),add=r=>{if(r&&!seen.has(r.label)&&out.length<maxCandidates){out.push(r);seen.add(r.label);}};
  // Three distinct regional consolidation goals, two disruptions, then protection and access.
  // Reserve coverage before filling remaining slots; no type receives an execution bonus.
  for(const [kind,index] of [['consolidate',0],['disrupt',0],['protect',0],['consolidate',1],['disrupt',1],['consolidate',2],['access',0]]){const g=lists[kinds.indexOf(kind)][index];if(g)add(candidates.get(g[mode].label));}
  for(let i=0;i<Math.max(0,...lists.map(x=>x.length));i++)for(const l of lists)if(l[i])add(candidates.get(l[i][mode].label));
  return out;
 }
 const immediate=portfolio('now').filter(r=>!r.preparationOnly);
 const prep=portfolio('prepare').filter(r=>r.preparationOnly);
 const merge=(a,b)=>[...a,...b.filter(r=>!a.some(x=>x.label===r.label))].slice(0,maxCandidates);
 // Preserve two legacy slots where possible; distinct regional goals receive the rest.
 const shortlist=merge(immediate.slice(0,Math.max(1,maxCandidates-2)),legacy.shortlist);
 // A preparation route may have >1 troop; retain objective-specific ones with immediate alternatives.
 const preparation=merge(prep,legacy.preparation);
 return {...legacy,shortlist,preparation,objectiveGoals:summaries,objectiveExpanded:expanded,objectiveQuota:quota,objectiveRoutes:immediate.map(x=>x.label),method:'bounded objective-specific beam plus legacy alternatives'};
}
