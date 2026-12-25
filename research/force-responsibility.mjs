// Stage 1E.3A: read-only local threat and responsibility accounting.
// No strategic veto, combat probability, or production dependency.
export function compileTopology(map){
 const ids=map.territories.map(t=>t.id), g=new Map(ids.map(i=>[i,new Set()]));
 if(g.size!==ids.length)throw Error('duplicate territory');
 for(const [a,b] of map.edges){if(!g.has(a)||!g.has(b)||a===b)throw Error('invalid edge');g.get(a).add(b);g.get(b).add(a);}
 return {ids,g,regions:map.regions.map(r=>({...r,members:map.territories.filter(t=>t.region===r.id).map(t=>t.id)}))};
}
// One-hop visible threat proxy: largest adjacent hostile stack, not a prediction.
// Multiple fronts retain separate requirements; no pooling across disconnected borders.
export function assessResponsibility(topology,state,player,source){
 const {ids,g,regions}=topology,t=state.territories;
 if(!g.has(source)||t[source]?.owner!==player)throw Error('invalid source');
 for(const i of ids)if(t[i]?.owner==null||!Number.isSafeInteger(t[i].troops)||t[i].troops<1)throw Error('invalid board');
 const borders=[],component=new Set([source]),q=[source];let edgeVisits=0;
 for(const i of q)for(const j of g.get(i)){edgeVisits++;if(t[j].owner===player&&!component.has(j)){component.add(j);q.push(j);}}
 for(const i of ids){if(t[i].owner!==player)continue;const threats=[];for(const j of g.get(i)){edgeVisits++;if(t[j].owner!==player)threats.push({id:j,owner:t[j].owner,troops:t[j].troops});}
 if(threats.length){const demand=Math.max(1,...threats.map(x=>x.troops));borders.push({id:i,threats,demand,stationed:t[i].troops,shortfall:Math.max(0,demand-t[i].troops),connected:component.has(i)});}}
 const own=borders.find(b=>b.id===source),army=t[source].troops;
 const desiredStationed=own?.demand??1;
 // Mandatory source garrison remains; recoverable budget concerns mobile troops only.
 const desiredRecovery=Math.max(0,desiredStationed-1);
 const protectedRegions=regions.filter(r=>r.bonus>0&&r.members.length&&r.members.every(i=>t[i].owner===player)&&r.members.some(i=>component.has(i))).map(r=>r.id);
 return {source,army,mobile:army-1,desiredStationed,desiredRecovery,expendable:Math.max(0,army-1-desiredRecovery),sourceShortfall:Math.max(0,desiredStationed-army),protectedRegions,borders,connected:[...component],edgeVisits};
}
// Counterfactual comparison only: caller supplies explicit ownership and troop outcome.
// No invented movement, captures, or implied legality.
export function comparePositions(topology,before,after,player,source,destination){
 const a=assessResponsibility(topology,before,player,source),b=assessResponsibility(topology,after,player,destination);
 const sum=x=>x.borders.reduce((s,v)=>s+v.demand,0);
 return {before:a,after:b,frontierDelta:b.borders.length-a.borders.length,demandDelta:sum(b)-sum(a),originalPositionObsolete:!b.borders.some(x=>x.id===source),lostRegions:a.protectedRegions.filter(r=>!b.protectedRegions.includes(r))};
}
