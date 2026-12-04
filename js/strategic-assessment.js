import {baseIncome} from './economy.js';
// IV.2.5 prototype: shared, read-only, map-independent evidence.
import {adjacency} from './combat.js';
import {strategicTrajectory} from './trajectory.js';
import {strategicExposure} from './strategic-exposure.js';
const sum=xs=>xs.reduce((a,b)=>a+b,0);
export function strategicAssessment(map,state,p){
 const t=state.territories,adj=adjacency(map);
 const regions=map.regions.map(r=>({...r,ids:map.territories.filter(x=>x.region===r.id).map(x=>x.id)}));
 const byId=Object.fromEntries(map.territories.map(x=>[x.id,x]));
 const ids=[...new Set(Object.values(t).map(x=>x.owner).filter(x=>x!=null))].sort((a,b)=>a-b);
 if(!ids.includes(p))throw Error('Assessment requires a surviving faction');
 if(Object.values(t).some(x=>x.owner==null))throw Error('Assessment requires a claimed board');
 const factions=ids.map(id=>{
  const land=map.territories.filter(x=>t[x.id].owner===id).map(x=>x.id);
  const held=regions.filter(r=>r.ids.every(i=>t[i].owner===id));
  const base=baseIncome(map,land.length),bonus=sum(held.map(r=>r.bonus));
  const exposure=strategicExposure(map,state,id);
  const trajectory=strategicTrajectory(state,id);
  return {id,land,base,bonus,income:base+bonus,held:held.map(r=>r.id),exposure,trajectory};
 });
 const own=factions.find(f=>f.id===p),totalIncome=sum(factions.map(f=>f.income));
 const rivals=factions.filter(f=>f.id!==p);
 const components=[];
 const remaining=new Set(own.land);
 while(remaining.size){
  const first=remaining.values().next().value,queue=[first],members=[first];remaining.delete(first);
  while(queue.length)for(const j of adj[queue.pop()])if(remaining.delete(j)){queue.push(j);members.push(j);}
  const front=own.exposure.fronts.filter(f=>members.includes(f.territory));
  components.push({territories:members,troops:sum(members.map(i=>t[i].troops)),frontier:front.map(f=>f.territory),heldRegions:own.held.filter(r=>regions.find(x=>x.id===r).ids.every(i=>members.includes(i)))});
 }
 // Each frontier's geographic role is paired with economic value and actual local pressure.
 const commitments=own.exposure.fronts.map(f=>({
  territory:f.territory,troops:f.troops,armyShare:f.troops/Math.max(1,own.exposure.totalTroops),
  maxThreat:f.maxThreat,coverage:f.coverage,hostileArmies:f.localHostileArmies,
  protectedRegions:[...new Set([...f.directRegions,...f.bufferedRegions])],
  protectedIncome:f.directIncome+f.bufferedIncome,nearRegions:f.nearRegions,
  shelteredTerritories:f.shelteredTerritories,shelteredTroops:f.shelteredTroops,
  troopsPerIncome:f.troops/own.income,lastTerritory:f.lastTerritory
 }));
 // Bipartite frontier/threat graph: one hostile stack is counted once, even
 // when it borders several friendly positions. Connected groups are descriptive,
 // not claims that the defenders can combine dice or transfer instantly.
 const threatNetworks=[],unseen=new Set(commitments.map(f=>f.territory));
 while(unseen.size){
  const first=unseen.values().next().value,fronts=new Set([first]),hostiles=new Set();
  unseen.delete(first);
  let changed=true;
  while(changed){
   changed=false;
   for(const f of commitments)if(fronts.has(f.territory))for(const h of f.hostileArmies)if(!hostiles.has(h.territory)){hostiles.add(h.territory);changed=true;}
   for(const f of commitments)if(unseen.has(f.territory)&&f.hostileArmies.some(h=>hostiles.has(h.territory))){fronts.add(f.territory);unseen.delete(f.territory);changed=true;}
  }
  const members=commitments.filter(f=>fronts.has(f.territory));
  const protectedRegions=[...new Set(members.flatMap(f=>f.protectedRegions))];
  const troops=sum(members.map(f=>f.troops)),hostileTroops=sum([...hostiles].map(i=>t[i].troops));
  threatNetworks.push({fronts:[...fronts],hostiles:[...hostiles].map(i=>({territory:i,owner:t[i].owner,troops:t[i].troops})),
   troops,hostileTroops,armyShare:troops/own.exposure.totalTroops,protectedRegions,
   protectedIncome:sum(protectedRegions.map(id=>regions.find(r=>r.id===id).bonus)),
   sharedThreats:[...hostiles].filter(i=>members.filter(f=>f.hostileArmies.some(h=>h.territory===i)).length>1),
   shelteredTerritories:[...new Set(members.flatMap(f=>f.shelteredTerritories))]});
 }
 // Direct threat groups overlap deliberately: each hostile stack has its own
 // neighboring defenders. Unlike connected networks these never absorb distant
 // positions by transitive adjacency. Do not sum troops across these groups.
 const directThreats=[...new Set(commitments.flatMap(f=>f.hostileArmies.map(h=>h.territory)))].map(i=>{
  const members=commitments.filter(f=>f.hostileArmies.some(h=>h.territory===i));
  const protectedRegions=[...new Set(members.flatMap(f=>f.protectedRegions))];
  const troops=sum(members.map(f=>f.troops));
  return {hostile:i,owner:t[i].owner,hostileTroops:t[i].troops,fronts:members.map(f=>f.territory),
   troops,armyShare:troops/own.exposure.totalTroops,protectedRegions,
   protectedIncome:sum(protectedRegions.map(id=>regions.find(r=>r.id===id).bonus)),
   shared:members.length>1,largestDefender:Math.max(...members.map(f=>f.troops))};
 });
 // Economic continuity is independent of territorial churn and endpoint growth.
 // Exact regional ownership continuity is available only with complete boards.
 const samples=own.trajectory.samples??[];
 const known=own.trajectory.status!=='insufficient-history';
 const historicalBoards=samples.map(s=>(state.checkpoints??[]).find(c=>c.kind==='round'&&c.round===s.round)?.board);
 const boardsKnown=known&&historicalBoards.every(b=>Array.isArray(b)&&b.length===map.territories.length&&b.every(x=>Array.isArray(x)&&x.length>=2));
 const continuouslyHeld=boardsKnown?regions.filter(r=>r.ids.every(i=>historicalBoards.every(b=>b[map.territories.findIndex(x=>x.id===i)][0]===p))):null;
 const continuity={historyKnown:known,regionalRounds:known?samples.filter(s=>s.regional>0).length:null,
  sampleRounds:known?samples.length:null,minimumRegionalIncome:known?Math.min(...samples.map(s=>s.regional)):null,
  averageRegionalIncome:known?sum(samples.map(s=>s.regional))/samples.length:null,
  uninterruptedRegionalIncome:known?samples.every(s=>s.regional>0):null,
  continuouslyHeldRegions:continuouslyHeld?.map(r=>r.id)??null,
  continuouslyHeldIncome:continuouslyHeld?sum(continuouslyHeld.map(r=>r.bonus)):null,
  territorialChange:own.trajectory.delta?.land??null,captures:own.trajectory.captures??null,losses:own.trajectory.losses??null,
  militaryChange:own.trajectory.delta?.troops??null,incomeShareChange:own.trajectory.delta?.incomeShare??null};
 // No reserve, target score, combat prediction or policy: only measurable competing demands.
 const opportunities=[];
 for(const i of own.land)for(const j of adj[i]){
  const q=t[j].owner;if(q===p)continue;
  const rival=factions.find(f=>f.id===q),r=regions.find(r=>r.id===byId[j].region);
  const source=commitments.find(f=>f.territory===i);
  const missing=r.ids.filter(k=>t[k].owner!==p);
  const independent=adj[i].filter(k=>k!==j&&t[k].owner!==p);
  const next=adj[j].filter(k=>k!==i&&t[k].owner!==p);
  const lostIncome=rival.held.includes(r.id)?r.bonus:0;
  const nextRegions=[...new Set(next.map(k=>byId[k].region))].filter(k=>k!==r.id&&factions.some(f=>f.held.includes(k)&&f.id!==p));
  const nextEconomicAccess=sum(nextRegions.map(k=>regions.find(r=>r.id===k).bonus));
  const network=threatNetworks.find(n=>n.fronts.includes(i));
  const newHostiles=next.filter(k=>!adj[i].includes(k));
  const newlyExposedRivalTerritories=next.filter(k=>!adj[k].some(l=>t[l].owner===p));
  const sourceRemainsFrontier=independent.length>0;
  const targetIsFrontier=next.length>0;
  const relievedFronts=adj[j].filter(k=>t[k].owner===p&&adj[k].every(l=>l===j||t[l].owner===p));
  opportunities.push({networkFronts:network.fronts,networkArmyShare:network.armyShare,networkProtectedIncome:network.protectedIncome,
   newHostiles,newlyExposedRivalTerritories,sourceRemainsFrontier,targetIsFrontier,
   relievedFronts,frontierCountDelta:Number(targetIsFrontier)-relievedFronts.length,
   from:i,to:j,defender:q,region:r.id,attackableTroops:Math.max(0,t[i].troops-1),defenderTroops:t[j].troops,
   potentialCompletionIncome:missing.length===1?r.bonus:0,immediateDenialIncome:lostIncome,
   regionMissing:missing.length,regionMissingTroops:sum(missing.map(k=>t[k].troops)),
   nextEnemyTerritories:next,nextEconomicAccess,independentThreats:independent.map(k=>({territory:k,owner:t[k].owner,troops:t[k].troops})),
   sourceProtectedIncome:source.protectedIncome,sourceShelteredTerritories:source.shelteredTerritories,
   sourceArmyShare:source.armyShare,rivalIncome:rival.income,rivalIncomeShare:rival.income/totalIncome});
 }
 const relative=rivals.map(f=>({id:f.id,incomeGap:f.income-own.income,incomeRatio:f.income/own.income,troopGap:f.exposure.totalTroops-own.exposure.totalTroops,
  incomeShare:f.income/totalIncome,landShare:f.land.length/map.territories.length,
  incomeShareTrend:f.trajectory.delta?.incomeShare??null,
  ownRelativeIncomeTrend:own.trajectory.delta&&f.trajectory.delta?own.trajectory.delta.incomeShare-f.trajectory.delta.incomeShare:null}));
 return {player:p,round:state.round,economy:{base:own.base,regional:own.bonus,income:own.income,share:own.income/totalIncome,held:own.held},
  military:{total:own.exposure.totalTroops,frontier:own.exposure.frontierTroops,interior:own.exposure.interiorTroops,largestStack:own.exposure.largestStack},
  geography:{components,commitments,threatNetworks,directThreats},
  availability:{frontierTroops:own.exposure.frontierTroops,interiorTroops:own.exposure.interiorTroops,
   interiorAboveGarrison:sum(own.land.filter(i=>!commitments.some(f=>f.territory===i)).map(i=>Math.max(0,t[i].troops-1))),
   largestNetworkShare:Math.max(0,...threatNetworks.map(n=>n.armyShare)),
   largestDirectThreatShare:Math.max(0,...directThreats.map(n=>n.armyShare)),
   components:components.map(c=>({territories:c.territories,interiorAboveGarrison:sum(c.territories.filter(i=>!c.frontier.includes(i)).map(i=>Math.max(0,t[i].troops-1)))}))},
  trajectory:own.trajectory,continuity,
  relativeContext:{dimensions:own.trajectory.dimensions??null,absoluteIncomeDelta:own.trajectory.delta?.income??null,
   incomeShareDelta:own.trajectory.delta?.incomeShare??null,
   absoluteGainRelativeDecline:own.trajectory.delta?((own.trajectory.delta.land>0||own.trajectory.delta.troops>0||own.trajectory.delta.income>0)&&own.trajectory.delta.incomeShare<0):null},relative,
  board:factions.map(f=>({id:f.id,territories:f.land.length,income:f.income,regional:f.bonus,troops:f.exposure.totalTroops,frontierTroops:f.exposure.frontierTroops,held:f.held,exposedRegions:f.exposure.regions,trajectory:f.trajectory})),
  opportunities};
}
