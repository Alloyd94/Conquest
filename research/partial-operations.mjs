// D: a bounded single-edge engagement can stop without conquering; no special score bonus.
import {attack,advanceTroops,fortify} from '../js/combat.js';
import {beginFortify,endTurn,income,validateState} from '../js/engine.js';
import {coverage} from './responsibility-transformation.mjs';
import {transferFromCoverage} from './reuse-transfer.mjs';
import {assessStrategicAssets} from './strategic-assets.mjs';
export function lossBudgets(map,s,source){
 const mobile=s.territories[source].troops-1;if(mobile<=2)return [];
 // Compare an income-sized expenditure and half the available army, never deliberate depletion.
 // Stops after the threshold, allowing at most one casualty overshoot from an indivisible roll.
 return [...new Set([Math.min(mobile-1,income(map,s,s.turn)),Math.floor(mobile/2)].filter(x=>x>0))].sort((a,b)=>a-b);
}
export function attritionCandidates(ctx,limit=2){
 const {map,before:s,player,top}=ctx,t=s.territories;
 const assets=assessStrategicAssets(map,top,s,player),risk=new Map();
 for(const e of assets.matched)risk.set(e.launch,(risk.get(e.launch)??0)+e.value);
 const rows=[];
 for(const source of top.ids)if(t[source].owner===player&&t[source].troops>=4)for(const to of top.g.get(source)){
  if(t[to].owner===player||t[to].troops<2)continue;
  const mobile=t[source].troops-1,enemy=t[to].troops;
  // Search priority only: scale by attack capacity and target stack; protect actual threatened assets.
  const priority=Math.min(mobile,enemy)*(1+(risk.get(to)??0));
  rows.push({source,path:[to],label:JSON.stringify([source,to]),preparationOnly:false,priority,budgets:lossBudgets(map,s,source)});
 }
 rows.sort((a,b)=>b.priority-a.priority||a.label.localeCompare(b.label));
 const selected=[],seen=new Set();for(const r of rows)if(!seen.has(r.path[0])&&selected.length<limit){seen.add(r.path[0]);selected.push(r);}
 return selected;
}
export function assetRecovery(map,top,s,from,{maxOptions=8}={}){
 const actor=s.turn,t=s.territories,base=assessStrategicAssets(map,top,s,actor);
 const choices=transferFromCoverage(coverage(top,s,actor,from),s,from,{maxOptions}).options;
 const out=choices.map(m=>{
  if(!m.moved)return {...m,score:0};
  const next={...s,territories:{...t,[from]:{...t[from],troops:t[from].troops-m.moved},[m.destination]:{...t[m.destination],troops:t[m.destination].troops+m.moved}}};
  const a=assessStrategicAssets(map,top,next,actor);
  return {...m,score:a.opportunity-base.opportunity-a.exposure+base.exposure};
 }).sort((a,b)=>b.score-a.score||a.moved-b.moved||a.destination.localeCompare(b.destination));
 return out[0];
}
export function resolveAssets(map,top,s,from,rng,options={}){
 if(s.winner!==null)return null;
 const best=assetRecovery(map,top,s,from,options);beginFortify(s);
 if(best?.moved)fortify(map,s,from,best.destination,best.moved,rng);else endTurn(map,s,rng);
 return best;
}
export function engage(map,s,source,path,{rng,lossBudget=Infinity,maxRolls=20000}={}){
 if(typeof rng!=='function'||!Number.isSafeInteger(maxRolls)||maxRolls<1||!(lossBudget===Infinity||Number.isSafeInteger(lossBudget)&&lossBudget>0))throw Error('invalid engagement budget');
 let from=source,loss=0,kills=0,rolls=0;const captures=[];
 outer:for(const to of path){
  while(s.territories[from].troops>1&&loss<lossBudget&&rolls<maxRolls){
   const b=attack(map,s,from,to,{rng,dice:3,blitz:false});loss+=b.attackerLoss;kills+=b.defenderLoss;rolls+=b.rolls;
   if(b.captured){captures.push(to);if(s.pendingAdvance)advanceTroops(s,s.territories[from].troops-1);from=to;if(s.winner!==null)break outer;break;}
  }
  if(from!==to||loss>=lossBudget||rolls>=maxRolls)break;
 }
 validateState(map,s);return {from,loss,kills,rolls,captures,reason:s.winner!==null?'victory':loss>=lossBudget?'loss-budget-reached':rolls>=maxRolls?'execution-budget-limited':captures.length===path.length?'completed':'exhausted'};
}
