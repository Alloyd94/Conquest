// Research only: structural threat coverage, bounded forward discovery, explicit counterfactuals.
import {assessResponsibility} from './force-responsibility.mjs';
const order=(a,b)=>a<b?-1:a>b?1:0;
const positiveInt=(v,max)=>Number.isSafeInteger(v)&&v>=1&&v<=max;
// Count each hostile launch stack once per faction, while retaining every exposed front.
// Shared exposure is not shared defense: an attacker can choose any adjacent front.
export function coverage(topology,state,player,source){
 const a=assessResponsibility(topology,state,player,source), threats=new Map();
 for(const b of a.borders)for(const h of b.threats){
  if(!threats.has(h.id))threats.set(h.id,{...h,fronts:[]});
  threats.get(h.id).fronts.push({id:b.id,stationed:b.stationed,shortfall:b.shortfall,connected:b.connected});
 }
 const unique=[...threats.values()];
 return {assessment:a,threats:unique,uniqueHostileTroops:unique.reduce((s,h)=>s+h.troops,0),frontierDemand:a.borders.reduce((s,b)=>s+b.demand,0),sharedLaunchSites:unique.filter(h=>h.fronts.length>1).map(h=>h.id),edgeVisits:a.edgeVisits};
}
// Conditional snapshot: enemy-only contiguous route, full advance, one garrison left per departure.
// Loss estimate is a screening proxy, NOT actual combat or a probability.
export function projectRoute(topology,state,player,source,path){
 if(!path.length||new Set([source,...path]).size!==path.length+1||state.territories[source]?.owner!==player)throw Error('invalid route');
 const t=state.territories;let army=t[source].troops,from=source,cost=0,loss=0;const next={...t};
 for(const id of path){if(!topology.g.get(from)?.has(id)||!t[id]||t[id].owner===player||t[id].owner==null)throw Error('invalid route');
  const l=Math.ceil(.85*t[id].troops);loss+=l;cost+=1+l;army-=1+l;if(army<1)return null;
  next[from]={...next[from],troops:1};next[id]={...t[id],owner:player,troops:army};from=id;
 }
 return {state:{...state,territories:next},destination:from,path:[...path],army,cost,estimatedLoss:loss};
}
export function compareCoverage(topology,state,player,source,projected,baseline=coverage(topology,state,player,source)){
 const after=coverage(topology,projected.state,player,projected.destination),a=baseline.assessment,b=after.assessment;
 const oldFronts=new Set(a.borders.map(x=>x.id)),newFronts=new Set(b.borders.map(x=>x.id));
 const lostFronts=[...oldFronts].filter(x=>!newFronts.has(x)),addedFronts=[...newFronts].filter(x=>!oldFronts.has(x));
 const oldThreats=new Set(baseline.threats.map(h=>h.id)),newThreats=new Set(after.threats.map(h=>h.id));
 const originalObsolete=!newFronts.has(source),preservedRegions=a.protectedRegions.every(r=>b.protectedRegions.includes(r));
 const connected=new Set(b.connected),recoveryConnected=connected.has(source);
 // Fortification candidates are structural only: no phase/rule verification here.
 const recoveryPositions=b.borders.filter(x=>x.connected).map(x=>({id:x.id,demand:x.demand,stationed:x.stationed,shortfall:x.shortfall}));
 const oldConnectedFronts=a.borders.filter(x=>x.connected),newConnectedFronts=b.borders.filter(x=>x.connected);
 const localDemandDelta=newConnectedFronts.reduce((s,x)=>s+x.demand,0)-oldConnectedFronts.reduce((s,x)=>s+x.demand,0);
 return {path:projected.path,destination:projected.destination,estimatedLoss:projected.estimatedLoss,estimatedArrival:projected.army,frontierDelta:newFronts.size-oldFronts.size,demandDelta:after.frontierDemand-baseline.frontierDemand,localDemandDelta,uniqueHostileDelta:after.uniqueHostileTroops-baseline.uniqueHostileTroops,lostFronts,addedFronts,removedLaunchSites:[...oldThreats].filter(x=>!newThreats.has(x)),newLaunchSites:[...newThreats].filter(x=>!oldThreats.has(x)),originalObsolete,preservedRegions,recoveryConnected,recoveryPositions,sourceShortfall:b.borders.find(x=>x.id===source)?.shortfall??0,destinationShortfall:b.sourceShortfall,connectedShortfall:newConnectedFronts.reduce((s,x)=>s+x.shortfall,0),priorConnectedShortfall:oldConnectedFronts.reduce((s,x)=>s+x.shortfall,0),edgeVisits:after.edgeVisits};
}
// Bounded beam search: explicit depth, width and candidate evaluation limits.
// Rank search expansion by estimated mobile expenditure, then deterministic route order.
// No preference for attack over inaction; all evaluated alternatives returned, including bad ones.
export function discoverForward(topology,state,player,source,{maxDepth=4,beamWidth=8,maxCandidates=48,maxNeighborChecks=2048}={}){
 if(!positiveInt(maxDepth,30)||!positiveInt(beamWidth,128)||!positiveInt(maxCandidates,1024)||!positiveInt(maxNeighborChecks,1000000))throw Error('invalid search bounds');
 const baseline=coverage(topology,state,player,source),results=[];let frontier=[{path:[],destination:source,cost:0}],neighborChecks=0,edgeVisits=baseline.edgeVisits,projectedCount=0,truncated=false,depthReached=0;
 outer:for(let d=1;d<=maxDepth&&frontier.length;d++){
  const next=[];
  for(const f of frontier){for(const id of [...topology.g.get(f.destination)].sort(order)){
   if(neighborChecks>=maxNeighborChecks){truncated=true;break outer;}neighborChecks++;
   if(state.territories[id].owner===player||f.path.includes(id))continue;
   if(projectedCount>=maxCandidates){truncated=true;break outer;}projectedCount++;
   const p=projectRoute(topology,state,player,source,[...f.path,id]);if(!p)continue;
   const result=compareCoverage(topology,state,player,source,p,baseline);edgeVisits+=result.edgeVisits;results.push(result);next.push(p);depthReached=d;
  }}
  next.sort((a,b)=>a.cost-b.cost||order(JSON.stringify(a.path),JSON.stringify(b.path)));if(next.length>beamWidth)truncated=true;frontier=next.slice(0,beamWidth);
 }
 return {baseline,results,work:{neighborChecks,projectedCount,edgeVisits,depthReached,truncated},limits:{maxDepth,beamWidth,maxCandidates,maxNeighborChecks}};
}
// Compare single connected end-turn transfer candidates, including staying put.
// Assumes connected fortification mode and one available move; actual engine must validate.
export function transferOptions(topology,state,player,source,{maxOptions=32}={}){
 if(!positiveInt(maxOptions,1024))throw Error('invalid option limit');
 const base=coverage(topology,state,player,source),a=base.assessment,t=state.territories;
 const candidates=a.borders.filter(b=>b.connected&&b.id!==source).sort((a,b)=>b.shortfall-a.shortfall||order(a.id,b.id));
 const own=a.borders.find(b=>b.id===source),sourceDemand=own?.demand??1;
 const initialShortfall=a.borders.filter(b=>b.connected).reduce((sum,b)=>sum+b.shortfall,0);
 const options=[{destination:source,moved:0,sourceRemaining:a.army,connectedShortfall:initialShortfall,sourceShortfall:own?.shortfall??0,destinationShortfall:own?.shortfall??0}];
 for(const b of candidates.slice(0,maxOptions)){
  // Evaluate preservation-oriented and full-mobile transfer, not simultaneous redistribution.
  const amounts=new Set([Math.min(a.mobile,Math.max(0,a.army-sourceDemand),b.shortfall),a.mobile]);
  for(const moved of amounts){if(!moved)continue;const sourceShortfall=Math.max(0,sourceDemand-(a.army-moved)),destinationShortfall=Math.max(0,b.demand-(t[b.id].troops+moved));
   options.push({destination:b.id,moved,sourceRemaining:a.army-moved,connectedShortfall:initialShortfall-(own?.shortfall??0)-b.shortfall+sourceShortfall+destinationShortfall,sourceShortfall,destinationShortfall});}
 }
 return {options,considered:Math.min(candidates.length,maxOptions),truncated:candidates.length>maxOptions,assumption:'one connected end-turn transfer; not engine-validated'};
}
