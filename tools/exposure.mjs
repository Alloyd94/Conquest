// Awareness IV.2.3: descriptive public-board evidence; no targeting or policy.
import {adjacency} from '../js/combat.js';
import {functionalDefense} from './defensive-value.mjs';
const sum=xs=>xs.reduce((a,b)=>a+b,0);
export function strategicExposure(map,state,p){
 const t=state.territories,adj=adjacency(map),land=Object.keys(t).filter(i=>t[i].owner===p);
 const totalTroops=sum(land.map(i=>t[i].troops));
 const defense=functionalDefense(map,state,p);
 const frontierTroops=sum(defense.map(x=>x.troops));
 const fronts=defense.map(x=>({...x,coverage:x.troops/Math.max(1,x.maxThreat-1),
  localHostileArmies:adj[x.territory].filter(j=>t[j].owner!=null&&t[j].owner!==p).map(j=>({territory:j,owner:t[j].owner,troops:t[j].troops}))}));
 const regions=map.regions.filter(r=>map.territories.filter(x=>x.region===r.id).every(x=>t[x.id].owner===p)).map(r=>{
  const gates=fronts.filter(x=>x.directRegions.includes(r.id)||x.bufferedRegions.includes(r.id));
  return {id:r.id,bonus:r.bonus,gates:gates.map(x=>x.territory),directGates:gates.filter(x=>x.directRegions.includes(r.id)).map(x=>x.territory),bufferGates:gates.filter(x=>x.bufferedRegions.includes(r.id)).map(x=>x.territory),weakGates:gates.filter(x=>x.coverage<1).map(x=>x.territory)};
 });
 return {player:p,territories:land.length,totalTroops,frontierTroops,interiorTroops:totalTroops-frontierTroops,
  largestStack:Math.max(0,...land.map(i=>t[i].troops)),frontierCount:fronts.length,fronts,regions};
}
// One hypothetical capture with explicitly supplied post-battle garrisons.
// Does not predict combat, enemy reactions, or routes beyond the next adjacency.
export function breakthroughExposure(map,state,p,from,to,{sourceTroops,targetTroops}){
 const t=state.territories,adj=adjacency(map),q=t[to]?.owner;
 if(t[from]?.owner!==p||q==null||q===p||!adj[from]?.includes(to))throw Error('Invalid hypothetical capture');
 if(!Number.isSafeInteger(sourceTroops)||!Number.isSafeInteger(targetTroops)||sourceTroops<1||targetTroops<1||sourceTroops+targetTroops>t[from].troops)throw Error('Invalid hypothetical garrisons');
 const held=(board,owner)=>map.regions.filter(r=>map.territories.filter(x=>x.region===r.id).every(x=>board[x.id].owner===owner));
 const beforeOwn=strategicExposure(map,state,p),beforeEnemy=strategicExposure(map,state,q);
 const beforeRegions=held(t,q);
 const next={...state,territories:{...t,[from]:{...t[from],troops:sourceTroops},[to]:{owner:p,troops:targetTroops}}};
 const afterOwn=strategicExposure(map,next,p),afterEnemy=strategicExposure(map,next,q);
 const beforeBy=new Map(beforeOwn.fronts.map(x=>[x.territory,x]));
 const afterBy=new Map(afterOwn.fronts.map(x=>[x.territory,x]));
 const newOwnFronts=afterOwn.fronts.filter(x=>!beforeBy.has(x.territory)).map(x=>x.territory);
 const weakerOwnFronts=afterOwn.fronts.filter(x=>beforeBy.has(x.territory)&&x.coverage<beforeBy.get(x.territory).coverage).map(x=>x.territory);
 const newEnemyFronts=afterEnemy.fronts.filter(x=>!beforeEnemy.fronts.some(y=>y.territory===x.territory)).map(x=>x.territory);
 const exposedNext=adj[to].filter(j=>next.territories[j].owner===q);
 const broken=beforeRegions.filter(r=>!held(next.territories,q).some(x=>x.id===r.id));
 const threatened=beforeRegions.filter(r=>!broken.includes(r)&&map.territories.some(x=>x.region===r.id&&exposedNext.includes(x.id)));
 const ownRegions=held(next.territories,p);
 const weakenedOwnRegions=ownRegions.filter(r=>afterOwn.regions.find(x=>x.id===r.id)?.weakGates.some(i=>!beforeOwn.regions.find(x=>x.id===r.id)?.weakGates.includes(i))).map(r=>r.id);
 return {from,to,defender:q,brokenRegions:broken.map(r=>r.id),deniedIncome:sum(broken.map(r=>r.bonus)),
  nextEnemyTerritories:exposedNext,nextThreatenedRegions:threatened.map(r=>r.id),nextThreatenedIncome:sum(threatened.map(r=>r.bonus)),
  newEnemyFronts,newOwnFronts,weakerOwnFronts,weakenedOwnRegions,
  sourceBefore:beforeBy.get(from)??null,sourceAfter:afterBy.get(from)??null,targetAfter:afterBy.get(to)??null,
  ownFrontierChange:afterOwn.frontierCount-beforeOwn.frontierCount,enemyFrontierChange:afterEnemy.frontierCount-beforeEnemy.frontierCount};
}
