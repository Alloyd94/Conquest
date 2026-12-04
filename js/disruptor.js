import {urgentAttack,survivalAttack} from './urgency.js';
import {objectiveValue} from './strategy.js';
import {awarenessValue} from './awareness.js';
// Bounded single-army elimination planning. Uses only public board state and hand counts.
export function eliminationRoutes(c,budget=0){
 const result=new Map(),ownHand=c.state.players[c.p].hand.length;
 for(const rival of c.state.players){
  if(rival.id===c.p)continue;
  const targets=Object.keys(c.t).filter(i=>c.t[i].owner===rival.id);
  if(!targets.length||targets.length>5)continue;
  const targetSet=new Set(targets);
  const cards=c.state.cards?Math.min(5-ownHand,rival.hand.length):0;
  for(const i of c.land){
   const threat=Math.max(0,...c.enemies(i).filter(j=>!targetSet.has(j)).map(j=>c.t[j].troops));
   const reserve=Math.max(1,Math.ceil(threat*.65));
   const available=c.t[i].troops+budget-reserve;
   if(available<3)continue;
   function walk(path,cost){
    if(path.length===targets.length){
     if(available<cost+3)return;
     const j=path[0],score=4+cards*3.5+path.length*.8+Math.min(5,(available-cost)/Math.max(1,cost)*2);
     const key=i+'>'+j,old=result.get(key);
     if(!old||old.score<score)result.set(key,{i,j,path:[...path],cost,score});
     return;
    }
    for(const j of c.adj[path.at(-1)??i]){
     if(!targetSet.has(j)||path.includes(j))continue;
     const next=cost+Math.ceil(c.t[j].troops*1.05)+1;
     if(next+3<=available)walk([...path,j],next);
    }
   }
   walk([],0);
  }
 }
 return result;
}
export function disruptorValue(c,i,j,budget=0,route=null){
 const a=Math.max(0,c.t[i].troops+budget-1),d=c.t[j].troops;
 const r=c.byRegion[c.byId[j].region],owner=c.t[j].owner;
 const breaks=c.held[r.id]===owner;
 const completes=r.ids.every(k=>k===j||c.t[k].owner===c.p);
 const otherThreat=Math.max(0,...c.enemies(i).filter(k=>k!==j).map(k=>c.t[k].troops));
 const surplus=a-Math.ceil(d*.9);
 const held=c.held[c.byId[i].region]===c.p;
 // Do not trade a valuable home border for speculative disruption.
 const exposure=held?Math.max(0,otherThreat*.65-surplus):0;
 const returnValue=(breaks?r.bonus*1.6:0)+(completes?r.bonus*2.5:0)+
  Math.min(6,Math.log2(1+a/Math.max(1,d))*2.5)+(c.state.cards&&!c.state.captured&&c.state.players[c.p].hand.length<5?1.5:0);
 const cost=5*d/Math.max(1,a+d)+Math.min(10,exposure);
 return returnValue-cost+(route?.score??0)+awarenessValue(c,i,j,budget)+objectiveValue(c,i,j,budget);
}
export function disruptorCandidates(c,budget=0,ready=false){
 const routes=eliminationRoutes(c,budget);
 const result=[];
 for(const i of c.land)for(const j of c.enemies(i)){
  const a=c.t[i].troops+budget-1,d=c.t[j].troops;
  const normal=Math.max(3,Math.ceil(d*1.35)+1),urgent=ready?(urgentAttack(c,i,j,normal)??survivalAttack(c,i,j,normal)):null;
  if(ready&&a<normal&&!urgent)continue;
  const route=routes.get(i+'>'+j);
  const value=disruptorValue(c,i,j,budget,route);
  // During deployment, prefer openings which the available budget can actually fund.
  const v=value-(ready?0:Math.min(8,Math.max(0,Math.ceil(d*1.35)+1-a)*.8));
  const adjusted=v+(urgent?.score??0);
  result.push({i,j,v:adjusted,route,urgent:!!urgent,survival:!!urgent?.survival});
 }
 return result.sort((a,b)=>b.v-a.v);
}
export function disruptorPlan(c,budget=0,ready=false){return disruptorCandidates(c,budget,ready)[0]??null;}
