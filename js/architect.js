import {objectiveValue} from './strategy.js';
import {awarenessValue} from './awareness.js';
// Pure geographic evaluation. No map names, coordinates, hidden information or extra actions.
export function frontier(c,ids){
 const own=new Set(ids);let borders=0,edges=0,pressure=0;const rivals=new Set();
 for(const i of own){
  const outside=c.adj[i].filter(j=>!own.has(j));
  if(outside.length)borders++;
  edges+=outside.length;
  const hostile=outside.filter(j=>c.t[j].owner!==null&&c.t[j].owner!==c.p);
  pressure+=Math.max(0,...hostile.map(j=>Math.sqrt(c.t[j].troops)));
  for(const j of hostile)rivals.add(c.t[j].owner);
 }
 return {borders,edges,pressure,rivals:rivals.size};
}
export function architectRegion(c,r){
 const f=frontier(c,r.ids);
 return r.bonus*1.5-f.borders*.8-f.edges*.25-f.pressure*.18;
}
export function architectDraft(c,i){
 const before=frontier(c,c.land),after=frontier(c,[...c.land,i]);
 const r=c.byRegion[c.byId[i].region];
 return architectRegion(c,r)*.65+(before.edges-after.edges)*.7+(before.borders-after.borders)*.8;
}
// A reserve is a useful garrison, not a requirement to match an enemy doomstack.
export function architectReserve(c,i,normal){
 const enemies=c.enemies(i);
 if(!enemies.length)return 1;
 const held=c.held[c.byId[i].region]===c.p;
 const threat=Math.max(...enemies.map(j=>c.t[j].troops));
 const target=Math.max(normal,Math.ceil(threat*(held?.85:.65)));
 return Math.min(target,Math.ceil((held?4:2)+Math.sqrt(threat)*(held?2:1.5)));
}
export function architectAttack(c,i,j,ready){
 const before=c.frontier??frontier(c,c.land),after=frontier(c,[...c.land,j]);
 const d=c.t[j].troops,a=c.t[i].troops-1;
 const r=c.byRegion[c.byId[j].region],complete=r.ids.every(k=>k===j||c.t[k].owner===c.p);
 const remaining=c.enemies(i).filter(k=>k!==j);
 const held=c.held[c.byId[i].region]===c.p;
 const threat=Math.max(0,...remaining.map(k=>c.t[k].troops));
 const preserve=remaining.length?Math.min(Math.ceil(threat*(held?.85:.65)),Math.ceil((held?4:2)+Math.sqrt(threat)*(held?2:1.5))):1;
 const available=Math.max(0,a-preserve);
 const ratio=available/Math.max(1,d);
 const decisive=ratio>=2.2;
 if(ready&&held&&remaining.length&&available<Math.ceil(d*.9)+3)return -Infinity;
 const exposure=(after.borders-before.borders)*1.6+(after.edges-before.edges)*.55+
  Math.max(-5,Math.min(5,(after.pressure-before.pressure)*.65))+(after.rivals-before.rivals)*1.2;
 // Geography still matters, but overwhelming local surplus can pay for a new frontier.
 const safety=decisive?Math.min(12,4+Math.log2(ratio/2.2)*3):0;
 const cost=3*d/Math.max(1,available+d);
 return -exposure+(complete?Math.max(-3,architectRegion(c,r))+2:0)-cost+safety;
}
// Project the reinforcement pile before choosing where to build an offensive army.
export function architectOffense(c,budget){
 let best=null;
 for(const i of c.land)for(const j of c.enemies(i)){
  const d=c.t[j].troops,available=Math.max(0,c.t[i].troops+budget-1-c.reserve(i));
  const ratio=available/Math.max(1,d);
  const r=c.byRegion[c.byId[j].region],own=r.ids.filter(k=>c.t[k].owner===c.p).length;
  const need=Math.max(0,Math.ceil(d*1.6)+c.reserve(i)+1-c.t[i].troops);
  const score=architectAttack(c,i,j,false)+Math.min(8,Math.log2(1+ratio)*3)+own*.7+(r.id===c.state.players[c.p].goal?3:0)-Math.min(5,need/Math.max(1,budget))+awarenessValue(c,i,j,budget)+objectiveValue(c,i,j,budget);
  if(!best||score>best.score)best={i,j,score};
 }
 return best;
}
export function architectDefense(c){
 return c.land.filter(i=>c.enemies(i).length&&c.t[i].troops<c.reserve(i)).map(i=>{
 const r=c.byRegion[c.byId[i].region],held=c.held[r.id]===c.p;
 return {i,score:(c.reserve(i)-c.t[i].troops)*(held?2:1)+(held?r.bonus:0)};
 }).sort((a,b)=>b.score-a.score)[0]?.i;
}
