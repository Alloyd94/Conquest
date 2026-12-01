import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {runBatch} from './simulation.mjs';
const roster=['Consolidator','Disruptor','Geographer','Economist','Strategist','Balanced','Architect'];
mkdirSync('architect-results',{recursive:true});
for(const [id,n,seed] of [['six-realms',7,11001],['crown-isles',7,12001],['crown-isles',12,13001]]){
 const map=JSON.parse(readFileSync(new URL('../maps/'+id+'.json',import.meta.url),'utf8'));
 const batches=n===7?[runBatch(map,{games:250,seed,personalities:roster})]:Array.from({length:250},(_,i)=>runBatch(map,{games:1,seed:seed+i,personalities:[...roster,...Array.from({length:5},(_,j)=>roster[(i*5+j)%7])]}));
 const matches=batches.flatMap(b=>b.matches);
 const totals=Object.fromEntries(roster.map(p=>[p,Object.fromEntries(['entries','wins','firstStarts','firstWins'].map(k=>[k,batches.reduce((s,b)=>s+b.totals[p][k],0)]))]));
 const result={map:id,games:matches.length,seed,startingTroops:batches[0].startingTroops,cards:true,maxRounds:150,maxActions:100000,roster,matches,completed:matches.filter(m=>m.finished).length,meanRounds:matches.reduce((s,m)=>s+m.round,0)/matches.length,totals};
 if(result.games!==250||Object.values(totals).reduce((s,t)=>s+t.entries,0)!==250*n||Math.max(...Object.values(totals).map(t=>t.entries))-Math.min(...Object.values(totals).map(t=>t.entries))>1)throw Error('Unbalanced study roster');
 const profiles=Object.fromEntries(roster.map(p=>{
  const entries=result.matches.flatMap(m=>m.stats.filter(s=>s.personality===p));
  const ranked=entries.filter(s=>s.place!==null);
  const mean=(items,key)=>items.length?items.reduce((n,s)=>n+s[key],0)/items.length:null;
  return [p,{meanPlace:mean(ranked,'place'),rankedEntries:ranked.length,runnerUps:ranked.filter(s=>s.place===2).length,winRatePerEntry:result.totals[p].wins/result.totals[p].entries,meanRegionalIncome:mean(entries,'regionalIncome'),meanConquests:mean(entries,'conquests'),meanAttackKills:mean(entries,'attackKills'),meanAttackCasualties:mean(entries,'attackCasualties'),meanDefenseCasualties:mean(entries,'defenseCasualties')}];
 }));
 const summary={map:id,factions:n,games:result.games,seed,startingTroops:result.startingTroops,completed:result.completed,meanRounds:result.meanRounds,totals:result.totals,stopReasons:Object.fromEntries([...new Set(result.matches.map(m=>m.stop))].map(k=>[k,result.matches.filter(m=>m.stop===k).length])),profiles};
 writeFileSync('architect-results/'+id+'-'+n+'.json',JSON.stringify({...result,summary},null,2));
 console.log(JSON.stringify(summary));
}
