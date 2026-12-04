// Turn-local purposes, not permanent army roles or commands to attack.
// Serializable, bounded by deployment actions. No new game rules.
export function currentInvestments(state,p=state.turn){
 const turn=state.aiTurn;
 return turn?.player===p&&turn.round===state.round&&Array.isArray(turn.investments)?turn.investments:[];
}
// Use current board readiness, not an old estimate that might no longer apply.
// A fully funded region is conditional on the same source still being able to
// enter its remaining pocket. Do not aggregate independent army capacities.
export function fundedObjectives(evaluations,readiness){
 const funded=new Map();
 for(const e of evaluations){
  if(!e.prospect?.completePocket||readiness(e)>0)continue;
  const r=e.prospect;
  if(!funded.has(r.region))funded.set(r.region,[]);
  funded.get(r.region).push({source:e.from,target:e.to,missing:r.missing,score:e.score});
 }
 return funded;
}
export function overlapFor(e,funded,hold){
 // A local capture can have independent denial, access, or defensive merit.
 // Regional return itself must not be bought a second time from another source.
 const matches=[...funded.values()].flat().filter(f=>f.score>hold&&f.missing.includes(e.to));
 if(e.prospect&&matches.some(f=>e.prospect.missing.every(i=>f.missing.includes(i))))return {duplicateRegion:true,coveredTarget:true};
 return {duplicateRegion:false,coveredTarget:matches.length>0};
}
export function recordInvestment(state,plan){
 const turn=state.aiTurn;
 if(!turn||turn.player!==state.turn||turn.round!==state.round)throw Error('Investment requires current AI turn');
 const records=turn.investments??(turn.investments=[]);
 const key=plan.id;
 let record=records.find(r=>r.id===key);
 if(!record){
  record={id:key,kind:plan.kind,source:plan.i,spent:0,estimatedNeed:plan.need,
   ...(plan.j!==undefined?{target:plan.j}:{}),
   ...(plan.region!==undefined?{region:plan.region}:{}),
   ...(plan.protectedRegions?{protectedRegions:[...plan.protectedRegions]}:{}),
   ...(plan.threats?{threats:[...plan.threats]}:{})};
  records.push(record);
 }
 record.spent+=plan.n;
 record.lastPriority=plan.priority;
 record.estimatedRemaining=Math.max(0,plan.need-plan.n);
 return record;
}

// Inherited purpose is a reference to the original investment, never a second
// expenditure. Preserve the original ledger and expose a current-position view.
export function positionedInvestments(state,p=state.turn){
 const records=currentInvestments(state,p),links=state.aiTurn?.player===p&&state.aiTurn?.round===state.round?state.aiTurn.purposePositions??[]:[];
 return [...records,...links.flatMap(l=>{
  const r=records.find(r=>r.id===l.id);
  return r&&state.territories[l.source]?.owner===p&&l.source!==r.source?[{...r,source:l.source,spent:0,inherited:true}]:[];
 })];
}
export function inheritPurpose(state,from,to){
 const turn=state.aiTurn;
 if(!turn||turn.player!==state.turn||turn.round!==state.round)return [];
 const records=positionedInvestments(state).filter(r=>r.source===from);
 const links=turn.purposePositions??(turn.purposePositions=[]);
 const inherited=[];
 for(const r of records){
  if(r.kind==='capture'&&r.target===to)continue; // completed local purpose
  if(r.kind==='region'&&!r.region)continue;
  if(!links.some(l=>l.id===r.id&&l.source===to))links.push({id:r.id,source:to});
  inherited.push(r.id);
 }
 return [...new Set(inherited)];
}
