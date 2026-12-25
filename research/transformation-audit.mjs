import {performance} from 'node:perf_hooks';import {compileTopology} from './force-responsibility.mjs';import {discoverForward,transferOptions} from './responsibility-transformation.mjs';
const results=[];
for(const size of [42,120,240,480])for(const army of [40,4000]){
 const ids=Array.from({length:size},(_,i)=>String(i)),edges=[];for(let i=0;i<size;i++)for(const k of [1,3])edges.push([ids[i],ids[(i+k)%size]]);
 const g=compileTopology({territories:ids.map(id=>({id,region:'r'})),regions:[{id:'r',bonus:1}],edges});const s={territories:Object.fromEntries(ids.map((id,i)=>[id,{owner:i===0||i%7===0?0:1,troops:i===0?army:1}]))};
 const run=()=>{const r=discoverForward(g,s,0,'0');transferOptions(g,s,0,'0');return r;};
 for(let i=0;i<50;i++)run();const times=[];let work,count;for(let i=0;i<300;i++){const t=performance.now();const r=run();times.push(performance.now()-t);work=r.work;count=r.results.length;}times.sort((a,b)=>a-b);results.push({size,army,iterations:times.length,meanMs:times.reduce((a,b)=>a+b,0)/times.length,p95Ms:times[Math.floor(times.length*.95)],maxMs:times.at(-1),count,work});
}
console.log(JSON.stringify({node:process.version,notes:'Synthetic degree-four maps; cached topology; single-source discovery and transfer; not whole turn. All routes affordable under proxy in both army configurations.',results},null,2));
