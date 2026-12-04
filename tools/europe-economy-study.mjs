import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {createGame,income,validateState} from '../js/engine.js';
import {aiStep} from '../js/ai.js';
import {RANDOM_PERSONALITIES} from '../js/personalities.js';
import {validateMap} from '../js/maps.js';
import {seeded} from './simulation.mjs';
const models={control:[3,3,1],A:[5,3,1],B:[6,3,1],C:[8,3,1],D:[6,3,1.5],E:[8,3,2],F:[6,4,1],G:[6,4,1.5]};
const [model,nArg,offsetArg,gamesArg]=process.argv.slice(2),n=Number(nArg),offset=Number(offsetArg),games=Number(gamesArg);
if(!models[model]||![6,8,12].includes(n)||!Number.isInteger(offset)||offset<0||!Number.isInteger(games)||games<1)throw Error('Bad arguments');
const [div,min,mult]=models[model];
const map=JSON.parse(readFileSync(new URL('../maps/europe-balance-iii-final.json',import.meta.url),'utf8'));
for(const r of map.regions)r.bonus=Math.round(r.bonus*mult);
const adj=validateMap(map),ids=map.territories.map(t=>t.id),N=ids.length,regions=map.regions.map(r=>({...r,ids:map.territories.filter(t=>t.region===r.id).map(t=>t.id)})),byRegion=Object.fromEntries(regions.map(r=>[r.id,r])),matches=[];
const base=l=>l?Math.max(min,Math.floor(l/div)):0;
const sum=xs=>xs.reduce((a,b)=>a+b,0);
for(let i=offset;i<offset+games;i++){
 const seed=320000+n*1000+i,rng=seeded(seed),order=Array.from({length:n},(_,j)=>RANDOM_PERSONALITIES[(j+i)%RANDOM_PERSONALITIES.length]);
 for(let j=n-1;j>0;j--){const k=Math.floor(rng()*(j+1));[order[j],order[k]]=[order[k],order[j]];}
 const first=Math.floor(rng()*n),s=createGame(map,{factions:order.map(personality=>({type:'ai',personality})),startingTroops:65,first,cards:true});
 let actions=0;
 while(s.phase!=='finished'&&s.round<=150&&actions<250000){if(!aiStep(map,s,rng))throw Error('Unexpected stop');actions++;validateState(map,s);}
 const own={},land=Array(n).fill(0),f=order.map((personality,id)=>({id,personality,turns:0,base:0,regional:0,cards:0,captures:0,losses:0,rolls:0,breaks:0,bonusValueBroken:0,minimumTurns:0,noRegionalTurns:0,quietTurns:0,peakStack:0,peakLand:0,competitiveTurns:0,frontierIncomeSum:0,interiorShareSum:0,frontierSamples:0,regionalLosses:0,recoveryEpisodes:0,recovered:0,recoveredEconomy:0,eliminated:null}));
 const turns=[],pending=Array(n).fill(null),previous=Array(n).fill(null),recovery=Array(n).fill(null);let competitive=true,firstDominance=null,quiet=0,maxQuiet=0,roundCaptures=0,lastRound=0,peakStack=0,leaderRatioSum=0,leaderRatioN=0,disruptionSamples=0,disruptionRelativeSum=0,competitiveBase=0,competitiveRegional=0,competitiveCards=0,competitiveBreaks=0,competitiveDenied=0,competitiveCaptures=0;
 const ent=p=>base(land[p])+sum(regions.filter(r=>r.ids.every(id=>own[id]===p)).map(r=>r.bonus));
 for(const e of s.events){
  if(e.type==='claim'){own[e.territory]=e.player;land[e.player]++;}
  if(e.type==='income'){
   const p=e.player,x=f[p],l=land[p],front=ids.filter(id=>own[id]===p&&adj[id].some(j=>own[j]!==p)).length;
   if(e.value!==ent(p)||e.base!==base(l))throw Error('Income mismatch '+model+' '+e.round+' '+p);
   if(lastRound!==e.round){if(lastRound){quiet=roundCaptures===0?quiet+1:0;maxQuiet=Math.max(quiet,maxQuiet);}roundCaptures=0;lastRound=e.round;}
   if(competitive&&(Math.max(...land)>=Math.ceil(N/2)||land.filter(v=>v>0).length<3)){competitive=false;firstDominance=e.round;}
   const t={round:e.round,p,land:l,base:e.base,regional:e.regional,income:e.value,frontier:front,competitive,cards:0,captures:0,breaks:0};turns.push(t);pending[p]=t;
   x.turns++;x.base+=e.base;x.regional+=e.regional;x.minimumTurns+=Number(e.base===min);x.noRegionalTurns+=Number(!e.regional);
   if(competitive){x.competitiveTurns++;competitiveBase+=e.base;competitiveRegional+=e.regional;if(front){x.frontierIncomeSum+=e.value/front;x.interiorShareSum+=(l-front)/l;x.frontierSamples++;}const incomes=land.map((v,j)=>v?ent(j):0).filter(v=>v>0).sort((a,b)=>b-a);if(incomes.length>1){leaderRatioSum+=incomes[0]/incomes[1];leaderRatioN++;}}
   const old=previous[p];if(recovery[p]&&e.round-recovery[p].round<=5){const z=recovery[p];if(l>=z.land&&e.regional>=z.regional){x.recovered++;recovery[p]=null;}else if(e.value>=z.income&&!z.econ){x.recoveredEconomy++;z.econ=true;}}
   if(recovery[p]&&e.round-recovery[p].round>5)recovery[p]=null;
   if(old&&competitive&&old.regional>e.regional){x.regionalLosses++;if(!recovery[p]){x.recoveryEpisodes++;recovery[p]={round:e.round,land:old.land,regional:old.regional,income:old.income,econ:false};}}
   previous[p]=t;
  }
  if(e.type==='exchange'){f[e.player].cards+=e.value;if(pending[e.player]){pending[e.player].cards+=e.value;if(pending[e.player].competitive)competitiveCards+=e.value;}}
  if(e.type==='battle'){
   f[e.player].rolls+=e.rolls??1;
   if(e.captured){const p=e.player,q=e.defender,t=pending[p],before=ent(q),r=byRegion[e.region],held=r&&r.ids.every(id=>own[id]===q);
    own[e.to]=p;land[p]++;land[q]--;roundCaptures++;f[p].captures++;f[q].losses++;if(t)t.captures++;
    if(competitive)competitiveCaptures++;
    if(held){f[p].breaks++;f[p].bonusValueBroken+=r.bonus;if(t)t.breaks++;if(competitive){competitiveBreaks++;competitiveDenied+=r.bonus;disruptionSamples++;disruptionRelativeSum+=r.bonus/before;}}
   }
  }
  if(e.type==='turn-end'){const t=pending[e.player];if(t&&!t.captures)f[e.player].quietTurns++;}
  if(e.type==='elimination')f[e.defender].eliminated=e.round??lastRound;
 }
 for(const snap of s.checkpoints??[]){for(const x of snap.factions){f[x.id].peakLand=Math.max(f[x.id].peakLand,x.territories);if(x.baseIncome!==base(x.territories))throw Error('Checkpoint income mismatch');}for(const [p,t] of snap.board){peakStack=Math.max(peakStack,t);if(p!==null)f[p].peakStack=Math.max(f[p].peakStack,t);}}
 for(let p=0;p<n;p++)if(land[p]!==ids.filter(id=>s.territories[id].owner===p).length||income(map,s,p)!==ent(p))throw Error('Replay mismatch');
 matches.push({seed,order,first,finished:s.phase==='finished',winner:s.winner,round:s.round,actions,firstDominance,maxQuiet,peakStack,competitiveBase,competitiveRegional,competitiveCards,competitiveCaptures,competitiveBreaks,competitiveDenied,disruptionSamples,disruptionRelativeSum,leaderRatioSum,leaderRatioN,factions:f,turns});
 console.log('ECON_MATCH '+JSON.stringify({model,n,seed,finished:s.phase==='finished',round:s.round,actions,peakStack}));
}
mkdirSync('economy-results',{recursive:true});writeFileSync('economy-results/'+model+'-'+n+'-'+offset+'.json',JSON.stringify({model,n,offset,games,div,min,mult,bonusTotal:sum(map.regions.map(r=>r.bonus)),matches}));
