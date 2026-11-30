export const SYMBOLS=['circle','triangle','square'];
export const HAND_LIMIT=5;
export function cardValue(hand,indices){
  if(new Set(indices).size!==indices.length||!indices.every(i=>Number.isInteger(i)&&i>=0&&i<hand.length&&SYMBOLS.includes(hand[i])))return 0;
  const distinct=new Set(indices.map(i=>hand[i])).size;
  return indices.length===2&&distinct===1?4:indices.length===3&&distinct===1?8:indices.length===3&&distinct===3?12:0;
}
export function bestSet(hand){
  let best={indices:[],value:0};
  const test=indices=>{const value=cardValue(hand,indices);if(value>best.value)best={indices,value};};
  for(let a=0;a<hand.length;a++)for(let b=a+1;b<hand.length;b++){test([a,b]);for(let c=b+1;c<hand.length;c++)test([a,b,c]);}
  return best;
}
export function exchange(state,indices){
  if(!state.cards||state.phase!=='reinforce'||state.exchanged)throw Error('Exchange unavailable');
  const p=state.players[state.turn],value=cardValue(p.hand,indices);
  if(!value)throw Error('Invalid card set');
  p.hand=p.hand.filter((_,i)=>!indices.includes(i));state.exchanged=true;state.reinforcements+=value;
  state.events.push({type:'exchange',player:p.id,value,round:state.round});return value;
}
export function earnCard(state,rng=Math.random){
  const p=state.players[state.turn];if(!state.cards||!state.captured)return null;
  state.captured=false;if(p.hand.length>=HAND_LIMIT)return null;
  const card=SYMBOLS[Math.floor(rng()*SYMBOLS.length)];p.hand.push(card);return card;
}
export function inheritCards(state,victor,loser){
  const a=state.players[victor],b=state.players[loser];if(!state.cards||victor===loser)return 0;
  const received=b.hand.slice(0,Math.max(0,HAND_LIMIT-a.hand.length));a.hand.push(...received);b.hand=[];return received.length;
}
