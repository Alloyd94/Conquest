import {baseIncome} from './economy.js';
// Shared public-board strategic assessment. No RNG, extra actions, map-specific rules or human bias.
// Version I: direct, affordable economic intervention. Multi-hop expeditions are deliberately deferred.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function assessWorld(c){
 if(c.state.phase==='draft'||c.state.phase==='deployment')return null;
 const lands=c.state.players.map(()=>0),troops=c.state.players.map(()=>0),regional=c.state.players.map(()=>0);
 for(const v of Object.values(c.t))if(v.owner!==null){lands[v.owner]++;troops[v.owner]+=v.troops;}
 for(const r of c.regions)if(c.held[r.id]!==null&&c.held[r.id]!==undefined)regional[c.held[r.id]]+=r.bonus;
 const incomes=lands.map((n,i)=>n?baseIncome(c.map,n)+regional[i]:0);
 const ranked=lands.map((n,i)=>i).filter(i=>lands[i]>0).sort((a,b)=>c.powers[b]-c.powers[a]);
 if(ranked.length<3)return null;
 const [leader,second]=ranked;
 if(leader===c.p||c.powers[leader]<c.powers[second]*1.25||
 !(lands[leader]>=Math.ceil(Object.keys(c.t).length*.4)||incomes[leader]>=incomes[second]+5))return null;
 if(!c.land.some(i=>c.enemies(i).some(j=>c.t[j].owner===leader)))return null;
 return {leader,incomes,lands,troops,regional,urgency:clamp(c.powers[leader]/Math.max(1,c.powers[second])-1,.25,1.5)};
}
export function intervention(c,i,j,budget=0){
 const world=c.world;
 if(!world||c.t[j].owner!==world.leader)return null;
 const r=c.byRegion[c.byId[j].region];
 if(c.held[r.id]!==world.leader)return null;
 const d=c.t[j].troops,other=Math.max(0,...c.enemies(i).filter(k=>k!==j).map(k=>c.t[k].troops));
 const reserve=Math.max(1,Math.ceil(other*.65));
 const cost=Math.ceil(d*.9)+1;
 const available=c.t[i].troops+budget-reserve;
 if(cost>r.bonus*3||available<Math.max(4,2*d+1))return null;
 // A direct intervention must leave a viable garrison even when its source is a completed region.
 // Actual advance and existing attack legality remain unchanged.
 const need=Math.max(0,reserve+Math.max(4,2*d+1)-c.t[i].troops);
 const score=clamp(2+r.bonus*.8+world.urgency*2-cost*.35-need*.3,0,8);
 return {i,j,need,score,reserve,cost,bonus:r.bonus};
}
export function awarenessValue(c,i,j,budget=0){
 return intervention(c,i,j,budget)?.score??0;
}
export function preparation(c,budget){
 if(!c.world||budget<=0)return null;
 // Never redirect troops while a completed home region is below its existing defensive reserve.
 if(c.land.some(i=>c.held[c.byId[i].region]===c.p&&c.enemies(i).length&&c.t[i].troops<c.reserve(i)))return null;
 let best=null;
 for(const i of c.land)for(const j of c.enemies(i)){
  const plan=intervention(c,i,j,budget);
  if(!plan||!plan.need)continue;
  if(!best||plan.score>best.score)best=plan;
 }
 return best;
}
