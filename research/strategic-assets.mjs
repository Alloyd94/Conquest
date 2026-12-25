// A/B experiment: faction-relative regional opportunity and unique strategic exposure.
// No production imports this module. Values are next-income-cycle proxies, not probabilities.
import {income} from '../js/engine.js';
import {baseIncome} from '../js/economy.js';
const sum=(xs,f)=>xs.reduce((n,x)=>n+f(x),0);
function components(top,t,player,capacityOverride){
 const seen=new Set(),out=[];
 for(const id of top.ids){if(seen.has(id)||t[id].owner!==player)continue;
  const sites=[id];seen.add(id);
  for(const x of sites)for(const y of top.g.get(x))if(t[y].owner===player&&!seen.has(y)){seen.add(y);sites.push(y);}
  // At most one existing stack plus next income, not all troops pooled across the map.
  out.push({sites,capacity:capacityOverride?Math.max(...sites.map(x=>capacityOverride.get(x))):Math.max(...sites.map(x=>t[x].troops-1))});
 }return out;
}
function opportunities(top,t,player,cs,additional,excluded=new Set()){
 const regions=top.regions.filter(r=>r.bonus>0&&r.members.length&&!excluded.has(r.id)&&r.members.some(x=>t[x].owner!==player));
 const cost=x=>t[x].owner===player?0:1+t[x].troops; // garrison + defender proxy; not battle odds
 const rows=regions.map(r=>({id:r.id,bonus:r.bonus,burden:sum(r.members,cost),value:0,access:null,capacity:null}));
 for(const c of cs){
  // Weighted shortest path: friendly component is free to traverse; hostile corridors are costly.
  // Stop before paying the target region's entry cost (already included in its total burden).
  const d=new Map(c.sites.map(x=>[x,0])), settled=new Set();
  for(;;){let x=null,best=Infinity;for(const [k,v] of d)if(!settled.has(k)&&v<best){x=k;best=v;}if(x===null)break;
   settled.add(x);for(const y of top.g.get(x)){const v=best+cost(y);if(v<(d.get(y)??Infinity))d.set(y,v);}
  }
  const cap=c.capacity+additional;
  for(let i=0;i<regions.length;i++){const row=rows[i],r=regions[i],access=Math.min(...r.members.map(x=>(d.get(x)??Infinity)-cost(x)));
   const v=Number.isFinite(access)&&cap>0?r.bonus*cap/(cap+row.burden+access):0;
   if(v>row.value){row.value=v;row.access=access;row.capacity=cap;}
  }
 }
 return rows.sort((a,b)=>b.value-a.value||a.id.localeCompare(b.id));
}
export function assessStrategicAssets(map,top,state,player){
 const t=state.territories,own=top.ids.filter(x=>t[x].owner===player);
 if(!own.length)return {opportunity:0,exposure:0,opportunities:[],matched:[]};
 const complete=top.regions.filter(r=>r.bonus>0&&r.members.length&&r.members.every(x=>t[x].owner===player));
 const excluded=new Set(complete.map(r=>r.id)), cs=components(top,t,player), additional=income(map,state,player);
 const options=opportunities(top,t,player,cs,additional,excluded), opportunity=options[0]?.value??0;
 const capBySite=new Map(cs.flatMap(c=>c.sites.map(x=>[x,c.capacity])));
 const base=baseIncome(map,own.length)-baseIncome(map,own.length-1), edges=[];
 // Each threatened tile has a marginal geographic loss, not an intrinsic tile value.
 for(const x of own){
  const hostile=[...top.g.get(x)].filter(y=>t[y].owner!==player&&t[y].troops>1);
  if(!hostile.length)continue;
  const changed={...t,[x]:{owner:t[hostile[0]].owner,troops:1}};
  const after=opportunity>0?opportunities(top,changed,player,components(top,changed,player,capBySite),additional,excluded)[0]?.value??0:0;
  const accessLoss=Math.max(0,opportunity-after);
  for(const h of hostile){
   const mobile=t[h].troops-1;
   const risk=Math.max(0,1-t[x].troops/mobile); // pressure ratio, deliberately NOT capture probability
   if(!risk)continue;
   const add=(asset,value)=>{if(value>0)edges.push({asset,launch:h,site:x,value});};
   add('base-income',risk*base);
   add('next-region',risk*accessLoss);
   for(const r of complete){
    if(r.members.includes(x))add('region:'+r.id,r.bonus*risk);
    else {
     // Buffer: losing it creates a new two-hop threat to a region from this launch.
     const behind=r.members.filter(y=>top.g.get(x).has(y)&&!top.g.get(h).has(y));
     const remainder=Math.max(0,mobile-t[x].troops-1);
     if(behind.length&&remainder>0)add('region:'+r.id,r.bonus*risk*Math.max(0,1-Math.min(...behind.map(y=>t[y].troops))/remainder));
    }
   }
  }
 }
 // Greedy conservative matching: one hostile launch and one asset per charge.
 // Does not model a single army taking multiple assets sequentially.
 const matched=[],launches=new Set(),assets=new Set();
 for(const e of edges.sort((a,b)=>b.value-a.value||a.launch.localeCompare(b.launch)||a.asset.localeCompare(b.asset)||a.site.localeCompare(b.site))){
  if(launches.has(e.launch)||assets.has(e.asset))continue;matched.push(e);launches.add(e.launch);assets.add(e.asset);
 }
 return {opportunity,exposure:sum(matched,x=>x.value),opportunities:options,matched};
}
export function assetSnapshot(ctx,s){
 const {map,top,player}=ctx;
 const factions=s.players.map(p=>{const land=top.ids.filter(id=>s.territories[id].owner===p.id);return {id:p.id,troops:sum(land,id=>s.territories[id].troops),land:land.length,income:income(map,s,p.id)};});
 const {opportunity,exposure}=assessStrategicAssets(map,top,s,player);
 return {factions,opportunity,exposure,winner:s.winner};
}
export function assetEndpointValue(c,b,a){
 const w=c.weights,own=a.factions[c.player],old=b.factions[c.player],r=c.rivals.map(x=>x.id);
 const pressure=(s,k)=>.7*Math.max(...r.map(i=>s.factions[i][k]))+.3*sum(r,i=>s.factions[i][k])/r.length;
 return w.casualty*(own.troops-old.troops)+w.enemyCasualty*(pressure(b,'troops')-pressure(a,'troops'))+
 w.income*(own.income-old.income+pressure(b,'income')-pressure(a,'income')+a.opportunity-b.opportunity-a.exposure+b.exposure);
}
