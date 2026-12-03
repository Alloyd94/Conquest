// IV.2.7c: bounded comparative attack evaluation. No combat or state mutation.
import {interpretationEvidence,interpretEvidence} from './personality-interpretation.js';
import {positionedInvestments} from './operational-intent.js';
import {strategicExposure} from './strategic-exposure.js';
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const max=xs=>Math.max(0,...xs);
// Mirror the existing advance rule using a hypothetical board's post-capture
// reserve. Retain the mandatory dice advance (up to three troops).
export function projectedCapture(map,state,c,i,j){
 const t=state.territories,d=t[j].troops;
 const loss=Math.ceil(d*1.05),survivors=t[i].troops-loss;
 if(survivors<4)return null;
 const other=c.adj[i].filter(k=>k!==j&&t[k].owner!==c.p);
 const threat=max(other.map(k=>t[k].troops));
 const region=c.byRegion[c.byId[i].region];
 const held=region.ids.every(k=>k===j||t[k].owner===c.p);
 let reserve=other.length?Math.max(1,Math.ceil((threat+Math.max(0,other.length-1)*1.1)*(c.w.guard+(held?.13:0)))):1;
 if(c.architect&&other.length)reserve=Math.min(Math.max(reserve,Math.ceil(threat*(held?.85:.65))),Math.ceil((held?4:2)+Math.sqrt(threat)*(held?2:1.5)));
 const sourceTroops=Math.min(reserve,survivors-3),targetTroops=survivors-sourceTroops;
 const next={...state,territories:{...t,[i]:{owner:c.p,troops:sourceTroops},[j]:{owner:c.p,troops:targetTroops}}};
 return {next,loss,sourceTroops,targetTroops,independentThreat:threat};
}
const gates=(ex,r)=>ex.fronts.filter(f=>f.directRegions.includes(r)||f.bufferedRegions.includes(r));
// Deficit is a conservative local coverage proxy, not an enemy combat forecast.
const deficit=fs=>max(fs.map(f=>Math.max(0,f.maxThreat-1-f.troops)));
const strain=fs=>max(fs.map(f=>(f.maxThreat-1)/Math.max(1,f.troops)));
export function defenseConsequence(before,after,records,i,j){
 const purposes=records.filter(r=>r.source===i&&(r.kind==='defend'||r.kind==='preserve'));
 const source=before.fronts.find(f=>f.territory===i);
 const assets=[...new Set([...(source?.directRegions??[]),...(source?.bufferedRegions??[]),...purposes.flatMap(r=>r.protectedRegions??[])])].filter(r=>before.regions.some(x=>x.id===r&&x.bonus>0));
 const namedThreat=purposes.some(r=>r.threats?.includes(j));
 const changes=assets.map(r=>{
  const a=gates(before,r),b=gates(after,r);
  return {region:r,beforeDeficit:deficit(a),afterDeficit:deficit(b),beforeStrain:strain(a),afterStrain:strain(b),beforeGates:a.length,afterGates:b.length};
 });
 const weak=after.fronts.filter(f=>f.territory===i||f.territory===j);
 const localBefore=source?strain([source]):0,localAfter=strain(weak);
 // Newly vulnerable local fronts matter even when exclusive gateway attribution
 // disappears because the defense network now has multiple entrances.
 const dangerous=changes.some(r=>r.afterDeficit>r.beforeDeficit&&r.afterDeficit>2)||((assets.length>0||namedThreat)&&localAfter>1.25&&localAfter>localBefore+.25);
 const improvement=changes.length?Math.min(...changes.map(r=>r.beforeStrain-r.afterStrain)):localBefore-localAfter;
 const relief=Math.min(improvement,localBefore-localAfter);
 return {assets,namedThreat,changes,localBefore,localAfter,dangerous,relief,
  offensiveDefense:(assets.length>0||namedThreat)&&!dangerous&&relief>.08};
}
export function chooseStrategicAttack(map,state,c,eligible){
 if(!eligible.length)return null;
 const evidence=interpretationEvidence(map,state,c.p),personality=state.players[c.p].personality;
 const interpreted=interpretEvidence(evidence,personality),hold=interpreted.evaluations.find(e=>e.kind==='hold').score;
 const records=positionedInvestments(state,c.p),before=strategicExposure(map,state,c.p);
 const byId=new Map(interpreted.evaluations.map(e=>[e.id,e]));
 const options=[];
 for(const base of eligible){
  const {i,j}=base,local=byId.get('capture:'+i+'>'+j);
  if(!local)continue;
  const projection=projectedCapture(map,state,c,i,j);
  // Urgent attacks may remain eligible when the conservative projection
  // cannot supply three advancing troops; do not invent a defensive benefit.
  if(!projection){if(base.v>=0)options.push({...base,rank:base.v,decision:{mode:'legacy-risk',hold}});continue;}
  const after=strategicExposure(map,projection.next,c.p);
  const defense=defenseConsequence(before,after,records,i,j);
  // Alpha.26: exposure is evidence, not an absolute veto. Existing interpretation scores retain exposure and cost.
  const region=c.byId[j].region;
  const matching=records.filter(r=>r.source===i&&(r.kind==='capture'&&r.target===j||r.kind==='region'&&r.region===region));
  const regional=byId.get('region:'+region+':'+i+'>'+j);
  // A regional return is credited only when current estimated readiness
  // supports the operation, not just because money was previously spent.
  const operation=regional&&regional.feasibility.estimatedAdditionalTroops===0?regional:null;
  const strategic=Math.max(local.score,operation?.score??-Infinity);
  const security=defense.offensiveDefense?interpreted.weights.security*clamp(defense.relief,0,2):0;
  const purpose=matching.length&&strategic>hold?Math.min(1,Math.max(0,strategic-hold)*.35):0;
  // Preserve legacy tactical ranking and elimination incentives while using
  // shared evidence to compare purpose and consequences. Bounded influence.
  const rank=base.v+clamp((strategic-hold)*1.5,-3,5)+security*2+purpose;
  if(rank<0)continue;
  options.push({...base,rank,decision:{mode:defense.offensiveDefense?'offensive-defense':matching.length?'funded-purpose':'opportunity',intent:matching.map(r=>r.id),strategic,hold,security,purpose,defense,projectedLoss:projection.loss,sourceTroops:projection.sourceTroops,targetTroops:projection.targetTroops}});
 }
 options.sort((a,b)=>b.rank-a.rank||b.v-a.v||(a.i+'>'+a.j).localeCompare(b.i+'>'+b.j));
 return options[0]??null;
}
