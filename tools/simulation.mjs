import {chronicles} from '../js/chronicles.js';
import {createGame,PERSONALITIES,owned} from '../js/engine.js';
import {simulate} from '../js/ai.js';
export function seeded(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
export function runBatch(map,{games=100,seed=1,personalities=PERSONALITIES,startingTroops=map.territories.length>30?36:30,cards=true,maxRounds=150,maxActions=100000}={}){
 if(!Number.isSafeInteger(games)||games<1||!Number.isSafeInteger(seed)||personalities.length<2||personalities.length>12||personalities.some(p=>!PERSONALITIES.includes(p)))throw Error('Invalid simulation options');
 const totals=Object.fromEntries([...new Set(personalities)].map(p=>[p,{entries:0,wins:0,firstStarts:0,firstWins:0}]));
 const matches=[];
 for(let i=0;i<games;i++){
 const gameSeed=(seed+i)>>>0,rng=seeded(gameSeed),order=[...personalities];
 for(let j=order.length-1;j>0;j--){const k=Math.floor(rng()*(j+1));[order[j],order[k]]=[order[k],order[j]];}
 const first=Math.floor(rng()*order.length),state=createGame(map,{factions:order.map(personality=>({type:'ai',personality})),startingTroops,first,cards});
 for(const p of order)totals[p].entries++;
 totals[order[first]].firstStarts++;
 const result=simulate(map,state,{rng,maxRounds,maxActions});
 const winner=result.finished?order[result.winner]:null;
 if(winner){totals[winner].wins++;if(result.winner===first)totals[winner].firstWins++;}
 const c=chronicles(map,state);
 const stats=c.factions.map(f=>({personality:order[f.id],place:c.finishOrder?c.finishOrder.indexOf(f.id)+1:null,regionalIncome:f.regionalIncome,attackKills:f.attackKills,attackCasualties:f.attackCasualties,defenseCasualties:f.defenseCasualties,conquests:state.events.filter(e=>e.type==='battle'&&e.player===f.id&&e.captured).length}));
 matches.push({stats,seed:gameSeed,order,first,...result,winnerPersonality:winner,land:state.players.map(p=>owned(state,p.id).length)});
 }
 return {map:map.id,games,seed,startingTroops,cards,maxRounds,maxActions,personalities,completed:matches.filter(m=>m.finished).length,meanRounds:matches.reduce((n,m)=>n+m.round,0)/games,totals,matches};
}
