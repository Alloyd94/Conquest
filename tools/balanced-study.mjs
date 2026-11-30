import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {runBatch} from './simulation.mjs';
const roster=['Consolidator','Disruptor','Geographer','Economist','Strategist','Balanced'];
mkdirSync('balanced-results',{recursive:true});
for(const [id,n,seed] of [['six-realms',6,8001],['crown-isles',6,9001],['crown-isles',12,10001]]){
 const map=JSON.parse(readFileSync(new URL('../maps/'+id+'.json',import.meta.url),'utf8'));
 const result=runBatch(map,{games:250,seed,personalities:Array.from({length:n},(_,i)=>roster[i%6])});
 const profiles=Object.fromEntries(roster.map(p=>{
  const entries=result.matches.flatMap(m=>m.stats.filter(s=>s.personality===p));
  const ranked=entries.filter(s=>s.place!==null);
  const mean=(items,key)=>items.length?items.reduce((n,s)=>n+s[key],0)/items.length:null;
  return [p,{meanPlace:mean(ranked,'place'),rankedEntries:ranked.length,runnerUps:ranked.filter(s=>s.place===2).length,meanRegionalIncome:mean(entries,'regionalIncome'),meanConquests:mean(entries,'conquests'),meanAttackKills:mean(entries,'attackKills'),meanAttackCasualties:mean(entries,'attackCasualties'),meanDefenseCasualties:mean(entries,'defenseCasualties')}];
 }));
 const summary={map:id,factions:n,games:result.games,seed,startingTroops:result.startingTroops,completed:result.completed,meanRounds:result.meanRounds,totals:result.totals,profiles};
 writeFileSync('balanced-results/'+id+'-'+n+'.json',JSON.stringify({...result,summary},null,2));
 console.log(JSON.stringify(summary));
}
