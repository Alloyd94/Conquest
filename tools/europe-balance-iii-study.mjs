import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {createGame} from '../js/engine.js';
import {simulate} from '../js/ai.js';
import {RANDOM_PERSONALITIES} from '../js/personalities.js';
import {seeded} from './simulation.mjs';
const n=Number(process.argv[2]),games=Number(process.argv[3]??100),offset=Number(process.argv[4]??0);
if(![6,8,12].includes(n)||!Number.isSafeInteger(games)||games<1||!Number.isSafeInteger(offset)||offset<0)throw Error('Invalid study options');
const map=JSON.parse(readFileSync(new URL('../candidates/europe-balance-iii.json',import.meta.url),'utf8')),N=map.territories.length;
const regions=map.regions.map(r=>({...r,ids:map.territories.filter(t=>t.region===r.id).map(t=>t.id)}));
const adj=Object.fromEntries(map.territories.map(t=>[t.id,[]]));for(const [a,b] of map.edges){adj[a].push(b);adj[b].push(a);}
const geo=regions.map(r=>{const ids=new Set(r.ids);return {id:r.id,name:r.name,bonus:r.bonus,size:ids.size,borders:r.ids.filter(t=>adj[t].some(x=>!ids.has(x))).length,externalEdges:r.ids.reduce((v,t)=>v+adj[t].filter(x=>!ids.has(x)).length,0)};});
const thresholds=[15,20,25,30,35,40,45,50,60,75],matches=[];
for(let i=offset;i<offset+games;i++){
 const seed=300000+n*1000+i,rng=seeded(seed),roster=RANDOM_PERSONALITIES,order=Array.from({length:n},(_,j)=>roster[(j+i)%roster.length]);
 for(let j=n-1;j>0;j--){const k=Math.floor(rng()*(j+1));[order[j],order[k]]=[order[k],order[j]];}
 const first=Math.floor(rng()*n),state=createGame(map,{factions:order.map(personality=>({type:'ai',personality})),startingTroops:65,first,cards:true});
 const result=simulate(map,state,{rng,maxRounds:150,maxActions:250000});
 const owners={},land=Array(n).fill(0),reg=regions.map(r=>({id:r.id,first:null,firstOwner:null,samples:0,held:0,near:0,shares:[0,0,0,0,0],episodes:[],current:null,streak:0,breaks:0,income:0,competitiveIncome:0,starts:Array(n).fill(0),pairs:{}}));
 const factions=order.map((personality,id)=>({id,personality,base:0,regional:0,cards:0,turns:0,minimum:0,noRegional:0,borderSum:0,incomePerBorderSum:0,borderTurns:0,competitiveTurns:0,thresholds:{}}));
 const stage={competitive:{base:0,regional:0,cards:0},dominant:{base:0,regional:0,cards:0}},heat={},rounds={},eliminations=[],hits={},leaders=[];let competitive=true,firstDominance=null,turnStage='competitive',lastSample=0;
 function sample(round,board){
  const own=Object.fromEntries(map.territories.map((t,j)=>[t.id,board[j][0]])),counts=Array(n).fill(0);Object.values(own).forEach(p=>{if(p!==null)counts[p]++;});
  const max=Math.max(...counts),leader=counts.indexOf(max);leaders.push({round,leader:counts.filter(x=>x===max).length===1?leader:null,land:max});
  for(const f of factions)for(const t of thresholds)if(counts[f.id]*100>=t*N&&f.thresholds[t]===undefined)f.thresholds[t]=round;
  if(firstDominance===null&&max>=Math.ceil(N*.5))firstDominance=round;
  if(max>=Math.ceil(N*.5)||counts.filter(x=>x>0).length<3)competitive=false;
  for(let j=0;j<regions.length;j++){
   const r=regions[j],a=reg[j],c=Array(n).fill(0);for(const id of r.ids)if(own[id]!==null)c[own[id]]++;
   const m=Math.max(...c),holder=m===r.ids.length?c.indexOf(m):null;
   if(holder!==null&&a.first===null){a.first=round;a.firstOwner=holder;}
   if(round===0){a.starts=c;continue;}
   if(!competitive){if(a.streak){a.episodes.push(a.streak);a.streak=0;a.current=null;}continue;}
   a.samples++;a.held+=Number(holder!==null);a.near+=Number(holder===null&&m/r.ids.length>=.75);a.shares[Math.min(4,Math.max(0,Math.ceil(m/r.ids.length*4)-1)+(holder!==null?1:0))]++;
   if(a.current!==holder){if(a.streak)a.episodes.push(a.streak);a.current=holder;a.streak=0;}if(holder!==null)a.streak++;
   if(r.ids.length>=12)for(let x=0;x<r.ids.length;x++)for(let y=x+1;y<r.ids.length;y++){const key=r.ids[x]+'/'+r.ids[y];a.pairs[key]=(a.pairs[key]??0)+Number(own[r.ids[x]]===own[r.ids[y]]);}
  }
  lastSample=round;
 }
 const snapshots=state.checkpoints??[];for(const snap of snapshots)sample(snap.round,snap.board);for(const a of reg)if(a.streak)a.episodes.push(a.streak);
 // Event replay measures actual income and captures; competitive stage ends permanently at first 50% control or fewer than 3 surviving factions.
 competitive=true;
 for(const e of state.events){
  if(e.type==='claim'){owners[e.territory]=e.player;land[e.player]++;}
  if(e.type==='income'){
   if(Math.max(...land)>=Math.ceil(N*.5)||land.filter(x=>x>0).length<3)competitive=false;
   turnStage=competitive?'competitive':'dominant';const f=factions[e.player];f.turns++;f.base+=e.base;f.regional+=e.regional;f.minimum+=Number(e.base===3);f.noRegional+=Number(e.regional===0);f.competitiveTurns+=Number(competitive);
   stage[turnStage].base+=e.base;stage[turnStage].regional+=e.regional;
   const borders=map.territories.filter(t=>owners[t.id]===e.player&&adj[t.id].some(x=>owners[x]!==e.player)).length;
   if(competitive&&borders){f.borderSum+=borders;f.incomePerBorderSum+=e.value/borders;f.borderTurns++;}
   for(let j=0;j<regions.length;j++)if(regions[j].ids.every(t=>owners[t]===e.player)){reg[j].income+=regions[j].bonus;if(competitive)reg[j].competitiveIncome+=regions[j].bonus;}
  }
  if(e.type==='exchange'){factions[e.player].cards+=e.value;stage[turnStage].cards+=e.value;}
  if(e.type==='elimination')eliminations.push({round:e.round,player:e.player,defender:e.defender});
  if(e.type==='battle'&&e.captured){const r=rounds[e.round]??(rounds[e.round]={captures:0,net:Array(n).fill(0),unique:[]});r.captures++;r.net[e.player]++;r.net[e.defender]--;if(!r.unique.includes(e.to))r.unique.push(e.to);heat[e.to]=(heat[e.to]??0)+1;owners[e.to]=e.player;land[e.player]++;land[e.defender]--;if(e.bonusBroken&&competitive)reg.find(x=>x.id===e.region).breaks++;for(const t of thresholds)if(land[e.player]*100>=t*N){const k=e.player+'/'+t;if(hits[k]===undefined)hits[k]=e.round;}}
 }
 const pairCounts=Object.fromEntries(reg.filter(r=>Object.keys(r.pairs).length).map(r=>[r.id,r.pairs]));for(const r of reg){delete r.pairs;delete r.current;delete r.streak;}
 matches.push({seed,first,order,...result,firstDominance,leaders,thresholdHits:hits,stage,factions,regions:reg,eliminations,heat,rounds,pairCounts});
 if((i-offset+1)%10===0)console.log('Completed '+(i-offset+1)+'/'+games+' ('+n+' factions)');
}
mkdirSync('europe-results',{recursive:true});writeFileSync('europe-results/europe-'+n+'-'+offset+'.json',JSON.stringify({map:map.id,n,games,offset,startingTroops:65,cards:true,maxRounds:150,maxActions:250000,geo,matches}));console.log('EUROPE_RESULT '+JSON.stringify({n,games,offset,completed:matches.filter(m=>m.finished).length,meanRounds:matches.reduce((v,m)=>v+m.round,0)/games}));
