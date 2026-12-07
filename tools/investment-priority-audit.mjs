import {createGame,validateState,PERSONALITIES} from '../js/engine.js';
import {aiStep} from '../js/ai.js';
import {seeded} from './simulation.mjs';
// One deployment sequence per deterministic board; no combat needed.
const totals={calls:0,reasons:{},eligibleCalls:0,positiveCalls:0,expansionWins:0,expansionLoses:0,lossTo:{},examples:[]};
for(const personality of PERSONALITIES){
 for(const corridor of [false,true])for(const primary of [8,12,20,40])for(const threat of [2,12])for(const bonus of [0,4])for(const budget of [3,10]){
 const map={id:'investment-trace',schemaVersion:1,territories:[
 {id:'home',region:'H'},{id:'gate',region:'H'},{id:'army',region:'A'},{id:'target',region:'T'},{id:'rear',region:'R'},{id:'deep',region:'D'},{id:'end',region:'E'},{id:'side',region:'S'}],
 regions:[{id:'H',bonus},{id:'A',bonus:0},{id:'T',bonus:0},{id:'R',bonus:0},{id:'D',bonus:0},{id:'E',bonus:0},{id:'S',bonus:0}],
 edges:[['home','gate'],['gate','army'],['gate','side'],['army','target'],['rear','deep'],['deep','end'],corridor?['target','rear']:['side','rear']]};
 const s=createGame(map,{factions:[{type:'ai',personality},{type:'ai',personality:'Balanced'},{type:'ai',personality:'Balanced'}],startingTroops:35,cards:false});
 for(const t of map.territories)s.territories[t.id]={owner:['home','gate','army'].includes(t.id)?0:t.id==='side'?2:1,troops:({home:1,gate:4,army:primary,target:3,rear:3,deep:2,end:2,side:threat})[t.id]};
 Object.assign(s,{phase:'reinforce',turn:0,round:9,turnStarted:true,reinforcements:budget,aiTurn:{player:0,round:9,rolls:0,cardChecked:true,objectiveChecked:true,commitmentChecked:true,investments:[]}});
 globalThis.__investmentTrace=t=>{
 totals.calls++;
 for(const x of t.trace)totals.reasons[x.reason]=(totals.reasons[x.reason]??0)+1;
 if(t.trace.some(x=>x.reason==='eligible'))totals.eligibleCalls++;
 const positive=t.trace.filter(x=>x.reason==='positive-expansion').sort((a,b)=>b.priority-a.priority);
 if(positive.length){
 totals.positiveCalls++;
 const top=positive[0],winner=t.options[0];
 const won=winner&&positive.some(x=>x.id===winner.id&&x.n===winner.n&&Math.abs(x.priority-winner.priority)<1e-9);
 if(won)totals.expansionWins++;else{totals.expansionLoses++;const kind=winner?.kind??'fallback';totals.lossTo[kind]=(totals.lossTo[kind]??0)+1;}
 if(totals.examples.length<12)totals.examples.push({personality,corridor,primary,threat,bonus,budget,remaining:t.budget,top,winner});
 }
 };
 let steps=0;while(s.phase==='reinforce'&&steps++<100){aiStep(map,s,seeded(34201));validateState(map,s);}
 if(s.phase==='reinforce')throw Error('Deployment limit');
 }
}
delete globalThis.__investmentTrace;
console.log('INVESTMENT_TRACE '+JSON.stringify(totals));
