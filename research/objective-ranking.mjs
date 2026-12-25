// Research-only. Conditional rankings, no invented intent probabilities.
import {discoverObjectives as discoverIndependent} from './objective-discovery.mjs';
import {progressiveForecast} from './progressive-forecast.mjs';
import {compareContextualTemporal} from './asset-temporal.mjs';
import {retainCandidate} from './commitment-memory.mjs';
export function rankCommitted(ctx,{remembered=null,seed=17,initial=16,maximum=32,samples=24,maxRoutes=4,maxRolls=240000,policies=['contextual'],discovery={}}={}){
 if(!Number.isInteger(maxRoutes)||maxRoutes<2||maxRoutes>12||!Number.isInteger(maxRolls)||maxRolls<12||maxRolls>2000000)throw Error('invalid ranking budget');
 const found=retainCandidate(discoverIndependent(ctx,discovery),remembered),quota=Math.floor(maxRolls/3),p=found.shortlist.length?progressiveForecast(ctx,found.shortlist,{seed,initial,maximum,maxRolls:quota}):null;
 const routes=[],add=r=>{if(r&&!routes.some(x=>x.label===r.label)&&routes.length<maxRoutes)routes.push(r);};
 // Objective portfolio first. Preserve a remembered plan, an independent legacy option,
 // and a preparation-only contender without allowing the old own-turn score to veto goals.
 add(remembered);
 const goals=found.shortlist.filter(r=>r.objectives?.length);
 for(const r of goals.slice(0,Math.max(1,maxRoutes-2)))add(r);
 add(found.preparation[0]);
 for(const r of p?.ranking??[]){if(r.label!=='Hold'){add(found.shortlist.find(x=>x.label===r.label));break;}}
 for(const r of [...goals,...found.shortlist,...found.preparation])add(r);
 if(!routes.length)return {status:'no-routes',preferred:{action:'hold'},found,rolls:0,policies:[]};
 const per=Math.floor((maxRolls-(p?.rolls??0))/routes.length);const evaluated=routes.map(r=>({route:r,forecast:compareContextualTemporal(ctx,r,{samples,seed,policies,maxRolls:per})}));
 const conditional=policies.map(policy=>{const rows=[];let valid=true,hold=null;for(const {route,forecast} of evaluated){const report=forecast.reports.find(r=>r.policy===policy);if(report.terminal||report.results.some(r=>r.status!=='sampled'))valid=false;const h=report.results.find(r=>r.action==='hold');if(hold!==null&&h.meanValue!==hold)valid=false;hold=h.meanValue;for(const r of report.results){if(r.action==='hold'||(r.action==='attack-now'&&route.preparationOnly))continue;rows.push({label:route.label,action:r.action,score:r.relativeValue,winRate:r.winRate,eliminationRate:r.eliminationRate});}}
 rows.push({label:'Hold',action:'hold',score:0});rows.sort((a,b)=>(b.score??-Infinity)-(a.score??-Infinity)||Number(b.action==='hold')-Number(a.action==='hold')||a.label.localeCompare(b.label)||a.action.localeCompare(b.action));return {policy,valid,ranking:rows,preferred:valid?rows[0]:null};});
 const key=r=>JSON.stringify([r?.label,r?.action]);const complete=(!p||p.complete)&&conditional.every(r=>r.valid);const agreement=complete&&conditional.every(r=>key(r.preferred)===key(conditional[0].preferred));
 return {status:!complete?'unresolved':agreement?'conditional-agreement':'policy-conflict',preferred:agreement?conditional[0].preferred:null,found,ownTurn:p,selectedRoutes:routes.map(r=>r.label),policies:conditional,rolls:(p?.rolls??0)+evaluated.reduce((s,r)=>s+r.forecast.rolls,0),responseCalls:evaluated.reduce((s,r)=>s+r.forecast.responseCalls,0),responseHits:evaluated.reduce((s,r)=>s+r.forecast.responseHits,0),omitted:found.shortlist.length+found.preparation.length-routes.length,method:'common faction-wide endpoint valuation; conditional rankings only'};
}
