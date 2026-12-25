export function troopAmount(amount,max,min=1){
 return Math.max(min,Math.min(max,amount===null?min:amount));
}
export function fortifySelection(source,target,id,canSource,isConnected){
 if(id===source)return {source:null,target:null};
 if(id===target)return {source,target:null};
 if(source&&isConnected(source,id))return {source,target:id};
 if(canSource(id))return {source:id,target:null};
 return {source,target};
}
export function reedWinners(territories){
 const best=Math.max(0,...territories.map(t=>t.longestDefense??0));
 return best>=5?territories.filter(t=>t.longestDefense===best):[];
}
export function roundTicks(last){
 const step=Math.max(1,Math.ceil(last/6));
 const ticks=Array.from({length:Math.floor(last/step)+1},(_,i)=>i*step);
 if(ticks.at(-1)!==last){if(last-ticks.at(-1)<step*.5&&ticks.length>1)ticks.pop();ticks.push(last);}
 return ticks;
}
export function regionColor(id){
 const colors=['#e5c07b','#a8d5ff','#f0a8a8','#b3e2aa','#d4b5f4','#f5d5a2','#7eddd2','#ed9dc7','#c4d59b','#9faeff','#f3ba8a','#9bd8ef','#ffffff'];
 return colors[(id.charCodeAt(0)-65+colors.length)%colors.length]??'#ffffff';
}

export function canSkipToEnd(s){
 if(s.phase==='finished')return false;
 const humans=s.players.filter(p=>p.type==='human');
 if(!humans.length)return true;
 if(s.phase==='draft'||s.phase==='deployment')return false;
 const owners=new Set(Object.values(s.territories).map(t=>t.owner));
 return !humans.some(p=>owners.has(p.id));
}
export function nextFaction(s){
 if(s.phase==='finished')return null;
 const owners=new Set(Object.values(s.territories).map(t=>t.owner));
 for(let i=1;i<s.players.length;i++){
  const p=s.players[(s.turn+i)%s.players.length];
  if(s.phase==='draft'||(s.phase==='deployment'?p.pool>0:owners.has(p.id)))return p.id;
 }
 return null;
}
// Identical engine steps, bounded browser slices, periodic durable saves.
export async function fastForward({state,step,shouldContinue,checkpoint,yieldControl,now=()=>performance.now(),maxActions=100000}){
 let actions=0,lastSave=now();
 while(state.phase!=='finished'&&canSkipToEnd(state)&&shouldContinue()&&actions<maxActions){
  const start=now();
  for(let i=0;i<64&&actions<maxActions&&state.phase!=='finished'&&canSkipToEnd(state)&&shouldContinue();i++){
   if(!await step())throw Error('AI simulation did not advance');
   actions++;
   if(now()-start>=32)break;
  }
  if(now()-lastSave>=1000){await checkpoint();lastSave=now();}
  if(state.phase!=='finished')await yieldControl();
 }
 return {actions,finished:state.phase==='finished',limited:actions>=maxActions&&state.phase!=='finished'};
}
