// IV.2.4b: invest fresh troops without dismantling an existing deterrent.
import {strategicTrajectory} from './trajectory.js';
import {functionalDefense} from './defensive-value.js';
const fractions={Architect:.45,Consolidator:.55,Economist:.65,Geographer:.55,Strategist:.65,Balanced:.55,Disruptor:.5};
export function defensiveInvestment(map,c,budget){
 if(budget<2||!c.objective||c.objective.effort>3||c.state.round<9)return null;
 const tr=strategicTrajectory(c.state,c.p);
 if(tr.status==='insufficient-history'||tr.samples.length<8||tr.preparing||tr.breaks>0||tr.regionalTurns>0||tr.delta.income>0||tr.delta.incomeShare>0||tr.delta.land>0)return null;
 const fronts=functionalDefense(map,c.state,c.p);
 if(fronts.some(f=>(f.directIncome>0||f.bufferedIncome>0||f.lastTerritory)&&f.troops<c.reserve(f.territory)))return null;
 const total=c.land.reduce((n,i)=>n+c.t[i].troops,0);
 const anchored=fronts.filter(f=>f.maxThreat>=8&&f.troops>=8&&f.troops>=c.reserve(f.territory)&&f.troops>=total*.3&&f.maxThreat>=f.troops);
 if(!anchored.length)return null;
 const anchorIds=new Set(anchored.map(f=>f.territory));
 const income=Math.max(3,Math.floor(c.land.length/3))+c.regions.reduce((n,r)=>n+(c.held[r.id]===c.p?r.bonus:0),0);
 const fraction=fractions[c.state.players[c.p].personality]??.55;
 const cap=Math.max(1,Math.floor(budget*fraction)),perTurn=Math.max(1,Math.floor(income*fraction));
 let best=null;
 for(const i of c.land){
  if(anchorIds.has(i))continue;
  for(const j of c.enemies(i)){
   if(c.byId[j].region!==c.objective.id)continue;
   const d=c.t[j].troops;
   const need=Math.max(0,c.reserve(i)+Math.ceil(d*c.w.attack)+3-c.t[i].troops);
   if(need<=0||need>cap+perTurn*2)continue;
   const n=Math.min(cap,need),score=-need/perTurn+c.t[i].troops*.04;
   if(!best||score>best.score)best={i,j,n,need,score,anchor:[...anchorIds]};
  }
 }
 return best;
}
