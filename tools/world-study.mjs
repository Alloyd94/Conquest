import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {createGame,PERSONALITIES} from '../js/engine.js';
import {simulate} from '../js/ai.js';
import {chronicles} from '../js/chronicles.js';
import {seeded} from './simulation.mjs';
const n=Number(process.argv[2]),games=250,startingTroops=35,seed=20000+n*1000;
if(![4,5,7].includes(n))throw Error('Expected 4, 5 or 7');
const map=JSON.parse(readFileSync(new URL('../maps/world-classic.json',import.meta.url),'utf8'));
const roster=PERSONALITIES;
const sets=[];function combinations(a,k,p=[]){if(!k){sets.push(p);return;}for(let i=0;i<=a.length-k;i++)combinations(a.slice(i+1),k-1,[...p,a[i]]);}combinations(roster,n);
// Complete cycles of all distinct lineups; rotate remaining selections to balance entries.
const counts=Object.fromEntries(roster.map(p=>[p,0]));const lineups=[];
for(let i=0;i<games;i++){let s;if(i<Math.floor(games/sets.length)*sets.length)s=sets[i%sets.length];else s=[...sets].sort((a,b)=>a.reduce((v,p)=>v+counts[p],0)-b.reduce((v,p)=>v+counts[p],0))[0];lineups.push(s);s.forEach(p=>counts[p]++);}
const matches=[];
for(let i=0;i<games;i++){
 const rng=seeded(seed+i),order=[...lineups[i]];
 for(let j=n-1;j>0;j--){const k=Math.floor(rng()*(j+1));[order[j],order[k]]=[order[k],order[j]];}
 const first=Math.floor(rng()*n),state=createGame(map,{factions:order.map(personality=>({type:'ai',personality})),startingTroops,first,cards:true});
 const result=simulate(map,state,{rng,maxRounds:150,maxActions:100000});
 const c=chronicles(map,state);
 const stats=c.factions.map(f=>({personality:order[f.id],place:c.finishOrder?c.finishOrder.indexOf(f.id)+1:null,regionalIncome:f.regionalIncome,attackKills:f.attackKills,attackCasualties:f.attackCasualties,defenseCasualties:f.defenseCasualties,turns:0,inactive:0,noConquest:0,conquests:0,breaks:0,threatOpportunities:0,threatAttackTurns:0,threatBreakTurns:0}));
 const owners={};let turn=null;
 function close(){if(!turn)return;const s=stats[turn.player];s.turns++;if(!turn.attacks)s.inactive++;if(!turn.captures)s.noConquest++;if(turn.threat!==null){s.threatOpportunities++;if(turn.threatAttacks)s.threatAttackTurns++;if(turn.threatBreaks)s.threatBreakTurns++;}turn=null;}
 for(const e of state.events){
  if(e.type==='claim')owners[e.territory]=e.player;
  if(e.type==='income'){
   close();const land=Array(n).fill(0);Object.values(owners).forEach(p=>land[p]++);const max=Math.max(...land),leader=land.indexOf(max);
   const threat=land.filter(v=>v>0).length>=3&&max>=Math.ceil(map.territories.length*.4)&&land.filter(v=>v===max).length===1&&leader!==e.player&&map.edges.some(([a,b])=>owners[a]===e.player&&owners[b]===leader||owners[b]===e.player&&owners[a]===leader)?leader:null;
   turn={player:e.player,attacks:0,captures:0,threat,threatAttacks:0,threatBreaks:0};
  }
  if(e.type==='battle'){const s=stats[e.player];if(turn){turn.attacks++;if(e.defender===turn.threat)turn.threatAttacks++;}if(e.captured){owners[e.to]=e.player;s.conquests++;if(turn)turn.captures++;if(e.bonusBroken){s.breaks++;if(turn&&e.defender===turn.threat)turn.threatBreaks++;}}}
  if(e.type==='turn-end')close();
 }
 close();matches.push({...result,seed:seed+i,order,first,winnerPersonality:result.finished?order[result.winner]:null,stats});
}
const profiles=Object.fromEntries(roster.map(p=>{const a=matches.flatMap(m=>m.stats.filter(s=>s.personality===p)),sum=k=>a.reduce((v,s)=>v+s[k],0),wins=matches.filter(m=>m.winnerPersonality===p).length;return [p,{entries:a.length,wins,winRate:wins/a.length,runnerUps:a.filter(s=>s.place===2).length,turns:sum('turns'),inactive:sum('inactive'),noConquest:sum('noConquest'),conquests:sum('conquests'),breaks:sum('breaks'),regionalIncome:sum('regionalIncome'),threatOpportunities:sum('threatOpportunities'),threatAttackTurns:sum('threatAttackTurns'),threatBreakTurns:sum('threatBreakTurns')}];}));
const summary={map:map.id,factions:n,games,seed,startingTroops,completed:matches.filter(m=>m.finished).length,meanRounds:matches.reduce((v,m)=>v+m.round,0)/games,profiles,stopReasons:Object.fromEntries([...new Set(matches.map(m=>m.stop))].map(k=>[k,matches.filter(m=>m.stop===k).length]))};
mkdirSync('world-results',{recursive:true});writeFileSync('world-results/world-'+n+'.json',JSON.stringify({summary,matches},null,2));console.log(JSON.stringify(summary));
