import {validateMap} from './maps.js';
export const PERSONALITIES = ['Consolidator','Disruptor','Geographer','Economist'];
export const PALETTE = [['Amber','#ae8036'],['Azure','#457ca7'],['Jade','#448368'],['Crimson','#b64f55'],['Violet','#8b69b5'],['Ivory','#ddd4bf'],['Onyx','#444750'],['Coral','#eb8569'],['Teal','#2aa6a6'],['Rose','#cc76a0'],['Indigo','#5256a8'],['Olive','#899744']];
export function createGame(map, {factions, startingTroops, first=0, cards=true}={}) {
  validateMap(map);
  if (!Array.isArray(factions) || factions.length<2 || factions.length>map.territories.length) throw Error('Invalid faction count');
  if (!Number.isInteger(first)||first<0||first>=factions.length) throw Error('Invalid first faction');
  if (!Number.isInteger(startingTroops)||startingTroops<Math.ceil(map.territories.length/factions.length)) throw Error('Insufficient starting troops');
  const players=factions.map((f,id)=>{
    if (!['human','ai'].includes(f.type)||f.type==='ai'&&!PERSONALITIES.includes(f.personality)) throw Error('Invalid faction');
    return {id,name:f.name??PALETTE[id]?.[0]??'Faction '+(id+1),color:f.color??PALETTE[id]?.[1]??'#777777',type:f.type,personality:f.type==='ai'?f.personality:null,hand:[],pool:startingTroops};
  });
  return {schemaVersion:1,mapId:map.id,players,territories:Object.fromEntries(map.territories.map(t=>[t.id,{owner:null,troops:0}])),first,turn:first,round:0,phase:'draft',cards,reinforcements:0,exchanged:false,captured:false,winner:null,events:[]};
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
  return Math.max(3,Math.floor(land/3))+map.regions.reduce((n,r)=>n+(map.territories.filter(t=>t.region===r.id).every(t=>state.territories[t.id].owner===id)?r.bonus:0),0);
}
