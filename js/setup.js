import {PALETTE,PERSONALITIES} from './engine.js';
import {RANDOM_PERSONALITIES} from './personalities.js';
export function makeFactions(slots,rng=Math.random){
 if(slots.length<2||slots.length>PALETTE.length||new Set(slots.map(s=>s.color)).size!==slots.length)throw Error('Choose unique faction colors');
 const order=[...RANDOM_PERSONALITIES];
 for(let i=order.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
 let randomIndex=0;
 return slots.map(s=>{const palette=PALETTE[s.color];if(!palette||!['human','ai'].includes(s.type)||s.type==='ai'&&s.personality!=='Random'&&!PERSONALITIES.includes(s.personality))throw Error('Invalid faction selection');
 return {name:palette[0],color:palette[1],type:s.type,personality:s.type==='human'?null:s.personality==='Random'?order[randomIndex++%order.length]:s.personality};});
}
