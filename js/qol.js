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
