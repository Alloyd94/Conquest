import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {runBatch} from './simulation.mjs';
const PERSONALITIES=['Consolidator','Disruptor','Geographer','Economist','Strategist'];
const baseline=[
  {
    "map": "six-realms",
    "factions": 5,
    "games": 250,
    "completed": 250,
    "meanRounds": 19.08,
    "totals": {
      "Consolidator": {
        "entries": 250,
        "wins": 65,
        "firstStarts": 55,
        "firstWins": 14
      },
      "Disruptor": {
        "entries": 250,
        "wins": 17,
        "firstStarts": 42,
        "firstWins": 7
      },
      "Geographer": {
        "entries": 250,
        "wins": 65,
        "firstStarts": 42,
        "firstWins": 13
      },
      "Economist": {
        "entries": 250,
        "wins": 46,
        "firstStarts": 54,
        "firstWins": 6
      },
      "Strategist": {
        "entries": 250,
        "wins": 57,
        "firstStarts": 57,
        "firstWins": 12
      }
    }
  },
  {
    "map": "crown-isles",
    "factions": 5,
    "games": 250,
    "completed": 250,
    "meanRounds": 27.012,
    "totals": {
      "Consolidator": {
        "entries": 250,
        "wins": 125,
        "firstStarts": 47,
        "firstWins": 16
      },
      "Disruptor": {
        "entries": 250,
        "wins": 16,
        "firstStarts": 45,
        "firstWins": 2
      },
      "Geographer": {
        "entries": 250,
        "wins": 15,
        "firstStarts": 58,
        "firstWins": 5
      },
      "Economist": {
        "entries": 250,
        "wins": 44,
        "firstStarts": 52,
        "firstWins": 6
      },
      "Strategist": {
        "entries": 250,
        "wins": 50,
        "firstStarts": 48,
        "firstWins": 2
      }
    }
  },
  {
    "map": "crown-isles",
    "factions": 10,
    "games": 250,
    "completed": 247,
    "meanRounds": 45.256,
    "totals": {
      "Consolidator": {
        "entries": 500,
        "wins": 92,
        "firstStarts": 52,
        "firstWins": 19
      },
      "Disruptor": {
        "entries": 500,
        "wins": 21,
        "firstStarts": 54,
        "firstWins": 2
      },
      "Geographer": {
        "entries": 500,
        "wins": 38,
        "firstStarts": 52,
        "firstWins": 2
      },
      "Economist": {
        "entries": 500,
        "wins": 35,
        "firstStarts": 43,
        "firstWins": 6
      },
      "Strategist": {
        "entries": 500,
        "wins": 61,
        "firstStarts": 49,
        "firstWins": 7
      }
    }
  }
];
mkdirSync('strategist-results',{recursive:true});
for(const [id,n,seed] of [['six-realms',5,5001],['crown-isles',5,6001],['crown-isles',10,7001]]){
 const map=JSON.parse(readFileSync(new URL('../maps/'+id+'.json',import.meta.url),'utf8'));
 const result=runBatch(map,{games:250,seed,personalities:Array.from({length:n},(_,i)=>PERSONALITIES[i%5])});
 writeFileSync('strategist-results/'+id+'-'+n+'.json',JSON.stringify(result,null,2));
 const summary={map:id,factions:n,games:result.games,completed:result.completed,meanRounds:result.meanRounds,totals:result.totals};
 console.log(JSON.stringify(summary));
 assert.deepEqual(summary,baseline.find(b=>b.map===id&&b.factions===n),'Historical cohort mismatch');
 console.log('PASS: '+id+' / '+n+' factions matches original baseline');
}
console.log('PASS: all 750 games reproduce the original aggregate results');
