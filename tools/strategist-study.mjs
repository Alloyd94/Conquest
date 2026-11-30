import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {runBatch} from './simulation.mjs';
const PERSONALITIES=['Consolidator','Disruptor','Geographer','Economist','Strategist'];
mkdirSync('strategist-results',{recursive:true});
for(const [id,n,seed] of [['six-realms',5,5001],['crown-isles',5,6001],['crown-isles',10,7001]]){
 const map=JSON.parse(readFileSync(new URL('../maps/'+id+'.json',import.meta.url),'utf8'));
 const result=runBatch(map,{games:250,seed,personalities:Array.from({length:n},(_,i)=>PERSONALITIES[i%5])});
 writeFileSync('strategist-results/'+id+'-'+n+'.json',JSON.stringify(result,null,2));
 console.log(JSON.stringify({map:id,factions:n,games:result.games,completed:result.completed,meanRounds:result.meanRounds,totals:result.totals}));
}
