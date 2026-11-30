import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {runBatch} from './simulation.mjs';
const PERSONALITIES=['Consolidator','Disruptor','Geographer','Economist'];
const configs=[['six-realms',4,1001],['crown-isles',4,2001],['crown-isles',8,3001],['crown-isles',12,4001]];
mkdirSync('baseline-results',{recursive:true});
for(const [id,n,seed] of configs){
 const map=JSON.parse(readFileSync(new URL('../maps/'+id+'.json',import.meta.url),'utf8'));
 const result=runBatch(map,{games:250,seed,personalities:Array.from({length:n},(_,i)=>PERSONALITIES[i%4])});
 writeFileSync('baseline-results/'+id+'-'+n+'.json',JSON.stringify(result,null,2));
 const metrics=Object.fromEntries(PERSONALITIES.map(p=>{const rows=result.matches.flatMap(m=>m.stats).filter(s=>s.personality===p),placed=rows.filter(s=>s.place!==null);return [p,{...result.totals[p],meanPlace:placed.length?placed.reduce((a,s)=>a+s.place,0)/placed.length:null,meanConquests:rows.reduce((a,s)=>a+s.conquests,0)/rows.length,meanRegionalIncome:rows.reduce((a,s)=>a+s.regionalIncome,0)/rows.length,attackKills:rows.reduce((a,s)=>a+s.attackKills,0),attackCasualties:rows.reduce((a,s)=>a+s.attackCasualties,0)}]}));
 console.log(JSON.stringify({map:id,factions:n,seed,completed:result.completed,games:result.games,meanRounds:result.meanRounds,stops:result.matches.reduce((a,m)=>(a[m.stop]=(a[m.stop]??0)+1,a),{}),metrics}));
}
