// Stage 2E.1: bounded own-turn rollouts, assigned routes, independent seeded RNG.
import {attack,advanceTroops,adjacency,fortify} from '../js/combat.js';
import {beginFortify,endTurn} from '../js/engine.js';
import {coverage} from './responsibility-transformation.mjs';
import {transferFromCoverage} from './reuse-transfer.mjs';
import {describeOutcome,holdOutcome} from './unified-outcomes.mjs';
import {compareCompetitive} from './multifaction-judgment.mjs';
import {wilson} from './hybrid-feasibility.mjs';
function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),s|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
export function forecastOperations(ctx,candidates,{samples=64,seed=1701,maxRolls=200000,maxOptions=8}={}){
 if(!integer(samples,8,512)||!integer(seed,0,4294967295)||!integer(maxRolls,1,2000000)||!integer(maxOptions,1,32)||!Array.isArray(candidates)||!candidates.length||candidates.length>12)throw Error('invalid forecast budget');
 const {map,before,player,top}=ctx,g=adjacency(map),t=before.territories;
 if(new Set(candidates.map(c=>c.label)).size!==candidates.length||candidates.some(c=>!c.label||c.label==='Hold'||t[c.source]?.owner!==player||!Array.isArray(c.path)||!c.path.length||c.path.length>30||new Set([c.source,...c.path]).size!==c.path.length+1||c.path.some((id,i)=>!t[id]||t[id].owner===player||t[id].owner===null||!g[i?c.path[i-1]:c.source]?.includes(id))))throw Error('invalid forecast route');
 const decisions=[{label:'Hold',rows:[{weight:1,outcome:holdOutcome(ctx)}]}],reports=[];let rolls=0;
 // Conservative equal per-candidate budget. Incomplete samples never enter the ranking.
 const quota=Math.floor(maxRolls/candidates.length);
 for(const c of candidates){let used=0,full=0,partial=0,failed=0,returns=0;const rows=[];let unavailable=false;
  for(let i=0;i<samples;i++){
   const s=structuredClone(before),random=rng((seed+Math.imul(i+1,2654435761))>>>0);let from=c.source,captures=0;
   for(const to of c.path){while(s.territories[from].troops>1){if(used>=quota){unavailable=true;break;}used++;rolls++;const b=attack(map,s,from,to,{rng:random,dice:3,blitz:false});if(b.captured){captures++;if(s.pendingAdvance)advanceTroops(s,s.territories[from].troops-1);from=to;break;}}if(unavailable||s.territories[to].owner!==player||s.winner!==null)break;}
   if(unavailable)break;
   if(captures===c.path.length)full++;else if(captures)partial++;else failed++;
   if(s.winner===null){const options=transferFromCoverage(coverage(top,s,player,from),s,from,{maxOptions}).options;
    // Observable post-combat policy, not a clairvoyant choice before the dice.
    const best=options.sort((a,b)=>a.connectedShortfall-b.connectedShortfall||a.moved-b.moved||a.destination.localeCompare(b.destination))[0];
    beginFortify(s);if(best.moved){fortify(map,s,from,best.destination,best.moved,random);returns++;}else endTurn(map,s,random);
   }
   rows.push({weight:1/samples,outcome:describeOutcome(ctx,s,{label:c.label,kind:'offensive',evidence:'conditional'})});
  }
  if(unavailable){reports.push({label:c.label,status:'unavailable',rolls:used,completedSamples:rows.length});continue;}
  decisions.push({label:c.label,source:c.source,rows});reports.push({label:c.label,status:'sampled',rolls:used,samples,full,partial,failed,recoveries:returns,completionInterval:wilson(full,samples)});
 }
 return {reports,rolls,complete:reports.every(r=>r.status==='sampled'),decisions,ranking:compareCompetitive(ctx,decisions).ranking,method:'single-turn seeded engine rollouts; no rival response or future reinforcement forecast'};
}
