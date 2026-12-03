// Awareness IV.2.2: read-only geographic evidence, not a reserve or attack modifier.
// Evaluate owned frontier positions as possible gateways to assets behind them.
import {adjacency} from '../js/combat.js';
export function functionalDefense(map,state,p){
 const t=state.territories,adj=adjacency(map),land=Object.keys(t).filter(i=>t[i].owner===p);
 const owned=new Set(land),front=land.filter(i=>adj[i].some(j=>t[j].owner!=null&&t[j].owner!==p));
 const frontSet=new Set(front),regions=map.regions.map(r=>({...r,ids:map.territories.filter(x=>x.region===r.id).map(x=>x.id)}));
 const held=regions.filter(r=>r.ids.every(i=>owned.has(i)));
 const near=regions.filter(r=>!held.includes(r)&&r.ids.filter(i=>owned.has(i)).length>=Math.ceil(r.ids.length*.75));
 // Other frontier territories are independent entry points. Flood only through friendly land.
 function reachable(seeds,blocked){
  const seen=new Set(seeds.filter(i=>i!==blocked)),queue=[...seen];
  while(queue.length)for(const j of adj[queue.pop()])if(j!==blocked&&owned.has(j)&&!seen.has(j)){seen.add(j);queue.push(j);}
  return seen;
 }
 return front.map(i=>{
  const enemies=adj[i].filter(j=>t[j].owner!=null&&t[j].owner!==p);
  const behind=reachable([i],null),otherAccess=reachable(front.filter(j=>j!==i),i);
  const sheltered=[...behind].filter(j=>j!==i&&!otherAccess.has(j));
  const shelter=new Set(sheltered);
  const direct=held.filter(r=>r.ids.includes(i));
  const buffered=held.filter(r=>!r.ids.includes(i)&&r.ids.some(j=>shelter.has(j)));
  const prospects=near.filter(r=>r.ids.includes(i)||r.ids.some(j=>shelter.has(j)));
  const maxThreat=Math.max(...enemies.map(j=>t[j].troops));
  return {territory:i,troops:t[i].troops,maxThreat,enemyOwners:[...new Set(enemies.map(j=>t[j].owner))],
   directRegions:direct.map(r=>r.id),directIncome:direct.reduce((n,r)=>n+r.bonus,0),
   bufferedRegions:buffered.map(r=>r.id),bufferedIncome:buffered.reduce((n,r)=>n+r.bonus,0),
   shelteredTerritories:sheltered,shelteredTroops:sheltered.reduce((n,j)=>n+t[j].troops,0),
   nearRegions:prospects.map(r=>r.id),lastTerritory:land.length===1,frontierCount:frontSet.size};
 });
}
