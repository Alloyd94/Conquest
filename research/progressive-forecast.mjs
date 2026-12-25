// Stage 2E.2: bounded progressive own-turn forecasting. Screening is diagnostic,
// never a veto; every candidate gets an initial sample before refinement.
import {attack,advanceTroops,adjacency,fortify} from '../js/combat.js';
import {beginFortify,endTurn} from '../js/engine.js';
import {coverage} from './responsibility-transformation.mjs';
import {transferFromCoverage} from './reuse-transfer.mjs';
import {describeOutcome,holdOutcome} from './unified-outcomes.mjs';
import {forceBudget,affordabilityContext} from './force-affordability.mjs';
import {competitiveValue} from './multifaction-judgment.mjs';
import {screenRoute,wilson} from './hybrid-feasibility.mjs';
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),s|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
function stats(c){const n=c.rows.length;if(!n)return null;const mean=c.rows.reduce((s,r)=>s+r.score,0)/n;
 const se=n>1?Math.sqrt(c.rows.reduce((s,r)=>s+(r.score-mean)**2,0)/(n*(n-1))):Infinity;
 // A scheduling heuristic, not a confidence guarantee; guard against zero observed variance.
 const radius=Math.max(2,2*se);return {samples:n,score:mean,se,refinementBand:[mean-radius,mean+radius],victoryRate:c.rows.filter(r=>r.victory).length/n,completionInterval:wilson(c.full,n)};}
export function progressiveForecast(ctx,candidates,{initial=32,maximum=128,batch=16,seed=1701,maxRolls=200000,maxOptions=8,refineAll=false}={}){
 if(!integer(initial,8,512)||!integer(maximum,initial,512)||!integer(batch,1,512)||!integer(seed,0,4294967295)||!integer(maxRolls,1,2000000)||!integer(maxOptions,1,32)||!Array.isArray(candidates)||!candidates.length||candidates.length>12)throw Error('invalid progressive budget');
 const {map,before,player,top}=ctx,g=adjacency(map),t=before.territories;
 if(new Set(candidates.map(c=>c.label)).size!==candidates.length||candidates.some(c=>!c.label||c.label==='Hold'||t[c.source]?.owner!==player||!Array.isArray(c.path)||!c.path.length||c.path.length>30||new Set([c.source,...c.path]).size!==c.path.length+1||c.path.some((id,i)=>!t[id]||t[id].owner===player||t[id].owner===null||!g[i?c.path[i-1]:c.source]?.includes(id))))throw Error('invalid forecast route');
 const budget=forceBudget(ctx);let rolls=0;const cs=candidates.map(c=>({...c,rows:[],full:0,partial:0,failed:0,rolls:0,blocked:false,context:affordabilityContext(ctx,budget,c.source),screen:screenRoute(t[c.source].troops,c.path.map(i=>t[i].troops))})).sort((a,b)=>a.label.localeCompare(b.label));
 function sample(c,limit){const s=structuredClone(before),random=rng((seed+Math.imul(c.rows.length+1,2654435761))>>>0);let from=c.source,captures=0;
  for(const to of c.path){while(s.territories[from].troops>1){if(rolls>=maxRolls||c.rolls>=limit){c.blocked=true;return false;}rolls++;c.rolls++;const b=attack(map,s,from,to,{rng:random,dice:3,blitz:false});if(b.captured){captures++;if(s.pendingAdvance)advanceTroops(s,s.territories[from].troops-1);from=to;break;}}if(s.territories[to].owner!==player||s.winner!==null)break;}
  if(s.winner===null){const options=transferFromCoverage(coverage(top,s,player,from),s,from,{maxOptions}).options;const best=options.sort((a,b)=>a.connectedShortfall-b.connectedShortfall||a.moved-b.moved||a.destination.localeCompare(b.destination))[0];beginFortify(s);if(best.moved)fortify(map,s,from,best.destination,best.moved,random);else endTurn(map,s,random);}
  const outcome=describeOutcome(ctx,s,{label:c.label,kind:'offensive',evidence:'conditional'}),v=competitiveValue(c.context,outcome);c.rows.push({outcome,score:v.value-c.context.weights.downside*Math.max(0,-v.value),victory:v.victory});if(captures===c.path.length)c.full++;else if(captures)c.partial++;else c.failed++;return true;
 }
 // Equal initial roll quotas avoid starving other candidates. Exhausted trials are discarded.
 const quota=Math.floor(maxRolls/cs.length);for(const c of cs)while(c.rows.length<initial&&!c.blocked)sample(c,quota);
 // Keep at least two offensive contenders, plus any whose band overlaps the best
 // lower bound (including hold). Never interpret a low screening margin as failure.
 while(rolls<maxRolls){const ranked=cs.filter(c=>!c.blocked&&c.rows.length>=initial).sort((a,b)=>stats(b).score-stats(a).score||a.label.localeCompare(b.label));if(!ranked.length)break;
  const lower=Math.max(0,...ranked.map(c=>stats(c).refinementBand[0]));const active=ranked.filter((c,i)=>c.rows.length<maximum&&(refineAll||i<2||stats(c).refinementBand[1]>=lower||stats(c).victoryRate>0));if(!active.length)break;
  for(const c of active){const target=Math.min(maximum,c.rows.length+batch);while(c.rows.length<target&&!c.blocked)sample(c,Infinity);}
 }
 const reports=cs.map(c=>({label:c.label,screen:c.screen,rolls:c.rolls,full:c.full,partial:c.partial,failed:c.failed,status:c.blocked?'budget-limited':c.rows.length===maximum?'refined':'screened-sampled',...stats(c)}));
 const ranking=[{label:'Hold',score:0,victoryRate:0,samples:0},...reports.filter(r=>r.samples>=initial).map(r=>({label:r.label,score:r.score,victoryRate:r.victoryRate,samples:r.samples}))].sort((a,b)=>b.score-a.score||a.label.localeCompare(b.label));
 return {reports,ranking,rolls,samples:cs.reduce((s,c)=>s+c.rows.length,0),complete:cs.every(c=>c.rows.length>=initial&&!c.blocked),provisional:true,method:'progressive seeded engine samples; empirical scores only, observed victory is not guaranteed'};
}
