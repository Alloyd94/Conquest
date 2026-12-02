import {validateMap} from './maps.js';
import {owned,endTurn} from './engine.js';
import {inheritCards,bestSet} from './cards.js';
import {checkpoint} from './chronicles.js';
const cache=new WeakMap();
export function adjacency(map){if(!cache.has(map))cache.set(map,validateMap(map));return cache.get(map);}
export function rollDice(n,rng=Math.random){
 if(!Number.isInteger(n)||n<1||n>3)throw Error('Invalid dice count');
 return Array.from({length:n},()=>{const v=rng();if(!(v>=0&&v<1))throw Error('Invalid random draw');return 1+Math.floor(v*6);}).sort((a,b)=>b-a);
}
export function attack(map,state,from,to,{dice=3,blitz=false,rng=Math.random}={}){
 const a=state.territories[from],b=state.territories[to];
 if(state.phase!=='attack'||state.pendingAdvance||!a||!b||a.owner!==state.turn||b.owner===a.owner||b.owner===null||a.troops<2||!adjacency(map)[from].includes(to)||!Number.isInteger(dice)||dice<1||dice>3)throw Error('Illegal attack');
 const defender=b.owner,attacker=a.owner,region=map.territories.find(t=>t.id===to).region;
 const brokeBonus=map.territories.filter(t=>t.region===region).every(t=>state.territories[t.id].owner===defender);
 let attackerLoss=0,defenderLoss=0,rolls=0,lastAttack,lastDefense,captured=false;
 const diceRolls=[];
 // Every roll removes at least one troop, so the loop has a finite upper bound.
 const limit=a.troops+b.troops;
 do{
  if(rolls>=limit)throw Error('Combat iteration limit');
  lastAttack=rollDice(Math.min(dice,a.troops-1),rng);lastDefense=rollDice(Math.min(2,b.troops),rng);rolls++;
  const priorA=attackerLoss,priorD=defenderLoss;
  for(let i=0;i<Math.min(lastAttack.length,lastDefense.length);i++){
   if(lastAttack[i]>lastDefense[i]){b.troops--;defenderLoss++;}else{a.troops--;attackerLoss++;}
  }
  diceRolls.push({attack:lastAttack,defense:lastDefense,attackerLoss:attackerLoss-priorA,defenderLoss:defenderLoss-priorD});
  if(b.troops===0){
   const minimum=Math.min(lastAttack.length,a.troops-1);
   a.troops-=minimum;b.troops=minimum;b.owner=attacker;captured=true;state.captured=true;
   if(!owned(state,defender).length){const redeemableAtElimination=bestSet(state.players[defender].hand).value>0;const inherited=inheritCards(state,attacker,defender);state.events.push({type:'elimination',player:attacker,defender,inherited,redeemableAtElimination,round:state.round});}
   if(owned(state,attacker).length===map.territories.length){state.winner=attacker;state.phase='finished';state.pendingAdvance=null;}
   else if(a.troops>1)state.pendingAdvance={from,to};
   break;
  }
 }while(blitz&&a.troops>1);
 const result={type:'battle',player:attacker,defender,from,to,round:state.round,region,rolls,diceRolls,attackerLoss,defenderLoss,lastAttack,lastDefense,captured,bonusBroken:captured&&brokeBonus};
 state.events.push(result);if(state.winner!==null){checkpoint(map,state,'final');state.events.push({type:'victory',player:state.winner,round:state.round});}return result;
}
export function advanceTroops(state,n){
 const pending=state.pendingAdvance;
 if(state.phase!=='attack'||!pending||!Number.isSafeInteger(n)||n<0)throw Error('Illegal advance');
 const a=state.territories[pending.from],b=state.territories[pending.to];
 if(a.owner!==state.turn||b.owner!==state.turn||n>=a.troops)throw Error('Illegal advance');
 a.troops-=n;b.troops+=n;state.pendingAdvance=null;state.events.push({type:'advance',player:state.turn,...pending,value:n});
}
export function connected(map,state,from,to){
 const owner=state.territories[from]?.owner;
 if(from===to||owner==null||state.territories[to]?.owner!==owner)return false;
 const graph=adjacency(map),seen=new Set([from]),queue=[from];
 while(queue.length){for(const id of graph[queue.pop()]){if(seen.has(id)||state.territories[id].owner!==owner)continue;if(id===to)return true;seen.add(id);queue.push(id);}}
 return false;
}
export function fortify(map,state,from,to,n,rng=Math.random){
 const a=state.territories[from],b=state.territories[to];
 if(state.phase!=='fortify'||!a||!b||a.owner!==state.turn||!connected(map,state,from,to)||!Number.isSafeInteger(n)||n<1||n>=a.troops)throw Error('Illegal fortification');
 a.troops-=n;b.troops+=n;state.events.push({type:'fortify',player:state.turn,from,to,value:n});endTurn(map,state,rng);
}
