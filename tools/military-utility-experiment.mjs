// Research-only utility variants. Applied to scratch checkout, never live.
import {readFileSync,writeFileSync} from 'node:fs';
const mode=process.argv[2]??'route';
if(!['route','route-strong'].includes(mode))throw Error('Unknown variant');
const path=new URL('../js/movement-planner.js',import.meta.url);
let s=readFileSync(path,'utf8');
function replace(a,b){if(!s.includes(a))throw Error('Baseline mismatch: '+a);s=s.replace(a,b);}
replace('function profile(map,s,c){',`// Bounded simple enemy paths: initial target plus at most three follow-through captures.
// Cost proxy includes attrition and a garrison per conquest, not exact dice odds.
function routes(c,i,j){
 const paths=[];
 const first=Math.max(3,Math.ceil(c.t[j].troops*c.w.attack)+1)+1;
 function walk(at,seen,cost,steps){
  if(steps.length)paths.push(steps);
  if(steps.length>=3)return;
  for(const k of c.adj[at]){
   if(c.t[k].owner===c.p||seen.has(k))continue;
   const next=cost+Math.ceil(c.t[k].troops*1.05)+1;
   walk(k,new Set([...seen,k]),next,[...steps,{cost:next,weight:Math.pow(.72,steps.length)}]);
  }
 }
 walk(j,new Set([i,j]),first,[]);
 return paths;
}
function routeUtility(paths,troops,floor){
 const surplus=Math.max(0,troops-floor);
 return max(paths.map(path=>path.reduce((v,step,index)=>{
  const previous=index?path[index-1].cost:floor;
  const progress=clamp((surplus-(previous-floor))/Math.max(1,step.cost-previous));
  return v+step.weight*progress;
 },0)));
}
function profile(map,s,c){`);
replace('bySource.get(e.from).push({...e,need,merit:Math.max(0,e.score-hold)});','bySource.get(e.from).push({...e,need,merit:Math.max(0,e.score-hold),routes:routes(c,e.from,e.to)});');
replace('return (e.merit+.20*readiness)*(fit)*(intent?1.15:1);',`const continuation=routeUtility(e.routes,troops,floor);
  return ((e.merit+.20*readiness)*fit+${mode==='route'?0.45:0.9}*continuation)*(intent?1.15:1);`);
replace('for(const e of p.bySource.get(b)??[])set.add(e.need);',`for(const e of p.bySource.get(b)??[]){
  set.add(e.need);
  for(const path of e.routes)for(const step of path)set.add(Math.max(0,step.cost-c.t[b].troops));
 }
 for(const e of p.bySource.get(a)??[])for(const path of e.routes)for(const step of path)set.add(Math.max(0,c.t[a].troops-step.cost));`);
writeFileSync(path,s);
