import {reconsiderObjective} from './reassessment.js';
// Global Awareness II: bounded economic alternatives, using only public board state.
// Evaluate an entire candidate region, not merely the next cheap capture.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const preferences={Architect:1.15,Economist:1.2,Strategist:1.1,Balanced:.85,Geographer:.9,Consolidator:.65,Disruptor:.55};
export function regionProspects(c){
 if(['draft','deployment','finished'].includes(c.state.phase))return [];
 const income=Math.max(3,Math.floor(c.land.length/3))+c.regions.reduce((n,r)=>n+(c.held[r.id]===c.p?r.bonus:0),0);
 const results=[];
 for(const r of c.regions){
  const missing=r.ids.filter(i=>c.t[i].owner!==c.p);
  if(!missing.length)continue;
  const sources=c.land.filter(i=>c.adj[i].some(j=>missing.includes(j)));
  if(!sources.length)continue;
  const exterior=r.ids.filter(i=>c.adj[i].some(j=>!r.ids.includes(j)&&c.t[j].owner!==c.p));
  const pressure=exterior.reduce((n,i)=>n+Math.sqrt(Math.max(0,...c.adj[i].filter(j=>!r.ids.includes(j)&&c.t[j].owner!==c.p).map(j=>c.t[j].troops))),0);
  const cost=missing.reduce((n,i)=>n+Math.ceil(c.t[i].troops*1.05)+1,0);
  const defense=exterior.length+pressure*.7;
  const capacity=Math.max(...sources.map(i=>Math.max(0,c.t[i].troops-c.reserve(i))))+income;
  // A region with fragmented enemy pockets is expensive even if its raw bonus is large.
  const effort=(cost+defense)/Math.max(3,capacity);
  const score=r.bonus*2.2/(1+effort)+r.bonus/(1+missing.length)*2.5/(1+effort*.5)+Math.min(3,capacity/(cost+1))-defense*.18;
  results.push({id:r.id,missing:missing.length,cost,defense,effort,score,income});
 }
 return results.sort((a,b)=>b.score-a.score);
}
// One-turn objective lock prevents replanning after every die roll. Reassess next turn.
export function strategicObjective(c){
 const prospects=regionProspects(c);
 if(!prospects.length)return null;
 const player=c.state.players[c.p],best=prospects[0],old=prospects.find(r=>r.id===player.goal);
 const weight=preferences[player.personality]??.85;
 // Keep existing objectives unless the alternative is materially more viable.
 // Completion proximity is discounted by effort, so a costly near-completion is not a sunk-cost trap.
 if(old&&best.id!==old.id&&best.score-old.score<2.5/weight)return reconsiderObjective(c,prospects,2.5/weight)??old;
 return best;
}
export function objectiveValue(c,i,j,budget=0){
 const plan=c.objective;
 if(!plan||c.byId[j].region!==plan.id)return 0;
 const d=c.t[j].troops,available=c.t[i].troops+budget-c.reserve(i);
 if(available<Math.max(3,Math.ceil(d*1.5)+1))return 0;
 return clamp((preferences[c.state.players[c.p].personality]??.85)*(3+plan.score*.45),0,7);
}
// Fund a viable alternate theater only from uncommitted troops; never neglect an owned region.
export function strategicPreparation(c,budget){
 if(!c.objective||budget<=0||c.objective.effort>2.5)return null;
 if(c.land.some(i=>c.held[c.byId[i].region]===c.p&&c.enemies(i).length&&c.t[i].troops<c.reserve(i)))return null;
 let best=null;
 for(const i of c.land)for(const j of c.enemies(i)){
  if(c.byId[j].region!==c.objective.id)continue;
  const d=c.t[j].troops,need=Math.max(0,c.reserve(i)+Math.max(4,Math.ceil(d*1.8)+1)-c.t[i].troops);
  if(need===0||need>budget)continue;
  const score=objectiveValue(c,i,j,budget)-need*.25;
  if(score>1&&(!best||score>best.score))best={i,j,need,score};
 }
 return best;
}
