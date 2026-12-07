// C1 research intervention, only in a disposable checkout.
import {readFileSync,writeFileSync} from 'node:fs';
const path=new URL('../js/reinforcement-planner.js',import.meta.url);
let s=readFileSync(path,'utf8');
function replace(a,b){if(!s.includes(a))throw Error('Baseline mismatch: '+a);s=s.replace(a,b);}
replace("import {functionalDefense}","import {adjacency} from './combat.js';\nimport {functionalDefense}");
replace('export function reinforcementPlan(',`// Same bounded continuation cost and discount as A1. Reserve independent
// exposure before giving credit for a single-army route.
function expansion(map,c,i,j,troops,budget){
 const adj=adjacency(map);
 const floor=Math.max(3,Math.ceil(c.t[j].troops*c.w.attack)+1)+1;
 const independent=max(c.enemies(i).filter(k=>k!==j).map(k=>c.t[k].troops));
 const reserve=independent?Math.max(0,c.reserve(i)-1):0;
 const initial=floor+reserve;
 const paths=[];
 function walk(at,seen,cost,steps){
  if(steps.length)paths.push(steps);
  if(steps.length>=3)return;
  for(const k of adj[at]){
   if(c.t[k].owner===c.p||seen.has(k))continue;
   const next=cost+Math.ceil(c.t[k].troops*1.05)+1;
   walk(k,new Set([...seen,k]),next,[...steps,{cost:next,weight:Math.pow(.72,steps.length)}]);
  }
 }
 walk(j,new Set([i,j]),initial,[]);
 const utility=t=>max(paths.map(path=>path.reduce((v,step,index)=>{
  const previous=index?path[index-1].cost:initial;
  return v+step.weight*clamp((t-previous)/Math.max(1,step.cost-previous));
 },0)));
 const before=utility(troops);
 const amounts=new Set([budget]);
 for(const path of paths)for(const step of path)amounts.add(Math.min(budget,Math.max(0,step.cost-troops)));
 return [...amounts].filter(n=>n>0).map(n=>({n,gain:.45*Math.max(0,utility(troops+n)-before)}));
}
export function reinforcementPlan(`);
replace('const need=readiness(e);\n  if(!need)continue;',`const need=readiness(e);
  // C1 evaluates only already-ready local routes. Covered regional targets
  // retain ordinary overlap protections; do not repurchase regional income.
  if(!need){
   if(e.kind==='capture'&&!overlap.coveredTarget&&e.score>hold){
    for(const a of expansion(map,c,e.from,e.to,c.t[e.from].troops,budget)){
     if(a.gain<=0)continue;
     options.push({id:e.id,i:e.from,j:e.to,n:a.n,kind:'capture',need:a.n,priority:a.gain*scale/a.n,score:e.score,projectedScore:e.score+a.gain,region:c.byId[e.to].region});
    }
   }
   continue;
  }`);
writeFileSync(path,s);
