import {claim,deployInitial,owned} from './engine.js';
import {aiStep} from './ai.js';
const modes=['manual','strategic','random'];
// Preserve the normal engine transitions, events and troop budgets.
export function prepareOpening(map,s,{allocation='manual',deployment='manual',rng=Math.random}={}){
 if(!modes.includes(allocation)||!modes.includes(deployment))throw Error('Invalid opening mode');
 if(s.phase!=='draft'||s.events.length)throw Error('Opening already started');
 s.opening={allocation,deployment};
 advanceOpening(map,s,rng);
 return s;
}
export function advanceOpening(map,s,rng=Math.random){
 const o=s.opening;if(!o)return;
 while(s.phase==='draft'||s.phase==='deployment'){
  const mode=s.phase==='draft'?o.allocation:o.deployment;
  if(mode==='manual')break;
  const p=s.players[s.turn];
  if(mode==='random'){
   const ids=s.phase==='draft'?Object.keys(s.territories).filter(id=>s.territories[id].owner===null):owned(s,p.id);
   const id=ids[Math.floor(rng()*ids.length)];
   if(s.phase==='draft')claim(s,id);else deployInitial(s,id);
  }else{
   const type=p.type,personality=p.personality;
   try{p.type='ai';if(type==='human')p.personality='Balanced';if(!aiStep(map,s,rng))throw Error('Opening AI did not advance');}
   finally{p.type=type;p.personality=personality;}
  }
 }
}
