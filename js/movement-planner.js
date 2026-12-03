// IV.2.7d: compare bounded troop distributions using shared strategic evidence.
// No engine mutations or random draws. All movements use existing legal actions.
import {interpretationEvidence,interpretEvidence} from './personality-interpretation.js';
import {positionedInvestments} from './operational-intent.js';
import {functionalDefense} from './defensive-value.js';
import {connected} from './combat.js';
const max=xs=>Math.max(0,...xs);
const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
function profile(map,s,c){
 const evidence=interpretationEvidence(map,s,c.p);
 const view=interpretEvidence(evidence,s.players[c.p].personality);
 const hold=view.evaluations.find(e=>e.kind==='hold').score;
 const scale=Math.max(3,evidence.context.income),bySource=new Map();
 for(const e of view.evaluations){
  if(!e.to)continue;
  const need=Math.max(0,Math.max(3,Math.ceil(c.t[e.to].troops*c.w.attack)+1)+1-c.t[e.from].troops,e.feasibility.estimatedAdditionalTroops??0);
  if(!bySource.has(e.from))bySource.set(e.from,[]);
  bySource.get(e.from).push({...e,need,merit:Math.max(0,e.score-hold)});
 }
 return {scale,weights:view.weights,bySource,defense:new Map(functionalDefense(map,s,c.p).map(f=>[f.territory,f])),records:positionedInvestments(s,c.p)};
}
function defensiveFloor(c,i,f){
 // Never drain a meaningful economic gateway below its current coverage
 // obligation. Do not require a small army to match an overwhelming stack.
 const reserve=Math.max(1,c.reserve(i));
 if(!f||!(f.directIncome+f.bufferedIncome))return reserve;
 return Math.max(reserve,Math.min(c.t[i].troops,Math.max(1,f.maxThreat-1)));
}
function opportunityValue(c,p,i,troops){
 const delta=troops-c.t[i].troops;
 return max((p.bySource.get(i)??[]).map(e=>{
  const need=Math.max(0,e.need-delta);
  const target=c.t[e.to].troops;
  const floor=Math.max(3,Math.ceil(target*c.w.attack)+1)+1;
  const readiness=clamp((troops-1)/Math.max(1,floor-1));
  const fit=e.kind==='region'?1/(1+need/p.scale):readiness;
  const intent=p.records.some(r=>r.source===i&&(r.kind==='region'&&r.region===c.byId[e.to].region||r.kind==='capture'&&r.target===e.to));
  return (e.merit+.20*readiness)*(fit)*(intent?1.15:1);
 }));
}
function defensiveValue(c,p,i,troops){
 const f=p.defense.get(i);if(!f)return 0;
 const target=Math.max(1,c.reserve(i),f.maxThreat-1);
 const importance=.35+(f.directIncome+f.bufferedIncome)/p.scale+clamp(f.shelteredTerritories.length/Math.max(1,c.land.length));
 return p.weights.security*importance*clamp(troops/target);
}
function localValue(c,p,i,troops){
 return defensiveValue(c,p,i,troops)+opportunityValue(c,p,i,troops);
}
// Test only meaningful thresholds, not every possible troop count.
function amounts(c,p,a,b,limit){
 const set=new Set([0,limit,Math.floor(limit/2),Math.max(0,c.reserve(b)-c.t[b].troops)]);
 for(const e of p.bySource.get(b)??[])set.add(e.need);
 for(const e of p.bySource.get(a)??[])set.add(Math.max(0,c.t[a].troops-Math.max(3,Math.ceil(c.t[e.to].troops*c.w.attack)+1)-1));
 return [...set].filter(n=>Number.isSafeInteger(n)&&n>=0&&n<=limit).sort((x,y)=>x-y);
}
export function chooseAdvance(map,s,c){
 const {from:a,to:b}=s.pendingAdvance,p=profile(map,s,c);
 const floor=defensiveFloor(c,a,p.defense.get(a));
 const limit=Math.max(0,c.t[a].troops-floor);
 const before=localValue(c,p,a,c.t[a].troops)+localValue(c,p,b,c.t[b].troops);
 let best={a,b,n:0,score:0,mode:'retain'};
 for(const n of amounts(c,p,a,b,limit)){
  const score=localValue(c,p,a,c.t[a].troops-n)+localValue(c,p,b,c.t[b].troops+n)-before;
  // If values tie, preserve legacy forward momentum at a frontier.
  if(score>best.score+1e-9||(Math.abs(score-best.score)<1e-9&&c.enemies(b).length&&n>best.n))best={a,b,n,score,mode:n?'advance':'retain'};
 }
 return best;
}
export function chooseFortification(map,s,c){
 const p=profile(map,s,c);let best=null;
 for(const a of c.land){
  const floor=defensiveFloor(c,a,p.defense.get(a)),limit=c.t[a].troops-floor;
  if(limit<1)continue;
  for(const b of c.land){
   if(a===b||!c.enemies(b).length||!connected(map,s,a,b))continue;
   const before=localValue(c,p,a,c.t[a].troops)+localValue(c,p,b,c.t[b].troops);
   for(const n of amounts(c,p,a,b,limit)){
    if(!n)continue;
    const gain=localValue(c,p,a,c.t[a].troops-n)+localValue(c,p,b,c.t[b].troops+n)-before;
    const score=gain-.03*n/Math.max(1,p.scale);
    if(score>.01&&(!best||score>best.score+1e-9))best={a,b,n,score,mode:'redeploy'};
   }
  }
 }
 return best;
}
