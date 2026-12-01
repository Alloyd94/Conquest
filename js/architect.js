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
export function architectReserve(c,i,normal){
 const enemies=c.enemies(i);
 if(!enemies.length)return 1;
 const held=c.held[c.byId[i].region]===c.p;
 return Math.max(normal,Math.ceil(Math.max(...enemies.map(j=>c.t[j].troops))*(held?.85:.65)));
}
export function architectAttack(c,i,j,ready){
 const before=c.frontier??frontier(c,c.land),after=frontier(c,[...c.land,j]);
 const d=c.t[j].troops,a=c.t[i].troops-1;
 const r=c.byRegion[c.byId[j].region],complete=r.ids.every(k=>k===j||c.t[k].owner===c.p);
 const remainingEnemies=c.enemies(i).filter(k=>k!==j);
 const preserve=remainingEnemies.length?Math.ceil(Math.max(...remainingEnemies.map(k=>c.t[k].troops))*(c.held[c.byId[i].region]===c.p?.85:.65)):1;
 // Permit a decisive attack against the last rival without artificial stalemate.
 const finalRival=c.state.players.filter(p=>p.id!==c.p&&c.powers[p.id]>0).length===1;
 const dominant=finalRival&&c.powers[c.p]>c.powers[c.t[j].owner]*1.5;
 if(ready&&!dominant&&remainingEnemies.length&&a-Math.ceil(d*.8)-3<preserve&&c.held[c.byId[i].region]===c.p)return -Infinity;
 const exposed=after.borders-before.borders,edges=after.edges-before.edges;
 const score=-exposed*1.6-edges*.55-(after.pressure-before.pressure)*.65-(after.rivals-before.rivals)*1.2+(complete?architectRegion(c,r)+2:0)-d*.25;
 return score+(dominant?4:0);
}
export function architectDefense(c){
 return c.land.filter(i=>c.enemies(i).length&&c.t[i].troops<c.reserve(i)).map(i=>{
 const r=c.byRegion[c.byId[i].region],held=c.held[r.id]===c.p;
 return {i,score:(c.reserve(i)-c.t[i].troops)*(held?2:1)+(held?r.bonus:0)};
 }).sort((a,b)=>b.score-a.score)[0]?.i;
}
