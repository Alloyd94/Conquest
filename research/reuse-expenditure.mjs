// Read-only accounting of observed, settled combat snapshots; not a combat simulator.
import {coverage} from './responsibility-transformation.mjs';
import {transferFromCoverage} from './reuse-transfer.mjs';
const sum=(xs,f)=>xs.reduce((s,x)=>s+f(x),0);
const owned=(top,s,p)=>top.ids.filter(i=>s.territories[i].owner===p);
const bonuses=(top,s,p)=>top.regions.filter(r=>r.members.length&&r.bonus>0&&r.members.every(i=>s.territories[i].owner===p));
export function observeReused(top,before,after,{player,source,spearhead,captured,attackerLoss,defenderLoss},baseline){
 if(before.territories[source]?.owner!==player||after.territories[spearhead]?.owner!==player||after.pendingAdvance)throw Error('unsettled or invalid operation');
 if(![attackerLoss,defenderLoss].every(x=>Number.isSafeInteger(x)&&x>=0))throw Error('invalid casualties');
 const a=baseline,b=coverage(top,after,player,spearhead);
 const old=owned(top,before,player),now=owned(top,after,player),oldSet=new Set(old),nowSet=new Set(now),gained=now.filter(i=>!oldSet.has(i));
 if(!Array.isArray(captured)||new Set(captured).size!==captured.length||gained.length!==captured.length||gained.some(i=>!captured.includes(i))||old.some(i=>!nowSet.has(i)))throw Error('ownership mismatch');
 let previous=source;for(const id of captured){if(!top.g.get(previous)?.has(id)||after.territories[previous].troops!==1)throw Error('invalid full-advance route');previous=id;}if(previous!==spearhead)throw Error('invalid spearhead');
 if(top.ids.some(i=>!nowSet.has(i)&&(before.territories[i].owner!==after.territories[i].owner||before.territories[i].troops<after.territories[i].troops)))throw Error('unexpected enemy change');
 const losses=sum(old,i=>before.territories[i].troops)-sum(now,i=>after.territories[i].troops);
 if(losses!==attackerLoss)throw Error('friendly troop conservation failed');
 const enemyLoss=sum(top.ids.filter(i=>before.territories[i].owner!==player),i=>before.territories[i].troops)-sum(top.ids.filter(i=>after.territories[i].owner!==player),i=>after.territories[i].troops);
 if(enemyLoss!==defenderLoss)throw Error('enemy troop conservation failed');
 const army=before.territories[source].troops,remaining=after.territories[spearhead].troops;
 const immobilized=army-attackerLoss-remaining;
 if(immobilized!==captured.length||immobilized<0||old.some(i=>i!==source&&before.territories[i].troops!==after.territories[i].troops))throw Error('not a full-advance single-army operation');
 const enemies=new Set(top.ids.map(i=>before.territories[i].owner).filter(p=>p!==player));
 const broken=[];for(const p of enemies){const current=new Set(bonuses(top,after,p).map(r=>r.id));for(const r of bonuses(top,before,p))if(!current.has(r.id))broken.push({owner:p,id:r.id,bonus:r.bonus});}
 const own= b.assessment.borders.find(x=>x.id===source),connected=b.assessment.connected.includes(source);
 return {army,remaining,mobile:remaining-1,attackerLoss,defenderLoss,immobilized,captured:[...captured],brokenBonuses:broken,nominalBonusDenied:sum(broken,r=>r.bonus),originalDemand:a.assessment.desiredStationed,currentOriginalDemand:own?.demand??1,originalRecoveryConnected:connected,originalRecoveryShortfall:own?.shortfall??0,frontierDelta:b.assessment.borders.length-a.assessment.borders.length,demandDelta:b.frontierDemand-a.frontierDemand,removedLaunchSites:a.threats.filter(h=>!b.threats.some(j=>j.id===h.id)).map(h=>h.id),resolutionOptions:transferFromCoverage(b,after,spearhead),limitations:'settled single-army full-advance snapshots; nominal map bonuses, not actual economy; hypothetical transfers only'};
}
