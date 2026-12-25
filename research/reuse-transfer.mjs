// Same transfer arithmetic, reusing the current settled coverage.
const order=(a,b)=>a<b?-1:a>b?1:0;
const positiveInt=(v,max)=>Number.isSafeInteger(v)&&v>=1&&v<=max;
export function transferFromCoverage(base,state,source,{maxOptions=32}={}){
 if(!positiveInt(maxOptions,1024))throw Error('invalid option limit');
 const a=base.assessment,t=state.territories;
 const candidates=a.borders.filter(b=>b.connected&&b.id!==source).sort((a,b)=>b.shortfall-a.shortfall||order(a.id,b.id));
 const own=a.borders.find(b=>b.id===source),sourceDemand=own?.demand??1;
 const initialShortfall=a.borders.filter(b=>b.connected).reduce((sum,b)=>sum+b.shortfall,0);
 const options=[{destination:source,moved:0,sourceRemaining:a.army,connectedShortfall:initialShortfall,sourceShortfall:own?.shortfall??0,destinationShortfall:own?.shortfall??0}];
 for(const b of candidates.slice(0,maxOptions)){
  // Evaluate preservation-oriented and full-mobile transfer, not simultaneous redistribution.
  const amounts=new Set([Math.min(a.mobile,Math.max(0,a.army-sourceDemand),b.shortfall),a.mobile]);
  for(const moved of amounts){if(!moved)continue;const sourceShortfall=Math.max(0,sourceDemand-(a.army-moved)),destinationShortfall=Math.max(0,b.demand-(t[b.id].troops+moved));
   options.push({destination:b.id,moved,sourceRemaining:a.army-moved,connectedShortfall:initialShortfall-(own?.shortfall??0)-b.shortfall+sourceShortfall+destinationShortfall,sourceShortfall,destinationShortfall});}
 }
 return {options,considered:Math.min(candidates.length,maxOptions),truncated:candidates.length>maxOptions,assumption:'one connected end-turn transfer; not engine-validated'};
}
