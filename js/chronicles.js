import {baseIncome} from './economy.js';
// Compact chronological checkpoints and deterministic post-game summaries.
export function checkpoint(map,state,kind,round=state.round){
 const factions=state.players.map(p=>({id:p.id,territories:0,troops:0,baseIncome:0,regionalIncome:0,regions:[]}));
 const board=map.territories.map(t=>{const a=state.territories[t.id];if(a.owner!==null){factions[a.owner].territories++;factions[a.owner].troops+=a.troops;}return [a.owner,a.troops];});
 for(const f of factions)if(f.territories)f.baseIncome=baseIncome(map,f.territories);
 for(const r of map.regions){const ids=map.territories.filter(t=>t.region===r.id);const owner=state.territories[ids[0].id].owner;if(owner!==null&&ids.every(t=>state.territories[t.id].owner===owner)){factions[owner].regions.push(r.id);factions[owner].regionalIncome+=r.bonus;}}
 const history=state.checkpoints??(state.checkpoints=[]);
 if(history.some(x=>x.kind===kind&&x.round===round))return;
 history.push({kind,round,board,factions});
}
export function chronicles(map,state){
 const snapshots=state.checkpoints??[];
 const factions=state.players.map(p=>({id:p.id,color:p.color,baseIncome:0,regionalIncome:0,attackCasualties:0,defenseCasualties:0,attackKills:0,defenseKills:0,dice:[0,0,0,0,0,0],eliminatedRound:null,eliminationOrder:null,peakTerritories:0,largestRecovery:0,territoriesLostTo:0,expectedAttackKills:0,expectedDefenseKills:0}));
 const territory=Object.fromEntries(map.territories.map(t=>[t.id,{id:t.id,name:t.name??t.id,captures:0,defensiveStreak:0,longestDefense:0,longestDefenseOwner:null,longestDefenseRound:null}]));
 let eliminationOrder=0;
 const lows=factions.map(()=>Infinity);
 for(const snap of snapshots)for(const f of snap.factions){const a=factions[f.id];a.peakTerritories=Math.max(a.peakTerritories,f.territories);if(f.territories>0){lows[f.id]=Math.min(lows[f.id],f.territories);a.largestRecovery=Math.max(a.largestRecovery,f.territories-lows[f.id]);}}
 for(const e of state.events){
 const a=factions[e.player];if(!a)continue;
 if(e.type==='income'){a.baseIncome+=e.base??0;a.regionalIncome+=e.regional??0;}
 if(e.type==='elimination'){const d=factions[e.defender];d.eliminatedRound=e.round??null;d.eliminationOrder=++eliminationOrder;}
 if(e.type!=='battle')continue;
 const d=factions[e.defender],t=territory[e.to];
 a.attackCasualties+=e.attackerLoss;d.defenseCasualties+=e.defenderLoss;a.attackKills+=e.defenderLoss;d.defenseKills+=e.attackerLoss;
 for(const roll of e.diceRolls??[]){
 for(const v of roll.attack)a.dice[v-1]++;
 for(const v of roll.defense)d.dice[v-1]++;
 const comparisons=Math.min(roll.attack.length,roll.defense.length);
 const expected=expectedKills(roll.attack.length,roll.defense.length);
 a.expectedAttackKills+=expected;d.expectedDefenseKills+=comparisons-expected;
 if(t){if(roll.defenderLoss===0&&roll.attackerLoss>0){t.defensiveStreak++;if(t.defensiveStreak>t.longestDefense){t.longestDefense=t.defensiveStreak;t.longestDefenseOwner=e.defender;t.longestDefenseRound=e.round??null;}}else t.defensiveStreak=0;}
 }
 if(t&&e.captured){t.captures++;t.defensiveStreak=0;}
 }
 return {version:1,territoryIds:map.territories.map(t=>t.id),snapshots,factions,territories:Object.values(territory),finishOrder:state.winner===null?null:[state.winner,...factions.filter(f=>f.eliminationOrder!==null).sort((a,b)=>b.eliminationOrder-a.eliminationOrder).map(f=>f.id)]};
}
// Exact expected defender casualties per roll, enumerating the small dice outcome space once.
const expectedCache=new Map();
export function expectedKills(a,d){
 const key=a+':'+d;if(expectedCache.has(key))return expectedCache.get(key);
 let total=0,count=0;
 function visit(values){if(values.length===a+d){const x=values.slice(0,a).sort((a,b)=>b-a),y=values.slice(a).sort((a,b)=>b-a);for(let i=0;i<Math.min(a,d);i++)if(x[i]>y[i])total++;count++;return;}for(let n=1;n<=6;n++)visit([...values,n]);}
 visit([]);const result=total/count;expectedCache.set(key,result);return result;
}

