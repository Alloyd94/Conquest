import {baseIncome} from './economy.js';
// Awareness III, stage 1: persistent preparation of one attainable objective.
// No urgency modifier, no change to combat thresholds or defensive reserves.
const fraction={Architect:.45,Consolidator:.65,Economist:.7,Geographer:.6,Strategist:.7,Balanced:.65,Disruptor:.5};
function component(c,i){
 const seen=new Set([i]),queue=[i];
 while(queue.length)for(const j of c.adj[queue.pop()])if(c.t[j].owner===c.p&&!seen.has(j)){seen.add(j);queue.push(j);}
 return seen;
}
// The target's own army is not an independent threat after a successful attack.
// Other hostile neighbors still require a garrison; fortification donors keep their full reserve.
function required(c,i,j){
 const d=c.t[j].troops,other=Math.max(0,...c.enemies(i).filter(k=>k!==j).map(k=>c.t[k].troops));
 return Math.max(4,Math.ceil(d*c.w.attack)+2)+Math.ceil(other*c.w.guard);
}
function valid(c,p){return p&&p.region===c.objective?.id&&c.t[p.i]?.owner===c.p&&c.enemies(p.i).includes(p.j)&&c.byId[p.j].region===p.region;}
function options(c){
 if(!c.objective||c.objective.effort>3)return [];
 const income=baseIncome(c.map,c.land.length)+c.regions.reduce((n,r)=>n+(c.held[r.id]===c.p?r.bonus:0),0);
 const f=fraction[c.state.players[c.p].personality]??.65;
 const r=c.byRegion[c.objective.id],missing=r.ids.filter(j=>c.t[j].owner!==c.p).length;
 // Restrict persistent preparation to substantial economic opportunities, not every local attack.
 if(missing>2)return [];
 const result=[];
 for(const i of c.land)for(const j of c.enemies(i)){
  if(c.byId[j].region!==r.id)continue;
  const need=Math.max(0,required(c,i,j)-c.t[i].troops);
  const donors=[...component(c,i)].filter(a=>a!==i).map(a=>({a,n:Math.max(0,c.t[a].troops-c.reserve(a))})).sort((a,b)=>b.n-a.n);
  const spare=donors[0]?.n??0,perTurn=Math.max(1,Math.floor(income*f));
  if(need>spare+perTurn*3)continue;
  const score=r.bonus*2+ (missing===1?3:0)-need/Math.max(1,spare+perTurn)-c.enemies(i).length*.3;
  result.push({region:r.id,i,j,need,score,donors,perTurn});
 }
 return result.sort((a,b)=>b.score-a.score);
}
export function commitment(c){
 const list=options(c),old=c.state.players[c.p].commitment;
 const retained=valid(c,old)&&list.find(p=>p.i===old.i&&p.j===old.j);
 // Retain the same staging territory through small fluctuations; abandon invalid or infeasible plans.
 return retained&&list[0].score-retained.score<2?retained:list[0]??null;
}
function homeDeficit(c){return c.land.some(i=>c.held[c.byId[i].region]===c.p&&c.t[i].troops<c.reserve(i));}
export function committedDeployment(c,budget){
 if(homeDeficit(c)||budget<=0)return null;
 const p=commitment(c);if(!p||p.need<=0)return null;
 const turn=c.state.aiTurn,cap=turn?.commitmentBudget??Math.max(1,Math.floor(budget*(fraction[c.state.players[c.p].personality]??.65)));
 const n=Math.min(budget,p.need,Math.max(0,cap-(turn?.commitmentSpent??0)));
 return n>0?{...p,n,cap}:null;
}
export function committedFortification(c){
 if(homeDeficit(c))return null;
 const p=commitment(c);if(!p||p.need<=0)return null;
 const d=p.donors.find(d=>d.n>0);
 return d?{a:d.a,b:p.i,n:Math.min(d.n,p.need)}:null;
}
