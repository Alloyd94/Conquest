import {baseIncome} from './economy.js';
import {validateMap} from './maps.js';
import {earnCard,bestSet} from './cards.js';
import {checkpoint} from './chronicles.js';
import {PERSONALITIES} from './personalities.js';
export {PERSONALITIES} from './personalities.js';
export const PALETTE = [['Amber','#ae8036'],['Azure','#457ca7'],['Jade','#448368'],['Crimson','#b64f55'],['Violet','#8b69b5'],['Ivory','#ddd4bf'],['Onyx','#444750'],['Coral','#eb8569'],['Teal','#2aa6a6'],['Rose','#cc76a0'],['Indigo','#5256a8'],['Olive','#899744']];
export function createGame(map, {factions, startingTroops, first=0, cards=true, aiMode=undefined}={}) {
  validateMap(map);
  if(aiMode!==undefined&&!["legacy","awareness-iv"].includes(aiMode))throw Error("Invalid AI mode");
  if (!Array.isArray(factions) || factions.length<2 || factions.length>map.territories.length) throw Error('Invalid faction count');
  if (!Number.isInteger(first)||first<0||first>=factions.length) throw Error('Invalid first faction');
  if (!Number.isInteger(startingTroops)||startingTroops<Math.ceil(map.territories.length/factions.length)) throw Error('Insufficient starting troops');
  const players=factions.map((f,id)=>{
    if (!['human','ai'].includes(f.type)||f.type==='ai'&&!PERSONALITIES.includes(f.personality)) throw Error('Invalid faction');
    return {id,name:f.name??PALETTE[id]?.[0]??'Faction '+(id+1),color:f.color??PALETTE[id]?.[1]??'#777777',type:f.type,personality:f.type==='ai'?f.personality:null,hand:[],pool:startingTroops};
  });
  return {schemaVersion:1,mapId:map.id,...(aiMode==="awareness-iv"?{aiMode}:{}),players,territories:Object.fromEntries(map.territories.map(t=>[t.id,{owner:null,troops:0}])),first,turn:first,round:0,phase:'draft',cards,reinforcements:0,exchanged:false,captured:false,winner:null,pendingAdvance:null,turnStarted:false,events:[]};
}
export function claim(state,id) {
  if(state.phase!=='draft'||!state.territories[id]||state.territories[id].owner!==null) throw Error('Illegal claim');
  const p=state.players[state.turn]; if(p.pool<1) throw Error('Empty troop pool');
  state.territories[id]={owner:p.id,troops:1}; p.pool--;
  state.events.push({type:'claim',player:p.id,territory:id});
  if(Object.values(state.territories).every(t=>t.owner!==null)){state.phase='deployment';state.turn=state.first;advanceEmptyPools(state);}
  else state.turn=(state.turn+1)%state.players.length;
}
function advanceEmptyPools(state){
  if(state.players.every(p=>p.pool===0)){state.phase='reinforce';state.turn=state.first;state.round=1;return;}
  while(state.players[state.turn].pool===0)state.turn=(state.turn+1)%state.players.length;
}
export function deployInitial(state,id){
  const p=state.players[state.turn], t=state.territories[id];
  if(state.phase!=='deployment'||!t||t.owner!==p.id||p.pool<1)throw Error('Illegal deployment');
  t.troops++;p.pool--;state.events.push({type:'initial-deploy',player:p.id,territory:id});
  state.turn=(state.turn+1)%state.players.length;advanceEmptyPools(state);
}
export function income(map,state,id){
  const land=Object.values(state.territories).filter(t=>t.owner===id).length;
  if(!land)return 0;
  return baseIncome(map,land)+map.regions.reduce((n,r)=>n+(map.territories.filter(t=>t.region===r.id).every(t=>state.territories[t.id].owner===id)?r.bonus:0),0);
}

export const owned = (state,id) => Object.keys(state.territories).filter(k=>state.territories[k].owner===id);
export function startTurn(map,state){
  if(state.phase!=='reinforce'||state.turnStarted||state.winner!==null||!owned(state,state.turn).length)throw Error('Cannot start turn');
  if(state.round===1&&!state.checkpoints?.length)checkpoint(map,state,'initial',0);
  state.reinforcements=income(map,state,state.turn);state.turnStarted=true;state.exchanged=false;state.captured=false;
  const base=baseIncome(map,owned(state,state.turn).length);
  state.events.push({type:'income',player:state.turn,round:state.round,value:state.reinforcements,base,regional:state.reinforcements-base,redeemableValue:state.cards?bestSet(state.players[state.turn].hand).value:0});return state.reinforcements;
}
export function deploy(state,id,n){
  const t=state.territories[id];
  if(state.phase!=='reinforce'||!state.turnStarted||!t||t.owner!==state.turn||!Number.isSafeInteger(n)||n<1||n>state.reinforcements)throw Error('Illegal reinforcement');
  t.troops+=n;state.reinforcements-=n;state.events.push({type:'deploy',player:state.turn,territory:id,value:n});
}
export function beginAttack(state){
  if(state.phase!=='reinforce'||!state.turnStarted||state.reinforcements!==0)throw Error('Deploy all troops first');
  state.phase='attack';
}
export function beginFortify(state){
  if(state.phase!=='attack'||state.pendingAdvance)throw Error('Finish attack first');
  state.phase='fortify';
}
// A successful fortification ends the turn atomically; only an uncommitted fortify phase can be reversed.
export function returnToAttack(state){
  if(state.phase!=='fortify'||!state.turnStarted||state.pendingAdvance||state.winner!==null||state.reinforcements!==0)throw Error('Cannot return to attack');
  state.phase='attack';
}
export function endTurn(map,state,rng=Math.random){
  if(state.phase!=='fortify'||state.pendingAdvance||state.winner!==null)throw Error('Cannot end turn');
  const card=earnCard(state,rng);if(card)state.events.push({type:'card-earned',player:state.turn,card});
  state.events.push({type:'turn-end',player:state.turn,round:state.round});
  let next=state.turn;
  for(let i=0;i<state.players.length;i++){
    next=(next+1)%state.players.length;
    if(next===state.first){checkpoint(map,state,'round',state.round);state.round++;}
    if(owned(state,next).length){state.turn=next;state.phase='reinforce';state.turnStarted=false;startTurn(map,state);return;}
  }
  throw Error('No surviving faction');
}
export function validateState(map,state){
  if(state.mapId!==map.id||state.schemaVersion!==1)throw Error('Save/map mismatch');
  const ids=map.territories.map(t=>t.id);
  if(Object.keys(state.territories).length!==ids.length)throw Error('Territory count mismatch');
  for(const id of ids){const t=state.territories[id];if(!t||!Number.isSafeInteger(t.troops)||t.troops<0|| (t.owner===null?(state.phase!=='draft'||t.troops!==0):(!Number.isInteger(t.owner)||!state.players[t.owner]||t.troops<1)))throw Error('Invalid territory: '+id);}
  if(!state.players[state.turn]||state.players.some((p,i)=>p.id!==i||p.hand.length>5))throw Error('Invalid factions');
  return true;
}