// Derived report analytics: no additional save fields or gameplay changes.
export function campaignAnalytics(rep){
 const ids=new Set(rep.factions.map(f=>f.id)),economy=new Map(),rivalries=new Map(),rounds=new Map();
 for(const f of rep.factions){const c=rep.chronicles?.factions?.find(x=>x.id===f.id);economy.set(f.id,{base:c?.baseIncome??null,regional:c?.regionalIncome??null,cards:f.cardIncome??0});rivalries.set(f.id,new Map([...ids].map(id=>[id,0])));}
 const events=Array.isArray(rep.events)?rep.events:[],income=new Map();
 let battle=null,deadliestBattle=null;
 const finish=()=>{if(battle&&(!deadliestBattle||battle.total>deadliestBattle.total))deadliestBattle=battle;battle=null;};
 for(const e of events){
  if(e.type==='income'&&ids.has(e.player)&&Number.isFinite(e.base)&&Number.isFinite(e.regional)){const a=income.get(e.player)??{base:0,regional:0};a.base+=e.base;a.regional+=e.regional;income.set(e.player,a);}
  // Elimination is recorded just before its final capture roll; it is not a sequence boundary.
  if(e.type==='elimination')continue;
  if(e.type!=='battle'){finish();continue;}
  if(!ids.has(e.player)||!ids.has(e.defender)||!Number.isFinite(e.round)||!Number.isFinite(e.attackerLoss)||!Number.isFinite(e.defenderLoss)){finish();continue;}
  const r=rounds.get(e.round)??{round:e.round,total:0,captures:0,losses:new Map(),engaged:new Set()};
  const total=e.attackerLoss+e.defenderLoss;r.total+=total;r.captures+=Number(!!e.captured);r.engaged.add(e.player);r.engaged.add(e.defender);
  for(const [id,n] of [[e.player,e.attackerLoss],[e.defender,e.defenderLoss]])r.losses.set(id,(r.losses.get(id)??0)+n);
  rounds.set(e.round,r);
  if(e.captured){const row=rivalries.get(e.player);row.set(e.defender,row.get(e.defender)+1);}
  if(!battle||['round','player','defender','from','to'].some(k=>battle[k]!==e[k])){finish();battle={round:e.round,player:e.player,defender:e.defender,from:e.from,to:e.to,attackerLoss:0,defenderLoss:0,total:0,rolls:0,captured:false};}
  battle.attackerLoss+=e.attackerLoss;battle.defenderLoss+=e.defenderLoss;battle.total+=total;battle.rolls+=e.rolls??0;battle.captured=!!e.captured;
  if(e.captured)finish();
 }
 finish();
 for(const f of rep.factions){const a=economy.get(f.id),b=income.get(f.id);if(a.base===null&&b)a.base=b.base;if(a.regional===null&&b)a.regional=b.regional;if(a.base===null&&f.regularIncome===0){a.base=0;a.regional=0;}}
 const deadliestRound=[...rounds.values()].sort((a,b)=>b.total-a.total||a.round-b.round)[0]??null;
 return {economy,rivalries,deadliestRound,deadliestBattle,hasBattles:rounds.size>0};
}
